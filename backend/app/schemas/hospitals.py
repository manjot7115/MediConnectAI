from pydantic import BaseModel
from typing import List, Optional

class HospitalBase(BaseModel):
    name: str
    address: str
    latitude: float
    longitude: float
    phone: str
    emergencyAvailable: bool
    visitingHours: str
    departments: List[str]
    facilities: List[str]
    imageUrl: str

class HospitalCreate(HospitalBase):
    pass

class HospitalResponse(HospitalBase):
    hospitalId: str
    rating: float

class ReanchorRequest(BaseModel):
    lat: float
    lng: float
    cityName: Optional[str] = "Current Location"
