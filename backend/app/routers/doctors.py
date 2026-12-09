from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from app.services.database import DatabaseService
from app.schemas.doctors import DoctorCreate, DoctorResponse
from app.utils.response import success_response, error_response
import uuid

router = APIRouter(prefix="/doctors", tags=["doctors"])

@router.get("")
async def get_doctors(
    q: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    hospital_id: Optional[str] = Query(None),
    min_experience: Optional[int] = Query(None)
):
    doctors = DatabaseService.list_documents("doctors")
    
    if q:
        q_lower = q.lower()
        doctors = [d for d in doctors if q_lower in d.get("name", "").lower()]
        
    if specialty:
        spec_lower = specialty.lower()
        doctors = [d for d in doctors if spec_lower == d.get("specialization", "").lower()]
        
    if hospital_id:
        doctors = [d for d in doctors if d.get("hospitalId") == hospital_id]
        
    if min_experience is not None:
        doctors = [d for d in doctors if d.get("experience", 0) >= min_experience]
        
    return success_response(doctors)

@router.get("/{doctor_id}")
async def get_doctor_detail(doctor_id: str):
    doc = DatabaseService.get_document("doctors", doctor_id)
    if not doc:
        return error_response("DOCTOR_NOT_FOUND", f"Doctor with ID {doctor_id} not found", 404)
        
    # Get associated hospital name for convenience (supports private clinics & independent doctors)
    hosp_id = doc.get("hospitalId")
    hospital = DatabaseService.get_document("hospitals", str(hosp_id)) if hosp_id else None
    doc_copy = dict(doc)
    doc_copy["hospitalName"] = (
        hospital.get("name")
        if hospital
        else (doc.get("clinicName") or ("Independent / Online Consultation" if hosp_id == "independent" else "Unknown Hospital"))
    )
    
    return success_response(doc_copy)

@router.post("")
async def create_doctor(req: DoctorCreate):
    # Verify doctor UID doesn't already exist
    existing = DatabaseService.get_document("doctors", req.doctorId)
    if existing:
        return error_response("DOCTOR_EXISTS", f"Doctor profile already exists with ID {req.doctorId}", 400)
        
    doc_data = req.dict()
    doc_data["rating"] = 5.0 # default initial rating
    
    DatabaseService.create_document("doctors", req.doctorId, doc_data)
    
    # Also verify that the doctor user exists, if not create one
    user_exists = DatabaseService.get_document("users", req.doctorId)
    if not user_exists:
        # Create a user record
        user_data = {
            "id": req.doctorId,
            "email": f"{req.name.lower().replace(' ', '').replace('.', '')}@mediconnect.com",
            "displayName": req.name,
            "role": "doctor",
            "createdAt": "2026-08-21T00:00:00Z"
        }
        DatabaseService.create_document("users", req.doctorId, user_data)
        
    return success_response(doc_data, "Doctor profile created successfully", 201)

@router.patch("/{doctor_id}")
async def update_doctor(doctor_id: str, updates: dict):
    exists = DatabaseService.get_document("doctors", doctor_id)
    if not exists:
        return error_response("DOCTOR_NOT_FOUND", "Doctor profile not found", 404)
        
    updated = DatabaseService.update_document("doctors", doctor_id, updates)
    return success_response(updated, "Doctor profile updated successfully")

@router.delete("/{doctor_id}")
async def delete_doctor(doctor_id: str):
    exists = DatabaseService.get_document("doctors", doctor_id)
    if not exists:
        return error_response("DOCTOR_NOT_FOUND", "Doctor profile not found", 404)
        
    DatabaseService.delete_document("doctors", doctor_id)
    return success_response({}, "Doctor profile deleted successfully")
