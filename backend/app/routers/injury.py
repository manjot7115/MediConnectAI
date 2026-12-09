import os
import shutil
import uuid
from typing import Optional
from fastapi import APIRouter, File, UploadFile, Form
from app.services.ml_models import InjuryClassifier
from app.utils.response import success_response, error_response
from app.config import settings

router = APIRouter(prefix="/injury", tags=["injury"])

# Initialize classifier
classifier = InjuryClassifier()

# Temporary upload folder for analysis
TEMP_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "temp")
os.makedirs(TEMP_DIR, exist_ok=True)

# First aid database
FIRST_AID_GUIDELINE = {
    "Abrasion": {
        "guidance": "A superficial scrape on the skin surface. Typically minor but needs cleaning to avoid infection.",
        "dos": [
            "Wash your hands with soap before touching the wound.",
            "Clean the scrape gently with mild soap and lukewarm water.",
            "Apply a thin layer of petroleum jelly or antibiotic ointment.",
            "Cover with a sterile adhesive bandage to keep dirt out."
        ],
        "donts": [
            "Do not scrub the wound aggressively, as this causes tissue damage.",
            "Do not pick at scabs that form during healing.",
            "Do not use strong chemical solutions like alcohol or hydrogen peroxide directly on raw cuts."
        ],
        "warning_signs": [
            "Spreading redness around the wound.",
            "Yellow pus drainage or foul odor.",
            "Fever, chills, or increasing warmth and throbbing pain."
        ]
    },
    "Bruise": {
        "guidance": "Discoloration caused by broken blood vessels under the skin, usually due to impact.",
        "dos": [
            "Apply a cold compress or ice pack wrapped in a cloth for 10-15 minutes.",
            "Elevate the bruised limb above heart level if possible to reduce blood pooling.",
            "Rest the affected area."
        ],
        "donts": [
            "Do not apply ice directly to the skin; always wrap it in a towel.",
            "Do not try to drain the bruise with a needle.",
            "Do not massage or rub the bruised area vigorously."
        ],
        "warning_signs": [
            "Severe pain or rapid swelling that could indicate a fracture.",
            "Numbness, tingling, or loss of pulse below the bruised area.",
            "Bruise appears without any known injury or impact."
        ]
    },
    "Minor Cut": {
        "guidance": "A clean break in the skin, usually from a sharp object. Minor cuts should stop bleeding quickly.",
        "dos": [
            "Apply gentle, direct pressure with a clean cloth to stop bleeding.",
            "Rinse the cut under cool, running water to clear debris.",
            "Apply an antibiotic ointment once dry.",
            "Bandage securely."
        ],
        "donts": [
            "Do not blow on the cut, as this introduces mouth bacteria.",
            "Do not pull out objects deeply embedded in the cut; seek emergency care instead."
        ],
        "warning_signs": [
            "Bleeding does not stop after 10 minutes of direct pressure.",
            "The cut is deep, gaping, or exposes fat/muscle (needs stitches).",
            "The object that cut you was rusty or dirty, and your tetanus shot is out of date."
        ]
    },
    "Burn": {
        "guidance": "Skin damage from heat. Minor (1st degree) burns involve redness only. Serious burns require medical care.",
        "dos": [
            "Cool the burn immediately under cool running tap water for 10-20 minutes.",
            "Remove rings or constricting items before swelling starts.",
            "Apply pure aloe vera gel once cool.",
            "Cover loosely with a clean plastic wrap or non-stick bandage."
        ],
        "donts": [
            "Do not apply butter, oil, toothpaste, or ice to the burn.",
            "Do not pop any blisters that form.",
            "Do not peel off skin or clothing stuck to the burn."
        ],
        "warning_signs": [
            "Blistering is widespread, or the burn is larger than the palm of your hand.",
            "The skin appears white, charred, black, or dry (3rd-degree burn).",
            "Burn is on the face, hands, feet, groin, or a major joint."
        ]
    },
    "Swelling": {
        "guidance": "Fluid accumulation or tissue reaction to injury or sprain.",
        "dos": [
            "Follow R.I.C.E. protocol: Rest the area, Ice it, Compress with elastic wrap, Elevate it.",
            "Rest the joint and avoid putting weight on it."
        ],
        "donts": [
            "Do not apply heat to a fresh injury (use ice instead).",
            "Do not wrap compression bandages so tightly that they cut off circulation."
        ],
        "warning_signs": [
            "Inability to bear any weight or move the joint.",
            "The joint looks visibly deformed or crooked.",
            "Severe, sharp pain or rapid, extreme swelling."
        ]
    },
    "Rash": {
        "guidance": "Area of irritated, red, itchy, or swollen skin.",
        "dos": [
            "Keep the area clean, dry, and exposed to air if possible.",
            "Use calamine lotion or cool damp compresses to soothe itching.",
            "Wear loose, soft cotton clothing."
        ],
        "donts": [
            "Do not scratch or rub the rash.",
            "Do not use harsh soaps, perfumed cosmetics, or new detergents."
        ],
        "warning_signs": [
            "Rash spreads rapidly or is accompanied by fever or breathing trouble.",
            "Rash starts to blister or forms open, painful sores.",
            "Rash is accompanied by swelling of the face, lips, or tongue."
        ]
    },
    "Other/Uncertain": {
        "guidance": "The AI classifier is uncertain or the visual patterns do not match standard minor injury classes.",
        "dos": [
            "Keep the affected area clean.",
            "Consult a medical professional for an accurate diagnosis."
        ],
        "donts": [
            "Do not apply unverified home remedies.",
            "Do not assume the injury is minor if you are experiencing pain or loss of function."
        ],
        "warning_signs": [
            "Severe pain, bleeding, numbness, or signs of infection."
        ]
    }
}

@router.post("/analyze")
async def analyze_injury(
    description: Optional[str] = Form(""),
    file: Optional[UploadFile] = File(None)
):
    clean_description = (description or "").strip()
    has_file = file is not None and bool(file.filename)

    if not has_file and not clean_description:
        return error_response(
            "MISSING_INPUT",
            "Please provide an injury photo, a description, or both.",
            400
        )

    temp_path: Optional[str] = None
    if has_file and file is not None:
        temp_id = str(uuid.uuid4())[:8]
        filename = file.filename or "file"
        file_ext = os.path.splitext(filename)[1]
        temp_filename = f"{temp_id}{file_ext}"
        temp_path = os.path.join(TEMP_DIR, temp_filename)

    try:
        if temp_path and file is not None:
            with open(temp_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)

        # Run Gemini 2.5 Flash primary analysis, with local heuristic fallback
        gemini_result = await classifier.analyze_with_gemini(temp_path, clean_description)

        if gemini_result:
            predicted_class = gemini_result["prediction"]
            conf_val = float(gemini_result["confidence"])
            guideline = FIRST_AID_GUIDELINE.get(predicted_class, FIRST_AID_GUIDELINE["Other/Uncertain"])
            guidance = gemini_result.get("guidance") or str(guideline["guidance"])
            dos = gemini_result.get("dos") or list(guideline["dos"])
            donts = gemini_result.get("donts") or list(guideline["donts"])
            warning_signs = gemini_result.get("warningSigns") or list(guideline["warning_signs"])
            severity = gemini_result.get("severity", "low")
            analyzer_source = gemini_result.get("analyzerSource", settings.GEMINI_MODEL)
            is_injury_image = bool(gemini_result.get("isInjuryImage", True))
            image_description = str(gemini_result.get("imageDescription") or "")
            matches_description = bool(gemini_result.get("matchesDescription", True))
            mismatch_reason = str(gemini_result.get("mismatchReason") or "")
        else:
            predicted_class, confidence = classifier.predict(temp_path, clean_description)
            conf_val = float(confidence)
            guideline = FIRST_AID_GUIDELINE.get(predicted_class, FIRST_AID_GUIDELINE["Other/Uncertain"])
            guidance = str(guideline["guidance"])
            dos = list(guideline["dos"])
            donts = list(guideline["donts"])
            warning_signs = list(guideline["warning_signs"])
            severity = "moderate" if predicted_class in {"Burn", "Swelling"} else "low"
            analyzer_source = "local-fallback"
            is_injury_image = predicted_class != "Other/Uncertain"
            image_description = "" if temp_path else "No image uploaded — text-only assessment."
            matches_description = True
            mismatch_reason = ""

        # Clean up temp file
        if temp_path:
            try:
                os.remove(temp_path)
            except Exception:
                pass

        # Format response
        is_uncertain = bool(
            not is_injury_image
            or not matches_description
            or predicted_class == "Other/Uncertain"
            or conf_val < float(settings.CONFIDENCE_THRESHOLD)
        )

        result = {
            "prediction": str(predicted_class),
            "confidence": round(conf_val * 100, 1),
            "severity": severity,
            "analyzerSource": analyzer_source,
            "isInjuryImage": is_injury_image,
            "imageDescription": image_description,
            "matchesDescription": matches_description,
            "mismatchReason": mismatch_reason,
            "guidance": guidance,
            "dos": dos,
            "donts": donts,
            "warningSigns": warning_signs,
            "uncertain": is_uncertain
        }

        return success_response(result, "Injury analyzed successfully")

    except Exception as e:
        # Clean up in case of crash
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass
        return error_response("ANALYSIS_FAILED", f"AI Analysis failed: {str(e)}", 500)
