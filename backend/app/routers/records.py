import os
import shutil
import uuid
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, Form, Query, HTTPException
from fastapi.responses import FileResponse
from typing import Optional
from app.services.database import DatabaseService
from app.utils.response import success_response, error_response

router = APIRouter(prefix="/records", tags=["records"])

# Local upload directory setup
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("")
async def upload_record(
    patientId: str = Form(...),
    title: str = Form(...),
    category: str = Form(...),  # 'Blood Report' | 'Prescription' | 'X-ray' | 'Scan' | 'Consultation' | 'Other'
    date: str = Form(...),      # YYYY-MM-DD
    doctorId: Optional[str] = Form(None),
    hospitalId: Optional[str] = Form(None),
    file: UploadFile = File(...)
):
    record_id = f"rec_{str(uuid.uuid4())[:8]}"
    
    filename = file.filename or "file"
    file_ext = os.path.splitext(filename)[1]
    safe_filename = f"{record_id}{file_ext}"
    dest_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    try:
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        return error_response("FILE_SAVE_FAILED", f"Failed to save file: {str(e)}", 500)
        
    file_url = f"/api/records/download/{record_id}"
    
    record_data = {
        "recordId": record_id,
        "patientId": patientId,
        "title": title,
        "category": category,
        "date": date,
        "fileUrl": file_url,
        "fileName": file.filename,
        "doctorId": doctorId or "",
        "hospitalId": hospitalId or "",
        "createdAt": datetime.utcnow().isoformat() + "Z"
    }
    
    DatabaseService.create_document("medicalRecords", record_id, record_data)
    return success_response(record_data, "Medical record uploaded successfully", 201)

@router.get("")
async def get_records(
    patient_id: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None)
):
    if not patient_id and not doctor_id:
        return error_response("MISSING_FILTER", "Provide patient_id or doctor_id.", 400)

    if patient_id:
        records = DatabaseService.query_documents("medicalRecords", "patientId", "==", patient_id)
        if doctor_id:
            records = [r for r in records if r.get("doctorId") == doctor_id]
    else:
        records = DatabaseService.query_documents("medicalRecords", "doctorId", "==", doctor_id)

    # Join patient/doctor/hospital info for display
    users_dict = {u["id"]: u for u in DatabaseService.list_documents("users") if u.get("id")}
    doctors_dict = {d["doctorId"]: d for d in DatabaseService.list_documents("doctors")}
    hospitals_dict = {h["hospitalId"]: h for h in DatabaseService.list_documents("hospitals")}

    joined_records = []
    for r in records:
        pat = users_dict.get(r.get("patientId"))
        doc = doctors_dict.get(r.get("doctorId"))
        hosp = hospitals_dict.get(r.get("hospitalId"))

        r_copy = dict(r)
        r_copy["patientName"] = pat.get("displayName", "Patient") if pat else "Patient"
        r_copy["doctorName"] = doc.get("name", "") if doc else ""
        r_copy["hospitalName"] = hosp.get("name", "") if hosp else ""
        joined_records.append(r_copy)

    # Sort by date descending
    joined_records.sort(key=lambda x: x.get("date", ""), reverse=True)
    return success_response(joined_records)

@router.delete("/{record_id}")
async def delete_record(record_id: str):
    record = DatabaseService.get_document("medicalRecords", record_id)
    if not record:
        return error_response("RECORD_NOT_FOUND", "Medical record not found", 404)
        
    # Delete from database
    DatabaseService.delete_document("medicalRecords", record_id)
    
    # Try deleting local file
    file_url = record.get("fileUrl", "")
    if file_url.startswith("/api/records/download/"):
        for fname in os.listdir(UPLOAD_DIR):
            if fname.startswith(record_id):
                try:
                    os.remove(os.path.join(UPLOAD_DIR, fname))
                except Exception:
                    pass
                    
    return success_response({}, "Medical record deleted successfully")

@router.get("/download/{record_id}")
async def download_record_file(record_id: str):
    target_file = None
    for fname in os.listdir(UPLOAD_DIR):
        if fname.startswith(record_id):
            target_file = fname
            break
            
    if not target_file:
        raise HTTPException(status_code=404, detail="File not found")
        
    file_path = os.path.join(UPLOAD_DIR, target_file)
    
    # Get original filename from DB
    record = DatabaseService.get_document("medicalRecords", record_id)
    orig_name = record.get("fileName", "document") if record else "document"
    
    return FileResponse(
        path=file_path,
        filename=orig_name,
        media_type="application/octet-stream"
    )
