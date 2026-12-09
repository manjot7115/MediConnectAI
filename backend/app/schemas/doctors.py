from pydantic import BaseModel
from typing import List, Dict, Optional

class DoctorAvailability(BaseModel):
    days: List[str]
    slots: List[str]

class DoctorBase(BaseModel):
    hospitalId: str
    name: str
    specialization: str
    qualification: str
    experience: int
    consultationFee: float
    availability: DoctorAvailability
    imageUrl: str

class DoctorCreate(DoctorBase):
    doctorId: str

class DoctorResponse(DoctorBase):
    doctorId: str
    rating: float
