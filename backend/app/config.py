import os
from dotenv import load_dotenv

# Load env file from cwd or project root if it exists
_ROOT_ENV = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")
load_dotenv(_ROOT_ENV)
load_dotenv()

class Settings:
    PROJECT_NAME: str = "MediConnect AI API"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    
    # Database Settings
    SQLITE_DB_PATH: str = os.getenv(
        "SQLITE_DB_PATH",
        os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "backend", "data", "mediconnect.db")
    )
    MONGODB_URI: str = os.getenv("MONGODB_URI", "").strip()
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "mediconnect").strip() or "mediconnect"
    
    # ML & Services
    CONFIDENCE_THRESHOLD: float = 0.65
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"

    # Auth / JWT Settings
    JWT_SECRET: str = os.getenv("JWT_SECRET", "mediconnect-dev-jwt-secret-change-in-prod").strip()
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = int(os.getenv("JWT_EXPIRE_HOURS", "72"))
    DEMO_MODE: bool = os.getenv("DEMO_MODE", "true").strip().lower() == "true"

    # Admin Account Settings
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@mediconnect.com").strip().lower()
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "").strip()
    ADMIN_NAME: str = os.getenv("ADMIN_NAME", "Admin Mark").strip() or "Admin Mark"

settings = Settings()
