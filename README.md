# MediConnect AI — AI-Powered Hospital Management & Healthcare Assistance System

MediConnect AI is a premium, full-stack healthcare platform. It merges clinical discovery, appointment workflows, lab report management, and intelligent decision-support triage into a unified care journey.

---

## 1. Product Vision & Unified Workflow

The primary patient care journey is seamlessly connected:

```
Patient Login (Demo Accounts) 
      ↓
What do you need help with?
      ↓
AI Injury Analyzer (CV) / Specialist Recommender (NLP)
      ↓
Suggested Clinic Department & Doctors list
      ↓
Interactive Mapping (Haversine Nearness Calculations)
      ↓
Clinic Availability Calendar Slot Booking (Double-booking blocked)
      ↓
Patient/Doctor Dashboards updates (Clinical Notes, Verified reviews)
```

---

## 2. Core Features

### 💻 Dashboards & Access Controls
* **Patient Console**: Track upcoming appointments, download lab files, consult AI triage panels, and post verified clinician reviews.
* **Doctor Console**: Toggle daily schedules, check appointment logs, and save patient consultation prescription reports.
* **Hospital Admin Control**: Manage doctor profiles, toggle hospital emergency capacities, and view analytics charts (Recharts).

### 🗺️ Hospital Discovery & Interactive Maps
* **Filter Panel**: Query clinics by department, rating stars, or emergency slots.
* **Haversine Geolocation**: Sorts hospitals dynamically by distance relative to user coordinates.
* **SVG Route Mapping**: Click a clinic to trace an L-shaped path on a Manhattan grid coordinate overlay with turn-by-turn routing steps.
* **Clinic Comparison**: Select up to 3 hospitals to compare side-by-side (Distance, Emergency, Rating, Amenity logs).

### 🧠 Intelligent Assistants (AI/ML)
* **AI Injury Analyzer (Computer Vision)**: Process injury images (abrasions, burns, bruises) using visual color profiling (redness and variance parameters) combined with NLP description hints, outputting first-aid guidance.
* **Specialist Recommender (NLP)**: Maps symptoms string descriptors to standard clinical categories (General Medicine, Orthopedics, Dermatology, Gynecology) using TF-IDF matching rules.
* **Medicine Scanner (OCR)**: Upload medicine label pictures to parse names and precautions using text matching fallbacks.

---

## 3. Technology Stack

* **Frontend**: React (Vite, JSX), Tailwind CSS v3, Redux Toolkit, Framer Motion, Recharts, Axios.
* **Backend**: FastAPI, Uvicorn, Pydantic, Scikit-learn, OpenCV-headless, Pillow, PyTest.
* **Database & Storage**: SQLite (`mediconnect.db`) with WAL high-concurrency mode and JSON data seeding.

---

## 4. Installation & Local Setup

### Prerequisite Environment
* Node.js v18+
* Python 3.10+

### Step 1: Clone and Configure Environment
Copy the configuration template from the root folder:
```bash
cp .env.example .env
```
*(By default, `DEMO_MODE=true` is enabled, running the application with seeded offline database files under `backend/data/` so no external keys are required to test).*

### Step 2: Backend Setup
1. Navigate to the backend directory and activate your virtual environment:
   ```bash
   cd backend
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On Unix/macOS:
   source venv/bin/activate
   ```
2. Install packages:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the dev server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
*(The server will boot on `http://localhost:8000`. On startup, it automatically seeds 10 hospitals and 30+ doctors if empty).*

### Step 3: Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   npm install
   ```
2. Run the Vite development server:
   ```bash
   npm run dev
   ```
*(Open `http://localhost:5173` to view the interface).*

---

## 5. API Documentation (REST endpoints)

All endpoints return a standardized JSON structure. Below are the primary endpoints implemented:

* **Authentication**:
  * `POST /api/auth/register` — Create user (patient, doctor, admin).
  * `POST /api/auth/login` — Sign in and receive Bearer Token.
  * `GET /api/auth/me` — Fetch currently logged in profile.
* **Hospitals & Doctors**:
  * `GET /api/hospitals` — Search and filter clinics catalog.
  * `GET /api/hospitals/nearby` — Sort clinics based on user latitude/longitude.
  * `GET /api/doctors` — Search and filter clinician roster.
* **Appointments & Reviews**:
  * `POST /api/appointments` — Request visit. Triggers double-booking checks.
  * `GET /api/appointments` — Role-based lists of appointment logs.
  * `PATCH /api/appointments/{id}` — Update slot status (confirm, complete consultation).
  * `POST /api/reviews` — Post verified hospital/doctor reviews and update ratings.
* **AI & OCR Services**:
  * `POST /api/injury/analyze` — Run visual feature classification.
  * `POST /api/symptoms/recommend` — NLP classifier suggestion.
  * `POST /api/ocr/medicine` — Medicine bottle label reader.

---

## 6. Testing

### Run Backend Integration Tests
Navigate to the `backend` folder and run `pytest` to verify auth routers, appointments locking, and NLP outputs:
```bash
cd backend
pytest -v
```

---

## 7. Sandbox Demo Credentials

Use these pre-configured credentials to bypass authentication and access dashboard views instantly:
* **Patient Profile**: `patient@mediconnect.com` (Name: Jane Doe)
* **Doctor Profile**: `doctor@mediconnect.com` (Name: Dr. Sarah Jenkins)
* **Hospital Admin**: `admin@mediconnect.com` (Name: Admin Mark)
*(You can also use the one-click demo login buttons directly on the login page).*
