import uuid
from app.services.database import DatabaseService

DEMO_USERS = [
    {
        "id": "demo_patient",
        "email": "patient@mediconnect.com",
        "displayName": "Jane Doe",
        "role": "patient",
        "createdAt": "2026-01-01T00:00:00Z",
        "phoneNumber": "+1-555-0199"
    },
    {
        "id": "demo_doctor",
        "email": "doctor@mediconnect.com",
        "displayName": "Dr. Sarah Jenkins",
        "role": "doctor",
        "createdAt": "2026-01-01T00:00:00Z",
        "phoneNumber": "+1-555-0211"
    },
    {
        "id": "demo_admin",
        "email": "admin@mediconnect.com",
        "displayName": "Admin Mark",
        "role": "admin",
        "createdAt": "2026-01-01T00:00:00Z",
        "phoneNumber": "+1-555-0300"
    }
]

DEMO_PATIENTS = [
    {
        "patientId": "demo_patient",
        "dob": "1995-08-15",
        "gender": "Female",
        "bloodGroup": "O-Positive",
        "address": "742 Evergreen Terrace, Springfield",
        "emergencyContact": {
            "name": "Homer Doe",
            "phone": "+1-555-0100",
            "relation": "Spouse"
        }
    }
]

DEMO_HOSPITALS = [
    {
        "hospitalId": "hosp_1",
        "name": "City General Hospital",
        "address": "456 Park Avenue, New York, NY 10022",
        "latitude": 40.7580,
        "longitude": -73.9855,
        "rating": 4.8,
        "phone": "+1-212-555-0150",
        "emergencyAvailable": True,
        "visitingHours": "09:00 AM - 08:00 PM",
        "departments": ["General Medicine", "Cardiology", "Orthopedics", "Pediatrics"],
        "facilities": ["ICU", "24/7 Emergency", "Pharmacy", "Ambulance", "Lab"],
        "imageUrl": "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_2",
        "name": "St. Jude Wellness Center",
        "address": "890 Madison Avenue, New York, NY 10021",
        "latitude": 40.7712,
        "longitude": -73.9634,
        "rating": 4.6,
        "phone": "+1-212-555-0160",
        "emergencyAvailable": False,
        "visitingHours": "10:00 AM - 06:00 PM",
        "departments": ["General Medicine", "Dermatology", "ENT", "Ophthalmology"],
        "facilities": ["Pharmacy", "Lab", "Outpatient Care"],
        "imageUrl": "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_3",
        "name": "Metro Heart & Vascular Institute",
        "address": "120 Broadway, New York, NY 10271",
        "latitude": 40.7081,
        "longitude": -74.0110,
        "rating": 4.9,
        "phone": "+1-212-555-0170",
        "emergencyAvailable": True,
        "visitingHours": "08:00 AM - 09:00 PM",
        "departments": ["Cardiology", "General Medicine"],
        "facilities": ["Cardiac ICU", "Ambulance", "Advanced Cath Lab", "24/7 Emergency"],
        "imageUrl": "https://images.unsplash.com/photo-1586773860418-d3b3da96a362?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_4",
        "name": "Apex Trauma Care & Specialty",
        "address": "550 1st Avenue, New York, NY 10016",
        "latitude": 40.7410,
        "longitude": -73.9740,
        "rating": 4.5,
        "phone": "+1-212-555-0180",
        "emergencyAvailable": True,
        "visitingHours": "24 Hours (Restricted for ICU)",
        "departments": ["Orthopedics", "Neurology", "General Medicine"],
        "facilities": ["Trauma Unit", "ICU", "Helipad", "Ambulance", "Pharmacy", "24/7 Emergency"],
        "imageUrl": "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_5",
        "name": "Grace Pediatrics & Gynecology Clinic",
        "address": "250 East 68th St, New York, NY 10065",
        "latitude": 40.7665,
        "longitude": -73.9599,
        "rating": 4.7,
        "phone": "+1-212-555-0190",
        "emergencyAvailable": False,
        "visitingHours": "09:00 AM - 05:00 PM",
        "departments": ["Pediatrics", "Gynecology"],
        "facilities": ["Kids Play Zone", "Pharmacy", "Vaccination Center"],
        "imageUrl": "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_6",
        "name": "Beacon Eye & ENT Hospital",
        "address": "218 Second Ave, New York, NY 10003",
        "latitude": 40.7323,
        "longitude": -73.9845,
        "rating": 4.4,
        "phone": "+1-212-555-0210",
        "emergencyAvailable": False,
        "visitingHours": "09:00 AM - 07:00 PM",
        "departments": ["ENT", "Ophthalmology"],
        "facilities": ["Laser Eye Unit", "Audiology Lab", "Pharmacy"],
        "imageUrl": "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_7",
        "name": "Manhattan Skin & Allergy Center",
        "address": "150 East 32nd St, New York, NY 10016",
        "latitude": 40.7454,
        "longitude": -73.9790,
        "rating": 4.3,
        "phone": "+1-212-555-0220",
        "emergencyAvailable": False,
        "visitingHours": "10:00 AM - 06:00 PM",
        "departments": ["Dermatology", "General Medicine"],
        "facilities": ["Allergy Testing Lab", "Pharmacy"],
        "imageUrl": "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_8",
        "name": "Mount Sinai Neurological Institute",
        "address": "1468 Madison Ave, New York, NY 10029",
        "latitude": 40.7895,
        "longitude": -73.9530,
        "rating": 4.9,
        "phone": "+1-212-555-0230",
        "emergencyAvailable": True,
        "visitingHours": "09:00 AM - 08:00 PM",
        "departments": ["Neurology", "General Medicine"],
        "facilities": ["Neuro ICU", "MRI Scan Center", "Ambulance", "24/7 Emergency"],
        "imageUrl": "https://images.unsplash.com/photo-1586773860418-d3b3da96a362?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_9",
        "name": "Chelsea Family Health Clinic",
        "address": "320 West 18th St, New York, NY 10011",
        "latitude": 40.7428,
        "longitude": -74.0012,
        "rating": 4.5,
        "phone": "+1-212-555-0240",
        "emergencyAvailable": False,
        "visitingHours": "08:00 AM - 06:00 PM",
        "departments": ["General Medicine", "Pediatrics"],
        "facilities": ["Vaccination Clinic", "Pharmacy"],
        "imageUrl": "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=600"
    },
    {
        "hospitalId": "hosp_10",
        "name": "Wall Street Urgent Care",
        "address": "110 William St, New York, NY 10038",
        "latitude": 40.7095,
        "longitude": -74.0062,
        "rating": 4.6,
        "phone": "+1-212-555-0250",
        "emergencyAvailable": True,
        "visitingHours": "07:00 AM - 11:00 PM",
        "departments": ["General Medicine", "Orthopedics"],
        "facilities": ["X-Ray Lab", "Pharmacy", "Minor Suturing Unit"],
        "imageUrl": "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=600"
    }
]

DOCTOR_SPECIALTIES = {
    "demo_doctor": ("Dr. Sarah Jenkins", "Orthopedics", "hosp_1", "MD, Board Certified Orthopedic Surgeon", 14, 250),
    "doc_2": ("Dr. Alan Mercer", "General Medicine", "hosp_1", "MD - Internal Medicine", 10, 120),
    "doc_3": ("Dr. Emily Sanders", "Cardiology", "hosp_1", "MD, FACC - Cardiologist", 18, 300),
    "doc_4": ("Dr. David Cho", "Pediatrics", "hosp_1", "MD - Pediatrician", 8, 100),
    
    "doc_5": ("Dr. Olivia Vance", "Dermatology", "hosp_2", "MD - Dermatologist", 9, 150),
    "doc_6": ("Dr. Robert Lang", "ENT", "hosp_2", "MD - Otolaryngologist", 15, 180),
    "doc_7": ("Dr. Rachel Green", "Ophthalmology", "hosp_2", "MD - Ophthalmologist", 7, 130),
    
    "doc_8": ("Dr. Marcus Vance", "Cardiology", "hosp_3", "MD, FACC - Interventional Cardiologist", 22, 350),
    "doc_9": ("Dr. Henry Wu", "General Medicine", "hosp_3", "MD - General Physician", 6, 90),
    
    "doc_10": ("Dr. Fiona Gallagher", "Orthopedics", "hosp_4", "MD - Orthopedic Trauma Specialist", 12, 220),
    "doc_11": ("Dr. Bruce Banner", "Neurology", "hosp_4", "MD, PhD - Neurosurgeon", 25, 450),
    
    "doc_12": ("Dr. Angela Martin", "Pediatrics", "hosp_5", "MD - Pediatric Care", 11, 140),
    "doc_13": ("Dr. Pam Beesly", "Gynecology", "hosp_5", "MD - Obstetrician and Gynecologist", 13, 200),
    
    "doc_14": ("Dr. Dwight Schrute", "ENT", "hosp_6", "MD - Ear, Nose, Throat Specialist", 16, 170),
    "doc_15": ("Dr. Jim Halpert", "Ophthalmology", "hosp_6", "MD - Cornea Specialist", 9, 140),
    
    "doc_16": ("Dr. Michael Scott", "Dermatology", "hosp_7", "MD - Cosmetic Dermatologist", 20, 240),
    "doc_17": ("Dr. Toby Flenderson", "General Medicine", "hosp_7", "MD - General Family Physician", 5, 80),
    
    "doc_18": ("Dr. Charles Xavier", "Neurology", "hosp_8", "MD, PhD - Clinical Neurologist", 30, 500),
    "doc_19": ("Dr. Jean Grey", "General Medicine", "hosp_8", "MD - Family Medicine Specialist", 10, 150),
    
    "doc_20": ("Dr. Perry Cox", "General Medicine", "hosp_9", "MD - Senior Attending Physician", 19, 160),
    "doc_21": ("Dr. Elliot Reid", "Pediatrics", "hosp_9", "MD - Pediatric Medicine", 8, 110),
    
    "doc_22": ("Dr. John Dorian", "General Medicine", "hosp_10", "MD - General Physician", 7, 100),
    "doc_23": ("Dr. Christopher Turk", "Orthopedics", "hosp_10", "MD - General Orthopedics", 11, 200)
}

DEMO_DOCTORS = []
for doc_id, (name, specialty, hosp_id, qual, exp, fee) in DOCTOR_SPECIALTIES.items():
    DEMO_DOCTORS.append({
        "doctorId": doc_id,
        "hospitalId": hosp_id,
        "name": name,
        "specialization": specialty,
        "qualification": qual,
        "experience": exp,
        "rating": 4.5 + (exp % 5) * 0.1,
        "consultationFee": fee,
        "availability": {
            "days": ["Monday", "Wednesday", "Friday"] if exp % 2 == 0 else ["Tuesday", "Thursday", "Saturday"],
            "slots": ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "04:00 PM"]
        },
        "imageUrl": f"https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300"
    })

# Add doctors also as standard users so login matches
for doc in DEMO_DOCTORS:
    # Ensure they aren't already the demo_doctor in users
    if doc["doctorId"] != "demo_doctor":
        DEMO_USERS.append({
            "id": doc["doctorId"],
            "email": f"{doc['name'].lower().replace(' ', '').replace('.', '')}@mediconnect.com",
            "displayName": doc["name"],
            "role": "doctor",
            "createdAt": "2026-01-01T00:00:00Z",
            "phoneNumber": "+1-555-0000"
        })

DEMO_REVIEWS = [
    {
        "reviewId": "rev_1",
        "appointmentId": "app_prev_1",
        "patientId": "demo_patient",
        "patientName": "Jane Doe",
        "targetId": "demo_doctor",
        "targetType": "doctor",
        "rating": 5,
        "comment": "Dr. Sarah was extremely patient and professional. She explained my knee surgery options clearly.",
        "createdAt": "2026-02-05T14:30:00Z"
    },
    {
        "reviewId": "rev_2",
        "appointmentId": "app_prev_1",
        "patientId": "demo_patient",
        "patientName": "Jane Doe",
        "targetId": "hosp_1",
        "targetType": "hospital",
        "rating": 5,
        "comment": "City General Hospital is super clean and the staff was extremely helpful during my check-in.",
        "createdAt": "2026-02-05T14:35:00Z"
    },
    {
        "reviewId": "rev_3",
        "appointmentId": "app_prev_2",
        "patientId": "demo_patient",
        "patientName": "Jane Doe",
        "targetId": "doc_5",
        "targetType": "doctor",
        "rating": 4,
        "comment": "Great consultant, resolved my skin rash. Highly recommend.",
        "createdAt": "2026-02-10T10:00:00Z"
    }
]

def seed_database():
    print("Seeding users...")
    for user in DEMO_USERS:
        DatabaseService.create_document("users", user["id"], user)
        
    print("Seeding patients...")
    for patient in DEMO_PATIENTS:
        DatabaseService.create_document("patients", patient["patientId"], patient)

    print("Seeding hospitals...")
    for hosp in DEMO_HOSPITALS:
        DatabaseService.create_document("hospitals", hosp["hospitalId"], hosp)

    print("Seeding doctors...")
    for doc in DEMO_DOCTORS:
        DatabaseService.create_document("doctors", doc["doctorId"], doc)

    print("Seeding reviews...")
    for review in DEMO_REVIEWS:
        DatabaseService.create_document("reviews", review["reviewId"], review)
        
    print("Database seeding completed.")

if __name__ == "__main__":
    seed_database()
