from pydantic import BaseModel, Field
from typing import Optional

class ReviewCreate(BaseModel):
    appointmentId: str
    targetId: str  # doctorId or hospitalId
    targetType: str  # 'doctor' | 'hospital'
    rating: int = Field(..., ge=1, le=5)
    comment: str
