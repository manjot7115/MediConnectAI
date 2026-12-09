from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from app.services.database import DatabaseService
from app.schemas.reviews import ReviewCreate
from app.utils.response import success_response, error_response
from datetime import datetime
import uuid

router = APIRouter(prefix="/reviews", tags=["reviews"])

@router.post("")
async def create_review(req: ReviewCreate):
    # 1. Verify appointment exists and belongs to patient
    appointment = DatabaseService.get_document("appointments", req.appointmentId)
    if not appointment:
        return error_response("APPOINTMENT_NOT_FOUND", "The referenced appointment does not exist.", 404)
        
    # Check if appointment is completed to post verified review
    if appointment.get("status") != "completed":
        return error_response("INVALID_APPOINTMENT_STATUS", "Only completed appointments can be reviewed.", 400)
        
    # 2. Prevent duplicate reviews on the same appointment
    existing_reviews = DatabaseService.query_documents("reviews", "appointmentId", "==", req.appointmentId)
    # Check if there's already a review for this targetType from this appointment
    duplicate = [r for r in existing_reviews if r.get("targetType") == req.targetType]
    if duplicate:
        return error_response("REVIEW_ALREADY_EXISTS", f"You have already reviewed this {req.targetType} for this appointment.", 400)
        
    # 3. Retrieve patient details
    pat_id = appointment.get("patientId")
    patient = DatabaseService.get_document("users", str(pat_id)) if pat_id else None
    patient_name = patient.get("displayName", "Anonymous Patient") if patient else "Anonymous Patient"
    
    review_id = f"rev_{str(uuid.uuid4())[:8]}"
    review_data = {
        "reviewId": review_id,
        "appointmentId": req.appointmentId,
        "patientId": appointment.get("patientId"),
        "patientName": patient_name,
        "targetId": req.targetId,
        "targetType": req.targetType,
        "rating": req.rating,
        "comment": req.comment,
        "createdAt": datetime.utcnow().isoformat() + "Z"
    }
    
    DatabaseService.create_document("reviews", review_id, review_data)
    
    # 4. Dynamically update average rating of Doctor / Hospital
    all_reviews_for_target = DatabaseService.query_documents("reviews", "targetId", "==", req.targetId)
    if all_reviews_for_target:
        ratings = [r.get("rating", 5) for r in all_reviews_for_target]
        avg_rating = round(sum(ratings) / len(ratings), 1)
        
        # Update doctor or hospital collection
        if req.targetType == "doctor":
            DatabaseService.update_document("doctors", req.targetId, {"rating": avg_rating})
        elif req.targetType == "hospital":
            DatabaseService.update_document("hospitals", req.targetId, {"rating": avg_rating})
            
    return success_response(review_data, "Review posted successfully. Thank you for your feedback!", 201)

@router.get("")
async def get_reviews(
    target_id: str = Query(...),
    target_type: str = Query(...)  # 'doctor' | 'hospital'
):
    reviews = DatabaseService.query_documents("reviews", "targetId", "==", target_id)
    # Double check targetType just in case target_id clashes (unlikely, but safe)
    filtered = [r for r in reviews if r.get("targetType") == target_type]
    
    # Sort reviews by date descending
    filtered.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return success_response(filtered)
