import os
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "version" in data
    assert "Welcome to MediConnect AI API" in data["message"]

def test_auth_registration_and_login():
    # 1. Register a test patient user
    reg_payload = {
        "email": "test_patient@mediconnect.com",
        "password": "password123",
        "displayName": "Test Patient",
        "role": "patient",
        "phoneNumber": "+1-555-9999"
    }
    
    # We send registration post
    reg_response = client.post("/api/auth/register", json=reg_payload)
    # Status should be 201 Created (or 400 if user exists from previous test runs, which is acceptable)
    assert reg_response.status_code in [201, 400]
    
    # 2. Login as the test patient
    login_payload = {
        "email": "test_patient@mediconnect.com",
        "password": "password123"
    }
    login_response = client.post("/api/auth/login", json=login_payload)
    assert login_response.status_code == 200
    login_data = login_response.json()
    assert login_data["success"] is True
    assert "token" in login_data["data"]
    assert login_data["data"]["role"] == "patient"

def test_get_hospitals():
    response = client.get("/api/hospitals")
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is True
    assert isinstance(res_data["data"], list)
    # The database seeder runs on startup, so there must be hospitals loaded
    assert len(res_data["data"]) > 0

def test_specialist_recommendation():
    # Send symptom text indicating bone/knee issues
    form_data = {
        "symptoms": "I fell down and my knee joint has sharp throbbing pain when walking"
      }
    response = client.post("/api/symptoms/recommend", data=form_data)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is True
    # The symptom should map to Orthopedics
    assert res_data["data"]["specialty"] == "Orthopedics"
    assert "recommendedDoctors" in res_data["data"]

def test_double_booking_prevention():
    # Attempt booking same doctor, date, and slot twice
    booking_payload = {
        "patientId": "test_patient",
        "doctorId": "demo_doctor",
        "hospitalId": "hosp_1",
        "date": "2026-08-25",
        "timeSlot": "10:00 AM",
        "reason": "Routine orthopedic consult"
    }
    
    # First booking (should pass or fail if already created, but we test blocking behavior)
    res1 = client.post("/api/appointments", json=booking_payload)
    # Second booking (must be blocked)
    res2 = client.post("/api/appointments", json=booking_payload)
    
    # If the first was created successfully, the second must return 400 Bad Request
    if res1.status_code == 201:
        assert res2.status_code == 400
        res2_data = res2.json()
        assert res2_data["success"] is False
        assert res2_data["error"]["code"] == "SLOT_DOUBLE_BOOKED"
