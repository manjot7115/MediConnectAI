import os
import re
import io
import json
import base64
import asyncio
import mimetypes
import numpy as np
import logging
import httpx
from typing import Dict, Any, Tuple, Optional, List
from PIL import Image
from app.config import settings

logger = logging.getLogger("mediconnect_ml")

# --- 1. AI Injury Classifier (Gemini 2.5 Flash Primary + Local Heuristic Fallback) ---
INJURY_CLASSES = ["Abrasion", "Bruise", "Minor Cut", "Burn", "Swelling", "Rash", "Other/Uncertain"]
GEMINI_ENDPOINT_TEMPLATE = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

INJURY_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "prediction": {
            "type": "STRING",
            "description": (
                "Concise classification or label. For an actual injury/medical image, use the most accurate medical "
                "label (not restricted to any fixed list—e.g. 'Deep Laceration', 'Thermal Burn', 'Insect Bite', "
                "'Suspected Fracture / Deformity', 'Contact Dermatitis', 'Abrasion', etc.). "
                "If the image is unrelated or non-medical (e.g. a dice, laptop, scenery), clearly state that "
                "(e.g. 'Non-Injury Image (Dice)')."
            )
        },
        "isInjuryImage": {
            "type": "BOOLEAN",
            "description": "True only if the image actually shows a visible human injury, wound, rash, swelling, or medical condition; false if it shows an unrelated object, animal, text, or non-injury scene."
        },
        "imageDescription": {
            "type": "STRING",
            "description": "Objective description of what is actually visible in the uploaded image."
        },
        "matchesDescription": {
            "type": "BOOLEAN",
            "description": "True if the visual content of the image is consistent with the user's text description; false if they contradict or are unrelated."
        },
        "mismatchReason": {
            "type": "STRING",
            "description": "If isInjuryImage is false or matchesDescription is false, clearly explain what the image shows vs. what the user wrote. Otherwise empty string."
        },
        "confidence": {
            "type": "NUMBER",
            "description": "Model confidence score between 0.0 and 1.0."
        },
        "severity": {
            "type": "STRING",
            "enum": ["low", "moderate", "high"],
            "description": "Estimated urgency/severity based on visual cues and description."
        },
        "guidance": {
            "type": "STRING",
            "description": "Detailed explanation of what was observed in the image, how it relates to the user's description, and practical next steps or first-aid guidance."
        },
        "dos": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "3 to 5 practical, safe next steps or first-aid actions."
        },
        "donts": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "2 to 4 actions to avoid."
        },
        "warningSigns": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "2 to 4 red-flag symptoms requiring urgent medical attention."
        }
    },
    "required": [
        "prediction",
        "isInjuryImage",
        "imageDescription",
        "matchesDescription",
        "mismatchReason",
        "confidence",
        "severity",
        "guidance",
        "dos",
        "donts",
        "warningSigns"
    ]
}


def _encode_image_for_gemini(image_path: str) -> Tuple[str, str]:
    """Loads an image and returns (base64_data, mime_type) compatible with Gemini."""
    supported_mimes = {"image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"}
    mime_type, _ = mimetypes.guess_type(image_path)

    if mime_type in supported_mimes:
        with open(image_path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8"), mime_type

    # Convert unsupported image formats (e.g. BMP, TIFF, missing ext) to JPEG
    with Image.open(image_path) as img:
        rgb_img = img.convert("RGB")
        buf = io.BytesIO()
        rgb_img.save(buf, format="JPEG", quality=90)
        return base64.b64encode(buf.getvalue()).decode("utf-8"), "image/jpeg"


def _extract_json_from_gemini(payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Extracts structured JSON from Gemini generateContent response, skipping thought parts."""
    candidates = payload.get("candidates") or []
    if not candidates:
        return None

    parts = (candidates[0].get("content") or {}).get("parts") or []
    text_chunks: List[str] = []
    for part in parts:
        if part.get("thought"):
            continue
        if isinstance(part.get("text"), str):
            text_chunks.append(part["text"])

    if not text_chunks:
        return None

    raw_text = "".join(text_chunks).strip()
    if raw_text.startswith("```"):
        raw_text = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_text, flags=re.DOTALL).strip()

    return json.loads(raw_text)


async def _call_gemini_json(
    prompt: str,
    response_schema: Dict[str, Any],
    image_path: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    """Shared Gemini structured-JSON caller with transient 503/429 retry and fallback model."""
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        return None

    parts: List[Dict[str, Any]] = [{"text": prompt}]
    if image_path:
        image_b64, mime_type = _encode_image_for_gemini(image_path)
        parts.append({
            "inline_data": {
                "mime_type": mime_type,
                "data": image_b64
            }
        })

    request_body = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
            "responseSchema": response_schema
        }
    }

    candidate_models = []
    for m in (settings.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash"):
        if m and m not in candidate_models:
            candidate_models.append(m)

    async with httpx.AsyncClient(timeout=15.0) as client:
        for idx, model_name in enumerate(candidate_models):
            endpoint = GEMINI_ENDPOINT_TEMPLATE.format(model=model_name)
            try:
                resp = await client.post(
                    endpoint,
                    headers={
                        "x-goog-api-key": api_key,
                        "Content-Type": "application/json"
                    },
                    json=request_body
                )
            except (httpx.TimeoutException, httpx.RequestError) as req_err:
                logger.warning(f"Gemini API ({model_name}) transport error: {type(req_err).__name__}: {req_err}")
                if idx < len(candidate_models) - 1:
                    continue
                return None

            if resp.status_code == 200:
                parsed = _extract_json_from_gemini(resp.json())
                if parsed:
                    parsed["_model_used"] = model_name
                    return parsed
                logger.warning(f"Gemini ({model_name}) returned empty or unparseable candidates.")
                return None

            logger.warning(f"Gemini API ({model_name}) returned {resp.status_code}: {resp.text[:300]}")
            if resp.status_code in {404, 429, 500, 502, 503, 504} and idx < len(candidate_models) - 1:
                await asyncio.sleep(0.3)
                continue
            return None

    return None


class InjuryClassifier:
    def __init__(self):
        self.classes = INJURY_CLASSES

    async def analyze_with_gemini(
        self,
        image_path: Optional[str] = None,
        description: str = ""
    ) -> Optional[Dict[str, Any]]:
        """
        Analyzes an injury using Gemini 2.5 Flash with image+description, image-only, or description-only.
        Returns normalized structured dict or None if API key is missing / request fails.
        """
        clean_desc = (description or "").strip()
        if not image_path and not clean_desc:
            return None

        try:
            if image_path and clean_desc:
                input_context = f"Both an image and a patient description were provided.\nPatient description: {clean_desc}"
            elif image_path:
                input_context = "Only an image was provided (no text description). Analyze based on the visual evidence."
            else:
                input_context = (
                    f"Only a text description was provided (no image uploaded).\nPatient description: {clean_desc}\n"
                    "Set isInjuryImage=true, matchesDescription=true, mismatchReason='', and set imageDescription to "
                    "'No image uploaded (text-only assessment)'."
                )

            prompt = (
                "You are a transparent, cautious medical triage & visual-analysis assistant inside MediConnect AI.\n"
                f"{input_context}\n\n"
                "Rules:\n"
                "1. You are NOT restricted to a small fixed list of injury classes. Identify the most accurate "
                "condition/injury (e.g. Abrasion, Bruise, Minor Cut, Deep Laceration, Burn, Insect Bite, "
                "Swelling/Sprain, Possible Fracture, Skin Rash/Dermatitis, Blister, Eye Redness, etc.).\n"
                "2. When an image IS provided, ALWAYS inspect whether it actually shows a human injury/medical photo:\n"
                "   - If the user uploaded an unrelated/random object (for example, a dice, food, laptop, animal, "
                "landscape, or blank image), set isInjuryImage=false, describe exactly what is in the image in "
                "imageDescription, set matchesDescription=false if text was provided and doesn't match, and clearly "
                "explain in mismatchReason and guidance what they uploaded vs. what they wrote (e.g., 'You uploaded "
                "an image of a dice, whereas your description mentions pain'). Still give helpful next steps.\n"
                "   - If the image shows an injury that contradicts the description, set matchesDescription=false and "
                "explain the discrepancy clearly.\n"
                "3. Set severity='high' for deep/gaping wounds, heavy uncontrolled bleeding, severe or large burns, "
                "blistering burns on face/hands/joints, visible bone/joint deformity, or severe allergic/infection signs.\n"
                "4. Provide clear, safe, evidence-based guidance, dos, donts, and warningSigns without diagnosing "
                "definitively or prescribing prescription drugs."
            )

            parsed = await _call_gemini_json(prompt, INJURY_RESPONSE_SCHEMA, image_path=image_path)
            if not parsed:
                return None

            prediction = str(parsed.get("prediction") or "Unclassified Finding").strip()
            is_injury_image = bool(parsed.get("isInjuryImage", True)) if image_path else True
            matches_description = bool(parsed.get("matchesDescription", True)) if (image_path and clean_desc) else True
            image_description = str(parsed.get("imageDescription") or "").strip()
            if not image_path and not image_description:
                image_description = "No image uploaded — text-only assessment."
            mismatch_reason = str(parsed.get("mismatchReason") or "").strip() if image_path else ""

            confidence = float(parsed.get("confidence", 0.5))
            confidence = max(0.0, min(1.0, confidence))

            severity = str(parsed.get("severity", "low")).lower()
            if severity not in {"low", "moderate", "high"}:
                severity = "moderate"

            return {
                "prediction": prediction,
                "isInjuryImage": is_injury_image,
                "imageDescription": image_description,
                "matchesDescription": matches_description,
                "mismatchReason": mismatch_reason,
                "confidence": confidence,
                "severity": severity,
                "guidance": str(parsed.get("guidance") or "").strip(),
                "dos": [str(x).strip() for x in (parsed.get("dos") or []) if str(x).strip()],
                "donts": [str(x).strip() for x in (parsed.get("donts") or []) if str(x).strip()],
                "warningSigns": [str(x).strip() for x in (parsed.get("warningSigns") or []) if str(x).strip()],
                "analyzerSource": str(parsed.get("_model_used") or settings.GEMINI_MODEL),
            }
        except Exception as e:
            logger.warning(f"Gemini injury analysis failed, falling back to local heuristic: {e}")
            return None

    def predict(self, image_path: Optional[str], description: str) -> Tuple[str, float]:
        """
        Offline fallback classifier supporting image+description, image-only, or description-only.
        """
        try:
            desc = (description or "").lower()
            hints = {
                "scrape": "Abrasion", "abrasion": "Abrasion", "fell": "Abrasion", "cycle": "Abrasion", "scraped": "Abrasion",
                "bruise": "Bruise", "discolor": "Bruise", "black": "Bruise", "purple": "Bruise", "hit": "Bruise",
                "cut": "Minor Cut", "bleed": "Minor Cut", "knife": "Minor Cut", "sliced": "Minor Cut", "glass": "Minor Cut",
                "burn": "Burn", "hot": "Burn", "fire": "Burn", "scald": "Burn", "steam": "Burn", "oil": "Burn",
                "swell": "Swelling", "swollen": "Swelling", "twist": "Swelling", "sprain": "Swelling", "bump": "Swelling",
                "rash": "Rash", "itch": "Rash", "allergy": "Rash", "spots": "Rash", "redness": "Rash", "bite": "Rash"
            }

            hint_class = None
            for key, val in hints.items():
                if key in desc:
                    hint_class = val
                    break

            if not image_path:
                if hint_class:
                    return hint_class, 0.78
                return "Other/Uncertain", 0.50

            pil_img = Image.open(image_path).convert("RGB")
            img_np = np.array(pil_img)

            r_mean = np.mean(img_np[:, :, 0])
            g_mean = np.mean(img_np[:, :, 1])
            b_mean = np.mean(img_np[:, :, 2])
            redness = r_mean - (g_mean + b_mean) / 2

            if hint_class:
                predicted_class = hint_class
                confidence = 0.82 + (redness % 10) * 0.01
            elif redness > 30:
                predicted_class = "Rash" if r_mean > 150 else "Burn"
                confidence = 0.76
            elif r_mean < 80 and b_mean > 80:
                predicted_class = "Bruise"
                confidence = 0.72
            elif np.std(img_np) < 20:
                predicted_class = "Other/Uncertain"
                confidence = 0.90
            else:
                predicted_class = "Other/Uncertain"
                confidence = 0.45

            if confidence > 0.95:
                confidence = 0.95

            if confidence < 0.65:
                predicted_class = "Other/Uncertain"
                confidence = 0.50

            return str(predicted_class), float(confidence)

        except Exception as e:
            logger.error(f"Error in injury prediction: {e}")
            return "Other/Uncertain", 0.0

# --- 2. Smart Specialist Recommender (NLP) ---
SPECIALIST_MAP = {
    "General Medicine": ["fever", "cough", "flu", "cold", "headache", "stomach ache", "vomiting", "weakness", "fatigue"],
    "Orthopedics": ["bone", "joint", "fracture", "sprain", "knee pain", "back pain", "shoulder", "walking difficulty", "fall"],
    "Dermatology": ["skin", "rash", "acne", "itching", "burn", "mole", "spots", "eczema", "dry skin"],
    "Cardiology": ["chest pain", "heart", "palpitation", "breathing difficulty", "high blood pressure", "hypertension"],
    "Neurology": ["migraine", "seizure", "numbness", "dizziness", "paralysis", "tremor", "stroke", "memory loss"],
    "ENT": ["ear", "nose", "throat", "sinus", "hearing loss", "tonsils", "voice changes"],
    "Ophthalmology": ["eye", "vision", "blur", "red eye", "cataract", "glaucoma", "blindness"],
    "Pediatrics": ["child", "baby", "infant", "pediatric", "toddler", "growth"],
    "Gynecology": ["pregnancy", "period", "menstrual", "ovary", "uterus", "breast", "gynecological"]
}

SYMPTOM_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "conditionSummary": {
            "type": "STRING",
            "description": "Clear, empathetic explanation of what problem/condition the patient's symptoms likely indicate based on their description."
        },
        "possibleCauses": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "2 to 4 possible underlying causes or conditions (non-diagnostic)."
        },
        "urgency": {
            "type": "STRING",
            "enum": ["low", "moderate", "high"],
            "description": "Estimated triage urgency based on symptom severity and red flags."
        },
        "specialist": {
            "type": "STRING",
            "enum": list(SPECIALIST_MAP.keys()),
            "description": "Closest matching hospital department from the available clinic departments."
        },
        "subSpecialist": {
            "type": "STRING",
            "description": "More specific specialist title if helpful (e.g. 'Gastroenterologist', 'Pulmonologist', 'Orthopedic Trauma Specialist'), or same as specialist."
        },
        "confidence": {
            "type": "NUMBER",
            "description": "Confidence score between 0.0 and 1.0."
        },
        "reason": {
            "type": "STRING",
            "description": "Clear explanation connecting the identified problem to why this specialist/doctor should be consulted."
        },
        "selfCareTips": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "2 to 4 safe, general comfort/precaution steps while awaiting medical consultation."
        },
        "warningSigns": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "2 to 4 red-flag symptoms requiring immediate or emergency care."
        }
    },
    "required": [
        "conditionSummary",
        "possibleCauses",
        "urgency",
        "specialist",
        "subSpecialist",
        "confidence",
        "reason",
        "selfCareTips",
        "warningSigns"
    ]
}


class SymptomClassifier:
    def __init__(self):
        self.specialists = list(SPECIALIST_MAP.keys())

    async def recommend_with_gemini(self, symptoms_text: str) -> Optional[Dict[str, Any]]:
        """
        Uses Gemini 2.5 Flash to first explain what the issue appears to be from the patient's
        description, then recommend the right specialist and safe next steps.
        """
        clean_text = (symptoms_text or "").strip()
        if not clean_text:
            return None

        try:
            prompt = (
                "You are a thoughtful medical triage & specialist recommendation assistant inside MediConnect AI.\n"
                f"Patient description: {clean_text}\n\n"
                "Respond in two logical stages inside the JSON:\n"
                "Stage 1 — Explain the Issue First:\n"
                "  - In conditionSummary, clearly explain what problem or medical issue their description suggests "
                "(in plain, reassuring language — without giving a definitive diagnosis).\n"
                "  - List 2-4 possibleCauses.\n"
                "  - Assess urgency ('low', 'moderate', or 'high' for chest pain, breathing distress, stroke signs, severe bleeding, etc.).\n"
                "  - Provide practical selfCareTips and red-flag warningSigns.\n"
                "Stage 2 — Doctor / Specialist Recommendation:\n"
                f"  - Choose the best matching clinic department for 'specialist' from: {', '.join(self.specialists)}.\n"
                "  - In 'subSpecialist', name the exact ideal specialist if more specific (e.g. Gastroenterologist, Pulmonologist, Psychiatrist, Dentist, Urologist, etc.; otherwise repeat the department).\n"
                "  - In 'reason', explain clearly WHY this doctor/specialist is right for the issue described above.\n"
                "If the text does not describe any health symptom (e.g. random gibberish), say so kindly in conditionSummary, "
                "set specialist='General Medicine', confidence=0.35, urgency='low', and ask for actual symptoms."
            )

            parsed = await _call_gemini_json(prompt, SYMPTOM_RESPONSE_SCHEMA)
            if not parsed:
                return None

            specialist = str(parsed.get("specialist") or "General Medicine").strip()
            if specialist not in self.specialists:
                specialist = "General Medicine"

            confidence = max(0.0, min(1.0, float(parsed.get("confidence", 0.7))))
            urgency = str(parsed.get("urgency", "low")).lower()
            if urgency not in {"low", "moderate", "high"}:
                urgency = "moderate"

            return {
                "conditionSummary": str(parsed.get("conditionSummary") or "").strip(),
                "possibleCauses": [str(x).strip() for x in (parsed.get("possibleCauses") or []) if str(x).strip()],
                "urgency": urgency,
                "specialist": specialist,
                "subSpecialist": str(parsed.get("subSpecialist") or specialist).strip(),
                "confidence": round(confidence, 2),
                "reason": str(parsed.get("reason") or "").strip(),
                "selfCareTips": [str(x).strip() for x in (parsed.get("selfCareTips") or []) if str(x).strip()],
                "warningSigns": [str(x).strip() for x in (parsed.get("warningSigns") or []) if str(x).strip()],
                "symptomsAnalyzed": clean_text,
                "analyzerSource": str(parsed.get("_model_used") or settings.GEMINI_MODEL)
            }
        except Exception as e:
            logger.warning(f"Gemini symptom recommendation failed, falling back to keyword NLP: {e}")
            return None

    def recommend(self, symptoms_text: str) -> Dict[str, Any]:
        """
        Offline fallback classifier mapping symptom keywords to a medical specialty category.
        """
        text = symptoms_text.lower()
        scores = {spec: 0.0 for spec in self.specialists}
        
        # Calculate matching keywords (Simulates TF-IDF matches)
        total_matches = 0
        for spec, keywords in SPECIALIST_MAP.items():
            for kw in keywords:
                # Use regex to find whole words
                matches = len(re.findall(r'\b' + re.escape(kw) + r'\b', text))
                if matches > 0:
                    scores[spec] += matches * 1.5
                    total_matches += matches
                    
        # Add basic context matches (e.g. "my child has a fever" -> General Medicine AND Pediatrics)
        if "child" in text or "baby" in text or "son" in text or "daughter" in text:
            scores["Pediatrics"] += 2.0
            
        if "pregnant" in text or "period" in text or "miscarriage" in text:
            scores["Gynecology"] += 2.0
            
        # Get top specialty
        recommended = "General Medicine"
        confidence = 0.50
        reason = "No specialized keywords found. Consulting a General Medicine physician is the safest starting point for a preliminary evaluation."
        condition_summary = "Your description indicates general symptoms that should be evaluated by a primary care physician."
        
        if total_matches > 0:
            top_spec = max(scores, key=lambda k: scores[k])
            recommended = top_spec
            top_score = scores[top_spec]
            
            # Calculate a confidence score
            confidence = min(0.5 + (top_score / 10), 0.95)
            
            # Dynamic reasoning text
            reasons = {
                "General Medicine": "Your symptoms indicate general viral or gastrointestinal conditions best managed by a primary care physician.",
                "Orthopedics": "Your symptoms mention musculoskeletal, joint, or bone-related discomfort, which is the domain of Orthopedics.",
                "Dermatology": "Your complaints reference external cutaneous features, rashes, or skin markings suited for Dermatology.",
                "Cardiology": "Your symptoms highlight cardiac indicators (chest pain, palpitations), requiring immediate evaluation by a Cardiologist.",
                "Neurology": "Your comments highlight neurological warning signs (dizziness, seizures, persistent migraines) requiring a Specialist in Neurology.",
                "ENT": "Your symptoms reference auditory, nasal, or throat passages best evaluated by an ENT specialist.",
                "Ophthalmology": "Your symptoms involve visual changes or ocular distress requiring an Ophthalmologist.",
                "Pediatrics": "Your symptoms relate to childhood health and development, best evaluated by a Pediatrician.",
                "Gynecology": "Your complaints involve female reproductive or menstrual symptoms, indicating a Gynecologist."
            }
            reason = reasons.get(top_spec, "Based on keywords, this specialist fits the profile.")
            condition_summary = f"Based on the symptoms you described, this appears related to {top_spec.lower()} concerns."
            
        return {
            "conditionSummary": condition_summary,
            "possibleCauses": [],
            "urgency": "high" if recommended == "Cardiology" else "low",
            "specialist": recommended,
            "subSpecialist": recommended,
            "confidence": round(confidence, 2),
            "reason": reason,
            "selfCareTips": ["Stay hydrated and rest while arranging your consultation."],
            "warningSigns": ["Seek urgent medical attention if symptoms rapidly worsen or include severe pain, fever, or breathing difficulty."],
            "symptomsAnalyzed": symptoms_text,
            "analyzerSource": "local-fallback"
        }

# --- 3. Medicine OCR Scanner ---
MEDICINE_DICTIONARY = {
    "paracetamol": {
        "name": "Paracetamol (Acetaminophen)",
        "ingredient": "Acetaminophen",
        "manufacturer": "GSK / Various",
        "purpose": "Relief of mild to moderate pain (headache, muscle ache) and fever reduction.",
        "precautions": "Do not exceed 4000mg per day. Overdose can cause severe liver damage. Avoid alcohol while taking."
    },
    "ibuprofen": {
        "name": "Ibuprofen (Advil / Motrin)",
        "ingredient": "Ibuprofen",
        "manufacturer": "Pfizer / Johnson & Johnson",
        "purpose": "Nonsteroidal anti-inflammatory drug (NSAID) used to reduce fever, pain, and swelling.",
        "precautions": "Take with food to avoid stomach upset. Do not use if you have history of stomach ulcers or kidney issues."
    },
    "amoxicillin": {
        "name": "Amoxicillin",
        "ingredient": "Amoxicillin Trihydrate",
        "manufacturer": "Sandoz / Teva",
        "purpose": "Penicillin antibiotic used to treat bacterial infections (pneumonia, strep throat, UTI).",
        "precautions": "Must complete full course as prescribed to prevent resistance. Do not use if allergic to penicillin."
    },
    "metformin": {
        "name": "Metformin (Glucophage)",
        "ingredient": "Metformin Hydrochloride",
        "manufacturer": "Merck / Bristol-Myers Squibb",
        "purpose": "Oral diabetes medicine that helps control blood sugar levels for type 2 diabetes.",
        "precautions": "Take with meals. Contact doctor if experiencing severe nausea, vomiting, or muscle pain (lactic acidosis risk)."
    },
    "atorvastatin": {
        "name": "Atorvastatin (Lipitor)",
        "ingredient": "Atorvastatin Calcium",
        "manufacturer": "Viatris / Pfizer",
        "purpose": "HMG-CoA reductase inhibitor (Statin) used to lower cholesterol and reduce cardiovascular risk.",
        "precautions": "Avoid grapefruit juice. Immediately report unexplained muscle pain or weakness, particularly if accompanied by fever."
    },
    "naproxen": {
        "name": "Naproxen (Naprosyn / Aleve)",
        "ingredient": "Naproxen Sodium",
        "manufacturer": "Bayer / RPG Life Sciences",
        "purpose": "NSAID pain reliever and anti-inflammatory used for joint pain, arthritis, muscle aches, menstrual cramps, and headaches.",
        "precautions": "Take with food or milk to prevent stomach irritation. Avoid if you have stomach ulcers, severe kidney disease, or NSAID allergy."
    },
    "napra": {
        "name": "Naproxen (Napra / Naprosyn)",
        "ingredient": "Naproxen",
        "manufacturer": "Various",
        "purpose": "NSAID used for relief of pain, inflammation, migraine, and arthritis.",
        "precautions": "Take after meals. Consult a doctor or pharmacist before use if you have gastric ulcers, kidney issues, or are pregnant."
    },
    "cetirizine": {
        "name": "Cetirizine (Zyrtec / Okacet)",
        "ingredient": "Cetirizine Hydrochloride",
        "manufacturer": "Cipla / UCB",
        "purpose": "Antihistamine used to relieve allergy symptoms such as sneezing, runny nose, watery eyes, and itching.",
        "precautions": "May cause mild drowsiness in some people; avoid alcohol or driving if you feel sleepy."
    }
}

MEDICINE_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "isMedicineRelated": {
            "type": "BOOLEAN",
            "description": "True if the image and/or text refers to a medication, tablet, strip, syrup, ointment, or pharmaceutical product; false if it is an unrelated random object/text."
        },
        "imageDescription": {
            "type": "STRING",
            "description": "What is visible in the uploaded image, or 'No image uploaded' if text-only."
        },
        "matchesDescription": {
            "type": "BOOLEAN",
            "description": "True if the image matches the user's description (or if only one input was provided); false if they contradict."
        },
        "mismatchReason": {
            "type": "STRING",
            "description": "Clear explanation if isMedicineRelated is false or image and description do not match; otherwise empty string."
        },
        "medicineName": {
            "type": "STRING",
            "description": "Identified medicine or brand name (or 'Non-Medicine Image' / 'Unknown' if not a medicine)."
        },
        "activeIngredient": {
            "type": "STRING",
            "description": "Active pharmaceutical ingredient(s) and strength if visible."
        },
        "manufacturer": {
            "type": "STRING",
            "description": "Manufacturer name if visible or commonly known, otherwise 'Not specified'."
        },
        "purpose": {
            "type": "STRING",
            "description": "What the medicine is typically used for, or clear explanation if unrelated."
        },
        "precautions": {
            "type": "STRING",
            "description": "Important safety warnings, contraindications, and advice to consult a doctor/pharmacist."
        },
        "extractedText": {
            "type": "STRING",
            "description": "All readable text extracted from the medicine label/packaging, or the analyzed text input."
        }
    },
    "required": [
        "isMedicineRelated",
        "imageDescription",
        "matchesDescription",
        "mismatchReason",
        "medicineName",
        "activeIngredient",
        "manufacturer",
        "purpose",
        "precautions",
        "extractedText"
    ]
}


class MedicineScanner:
    @staticmethod
    async def scan_with_gemini(
        image_path: Optional[str] = None,
        description: str = ""
    ) -> Optional[Dict[str, Any]]:
        """
        Analyzes a medicine label/strip image and/or medicine name/description using Gemini 2.5 Flash.
        """
        clean_desc = (description or "").strip()
        if not image_path and not clean_desc:
            return None

        try:
            if image_path and clean_desc:
                input_context = f"Both a photo and a user note/name were provided.\nUser input: {clean_desc}"
            elif image_path:
                input_context = "Only a photo was provided (no text description). Read the packaging/label carefully."
            else:
                input_context = (
                    f"Only a medicine name or description was provided (no photo uploaded).\nUser input: {clean_desc}\n"
                    "Set imageDescription='No image uploaded (text-only lookup)', matchesDescription=true, mismatchReason=''."
                )

            prompt = (
                "You are a careful pharmaceutical label reader & medicine information assistant inside MediConnect AI.\n"
                f"{input_context}\n\n"
                "Rules:\n"
                "1. Read any visible medicine name, generic/active ingredient, dosage, and manufacturer from the photo "
                "and/or identify the medicine from the user's description.\n"
                "2. If an image IS provided and it is NOT a medicine/pill/bottle/prescription (e.g. a dice, food, animal, "
                "random object), set isMedicineRelated=false, describe what the image actually shows in imageDescription, "
                "explain any mismatch with the user's text in mismatchReason and purpose, and still guide the user.\n"
                "3. If both image and description are provided and contradict each other, set matchesDescription=false and explain.\n"
                "4. Include clear general purpose and key safety precautions, reminding the user to confirm dosage with a "
                "licensed doctor or pharmacist."
            )

            parsed = await _call_gemini_json(prompt, MEDICINE_RESPONSE_SCHEMA, image_path=image_path)
            if not parsed:
                return None

            is_med = bool(parsed.get("isMedicineRelated", True))
            matches_desc = bool(parsed.get("matchesDescription", True)) if (image_path and clean_desc) else True
            image_desc = str(parsed.get("imageDescription") or "").strip()
            if not image_path and not image_desc:
                image_desc = "No image uploaded — text-only medicine lookup."
            mismatch_reason = str(parsed.get("mismatchReason") or "").strip() if image_path else ""

            return {
                "success": True,
                "isMedicineRelated": is_med,
                "imageDescription": image_desc,
                "matchesDescription": matches_desc,
                "mismatchReason": mismatch_reason,
                "medicineName": str(parsed.get("medicineName") or "Unidentified Item").strip(),
                "activeIngredient": str(parsed.get("activeIngredient") or "Not specified").strip(),
                "manufacturer": str(parsed.get("manufacturer") or "Not specified").strip(),
                "purpose": str(parsed.get("purpose") or "").strip(),
                "precautions": str(parsed.get("precautions") or "Consult a doctor or pharmacist before use.").strip(),
                "extractedText": str(parsed.get("extractedText") or clean_desc or image_desc).strip(),
                "analyzerSource": str(parsed.get("_model_used") or settings.GEMINI_MODEL),
            }
        except Exception as e:
            logger.warning(f"Gemini medicine scan failed, falling back to local OCR/dictionary: {e}")
            return None

    @staticmethod
    def scan_image(
        image_path: Optional[str] = None,
        description: str = "",
        original_filename: str = ""
    ) -> Dict[str, Any]:
        """
        Offline fallback OCR + dictionary lookup supporting image, description, or both.
        """
        extracted_text = (description or "").strip()

        if image_path:
            ocr_text = ""
            try:
                import pytesseract  # type: ignore
                ocr_text = pytesseract.image_to_string(Image.open(image_path)).strip()
            except Exception:
                ocr_text = ""

            if ocr_text:
                extracted_text = f"{extracted_text}\n{ocr_text}".strip() if extracted_text else ocr_text
            elif not extracted_text and original_filename:
                extracted_text = original_filename

        clean_text = extracted_text.lower()

        matched_med = None
        for key, details in MEDICINE_DICTIONARY.items():
            if key in clean_text:
                matched_med = details
                break

        if not matched_med:
            for key, details in MEDICINE_DICTIONARY.items():
                if len(key) > 5 and key[:5] in clean_text:
                    matched_med = details
                    break

        if matched_med:
            return {
                "success": True,
                "isMedicineRelated": True,
                "imageDescription": "" if not image_path else "Local OCR image scan",
                "matchesDescription": True,
                "mismatchReason": "",
                "medicineName": matched_med["name"],
                "activeIngredient": matched_med["ingredient"],
                "manufacturer": matched_med["manufacturer"],
                "purpose": matched_med["purpose"],
                "precautions": matched_med["precautions"],
                "extractedText": extracted_text if extracted_text else "Local Dictionary Match",
                "analyzerSource": "local-fallback"
            }

        return {
            "success": False,
            "extractedText": extracted_text if extracted_text else "Unknown label",
            "message": (
                "AI service is temporarily busy and this medicine wasn't in the offline dictionary. Please try again in a few seconds."
                if settings.GEMINI_API_KEY
                else "We couldn't match this medicine offline. Add GEMINI_API_KEY or enter a known medicine name (e.g. Paracetamol, Ibuprofen, Amoxicillin, Metformin, Atorvastatin)."
            )
        }
