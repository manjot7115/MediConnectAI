import asyncio
import httpx
from unittest.mock import patch
from app.main import app
from app.services import database as db_mod
from tests.test_mongodb_service import _FakeMongoDB


def test_get_records_for_tagged_doctor_and_patient():
    fake_db = _FakeMongoDB()
    fake_db["users"].replace_one({"_id": "pat_1"}, {"_id": "pat_1", "id": "pat_1", "displayName": "Anushka"}, upsert=True)
    fake_db["doctors"].replace_one({"_id": "doc_1"}, {"_id": "doc_1", "doctorId": "doc_1", "name": "Dr. Sarah"}, upsert=True)
    fake_db["doctors"].replace_one({"_id": "doc_2"}, {"_id": "doc_2", "doctorId": "doc_2", "name": "Dr. Amit"}, upsert=True)

    fake_db["medicalRecords"].replace_one({"_id": "rec_1"}, {
        "_id": "rec_1",
        "recordId": "rec_1",
        "patientId": "pat_1",
        "doctorId": "doc_1",
        "hospitalId": "",
        "title": "CBC Blood Report",
        "category": "Blood Report",
        "date": "2026-12-08",
        "fileUrl": "/api/records/download/rec_1"
    }, upsert=True)
    fake_db["medicalRecords"].replace_one({"_id": "rec_2"}, {
        "_id": "rec_2",
        "recordId": "rec_2",
        "patientId": "pat_1",
        "doctorId": "doc_2",
        "hospitalId": "",
        "title": "Knee X-Ray",
        "category": "X-ray",
        "date": "2026-12-07",
        "fileUrl": "/api/records/download/rec_2"
    }, upsert=True)

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(db_mod, "_get_mongo_db", return_value=fake_db):
                r_doc1 = await client.get("/api/records?doctor_id=doc_1")
                r_doc2 = await client.get("/api/records?doctor_id=doc_2")
                r_pat = await client.get("/api/records?patient_id=pat_1")
                r_none = await client.get("/api/records")
                return r_doc1, r_doc2, r_pat, r_none

    r_doc1, r_doc2, r_pat, r_none = asyncio.run(run())
    assert r_doc1.status_code == 200
    assert len(r_doc1.json()["data"]) == 1
    assert r_doc1.json()["data"][0]["title"] == "CBC Blood Report"
    assert r_doc1.json()["data"][0]["patientName"] == "Anushka"

    assert r_doc2.status_code == 200
    assert len(r_doc2.json()["data"]) == 1
    assert r_doc2.json()["data"][0]["title"] == "Knee X-Ray"

    assert r_pat.status_code == 200
    assert len(r_pat.json()["data"]) == 2

    assert r_none.status_code == 400
