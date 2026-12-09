import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, CheckCircle, MapPin, X, AlertCircle } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const DoctorDirectory = () => {
    const navigate = useNavigate();
    const { user } = useAppSelector((state) => state.auth);
    const [doctors, setDoctors] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    // Search Filters State
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    const [selectedHosp, setSelectedHosp] = useState('');
    const [minExp, setMinExp] = useState(0);
    // Booking Modal States
    const [showBookingModal, setShowBookingModal] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingSlot, setBookingSlot] = useState('');
    const [bookingReason, setBookingReason] = useState('');
    const [bookingError, setBookingError] = useState(null);
    const [bookingSuccess, setBookingSuccess] = useState(false);
    const [submittingBooking, setSubmittingBooking] = useState(false);
    useEffect(() => {
        const fetchDoctorsData = async () => {
            try {
                setLoading(true);
                const docRes = await axios.get(`${API_URL}/doctors`);
                const hospRes = await axios.get(`${API_URL}/hospitals`);
                if (docRes.data.success)
                    setDoctors(docRes.data.data);
                if (hospRes.data.success)
                    setHospitals(hospRes.data.data);
            }
            catch (err) {
                console.error('Failed to load doctor directory data:', err);
            }
            finally {
                setLoading(false);
            }
        };
        fetchDoctorsData();
    }, []);
    const handleOpenBooking = (doctor) => {
        if (!user) {
            navigate('/login');
            return;
        }
        if (user.role !== 'patient') {
            alert("Only patients can book appointments.");
            return;
        }
        setSelectedDoctor(doctor);
        setBookingDate('');
        setBookingSlot('');
        setBookingReason('');
        setBookingError(null);
        setBookingSuccess(false);
        setShowBookingModal(true);
    };
    const handleBookAppointment = async (e) => {
        e.preventDefault();
        if (!selectedDoctor || !bookingDate || !bookingSlot || !bookingReason) {
            setBookingError("Please fill out all required fields.");
            return;
        }
        try {
            setSubmittingBooking(true);
            setBookingError(null);
            const res = await axios.post(`${API_URL}/appointments`, {
                patientId: user?.id,
                doctorId: selectedDoctor.doctorId,
                hospitalId: selectedDoctor.hospitalId,
                date: bookingDate,
                timeSlot: bookingSlot,
                reason: bookingReason
            });
            if (res.data.success) {
                setBookingSuccess(true);
                setTimeout(() => {
                    setShowBookingModal(false);
                    navigate('/dashboard/patient/appointments');
                }, 1500);
            }
        }
        catch (err) {
            setBookingError(err.response?.data?.error?.message || "Booking failed. Slot may be taken.");
        }
        finally {
            setSubmittingBooking(false);
        }
    };
    // Filter Doctors list
    const filteredDoctors = doctors.filter((doc) => {
        const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesSpecialty = !selectedSpecialty ||
            doc.specialization.toLowerCase() === selectedSpecialty.toLowerCase();
        const matchesHosp = !selectedHosp
            || (selectedHosp === '__independent__'
                ? (doc.hospitalId === 'independent' || String(doc.hospitalId || '').startsWith('clinic_'))
                : doc.hospitalId === selectedHosp);
        const matchesExp = doc.experience >= minExp;
        return matchesSearch && matchesSpecialty && matchesHosp && matchesExp;
    });
    return (<div className="space-y-8 dark:text-slate-100 pb-12">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
          Find Professional Doctors & Specialists
        </h1>
        <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
          Book appointments, consult with specialists, and manage your health timeline.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Filter Sidebar (Span 3) */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-3xl p-5 space-y-6 dark:bg-slate-900 dark:border-slate-800">
          <h3 className="font-bold text-slate-850 dark:text-white text-sm border-b border-slate-100 dark:border-slate-800 pb-3 uppercase tracking-wider">
            Filter Doctors
          </h3>

          {/* Search by Name */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Doctor Name</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-slate-455"/>
              <input type="text" placeholder="Search name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
            </div>
          </div>

          {/* Specialty */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Specialty</label>
            <select value={selectedSpecialty} onChange={(e) => setSelectedSpecialty(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
              <option value="">All Specialties</option>
              <option value="General Medicine">General Medicine</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="Dermatology">Dermatology</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="ENT">ENT</option>
              <option value="Ophthalmology">Ophthalmology</option>
              <option value="Gynecology">Gynecology</option>
            </select>
          </div>

          {/* Clinic Hospital */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hospital Affiliation</label>
            <select value={selectedHosp} onChange={(e) => setSelectedHosp(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
              <option value="">All Hospitals</option>
              <option value="__independent__">Independent / Private Clinics</option>
              {hospitals.map((hosp) => (<option key={hosp.hospitalId} value={hosp.hospitalId}>
                  {hosp.name}
                </option>))}
            </select>
          </div>

          {/* Min Experience */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Min Experience</label>
              <span className="text-medical-600 font-bold">{minExp}+ Years</span>
            </div>
            <select value={minExp} onChange={(e) => setMinExp(Number(e.target.value))} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
              <option value={0}>Any Experience</option>
              <option value={5}>5+ Years</option>
              <option value={10}>10+ Years</option>
              <option value={15}>15+ Years</option>
              <option value={20}>20+ Years</option>
            </select>
          </div>
        </div>

        {/* Right Column: Listing Cards (Span 9) */}
        <div className="lg:col-span-9">
          {loading ? (<div className="text-center py-12 text-slate-500 animate-pulse">Loading clinicians directory...</div>) : filteredDoctors.length > 0 ? (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDoctors.map((doc) => {
                const hosp = hospitals.find(h => h.hospitalId === doc.hospitalId);
                return (<div key={doc.doctorId} className="bg-white border border-slate-200 hover:shadow-lg hover:-translate-y-0.5 rounded-3xl p-5 flex flex-col transition-all duration-200 dark:bg-slate-900 dark:border-slate-800">
                    {/* Header profile image info */}
                    <div className="flex gap-4 items-start">
                      <div className="w-14 h-14 rounded-full overflow-hidden flex-shrink-0 bg-slate-100">
                        <img src={doc.imageUrl} alt={doc.name} className="w-full h-full object-cover"/>
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-extrabold text-slate-800 text-sm leading-tight dark:text-white">
                          {doc.name}
                        </h4>
                        <p className="text-xs text-medical-600 font-bold">{doc.specialization}</p>
                        <p className="text-[10px] text-slate-400">{doc.qualification}</p>
                      </div>
                    </div>

                    {/* Middle details */}
                    <div className="space-y-1.5 my-5 flex-grow text-xs text-slate-650 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400"/>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{doc.rating} Rating</span>
                        <span>•</span>
                        <span>{doc.experience} Years Exp</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-450"/>
                        <span className="truncate">{hosp?.name || doc.clinicName || (doc.hospitalId === 'independent' ? 'Independent / Online Consultation' : 'Private Clinic')}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-300">
                        <span>Consultation Fee:</span>
                        <span className="text-medical-650 font-bold">${doc.consultationFee}</span>
                      </div>
                    </div>

                    <button onClick={() => handleOpenBooking(doc)} className="w-full py-2.5 bg-medical-500 hover:bg-medical-600 text-white font-bold rounded-xl text-center text-xs shadow-md shadow-medical-100 mt-auto">
                      Book Visit
                    </button>
                  </div>);
            })}
            </div>) : (<div className="bg-white border border-slate-200 rounded-3xl py-12 text-center dark:bg-slate-900 dark:border-slate-800">
              <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2"/>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No doctors match your criteria.</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting the specialty dropdown or selecting other hospitals.</p>
            </div>)}
        </div>

      </div>

      {/* APPOINTMENT BOOKING MODAL */}
      {showBookingModal && selectedDoctor && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md dark:bg-slate-900 dark:border-slate-800 shadow-2xl relative">
            <button onClick={() => setShowBookingModal(false)} className="absolute right-4 top-4 text-slate-450 hover:text-slate-650">
              <X className="w-6 h-6"/>
            </button>

            <h3 className="font-extrabold text-slate-850 text-lg dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              Schedule Appointment
            </h3>

            {bookingSuccess ? (<div className="py-8 text-center space-y-2">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto animate-bounce"/>
                <h4 className="font-bold text-slate-800 dark:text-white">Appointment Reserved!</h4>
                <p className="text-xs text-slate-455">Redirecting to your calendar schedules...</p>
              </div>) : (<form onSubmit={handleBookAppointment} className="space-y-4">
                
                {bookingError && (<p className="text-xs text-red-500 bg-red-50 border border-red-100 p-2.5 rounded-xl">
                    {bookingError}
                  </p>)}

                <div className="text-xs bg-slate-50 border border-slate-100 rounded-xl p-3 dark:bg-slate-800 dark:border-slate-750">
                  <p><strong>Doctor:</strong> {selectedDoctor.name}</p>
                  <p className="mt-0.5"><strong>Specialization:</strong> {selectedDoctor.specialization}</p>
                  <p className="mt-0.5"><strong>Fee:</strong> ${selectedDoctor.consultationFee}</p>
                </div>

                {/* Select Date */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Consultation Date</label>
                  <input type="date" required min={new Date().toISOString().split('T')[0]} value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>

                {/* Select Time Slot */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider">Available Slot</label>
                  <select required value={bookingSlot} onChange={(e) => setBookingSlot(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
                    <option value="">Select Time Slot</option>
                    {selectedDoctor.availability.slots.map((slot) => (<option key={slot} value={slot}>
                        {slot}
                      </option>))}
                  </select>
                </div>

                {/* Reason description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider">Reason for Visit</label>
                  <input type="text" required placeholder="e.g. chronic knee pain, high fever..." value={bookingReason} onChange={(e) => setBookingReason(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>

                <button type="submit" disabled={submittingBooking} className="w-full py-3 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350">
                  {submittingBooking ? 'Reserving Slot...' : 'Confirm Appointment Booking'}
                </button>
              </form>)}
          </div>
        </div>)}
    </div>);
};
