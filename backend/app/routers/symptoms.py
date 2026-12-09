from fastapi import APIRouter, Query, Form
from typing import Optional
from app.services.ml_models import SymptomClassifier
from app.services.database import DatabaseService
from app.utils.response import success_response, error_response

router = APIRouter(prefix="/symptoms", tags=["symptoms"])

# Initialize NLP classifier
symptom_classifier = SymptomClassifier()

@router.post("/recommend")
async def recommend_specialist(symptoms: str = Form(...)):
    if not symptoms.strip():
        return error_response("EMPTY_INPUT", "Symptoms description cannot be empty", 400)
        
    # Primary: Gemini 2.5 Flash clinical summary + specialist triage; Fallback: local keyword NLP
    rec = await symptom_classifier.recommend_with_gemini(symptoms)
    if not rec:
        rec = symptom_classifier.recommend(symptoms)
    specialty = rec["specialist"]
    
    # --- Unified Care Flow Integration ---
    # Query doctors in this specialization
    all_doctors = DatabaseService.list_documents("doctors")
    matching_doctors = [
        d for d in all_doctors
        if d.get("specialization", "").lower() == specialty.lower()
    ]
    
    # Query hospitals having this department
    all_hospitals = DatabaseService.list_documents("hospitals")
    matching_hospitals = [
        h for h in all_hospitals
        if any(specialty.lower() == dept.lower() for dept in h.get("departments", []))
    ]
    
    # Attach names/info to matching doctor structures for UI convenience
    for doc in matching_doctors:
        hosp = next((h for h in all_hospitals if h.get("hospitalId") == doc.get("hospitalId")), None)
        doc["hospitalName"] = hosp.get("name", "Unknown Hospital") if hosp else "Unknown Hospital"
        
    result = {
        "conditionSummary": rec.get("conditionSummary", ""),
        "possibleCauses": rec.get("possibleCauses", []),
        "urgency": rec.get("urgency", "low"),
        "specialty": specialty,
        "subSpecialist": rec.get("subSpecialist", specialty),
        "confidence": rec["confidence"],
        "reason": rec["reason"],
        "selfCareTips": rec.get("selfCareTips", []),
        "warningSigns": rec.get("warningSigns", []),
        "analyzerSource": rec.get("analyzerSource", "local-fallback"),
        "symptomsAnalyzed": rec["symptomsAnalyzed"],
        "recommendedDoctors": matching_doctors[:5], # Limit to 5 for clean UI
        "recommendedHospitals": matching_hospitals[:5]
    }
    
    return success_response(result, "Specialist recommended successfully")
