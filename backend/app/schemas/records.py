from pydantic import BaseModel
from typing import Optional

class MedicalRecordResponse(BaseModel):
    recordId: str
    patientId: str
    title: str
    category: str  # 'Blood Report' | 'Prescription' | 'X-ray' | 'Scan' | 'Consultation' | 'Other'
    date: str  # YYYY-MM-DD
    fileUrl: str
    fileName: str
    doctorId: Optional[str] = None
    hospitalId: Optional[str] = None
    createdAt: str
