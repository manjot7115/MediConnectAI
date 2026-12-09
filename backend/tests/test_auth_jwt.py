import asyncio
import httpx
from unittest.mock import patch
from app.main import app
from app.services import database as db_mod
from tests.test_mongodb_service import _FakeMongoDB


def _setup_fake_db():
    fake_db = _FakeMongoDB()
    fake_db["hospitals"].replace_one({"_id": "hosp_1"}, {
        "_id": "hosp_1",
        "hospitalId": "hosp_1",
        "name": "City General Hospital",
        "address": "456 Park Ave",
        "latitude": 40.758,
        "longitude": -73.985,
        "phone": "+1-555-0150",
        "emergencyAvailable": True,
        "visitingHours": "09:00 AM - 08:00 PM",
        "departments": ["General Medicine", "Orthopedics"],
        "facilities": ["ICU"],
        "imageUrl": "https://example.com/h.jpg",
        "rating": 4.8,
    }, upsert=True)
    return fake_db


def test_patient_signup_jwt_login_and_me():
    fake_db = _setup_fake_db()

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(db_mod, "_get_mongo_db", return_value=fake_db):
                reg = await client.post("/api/auth/register", json={
                    "email": "priya@mediconnect.com",
                    "password": "StrongPass123",
                    "displayName": "Priya Patient",
                    "role": "patient",
                    "phoneNumber": "+91-9876543210"
                })
                bad_login = await client.post("/api/auth/login", json={
                    "email": "priya@mediconnect.com",
                    "password": "WrongPassword"
                })
                good_login = await client.post("/api/auth/login", json={
                    "email": "priya@mediconnect.com",
                    "password": "StrongPass123"
                })
                token = good_login.json()["data"]["token"]
                me = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
                return reg, bad_login, good_login, me

    reg, bad_login, good_login, me = asyncio.run(run())
    assert reg.status_code == 201
    assert "passwordHash" not in reg.json()["data"]
    assert reg.json()["data"]["token"].count(".") == 2  # valid JWT format

    assert bad_login.status_code == 401
    assert good_login.status_code == 200
    assert good_login.json()["data"]["role"] == "patient"

    assert me.status_code == 200
    assert me.json()["data"]["email"] == "priya@mediconnect.com"
    assert "passwordHash" not in me.json()["data"]


def test_public_admin_signup_is_blocked():
    fake_db = _setup_fake_db()

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(db_mod, "_get_mongo_db", return_value=fake_db):
                return await client.post("/api/auth/register", json={
                    "email": "attacker@mediconnect.com",
                    "password": "Password123",
                    "displayName": "Fake Admin",
                    "role": "admin"
                })

    res = asyncio.run(run())
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "ADMIN_SIGNUP_FORBIDDEN"


def test_doctor_signup_hospital_clinic_and_independent():
    fake_db = _setup_fake_db()

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(db_mod, "_get_mongo_db", return_value=fake_db):
                r_hosp = await client.post("/api/auth/register", json={
                    "email": "doc.hosp@mediconnect.com",
                    "password": "Password123",
                    "displayName": "Dr. Amit Verma",
                    "role": "doctor",
                    "practiceType": "hospital",
                    "hospitalId": "hosp_1",
                    "specialization": "Orthopedics",
                    "qualification": "MS Ortho",
                    "experience": 8,
                    "consultationFee": 150
                })
                r_clinic = await client.post("/api/auth/register", json={
                    "email": "doc.clinic@mediconnect.com",
                    "password": "Password123",
                    "displayName": "Dr. Neha Gupta",
                    "role": "doctor",
                    "practiceType": "clinic",
                    "clinicName": "Gupta Skin & Laser Clinic",
                    "clinicAddress": "Sector 14, Gurugram",
                    "specialization": "Dermatology",
                    "qualification": "MD Dermatology",
                    "experience": 6,
                    "consultationFee": 120
                })
                r_indep = await client.post("/api/auth/register", json={
                    "email": "doc.indep@mediconnect.com",
                    "password": "Password123",
                    "displayName": "Dr. Kabir Rao",
                    "role": "doctor",
                    "practiceType": "independent",
                    "specialization": "General Medicine",
                    "qualification": "MBBS",
                    "experience": 4,
                    "consultationFee": 80
                })
                clinic_doc_id = r_clinic.json()["data"]["userId"]
                clinic_hosp_id = fake_db["doctors"].find_one({"_id": clinic_doc_id})["hospitalId"]
                appt_clinic = await client.post("/api/appointments", json={
                    "patientId": "pat_1",
                    "doctorId": clinic_doc_id,
                    "hospitalId": clinic_hosp_id,
                    "date": "2026-12-20",
                    "timeSlot": "10:00 AM",
                    "reason": "Skin allergy consult"
                })
                indep_doc_id = r_indep.json()["data"]["userId"]
                appt_indep = await client.post("/api/appointments", json={
                    "patientId": "pat_1",
                    "doctorId": indep_doc_id,
                    "hospitalId": "independent",
                    "date": "2026-12-21",
                    "timeSlot": "11:00 AM",
                    "reason": "Online fever consult"
                })
                return r_hosp, r_clinic, r_indep, appt_clinic, appt_indep

    r_hosp, r_clinic, r_indep, appt_clinic, appt_indep = asyncio.run(run())
    assert r_hosp.status_code == 201
    assert r_clinic.status_code == 201
    assert r_indep.status_code == 201

    assert appt_clinic.status_code == 201
    assert appt_clinic.json()["data"]["hospitalName"] == "Gupta Skin & Laser Clinic"

    assert appt_indep.status_code == 201
    assert appt_indep.json()["data"]["hospitalName"] == "Independent / Online Consultation"


def test_patch_hospital_emergency_toggle():
    fake_db = _setup_fake_db()

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(db_mod, "_get_mongo_db", return_value=fake_db):
                return await client.patch("/api/hospitals/hosp_1", json={"emergencyAvailable": False})

    res = asyncio.run(run())
    assert res.status_code == 200
    assert res.json()["data"]["emergencyAvailable"] is False


def test_sync_admin_account_and_password_login():
    from app.routers.auth import sync_admin_account
    fake_db = _setup_fake_db()

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(db_mod, "_get_mongo_db", return_value=fake_db):
                sync_admin_account(email="admin@mediconnect.com", password="Password123", display_name="Bani")
                bad = await client.post("/api/auth/login", json={"email": "admin@mediconnect.com", "password": "wrong"})
                good = await client.post("/api/auth/login", json={"email": "admin@mediconnect.com", "password": "Password123"})
                return bad, good

    bad, good = asyncio.run(run())
    assert bad.status_code == 401
    assert good.status_code == 200
    assert good.json()["data"]["role"] == "admin"
    assert good.json()["data"]["displayName"] == "Bani"
