from fastapi import APIRouter, Header
from typing import Optional
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
import uuid
import jwt
from app.config import settings
from app.schemas.auth import RegisterRequest, LoginRequest
from app.services.database import DatabaseService
from app.utils.response import success_response, error_response

router = APIRouter(prefix="/auth", tags=["auth"])


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"{salt}${digest}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected = stored_hash.split("$", 1)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def _create_access_token(user: dict) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user["id"],
        "role": user["role"],
        "email": user["email"],
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=settings.JWT_EXPIRE_HOURS)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def _decode_access_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except Exception:
        return None


def _public_user(user: dict) -> dict:
    return {k: v for k, v in user.items() if k != "passwordHash"}


def sync_admin_account(email: Optional[str] = None, password: Optional[str] = None, display_name: Optional[str] = None):
    """Ensures the configured admin account exists with a hashed password."""
    target_email = (email or settings.ADMIN_EMAIL or "").strip().lower()
    target_password = (password if password is not None else settings.ADMIN_PASSWORD or "").strip()
    target_name = (display_name or settings.ADMIN_NAME or "Platform Admin").strip()
    if not target_email or not target_password:
        return

    pw_hash = _hash_password(target_password)
    existing = DatabaseService.query_documents("users", "email", "==", target_email)
    if existing:
        admin_doc = existing[0]
        DatabaseService.update_document("users", admin_doc["id"], {
            "displayName": target_name,
            "role": "admin",
            "passwordHash": pw_hash,
        })
    else:
        admin_id = "demo_admin" if target_email == "admin@mediconnect.com" else f"admin_{str(uuid.uuid4())[:8]}"
        DatabaseService.create_document("users", admin_id, {
            "id": admin_id,
            "email": target_email,
            "displayName": target_name,
            "role": "admin",
            "phoneNumber": "+1-555-0300",
            "passwordHash": pw_hash,
            "createdAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        })


@router.post("/register")
async def register(req: RegisterRequest):
    normalized_role = (req.role or "").strip().lower()
    if normalized_role == "admin":
        return error_response(
            "ADMIN_SIGNUP_FORBIDDEN",
            "Hospital/Platform Admin accounts cannot be created via public signup. Please sign in with an existing admin account.",
            403
        )
    if normalized_role not in {"patient", "doctor"}:
        return error_response("INVALID_ROLE", "Role must be 'patient' or 'doctor'.", 400)

    if len(req.password or "") < 6:
        return error_response("WEAK_PASSWORD", "Password must be at least 6 characters long.", 400)

    email_lower = req.email.strip().lower()
    existing = DatabaseService.query_documents("users", "email", "==", email_lower)
    if not existing:
        existing = DatabaseService.query_documents("users", "email", "==", req.email)
    if existing:
        return error_response("USER_EXISTS", "A user with this email already exists", 400)

    user_id = str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    user_data = {
        "id": user_id,
        "email": email_lower,
        "displayName": req.displayName.strip(),
        "role": normalized_role,
        "phoneNumber": req.phoneNumber or "",
        "passwordHash": _hash_password(req.password),
        "createdAt": now_iso,
    }

    # If doctor, validate & create linked doctor profile before saving user
    if normalized_role == "doctor":
        practice_type = (req.practiceType or "hospital").strip().lower()
        if practice_type not in {"hospital", "clinic", "independent"}:
            practice_type = "hospital"

        specialization = (req.specialization or "General Medicine").strip()
        qualification = (req.qualification or "MBBS").strip()
        experience = max(0, int(req.experience or 1))
        fee = max(0.0, float(req.consultationFee or 100.0))

        if practice_type == "hospital":
            hosp_id = (req.hospitalId or "").strip()
            hospital = DatabaseService.get_document("hospitals", hosp_id) if hosp_id else None
            if not hospital:
                return error_response(
                    "HOSPITAL_NOT_FOUND",
                    "Please select a valid partner hospital, or choose Own Clinic / Independent Practice.",
                    400
                )
            clinic_name = hospital.get("name", "")
            clinic_address = hospital.get("address", "")
        elif practice_type == "clinic":
            c_name = (req.clinicName or "").strip()
            c_addr = (req.clinicAddress or "").strip()
            if not c_name:
                return error_response("CLINIC_NAME_REQUIRED", "Please enter your private clinic name.", 400)
            hosp_id = f"clinic_{user_id[:8]}"
            clinic_name = c_name
            clinic_address = c_addr or "Private Clinic"
        else:
            hosp_id = "independent"
            clinic_name = "Independent / Online Consultation"
            clinic_address = (req.clinicAddress or "Online / Telehealth").strip()

        doctor_data = {
            "doctorId": user_id,
            "hospitalId": hosp_id,
            "practiceType": practice_type,
            "clinicName": clinic_name,
            "clinicAddress": clinic_address,
            "name": req.displayName.strip(),
            "specialization": specialization,
            "qualification": qualification,
            "experience": experience,
            "consultationFee": fee,
            "rating": 5.0,
            "availability": {
                "days": ["Monday", "Wednesday", "Friday", "Saturday"],
                "slots": ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "04:00 PM"],
            },
            "imageUrl": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300",
        }
        DatabaseService.create_document("doctors", user_id, doctor_data)
    else:
        patient_data = {
            "patientId": user_id,
            "dob": "",
            "gender": "",
            "bloodGroup": "",
            "address": "",
            "emergencyContact": {
                "name": "",
                "phone": "",
                "relation": ""
            }
        }
        DatabaseService.create_document("patients", user_id, patient_data)

    DatabaseService.create_document("users", user_id, user_data)
    token = _create_access_token(user_data)

    return success_response({
        **_public_user(user_data),
        "token": token,
        "userId": user_id,
    }, "Registration successful", 201)


@router.post("/login")
async def login(req: LoginRequest):
    email_lower = req.email.strip().lower()
    users = DatabaseService.query_documents("users", "email", "==", email_lower)
    if not users and email_lower != req.email:
        users = DatabaseService.query_documents("users", "email", "==", req.email)
    if not users:
        return error_response("INVALID_CREDENTIALS", "Incorrect email or password", 401)

    user = users[0]
    if user.get("passwordHash"):
        if not _verify_password(req.password, user["passwordHash"]):
            return error_response("INVALID_CREDENTIALS", "Incorrect email or password", 401)
    elif not settings.DEMO_MODE:
        return error_response("INVALID_CREDENTIALS", "Incorrect email or password", 401)

    token = _create_access_token(user)

    return success_response({
        "token": token,
        "userId": user["id"],
        "email": user["email"],
        "role": user["role"],
        "displayName": user["displayName"]
    }, "Login successful")


@router.get("/me")
async def get_me(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        return error_response("UNAUTHORIZED", "Missing or invalid token", 401)

    token = authorization.split(" ", 1)[1].strip()

    # Verify signed JWT first
    payload = _decode_access_token(token)
    if payload and payload.get("sub"):
        user = DatabaseService.get_document("users", str(payload["sub"]))
        if user:
            return success_response(_public_user(user))

    # Backward-compatible demo token support when DEMO_MODE is active
    if settings.DEMO_MODE and token.startswith("demo-token-for-"):
        parts = token.split("-")
        if len(parts) >= 5:
            user_id = "-".join(parts[4:])
            user = DatabaseService.get_document("users", user_id)
            if user:
                return success_response(_public_user(user))

    return error_response("UNAUTHORIZED", "Invalid or expired token", 401)
