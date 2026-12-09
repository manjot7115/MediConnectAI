import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Star, MapPin, Phone, Clock, ShieldAlert, CheckCircle, Info, ChevronRight, X } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const HospitalDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAppSelector((state) => state.auth);
    const [hospital, setHospital] = useState(null);
    const [doctors, setDoctors] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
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
        const fetchHospitalDetails = async () => {
            try {
                setLoading(true);
                // Get hospital info
                const hospRes = await axios.get(`${API_URL}/hospitals/${id}`);
                if (hospRes.data.success) {
                    setHospital(hospRes.data.data);
                }
                // Get doctors affiliated to this hospital
                const docRes = await axios.get(`${API_URL}/doctors?hospital_id=${id}`);
                if (docRes.data.success) {
                    setDoctors(docRes.data.data);
                }
                // Get reviews for this hospital
                const revRes = await axios.get(`${API_URL}/reviews?target_id=${id}&target_type=hospital`);
                if (revRes.data.success) {
                    setReviews(revRes.data.data);
                }
            }
            catch (err) {
                console.error('Failed to load hospital details:', err);
            }
            finally {
                setLoading(false);
            }
        };
        if (id)
            fetchHospitalDetails();
    }, [id]);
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
                hospitalId: id,
                date: bookingDate,
                timeSlot: bookingSlot,
                reason: bookingReason
            });
            if (res.data.success) {
                setBookingSuccess(true);
                setTimeout(() => {
                    setShowBookingModal(false);
                    // Redirect to patient appointments view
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
    if (loading) {
        return <div className="text-center py-12 text-slate-500 animate-pulse">Loading hospital profiles...</div>;
    }
    if (!hospital) {
        return (<div className="text-center py-12 text-red-500">
        Hospital not found.
        <Link to="/hospitals" className="block text-medical-600 underline text-sm mt-2">Back to discovery</Link>
      </div>);
    }
    return (<div className="space-y-8 dark:text-slate-100 max-w-5xl mx-auto pb-12">
      {/* Hospital cover section */}
      <div className="relative h-64 md:h-80 rounded-3xl overflow-hidden shadow-lg">
        <img src={hospital.imageUrl} alt={hospital.name} className="w-full h-full object-cover"/>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
        <div className="absolute bottom-6 left-6 md:left-10 text-white space-y-2">
          <div className="flex gap-2 items-center flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-medical-500 text-white px-2 py-0.5 rounded-full">
              Hospital ID: {hospital.hospitalId}
            </span>
            {hospital.emergencyAvailable && (<span className="text-[10px] font-extrabold uppercase bg-red-500 text-white px-2 py-0.5 rounded-full flex items-center gap-0.5 animate-pulse">
                <ShieldAlert className="w-3.5 h-3.5"/> Emergency Active
              </span>)}
          </div>
          <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">{hospital.name}</h1>
          <p className="text-slate-200 text-xs md:text-sm flex items-center gap-1">
            <MapPin className="w-4 h-4 text-slate-350"/>
            {hospital.address}
          </p>
        </div>
      </div>

      {/* Info widgets block */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-150 rounded-2xl p-4 dark:bg-slate-900 dark:border-slate-800 flex items-center gap-3">
          <Clock className="w-6 h-6 text-medical-500"/>
          <div>
            <p className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Visiting Hours</p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{hospital.visitingHours}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-150 rounded-2xl p-4 dark:bg-slate-900 dark:border-slate-800 flex items-center gap-3">
          <Phone className="w-6 h-6 text-medical-500"/>
          <div>
            <p className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Contact Number</p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{hospital.phone}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-150 rounded-2xl p-4 dark:bg-slate-900 dark:border-slate-800 flex items-center gap-3">
          <Star className="w-6 h-6 text-amber-500 fill-amber-450"/>
          <div>
            <p className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Aggregate Rating</p>
            <p className="text-xs font-bold text-slate-850 dark:text-slate-200 mt-0.5">{hospital.rating} out of 5</p>
          </div>
        </div>
      </div>

      {/* TABS CONTROLLER */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden dark:bg-slate-900 dark:border-slate-800 shadow-sm">
        {/* Nav tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 text-sm font-semibold select-none flex-wrap">
          {['overview', 'departments', 'doctors', 'reviews'].map((tab) => (<button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 md:flex-none px-6 py-4 border-b-2 font-bold capitalize transition-all duration-150 ${activeTab === tab
                ? 'border-medical-500 text-medical-600 bg-slate-50/50 dark:bg-slate-850 dark:text-medical-400'
                : 'border-transparent text-slate-500 hover:text-slate-750 hover:bg-slate-50/30'}`}>
              {tab}
            </button>))}
        </div>

        {/* Tab Canvas Area */}
        <div className="p-6">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (<div className="space-y-6">
              <div className="space-y-2">
                <h3 className="font-bold text-slate-800 text-base dark:text-white flex items-center gap-1.5">
                  <Info className="w-4.5 h-4.5 text-medical-500"/>
                  About the Facility
                </h3>
                <p className="text-xs leading-relaxed text-slate-550 dark:text-slate-400">
                  {hospital.name} is a state-of-the-art medical center offering full diagnostic services, inpatient beds, and clinical consultations across numerous departments. Equipped with premium diagnostics technology, emergency operations coordinates, and leading physicians.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-slate-850 text-sm dark:text-white">Amenity Facilities</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {hospital.facilities.map((fac) => (<div key={fac} className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs dark:bg-slate-800 dark:border-slate-750">
                      <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0"/>
                      <span className="font-semibold text-slate-700 dark:text-slate-350">{fac}</span>
                    </div>))}
                </div>
              </div>
            </div>)}

          {/* TAB 2: DEPARTMENTS */}
          {activeTab === 'departments' && (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {hospital.departments.map((dept) => (<div key={dept} className="p-4 border border-slate-150 rounded-xl flex items-center justify-between dark:border-slate-800">
                  <span className="font-bold text-slate-800 text-sm dark:text-slate-200">{dept}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400"/>
                </div>))}
            </div>)}

          {/* TAB 3: DOCTORS DIRECTORY */}
          {activeTab === 'doctors' && (<div className="space-y-4">
              {doctors.length > 0 ? (doctors.map((doc) => (<div key={doc.doctorId} className="p-4 border border-slate-150 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 flex-shrink-0">
                        <img src={doc.imageUrl} alt={doc.name} className="w-full h-full object-cover"/>
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-white">{doc.name}</h4>
                        <p className="text-xs text-slate-400">{doc.specialization} • {doc.qualification}</p>
                        <p className="text-[10px] font-bold text-slate-500 mt-1">{doc.experience} Years Experience • {doc.rating} ★</p>
                      </div>
                    </div>
                    
                    <button onClick={() => handleOpenBooking(doc)} className="w-full md:w-auto px-4 py-2 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-xs font-bold shadow-md shadow-medical-100">
                      Book Appointment
                    </button>
                  </div>))) : (<p className="text-slate-500 text-xs py-4 text-center">No doctors currently registered at this hospital.</p>)}
            </div>)}

          {/* TAB 4: REVIEWS */}
          {activeTab === 'reviews' && (<div className="space-y-4">
              {reviews.length > 0 ? (reviews.map((rev) => (<div key={rev.reviewId} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 dark:bg-slate-800/40 dark:border-slate-800">
                    <div className="flex justify-between items-center text-xs">
                      <strong className="text-slate-800 dark:text-slate-200">{rev.patientName}</strong>
                      <span className="text-slate-400">{rev.createdAt.slice(0, 10)}</span>
                    </div>
                    <div className="flex gap-1 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (<Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-450"/>))}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">"{rev.comment}"</p>
                  </div>))) : (<div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl dark:border-slate-800">
                  No verified patient reviews posted yet.
                </div>)}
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
                <p className="text-xs text-slate-450">Redirecting to your calendar schedules...</p>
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
