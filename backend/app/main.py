import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import auth, hospitals, doctors, appointments, reviews, records, injury, symptoms, ocr
from app.routers.auth import sync_admin_account
from app.services.database import DatabaseService
from app.utils.seeder import seed_database

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    docs_url="/docs"
)

# CORS configurations for local frontend interaction
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers under prefix '/api'
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(hospitals.router, prefix=settings.API_PREFIX)
app.include_router(doctors.router, prefix=settings.API_PREFIX)
app.include_router(appointments.router, prefix=settings.API_PREFIX)
app.include_router(reviews.router, prefix=settings.API_PREFIX)
app.include_router(records.router, prefix=settings.API_PREFIX)
app.include_router(injury.router, prefix=settings.API_PREFIX)
app.include_router(symptoms.router, prefix=settings.API_PREFIX)
app.include_router(ocr.router, prefix=settings.API_PREFIX)

@app.get("/")
def read_root():
    db_backend = "MongoDB Atlas" if DatabaseService.is_mongodb_active() else "SQLite Fallback"
    return {
        "message": f"Welcome to MediConnect AI API ({db_backend} Powered)",
        "version": settings.VERSION,
        "database": db_backend,
        "docs": "/docs"
    }

@app.on_event("startup")
async def startup_event():
    # 1. Import existing JSON mock data if SQLite collections are empty
    try:
        DatabaseService.seed_from_json_if_empty()
    except Exception as e:
        print(f"DatabaseService.seed_from_json_if_empty failed: {e}")

    # 2. If hospitals still empty, run full seeder
    hospitals = DatabaseService.list_documents("hospitals")
    if not hospitals:
        print("Database is empty. Initiating automatic seeding of mock dataset...")
        try:
            seed_database()
        except Exception as e:
            print(f"Automatic seeding failed: {e}")

    # 3. Sync configured Admin account password hash if ADMIN_PASSWORD is set
    try:
        sync_admin_account()
    except Exception as e:
        print(f"Admin account sync failed: {e}")
