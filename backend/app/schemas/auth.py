from pydantic import BaseModel, EmailStr
from typing import Optional

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    displayName: str
    role: str  # 'patient' | 'doctor' (admin cannot self-register publicly)
    phoneNumber: Optional[str] = None
    # Doctor-specific registration fields
    practiceType: Optional[str] = "hospital"  # 'hospital' | 'clinic' | 'independent'
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    experience: Optional[int] = 1
    consultationFee: Optional[float] = 100.0
    hospitalId: Optional[str] = None
    clinicName: Optional[str] = None
    clinicAddress: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    token: str
    userId: str
    role: str
    displayName: str

class UserProfileResponse(BaseModel):
    id: str
    email: str
    displayName: str
    role: str
    phoneNumber: Optional[str] = None
