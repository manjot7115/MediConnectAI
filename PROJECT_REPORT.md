# MediConnect AI — Comprehensive Project Report

> **Project Title:** MediConnect AI — AI-Powered Healthcare Assistance, Triage & Hospital Management Platform  
> **Architecture:** Full-Stack Web Application (React + Vite + FastAPI + MongoDB Atlas + Google Gemini AI + OpenStreetMap)  
> **Database:** MongoDB Atlas (Cloud NoSQL) with Automatic SQLite WAL Offline Fallback  
> **Verification Status:** 22/22 Backend Pytest Tests Passing | Frontend Vite Production Build Passing

---

## 1. Project Title & Executive Summary

**MediConnect AI** is a full-stack digital healthcare assistance, triage, and hospital management platform designed to unify patient care into a single intelligent workflow. It connects **Patients**, **Doctors**, and **Platform Administrators** across clinical discovery, AI-powered preliminary health triage, medicine label scanning, digital medical record storage, conflict-free appointment booking, and live GPS emergency response.

Instead of forcing patients to juggle separate apps for symptom checking, finding nearby hospitals, verifying doctor availability, and storing lab reports, MediConnect AI brings every step together under one responsive, role-aware web platform.

---

## 2. What is the Project? (Detailed Description)

MediConnect AI combines three major pillars into one cohesive healthcare web application:

1. **Multimodal AI Health Assistants (Powered by Google Gemini 2.5 Flash):**
   - **AI Injury Analyzer:** Evaluates injury images, text descriptions, or both together — without limiting predictions to fixed categories — and detects non-injury or mismatched inputs transparently before providing first-aid Do's, Don'ts, severity levels, and warning signs.
   - **Smart Specialist Recommender:** Performs two-stage AI triage from natural-language symptoms: first explaining what the description suggests (*condition summary, possible causes, urgency, safe next steps, warning signs*), and then recommending the right specialist/department along with directly bookable doctors and affiliated hospitals.
   - **Medicine Label Scanner:** Reads uploaded medicine strip/bottle photos, medicine names/descriptions, or both to identify active ingredients, manufacturer, general purpose, safety precautions, and extracted label text.

2. **Dual-Layer Hospital & Doctor Discovery:**
   - **Real-World GPS Hospital Finder:** Uses browser Geolocation (with IP-based fallback) + OpenStreetMap Nominatim (`extratags=1`) & Overpass API to locate genuine nearby hospitals, compute Haversine distances, extract real listed phone numbers (or safely show national emergency helplines `108 / 112` when unlisted), and plot them on an interactive radar view.
   - **Registered Partner Network & Doctor Directory:** Connects patients to partner hospitals and registered doctors (supporting **Partner Hospital**, **Own Private Clinic**, and **Independent / Online Consultation** practice types) with real-time slot reservation.

3. **Role-Based Care Portals (Patient, Doctor, Admin):**
   - Backed by **MongoDB Atlas**, PBKDF2-SHA256 password hashing, and **JWT** (`PyJWT`) authentication, each role receives a dedicated workspace tailored to its clinical or operational responsibilities.

---

## 3. Why This Project? (Needs, Problems Solved, Objectives & Uniqueness)

### Problems in Traditional Healthcare Workflows
| Pain Point | How MediConnect AI Solves It |
| :--- | :--- |
| **Wrong specialist selection** | Two-stage Gemini AI symptom triage explains the likely issue first and maps directly to matching doctors & departments. |
| **Delayed first-aid guidance** | AI Injury Analyzer provides immediate Do's, Don'ts, severity rating, and Emergency Care escalation. |
| **Unclear medicine strips/bottles** | Medicine Scanner extracts active ingredients, purpose, and warnings from photos or partial medicine names. |
| **Fake or missing emergency contacts** | Real OSM `extratags=1` phone extraction paired with region-aware official helplines (`108 / 112` for India, `911` for US/CA). |
| **Double-booked clinic slots** | Backend validates doctor + date + timeSlot conflicts before creating appointments (`SLOT_DOUBLE_BOOKED`). |
| **Independent/clinic doctors left out** | Doctor registration supports Partner Hospitals, Own Private Clinics, and Independent/Online consultations. |
| **Scattered paper reports** | Centralized Medical Records vault for uploading, categorizing, viewing, and downloading lab reports/prescriptions. |

### Core Objectives
1. Deliver fast, transparent preliminary health triage using multimodal AI (`image-only`, `text-only`, or `combined`).
2. Provide real-world GPS hospital discovery and one-click emergency routing without paid map API lock-in.
3. Prevent appointment scheduling conflicts and enforce verified-only post-visit reviews.
4. Persist all user, clinical, and operational data reliably in **MongoDB Atlas** with automatic local SQLite fallback.
5. Maintain clean, spacious, responsive role-based UIs across desktop and mobile viewports.

### What Makes MediConnect AI Unique?
- **Unbounded & Honest AI:** Unlike rigid 7-class classifiers or fixed keyword lookup tables, the AI explicitly detects random/mismatched uploads (e.g., uploading an unrelated object while typing `"pain"`) and explains the mismatch clearly.
- **Resilient Multi-Model + Offline Fallback:** If `gemini-2.5-flash` hits temporary `503` load spikes or timeouts, the backend automatically switches to `gemini-3.5-flash-lite` / `gemini-3.5-flash`, and gracefully falls back to local heuristics/dictionaries when offline.
- **No Fake Emergency Phone Numbers:** Extracts real OpenStreetMap phone tags and falls back to official national emergency helplines (`108 / 112`) rather than displaying fabricated numbers.

---

## 4. Complete Technology Stack, Models, APIs & Tools

### Languages & Frameworks
| Layer | Technologies & Libraries |
| :--- | :--- |
| **Frontend** | React 19 (`react`, `react-dom`), Vite (`^8.2.0`), JavaScript (JSX), Tailwind CSS (`^3.4.19`), Redux Toolkit (`@reduxjs/toolkit`, `react-redux`), React Router DOM (`^7.18.2`), Axios (`^1.19.0`), Recharts (`^3.10.1`), Lucide React (`^1.33.0`), Framer Motion, React Hook Form, Zod |
| **Backend** | Python 3.13, FastAPI, Uvicorn (ASGI), Pydantic + Email-Validator, Python-Multipart, Python-Dotenv |
| **Authentication & Security** | `PyJWT` (HS256 signed JWT tokens), Python `hashlib.pbkdf2_hmac` (SHA-256 salted password hashing), `hmac.compare_digest` |
| **Database & Storage** | **MongoDB Atlas** (`pymongo >= 4.10.0`, `dnspython >= 2.6.0`), SQLite WAL mode (offline fallback), Local file storage (`backend/data/uploads/`), JSON seed data (`backend/data/*.json`) |
| **AI & Image Processing** | **Google Gemini 2.5 Flash** (primary), **Gemini 3.5 Flash Lite** & **Gemini 3.5 Flash** (automatic failover), `httpx` (async REST client), Pillow (`PIL`), NumPy |
| **Geolocation & Mapping** | OpenStreetMap **Nominatim** (forward/reverse geocoding + `extratags=1`), **Overpass API**, **IP-API** (`ip-api.com` fallback), Haversine great-circle distance formula |
| **Testing & Dev Tools** | Pytest, `unittest.mock`, `httpx.ASGITransport`, Concurrently (single-command root `npm run dev`), `run.bat`, VS Code, Git |

### Environment Variables & API Keys Used (`.env`)
> *Note: Secret values are stored securely in `.env` and never committed to source control.*

- `GEMINI_API_KEY` — Google Gemini API key for multimodal Injury Analyzer, Medicine Scanner, and Specialist Recommender.
- `GEMINI_MODEL` — Primary model identifier (`gemini-2.5-flash`).
- `MONGODB_URI` — MongoDB Atlas SRV connection string (`mongodb+srv://...`).
- `MONGODB_DB_NAME` — Target Atlas database name (`mediconnect`).
- `JWT_SECRET` & `JWT_EXPIRE_HOURS` — Secret key and token expiration window (`72` hours) for signed JWT authentication.
- `DEMO_MODE` — Enables pre-seeded demo profiles and quick-access evaluation login (`true`).
- `VITE_API_URL` — Frontend REST base URL (`http://localhost:8000/api`).

---

## 5. System Architecture & MongoDB Atlas Database Design

### High-Level Architecture
![MediConnect AI System Architecture](./docs/mediconnect_architecture.jpg)

```mermaid
flowchart LR
    UI["React + Vite + Redux UI"] -->|Axios REST + JWT| API["FastAPI Backend"]
    API -->|PyMongo SRV| ATLAS[("MongoDB Atlas<br/>7 Collections")]
    API -.->|Offline Fallback| SQLITE[("SQLite WAL")]
    API -->|HTTPS JSON| GEMINI["Gemini 2.5 Flash<br/>(+ 3.5 Flash Lite Fallback)"]
    API -->|HTTPS Async| OSM["OpenStreetMap<br/>Nominatim + Overpass + IP-API"]
```

### MongoDB Atlas Collections (`mediconnect`)
| Collection | Purpose | Key Fields |
| :--- | :--- | :--- |
| `users` | Auth & account identity | `id`, `email`, `displayName`, `role` (`patient`/`doctor`/`admin`), `phoneNumber`, `passwordHash`, `createdAt` |
| `patients` | Patient demographic profile | `patientId`, `dob`, `gender`, `bloodGroup`, `address`, `emergencyContact` |
| `doctors` | Clinician profile & schedule | `doctorId`, `hospitalId`, `practiceType` (`hospital`/`clinic`/`independent`), `clinicName`, `clinicAddress`, `name`, `specialization`, `qualification`, `experience`, `consultationFee`, `rating`, `availability` (`days`, `slots`) |
| `hospitals` | Partner hospitals | `hospitalId`, `name`, `address`, `latitude`, `longitude`, `phone`, `emergencyAvailable`, `visitingHours`, `departments`, `facilities`, `rating` |
| `appointments` | Visit bookings & notes | `appointmentId`, `patientId`, `doctorId`, `hospitalId`, `date`, `timeSlot`, `status` (`pending`/`confirmed`/`completed`/`cancelled`), `reason`, `notes`, `prescriptionUrl` |
| `medicalRecords` | Uploaded patient files | `recordId`, `patientId`, `title`, `category`, `date`, `fileUrl`, `fileName`, `doctorId`, `hospitalId` |
| `reviews` | Verified post-visit ratings | `reviewId`, `appointmentId`, `patientId`, `patientName`, `targetId`, `targetType` (`doctor`/`hospital`), `rating`, `comment` |

---

## 6. The 3 Role Panels & Access Control

1. **Patient Panel (`/dashboard/patient`)**
   - Public registration via **Create Account**.
   - Full access to AI assistants, real-world & partner hospital search, doctor booking, appointment tracking, medical records vault, emergency portal, and verified reviews.
   - Uses a clean **Grouped Top Navbar** (`Overview`, `Hospitals`, `Doctors`, `AI Tools ▾`, `My Care ▾`, `Emergency`) with full-width spacious content layout.

2. **Doctor Panel (`/dashboard/doctor`)**
   - Public registration via **Create Account → Doctor** with 3 practice modes: **Partner Hospital**, **Own Clinic**, or **Independent / Online Consultation**.
   - Dedicated routes for Overview (`Doctor Portal`), filterable `My Appointments` (confirm/cancel/complete + clinical notes), and `My Profile Info` (edit profile, fee, clinic info, available days, and bookable time slots).

3. **Admin Panel (`/dashboard/admin`)**
   - Protected **Platform Super Admin** role: public Admin signup is blocked (`403 ADMIN_SIGNUP_FORBIDDEN`); Admin signs in via the unified login form using pre-seeded private credentials (`admin@mediconnect.com`).
   - Single unified **Admin Control Panel** to add Partner Hospitals, register Doctors, toggle hospital emergency status (`PATCH /api/hospitals/{id}`), remove doctor profiles, and monitor Recharts booking analytics.

---

## 7. Page-by-Page Breakdown (Functionalities, Buttons & Features)

### A. Public & Shared Pages
*(Uses `PublicLayout` when logged out and automatically stays inside `DashboardLayout`'s top navbar when logged in via `AdaptiveLayout`.)*

| Page & Route | Functionalities & Features | Key Buttons & Controls |
| :--- | :--- | :--- |
| **Landing Page** (`/`) | Hero banner with interactive diagnostic preview cards, trust indicators, core feature highlights, and care flow CTA. | `Find Healthcare`, `Try AI Injury Analyzer`, `Get Started` / `Dashboard` |
| **Sign In / Create Account** (`/login`) | Unified Sign In for all 3 roles; Create Account for Patient & Doctor (Partner Hospital / Own Clinic / Independent); password strength meter; collapsible demo access. | `Sign In` / `Create Account` tabs, Show/Hide Password eye icon, Role cards (`Patient` / `Doctor`), Practice selector (`Partner Hospital` / `Own Clinic` / `Independent`), `Evaluator / Demo Quick Access` toggle |
| **Hospital Discovery** (`/hospitals`) | Live GPS + IP geolocation + manual city search (`Nominatim`), toggle between **Real World GPS** (OSM) and **Partner Clinics**, Haversine distance sorting, filter by keyword/specialty/radius/rating/emergency, interactive Radar view, and 3-hospital comparison table. | `Detect GPS`, `Change City / Area`, `Real World GPS` / `Partner Clinics`, `Google Maps`, `Radar`, `Compare`, `Expand Radius`, `Doctors & Slots` / `Call` |
| **Hospital Detail** (`/hospitals/:id`) | Full partner hospital overview, departments, facilities, affiliated doctors list, verified patient reviews, and direct doctor slot booking modal. | `Overview` / `Doctors` / `Reviews` tabs, `Book Visit`, `Confirm Appointment Booking` |
| **Doctor Directory** (`/doctors`) | Search doctors by name, specialty, hospital affiliation (including *Independent / Private Clinics* filter), and minimum experience; displays rating, clinic/hospital name, fee, and slot booking modal. | Filter dropdowns, `Book Visit`, `Confirm Appointment Booking` |
| **AI Injury Analyzer** (`/injury-analyzer`) | Accepts **image only**, **description only**, or **both**; unbounded Gemini 2.5 Flash injury assessment; detects unrelated/random objects (e.g. dice) or image–text mismatches; outputs severity, visual observation, Do's, Don'ts, and warning signs. | Drag/browse image upload, Remove image (`X`), `Analyze Injury`, `Emergency Care` (on high severity), `Consult Specialists`, `Book Appointment` |
| **Specialist Recommender** (`/specialist-recommender`) | Two-stage Gemini AI triage: **Step 1** explains what the symptoms indicate (*condition summary, possible causes, urgency badge, safe next steps, warning signs*); **Step 2** recommends specialist/sub-specialist, matching clinicians, and affiliated hospitals with direct booking modal. | `Analyze & Recommend Specialist`, `Emergency Care` (on high urgency), `Book Visit`, `View Clinic` |
| **Medicine Label Scanner** (`/medicine-scanner` & `/dashboard/patient/medicine-scanner`) | Accepts **bottle/strip photo only**, **medicine name/description only**, or **both**; extracts medicine name, active ingredient, manufacturer, purpose, safety precautions, raw extracted text, and non-medicine image mismatch alerts. | Drag/browse photo, Medicine text box, `Analyze Medicine`, `Lookup` (manual fallback) |
| **Emergency Mode** (`/emergency`) | Instant high-priority GPS/IP triangulation to find nearest trauma/emergency hospitals, real OSM phone lookup with automatic `108 / 112` national helpline fallback, SOS coordinate broadcast confirmation, and alternative clinics list. | `Recalibrate GPS`, `Google Maps SOS Route`, `Call: <phone>` / `Call Helpline: 108 / 112`, `Broadcast GPS Coords`, `Directions` |

### B. Patient Panel Pages
| Page & Route | Functionalities & Features | Key Buttons & Controls |
| :--- | :--- | :--- |
| **Patient Overview** (`/dashboard/patient`) | Welcome hero, 4 stat counters (*Appointments, Records, Completed Visits, Heart Rate*), Next Scheduled Appointment card, AI shortcut cards, Recent Health Documents, and Local Clinics list. | `Emergency Mode`, `Book Visit`, `See all >`, `Schedule Doctor Visit`, `Upload >`, `View`, `Details` |
| **My Appointments** (`/dashboard/patient/appointments`) | Lists all patient bookings with status badges, clinical notes & prescription link viewer for completed visits, cancellation for pending/confirmed slots, and verified doctor/hospital review submission. | `Cancel Request`, `View Notes & Prescription`, `Rate Doctor`, `Rate Hospital`, `Submit Verified Review` |
| **Medical Records** (`/dashboard/patient/records`) | Upload Blood Reports, Prescriptions, X-rays, Scans, and Consultation files; filter by category; tag doctor/hospital; view/download or permanently delete files. | `+ Upload Record`, Category filter pills, `View` / Download, Delete (`Trash2`) |

### C. Doctor Panel Pages
| Page & Route | Functionalities & Features | Key Buttons & Controls |
| :--- | :--- | :--- |
| **Doctor Portal** (`/dashboard/doctor`) | Console overview with Pending, Confirmed, and Completed stat counters, recent appointment requests, and quick navigation. | `All Appointments`, `Edit Profile & Slots`, Confirm (`✓`), Cancel (`✕`), `Complete Consultation`, `View Notes` |
| **My Appointments** (`/dashboard/doctor/appointments`) | Dedicated schedule view with status filter tabs (`all`, `pending`, `confirmed`, `completed`, `cancelled`), search bar (patient/reason/date), and consultation completion modal. | Status filter tabs, Search input, Confirm (`✓`), Cancel (`✕`), `Complete`, `Save Consultation` |
| **My Profile Info** (`/dashboard/doctor/profile`) | View rating & practice affiliation; edit Display Name, Specialization, Qualification, Experience, Fee, Clinic Name/Address, Available Days, and Bookable Time Slots (`PATCH /api/doctors/{id}`). | Day toggle pills (`Monday`–`Sunday`), Slot toggle pills (`09:00 AM`–`05:00 PM`), `Save Profile Changes` |

### D. Admin Panel Page
| Page & Route | Functionalities & Features | Key Buttons & Controls |
| :--- | :--- | :--- |
| **Admin Control Panel** (`/dashboard/admin`) | System KPI counters (*Total Doctors, Clinics & Hospitals, Appointments Tracked*), Recharts Bar & Pie analytics (*7-Day Timeline & Status Split*), Hospital emergency status toggles, Add Hospital modal, Add Doctor modal, and Doctor Roster table. | `+ Add Hospital`, `+ Add Doctor Profile`, `Emergency ON / OFF` toggle, Delete Doctor (`Trash2`), Department chips |

---

## 8. End-to-End Workflow (Diagram & Explanation)

### Visual Workflow Diagram
![MediConnect AI End-to-End Workflow](./docs/mediconnect_workflow.jpg)

```mermaid
flowchart TD
    A["1. Sign In / Sign Up<br/>(Patient, Doctor, or Private Admin via JWT + MongoDB Atlas)"] --> B["2. AI Triage Assistants<br/>(Injury Analyzer / Specialist Recommender / Medicine Scanner)"]
    B --> C["3. Hospital & Doctor Discovery<br/>(Live OSM GPS + Partner Clinics + Clinic/Independent Doctors)"]
    C --> D["4. Conflict-Free Appointment Booking<br/>(Date & Time Slot Lock prevents double-booking)"]
    D --> E["5. Doctor Consultation<br/>(Doctor confirms visit, saves clinical notes & prescription URL)"]
    E --> F["6. Verified Reviews & Health Vault<br/>(Patient rates completed visit & uploads/downloads lab records)"]
```

### Step-by-Step Workflow Explanation
1. **Authentication & Onboarding:** Patients and Doctors create accounts (saved with PBKDF2-SHA256 hashes in MongoDB Atlas `users`), receiving a signed JWT. Doctors simultaneously publish their `doctors` profile (Partner Hospital, Own Clinic, or Independent). Platform Admin logs in privately.
2. **Preliminary AI Triage:** Patients can upload an injury photo/description, describe symptoms, or scan a medicine label (`Gemini 2.5 Flash` with automatic model failover and local fallback).
3. **Discovery & Emergency Routing:** Patients discover nearby real-world hospitals via GPS/IP + OSM or browse registered Partner Clinics and Doctors by specialty, rating, and distance. In urgent cases, Emergency Mode surfaces the closest trauma facility and `108 / 112` helpline.
4. **Conflict-Free Booking:** Selecting a doctor and slot triggers `POST /api/appointments`, which checks active `pending`/`confirmed` bookings to block duplicate slots (`SLOT_DOUBLE_BOOKED`).
5. **Doctor Consultation:** The doctor reviews the request in `Doctor Appointments`, confirms it, and upon completion logs clinical notes and a prescription URL (`PATCH /api/appointments/{id}`).
6. **Verified Feedback & Records:** Once status becomes `completed`, the patient can view clinical notes, submit a verified review (which dynamically recalculates the doctor/hospital average rating), and store lab files in Medical Records.

---

## 9. API Endpoints Reference Table

| Module | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Root** | `GET /` | API health, version, and active DB backend (`MongoDB Atlas` / `SQLite Fallback`) |
| **Auth** | `POST /api/auth/register` | Register Patient or Doctor (blocks public `admin` signup with `403`), returns JWT |
| **Auth** | `POST /api/auth/login` | Unified Email + Password login across all 3 roles, returns JWT |
| **Auth** | `GET /api/auth/me` | Verifies Bearer JWT (or demo token in `DEMO_MODE`) and returns user profile |
| **Hospitals** | `GET /api/hospitals` | Search/filter partner hospitals (`q`, `dept`, `emergency`) |
| **Hospitals** | `GET /api/hospitals/real-nearby` | Query real-world nearby hospitals via OSM + `extratags=1` phones |
| **Hospitals** | `GET /api/hospitals/nearby` | Distance-sorted partner hospitals with live GPS projection fallback |
| **Hospitals** | `GET /api/hospitals/ip-location` | IP geolocation fallback when browser GPS is unavailable |
| **Hospitals** | `GET /api/hospitals/geocode` & `/search-places` | Reverse geocoding and city/place search via OSM Nominatim |
| **Hospitals** | `GET /api/hospitals/{id}`, `POST /api/hospitals`, `PATCH /api/hospitals/{id}`, `DELETE /api/hospitals/{id}` | Hospital details, Admin creation, emergency/field updates, deletion |
| **Doctors** | `GET /api/doctors`, `GET /api/doctors/{id}`, `POST`, `PATCH`, `DELETE` | Search/filter clinicians, view details, create/update schedule & profile |
| **Appointments** | `POST /api/appointments`, `GET /api/appointments`, `PATCH /api/appointments/{id}` | Conflict-free booking, role-filtered queries, status & notes updates |
| **Records** | `POST /api/records`, `GET /api/records`, `GET /api/records/download/{id}`, `DELETE /api/records/{id}` | Multipart medical document upload, listing, download, deletion |
| **Reviews** | `POST /api/reviews`, `GET /api/reviews` | Verified-only reviews on completed visits + auto rating recalculation |
| **AI Services** | `POST /api/injury/analyze` | Gemini multimodal injury analysis (image, text, or both + mismatch detection) |
| **AI Services** | `POST /api/symptoms/recommend` | Two-stage Gemini symptom assessment + specialist & doctor matching |
| **AI Services** | `POST /api/ocr/medicine` | Gemini medicine label/text analyzer + local dictionary fallback |

---

## 10. Main Features Highlight

- **Multimodal Gemini AI Suite:** Supports *image-only*, *text-only*, or *combined* inputs across Injury Analyzer and Medicine Scanner, plus two-stage Symptom Assessment.
- **MongoDB Atlas Cloud Persistence:** Full CRUD & query abstraction across 7 collections with seamless offline SQLite fallback.
- **Live Geolocation & OSM Integration:** Browser GPS + IP fallback + city search + real phone extraction (`extratags=1`) + `108 / 112` safety helplines.
- **Flexible Doctor Onboarding:** Supports Partner Hospitals, Own Private Clinics, and Independent/Online practitioners.
- **Double-Booking Prevention & Verified Reviews:** Enforces slot uniqueness and restricts reviews strictly to completed consultations.
- **Modern Full-Width UI:** Grouped Option-A top navbar, responsive typography scaling, dark mode support, and Recharts admin analytics.

---

## 11. Security, Verification & Testing Results

### Security & Safety Practices
- Passwords hashed using `hashlib.pbkdf2_hmac` (100,000 SHA-256 iterations + random 16-byte salt) and compared with `hmac.compare_digest`.
- Signed JWT access tokens (`PyJWT` HS256) with configurable expiry (`JWT_EXPIRE_HOURS`).
- Public `admin` registration rejected at API level (`403 ADMIN_SIGNUP_FORBIDDEN`).
- Sensitive keys (`GEMINI_API_KEY`, `MONGODB_URI`, `JWT_SECRET`) isolated in `.env`.
- **Medical Disclaimer:** All AI modules clearly present preliminary triage and first-aid guidance only and direct high-urgency cases to Emergency Care or a licensed physician.

### Automated Verification Results
- **Backend Test Suite (`pytest tests/ -v`):** **22/22 tests passed** across:
  - `tests/test_api.py` (5 tests: root endpoint, registration/login, hospitals, specialist recommendation, double-booking prevention)
  - `tests/test_auth_jwt.py` (4 tests: patient JWT signup/login/`/me`, public admin signup blocked, hospital/clinic/independent doctor signup + bookings, hospital `PATCH`)
  - `tests/test_injury.py` (9 tests: missing input `400`, image-only/text-only injury & medicine paths, random dice + `"pain"` mismatch detection, two-stage specialist recommender)
  - `tests/test_mongodb_service.py` (2 tests: MongoDB CRUD & query operators, PBKDF2 password hashing)
  - `tests/test_osm_phones.py` (2 tests: OSM phone tag priority & semicolon parsing, missing phone `108 / 112` helpline behavior)
- **Frontend Production Build (`npm run build`):** `vite build` completed with zero errors across 2,458 modules.

---

## 12. Difficulties Faced During Development & Solutions

1. **Gemini API `503 UNAVAILABLE` Spikes & Timeouts:**
   - *Challenge:* Under peak load, `gemini-2.5-flash` occasionally returned HTTP `503` or `gemini-3.5-flash` exceeded timeouts, causing false `"Add GEMINI_API_KEY"` errors.
   - *Solution:* Built a resilient `_call_gemini_json()` helper with 15s per-model timeout handling, automatic failover to `gemini-3.5-flash-lite` / `gemini-3.5-flash`, accurate error messaging, and local offline dictionary/heuristic fallbacks.
2. **Rigid AI Output & Input Constraints:**
   - *Challenge:* Fixed 7-class injury enums failed on general injuries and couldn't explain random/mismatched uploads (e.g., a dice image with `"pain"`), while forms forced users to enter both image and text.
   - *Solution:* Removed the strict enum schema, added `isInjuryImage`, `imageDescription`, `matchesDescription`, and `mismatchReason` fields, and made `file` and `description` independently optional (at least one required).
3. **Missing Phone Numbers on Rural OpenStreetMap Hospitals:**
   - *Challenge:* Hardcoded toll-free numbers appeared identically on every hospital in Emergency Mode, while OSM Nominatim default queries omitted phone tags.
   - *Solution:* Enabled Nominatim `extratags=1` + Overpass tag extraction (`_extract_osm_phone`) and replaced hardcoded fake numbers with honest `"Number not listed"` + official `108 / 112` emergency dialing.
4. **Independent & Private Clinic Doctors vs. Partner Hospitals:**
   - *Challenge:* Doctors without a listed partner hospital couldn't cleanly register or show clinic names on appointments.
   - *Solution:* Added `practiceType` (`hospital`, `clinic`, `independent`) during Doctor signup and updated directory/appointment joins to display `clinicName` or `"Independent / Online Consultation"`.
5. **Layout Congestion, Duplicate Routes & Small Typography:**
   - *Challenge:* Switching between sidebar and top navbar caused navigation confusion, doctor sub-routes showed identical views, and narrow `max-w-*` containers cramped desktop screens.
   - *Solution:* Introduced `AdaptiveLayout` + Option-A grouped top navbar, split `DoctorDashboard` / `DoctorAppointments` / `DoctorProfile` into dedicated views, widened containers to `max-w-[1680px]`, and scaled desktop base font size to `18px`.

---

## 13. Future Enhancements & Conclusion

### Future Enhancements
- **AI Lab Report Explainer:** Allow patients to click *"Explain Report with AI"* on uploaded PDFs/images in Medical Records to summarize biomarkers and flag abnormal values.
- **Full Route-Level JWT Enforcement:** Enforce Bearer JWT + role verification middleware on every admin, doctor, and patient records endpoint.
- **One-Click Triage-to-Booking Pre-fill:** Pass Injury Analyzer findings directly into Specialist Recommender and Doctor Directory filters.
- **Real-Time Telemedicine & Alerts:** Add WebRTC video consultations, live appointment reminders (Email/SMS/WhatsApp), and frontend route code-splitting (`React.lazy`).
- **Root `.gitignore` & Deployment Hardening:** Add strict `.gitignore` rules before publishing to GitHub and configure production CORS origins.

### Conclusion
**MediConnect AI** successfully bridges modern web engineering, cloud NoSQL persistence (**MongoDB Atlas**), real-time geolocation (**OpenStreetMap**), and multimodal generative AI (**Google Gemini 2.5 Flash**) into a cohesive healthcare platform. By solving real-world usability, reliability, and triage transparency challenges across **Patient**, **Doctor**, and **Admin** workflows, the project delivers a practical, scalable foundation for connected digital healthcare.
