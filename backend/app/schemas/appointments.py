from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class AppointmentCreate(BaseModel):
    patientId: str
    doctorId: str
    hospitalId: str
    date: str  # YYYY-MM-DD
    timeSlot: str  # HH:MM AM/PM
    reason: str

class AppointmentStatusUpdate(BaseModel):
    status: str  # 'pending' | 'confirmed' | 'completed' | 'cancelled'
    notes: Optional[str] = None
    prescriptionUrl: Optional[str] = None

class AppointmentResponse(BaseModel):
    appointmentId: str
    patientId: str
    doctorId: str
    hospitalId: str
    date: str
    timeSlot: str
    status: str
    reason: str
    notes: Optional[str] = None
    prescriptionUrl: Optional[str] = None
    createdAt: str
