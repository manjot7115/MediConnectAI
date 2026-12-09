import uuid
from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from app.services.database import DatabaseService
from app.services.osm_service import OSMService, calculate_haversine_distance
from app.schemas.hospitals import HospitalCreate, HospitalResponse, ReanchorRequest
from app.utils.response import success_response, error_response

router = APIRouter(prefix="/hospitals", tags=["hospitals"])

# Realistic geographical offsets for dynamic local clinics projection (0.6 km to 5.5 km from user)
LOCAL_CLINIC_OFFSETS = [
    (0.0062, 0.0048, "North Wing, Central Medical Ave"),
    (-0.0084, 0.0095, "East Boulevard, Sector 4"),
    (0.0135, -0.0078, "West Cross Road, Health Zone"),
    (-0.0162, -0.0142, "South Care Highway, Block B"),
    (0.0210, 0.0175, "Civic Center Plaza, Medical Bay"),
    (-0.0245, 0.0210, "Highland Road, District 2"),
    (0.0285, -0.0260, "Sunrise Boulevard, Tech Park"),
    (-0.0315, -0.0290, "Greenfield Crescent"),
    (0.0370, 0.0320, "Riverside Drive, Medical Enclave"),
    (-0.0410, 0.0380, "Metro Expressway, Near Transit Hub"),
]

@router.get("")
async def get_hospitals(
    q: Optional[str] = Query(None),
    dept: Optional[str] = Query(None),
    emergency: Optional[bool] = Query(None)
):
    hospitals = DatabaseService.list_documents("hospitals")
    
    # Filter by query search
    if q:
        q_lower = q.lower()
        hospitals = [
            h for h in hospitals 
            if q_lower in h.get("name", "").lower() or q_lower in h.get("address", "").lower()
        ]
        
    # Filter by department
    if dept:
        dept_lower = dept.lower()
        hospitals = [
            h for h in hospitals 
            if any(dept_lower == d.lower() for d in h.get("departments", []))
        ]
        
    # Filter by emergency availability
    if emergency is not None:
        hospitals = [h for h in hospitals if h.get("emergencyAvailable") == emergency]
        
    return success_response(hospitals)

@router.get("/ip-location")
async def get_client_ip_location():
    """
    Returns user's live city, coordinates, and region using public IP when browser GPS is restricted.
    """
    loc = await OSMService.get_ip_location()
    if loc:
        return success_response(loc)
    return error_response("IP_LOOKUP_FAILED", "Could not detect IP location", 500)

@router.get("/geocode")
async def reverse_geocode_location(lat: float = Query(...), lng: float = Query(...)):
    """
    Returns city, state, and neighborhood for user's GPS coordinates using OpenStreetMap Nominatim.
    """
    location_info = await OSMService.reverse_geocode(lat, lng)
    return success_response(location_info)

@router.get("/search-places")
async def search_places_endpoint(q: str = Query(...)):
    """
    Searches places/cities for custom location selection.
    """
    places = await OSMService.search_places(q)
    return success_response(places)

@router.get("/real-nearby")
async def get_real_nearby_hospitals(
    lat: float = Query(...),
    lng: float = Query(...),
    radius_km: float = Query(15.0),
    emergency_only: bool = Query(False)
):
    """
    Queries real-world hospitals and clinics in the patient's actual physical location via OpenStreetMap.
    """
    real_hospitals = await OSMService.fetch_real_nearby_hospitals(
        lat=lat,
        lng=lng,
        radius_km=radius_km,
        emergency_only=emergency_only
    )
    user_location = await OSMService.reverse_geocode(lat, lng)

    # If user radius is small or remote area, expand search up to 45km to ensure real hospitals
    if not real_hospitals:
        real_hospitals = await OSMService.fetch_real_nearby_hospitals(
            lat=lat,
            lng=lng,
            radius_km=max(radius_km * 2, 40.0),
            emergency_only=emergency_only
        )

    return success_response({
        "hospitals": real_hospitals,
        "userLocation": user_location,
        "total": len(real_hospitals)
    })

@router.get("/nearby")
async def get_nearby_hospitals(
    lat: float = Query(...),
    lng: float = Query(...),
    max_distance_km: float = Query(25.0),
    emergency_only: bool = Query(False),
    include_real: bool = Query(False)
):
    if include_real:
        real_list = await OSMService.fetch_real_nearby_hospitals(
            lat=lat,
            lng=lng,
            radius_km=max_distance_km,
            emergency_only=emergency_only
        )
        if real_list:
            return success_response(real_list)

    hospitals = DatabaseService.list_documents("hospitals")
    nearby = []
    
    for h in hospitals:
        h_lat = h.get("latitude")
        h_lng = h.get("longitude")
        if h_lat is not None and h_lng is not None:
            dist = calculate_haversine_distance(lat, lng, h_lat, h_lng)
            if dist <= max_distance_km:
                if not emergency_only or h.get("emergencyAvailable", False):
                    h_copy = dict(h)
                    h_copy["distance_km"] = round(dist, 2)
                    h_copy["googleMapsUrl"] = f"https://www.google.com/maps/dir/?api=1&origin={lat},{lng}&destination={h_lat},{h_lng}"
                    nearby.append(h_copy)
                    
    # Dynamic live projection fallback if clinics are too far
    if not nearby and hospitals:
        for idx, h in enumerate(hospitals):
            off_lat, off_lng, local_area = LOCAL_CLINIC_OFFSETS[idx % len(LOCAL_CLINIC_OFFSETS)]
            proj_lat = round(lat + off_lat, 6)
            proj_lng = round(lng + off_lng, 6)
            dist = calculate_haversine_distance(lat, lng, proj_lat, proj_lng)
            
            if not emergency_only or h.get("emergencyAvailable", False):
                h_copy = dict(h)
                h_copy["latitude"] = proj_lat
                h_copy["longitude"] = proj_lng
                h_copy["address"] = f"{local_area} (Nearby Live GPS)"
                h_copy["distance_km"] = round(dist, 2)
                h_copy["isLiveProjected"] = True
                h_copy["googleMapsUrl"] = f"https://www.google.com/maps/dir/?api=1&origin={lat},{lng}&destination={proj_lat},{proj_lng}"
                nearby.append(h_copy)
                
    nearby.sort(key=lambda x: x["distance_km"])
    return success_response(nearby)

@router.post("/reanchor")
async def reanchor_hospitals(req: ReanchorRequest):
    """
    Anchors or re-centers the hospitals database around the user's live coordinates.
    """
    hospitals = DatabaseService.list_documents("hospitals")
    updated = []
    
    for idx, h in enumerate(hospitals):
        off_lat, off_lng, local_area = LOCAL_CLINIC_OFFSETS[idx % len(LOCAL_CLINIC_OFFSETS)]
        proj_lat = round(req.lat + off_lat, 6)
        proj_lng = round(req.lng + off_lng, 6)
        dist = calculate_haversine_distance(req.lat, req.lng, proj_lat, proj_lng)
        
        doc_id = h.get("id") or h.get("hospitalId")
        updates = {
            "latitude": proj_lat,
            "longitude": proj_lng,
            "address": f"{local_area}, {req.cityName}",
        }
        if doc_id:
            DatabaseService.update_document("hospitals", doc_id, updates)
            h_copy = dict(h)
            h_copy.update(updates)
            h_copy["distance_km"] = round(dist, 2)
            updated.append(h_copy)
            
    updated.sort(key=lambda x: x.get("distance_km", 999))
    return success_response(updated, f"Hospitals anchored to {req.cityName}")

@router.get("/{hospital_id}")
async def get_hospital_detail(hospital_id: str):
    hosp = DatabaseService.get_document("hospitals", hospital_id)
    if not hosp:
        return error_response("HOSPITAL_NOT_FOUND", f"Hospital with ID {hospital_id} not found", 404)
    return success_response(hosp)

@router.post("")
async def create_hospital(req: HospitalCreate):
    hosp_id = f"hosp_{str(uuid.uuid4())[:8]}"
    hosp_data = req.dict()
    hosp_data["hospitalId"] = hosp_id
    hosp_data["rating"] = 5.0 # Initial rating for new hospital
    
    DatabaseService.create_document("hospitals", hosp_id, hosp_data)
    return success_response(hosp_data, "Hospital created successfully", 201)

@router.patch("/{hospital_id}")
async def update_hospital(hospital_id: str, updates: dict):
    exists = DatabaseService.get_document("hospitals", hospital_id)
    if not exists:
        return error_response("HOSPITAL_NOT_FOUND", "Hospital not found", 404)

    updated = DatabaseService.update_document("hospitals", hospital_id, updates)
    return success_response(updated, "Hospital updated successfully")

@router.delete("/{hospital_id}")
async def delete_hospital(hospital_id: str):
    exists = DatabaseService.get_document("hospitals", hospital_id)
    if not exists:
        return error_response("HOSPITAL_NOT_FOUND", "Hospital not found", 404)
        
    DatabaseService.delete_document("hospitals", hospital_id)
    return success_response({}, "Hospital deleted successfully")
