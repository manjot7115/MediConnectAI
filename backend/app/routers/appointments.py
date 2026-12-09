from fastapi import APIRouter, Query, HTTPException, Header
from typing import List, Optional
from app.services.database import DatabaseService
from app.schemas.appointments import AppointmentCreate, AppointmentStatusUpdate
from app.utils.response import success_response, error_response
import uuid
from datetime import datetime

router = APIRouter(prefix="/appointments", tags=["appointments"])

@router.post("")
async def create_appointment(req: AppointmentCreate):
    # 1. Double-booking prevention
    # Query for any active (non-cancelled) appointment for the same doctor, date, and timeslot
    existing = DatabaseService.query_documents("appointments", "doctorId", "==", req.doctorId)
    
    # Filter for exact date and slot, and active status
    taken = [
        app for app in existing
        if app.get("date") == req.date 
        and app.get("timeSlot") == req.timeSlot 
        and app.get("status") in ["pending", "confirmed"]
    ]
    
    if taken:
        return error_response(
            "SLOT_DOUBLE_BOOKED", 
            "This time slot is already booked for this doctor. Please choose another date or time slot.", 
            400
        )
    
    # 2. Make sure doctor exists and work out hospital connection
    doctor = DatabaseService.get_document("doctors", req.doctorId)
    if not doctor:
        return error_response("DOCTOR_NOT_FOUND", "The requested doctor profile does not exist.", 404)
        
    app_id = f"app_{str(uuid.uuid4())[:8]}"
    app_data = {
        "appointmentId": app_id,
        "patientId": req.patientId,
        "doctorId": req.doctorId,
        "hospitalId": req.hospitalId,
        "date": req.date,
        "timeSlot": req.timeSlot,
        "status": "pending",
        "reason": req.reason,
        "notes": "",
        "prescriptionUrl": "",
        "createdAt": datetime.utcnow().isoformat() + "Z"
    }
    
    DatabaseService.create_document("appointments", app_id, app_data)
    
    # Retrieve details for output join
    hospital = DatabaseService.get_document("hospitals", req.hospitalId)
    app_data["doctorName"] = doctor.get("name", "Unknown Doctor")
    app_data["hospitalName"] = (
        hospital.get("name")
        if hospital
        else (doctor.get("clinicName") or ("Independent / Online Consultation" if req.hospitalId == "independent" else "Unknown Hospital"))
    )
    
    return success_response(app_data, "Appointment booked successfully. Status: Pending Confirmation.", 201)

@router.get("")
async def get_appointments(
    patient_id: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    hospital_id: Optional[str] = Query(None)
):
    appointments = DatabaseService.list_documents("appointments")
    
    # Filter lists
    if patient_id:
        appointments = [a for a in appointments if a.get("patientId") == patient_id]
    if doctor_id:
        appointments = [a for a in appointments if a.get("doctorId") == doctor_id]
    if hospital_id:
        appointments = [a for a in appointments if a.get("hospitalId") == hospital_id]
        
    # Join doctor/hospital info for display
    doctors_dict = {d["doctorId"]: d for d in DatabaseService.list_documents("doctors")}
    hospitals_dict = {h["hospitalId"]: h for h in DatabaseService.list_documents("hospitals")}
    
    joined_appointments = []
    for app in appointments:
        doc = doctors_dict.get(app.get("doctorId"))
        hosp = hospitals_dict.get(app.get("hospitalId"))
        
        app_copy = dict(app)
        app_copy["doctorName"] = doc.get("name", "Unknown Doctor") if doc else "Unknown Doctor"
        app_copy["doctorSpecialty"] = doc.get("specialization", "") if doc else ""
        app_copy["hospitalName"] = (
            hosp.get("name")
            if hosp
            else ((doc.get("clinicName") if doc else None) or ("Independent / Online Consultation" if app.get("hospitalId") == "independent" else "Unknown Hospital"))
        )
        
        # Check if patient name is available (for doctors/admins)
        pat_id = app.get("patientId")
        patient_user = DatabaseService.get_document("users", str(pat_id)) if pat_id else None
        app_copy["patientName"] = patient_user.get("displayName", "Unknown Patient") if patient_user else "Unknown Patient"
        
        joined_appointments.append(app_copy)
        
    # Sort appointments by date & time slot
    joined_appointments.sort(key=lambda x: (x.get("date", ""), x.get("timeSlot", "")), reverse=True)
    return success_response(joined_appointments)

@router.patch("/{appointment_id}")
async def update_appointment_status(appointment_id: str, updates: AppointmentStatusUpdate):
    exists = DatabaseService.get_document("appointments", appointment_id)
    if not exists:
        return error_response("APPOINTMENT_NOT_FOUND", "Appointment not found.", 404)
        
    # Map models to updates
    update_data = {
        "status": updates.status
    }
    if updates.notes is not None:
        update_data["notes"] = updates.notes
    if updates.prescriptionUrl is not None:
        update_data["prescriptionUrl"] = updates.prescriptionUrl
        
    updated = DatabaseService.update_document("appointments", appointment_id, update_data)
    if not updated:
        return error_response("UPDATE_FAILED", "Failed to update appointment.", 500)
        
    # Return updated item with joins
    doc_id = updated.get("doctorId")
    hosp_id = updated.get("hospitalId")
    pat_id = updated.get("patientId")
    
    doc = DatabaseService.get_document("doctors", str(doc_id)) if doc_id else None
    hosp = DatabaseService.get_document("hospitals", str(hosp_id)) if hosp_id else None
    patient = DatabaseService.get_document("users", str(pat_id)) if pat_id else None
    
    updated_copy = dict(updated)
    updated_copy["doctorName"] = doc.get("name", "Unknown Doctor") if doc else "Unknown Doctor"
    updated_copy["hospitalName"] = (
        hosp.get("name")
        if hosp
        else ((doc.get("clinicName") if doc else None) or ("Independent / Online Consultation" if hosp_id == "independent" else "Unknown Hospital"))
    )
    updated_copy["patientName"] = patient.get("displayName", "Unknown Patient") if patient else "Unknown Patient"
    
    return success_response(updated_copy, "Appointment updated successfully")
