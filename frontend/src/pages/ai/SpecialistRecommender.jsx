import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, ShieldAlert, Sparkles, Stethoscope, Hospital, CheckCircle, RefreshCw, X } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const SpecialistRecommender = () => {
    const navigate = useNavigate();
    const { user } = useAppSelector((state) => state.auth);
    const [symptoms, setSymptoms] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    // Booking Modal States (Unified flow integration)
    const [showBookingModal, setShowBookingModal] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingSlot, setBookingSlot] = useState('');
    const [bookingReason, setBookingReason] = useState('');
    const [bookingError, setBookingError] = useState(null);
    const [bookingSuccess, setBookingSuccess] = useState(false);
    const [submittingBooking, setSubmittingBooking] = useState(false);
    const handleRecommendSubmit = async (e) => {
        e.preventDefault();
        if (!symptoms.trim()) {
            setError("Please describe what symptoms you are experiencing.");
            return;
        }
        try {
            setLoading(true);
            setError(null);
            setResult(null);
            // Call FastAPI symptom classifier recommendation endpoint
            const formData = new FormData();
            formData.append("symptoms", symptoms);
            const res = await axios.post(`${API_URL}/symptoms/recommend`, formData);
            if (res.data.success) {
                setResult(res.data.data);
            }
        }
        catch (err) {
            setError(err.response?.data?.error?.message || "Failed to analyze symptoms description.");
        }
        finally {
            setLoading(false);
        }
    };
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
        setBookingReason(symptoms); // Auto-fill symptom description into appointment reason!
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
    return (<div className="space-y-8 dark:text-slate-100 w-full pb-12">
      {/* Header section */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Heart className="w-6 h-6 text-medical-500"/>
          <span className="text-xs font-bold text-slate-450 uppercase tracking-wider">AI Symptom Assessment & Specialist Triage</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">Smart Specialist Recommender</h1>
        <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
          Describe what you are experiencing — AI first explains what your symptoms suggest, then recommends the right specialist and doctors.
        </p>
      </div>

      {/* Main Grid: Input Form left, recommendations result right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: SYMPTOM FORM (Span 5) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 space-y-5 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-slate-850 dark:text-white text-sm">
            What are you experiencing?
          </h3>
          <form onSubmit={handleRecommendSubmit} className="space-y-4">
            {error && (<p className="text-xs text-red-500 bg-red-50 border border-red-100 p-2.5 rounded-xl">
                {error}
              </p>)}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider block">Symptom Description</label>
              <textarea required rows={5} placeholder="Describe your pain, location, or triggers (e.g. 'I have had a severe throbbing headache behind my eyes for two days accompanied by mild dizziness...')" value={symptoms} onChange={(e) => setSymptoms(e.target.value)} className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
            </div>

            <button type="submit" disabled={loading || !symptoms.trim()} className="w-full py-3 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 transition-colors disabled:bg-slate-350 disabled:shadow-none flex items-center justify-center gap-1.5">
              {loading ? (<>
                  <RefreshCw className="w-4 h-4 animate-spin"/>
                  Evaluating Symptoms...
                </>) : 'Analyze & Recommend Specialist'}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: RECOMMENDATIONS PANEL (Span 7) */}
        <div className="lg:col-span-7 space-y-6">
          {result ? (<div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 space-y-6 shadow-md">
              {/* STEP 1: PROBLEM / CONDITION EXPLANATION FIRST */}
              <div className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold text-medical-600 uppercase tracking-wider">Step 1 • Symptom Assessment</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${result.analyzerSource && result.analyzerSource !== 'local-fallback'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>
                      {result.analyzerSource === 'local-fallback' ? 'Offline Fallback' : (result.analyzerSource || 'gemini-2.5-flash')}
                    </span>
                  </div>
                  {result.urgency && (<span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${result.urgency === 'high'
                    ? 'bg-red-100 text-red-700 border border-red-200'
                    : result.urgency === 'moderate'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>
                      {result.urgency} urgency
                    </span>)}
                </div>

                {result.urgency === 'high' && (<div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 dark:bg-red-950/30 dark:border-red-900">
                    <div className="flex items-start gap-2 text-xs text-red-800 dark:text-red-200">
                      <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5"/>
                      <span>Your symptoms may need urgent medical evaluation.</span>
                    </div>
                    <Link to="/emergency" className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold whitespace-nowrap">
                      Emergency Care
                    </Link>
                  </div>)}

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2.5 dark:bg-slate-800/60 dark:border-slate-700">
                  <h3 className="text-sm font-extrabold text-slate-850 dark:text-white">What Your Description Indicates</h3>
                  <p className="text-xs leading-relaxed text-slate-650 dark:text-slate-300">
                    {result.conditionSummary || result.reason}
                  </p>
                  {result.possibleCauses && result.possibleCauses.length > 0 && (<div className="pt-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Possible Causes to Discuss with a Doctor</p>
                      <div className="flex flex-wrap gap-1.5">
                        {result.possibleCauses.map((cause, idx) => (<span key={idx} className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300">
                            {cause}
                          </span>))}
                      </div>
                    </div>)}
                </div>

                {((result.selfCareTips && result.selfCareTips.length > 0) || (result.warningSigns && result.warningSigns.length > 0)) && (<div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {result.selfCareTips && result.selfCareTips.length > 0 && (<div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl space-y-1 dark:bg-emerald-950/20 dark:border-emerald-900">
                        <h4 className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider dark:text-emerald-400">Safe Next Steps</h4>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-650 dark:text-slate-300">
                          {result.selfCareTips.map((tip, i) => (<li key={i}>{tip}</li>))}
                        </ul>
                      </div>)}
                    {result.warningSigns && result.warningSigns.length > 0 && (<div className="p-3 bg-amber-50 border border-amber-100 rounded-xl space-y-1 dark:bg-amber-950/20 dark:border-amber-900">
                        <h4 className="text-[10px] font-bold text-amber-800 uppercase tracking-wider dark:text-amber-300">Warning Signs</h4>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-900 dark:text-amber-200">
                          {result.warningSigns.map((sign, i) => (<li key={i}>{sign}</li>))}
                        </ul>
                      </div>)}
                  </div>)}
              </div>

              {/* STEP 2: SPECIALIST & DOCTOR RECOMMENDATION */}
              <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-medical-600 uppercase tracking-wider">Step 2 • Recommended Specialist</p>
                  <h3 className="text-xl font-extrabold text-slate-850 dark:text-white leading-tight">
                    {result.subSpecialist && result.subSpecialist !== result.specialty
                    ? `${result.subSpecialist} (${result.specialty})`
                    : result.specialty}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Match Confidence</span>
                  <span className="text-lg font-black text-medical-600">{Math.round(result.confidence * 100)}%</span>
                </div>
              </div>

              {/* Why this specialist */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-450 uppercase tracking-wider">Why This Specialist</h4>
                <p className="text-xs leading-relaxed text-slate-655 dark:text-slate-400">{result.reason}</p>
              </div>

              {/* UNIFIED CARE PIPELINE: RECOMMENDED DOCTORS */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-850 text-sm dark:text-white flex items-center gap-1">
                  <Stethoscope className="w-4 h-4 text-medical-500"/>
                  Matching Specialist Clinicians
                </h4>
                {result.recommendedDoctors.length > 0 ? (<div className="space-y-3">
                    {result.recommendedDoctors.map((doc) => (<div key={doc.doctorId} className="p-3 border border-slate-100 rounded-xl flex items-center justify-between gap-3 dark:border-slate-800">
                        <div className="overflow-hidden">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{doc.name}</p>
                          <p className="text-[10px] text-slate-400">{doc.qualification} • {doc.hospitalName}</p>
                        </div>
                        <button onClick={() => handleOpenBooking(doc)} className="px-3.5 py-1.5 bg-medical-500 hover:bg-medical-600 text-white rounded-lg text-xs font-bold shadow-md shadow-medical-100">
                          Book Visit
                        </button>
                      </div>))}
                  </div>) : (<p className="text-xs text-slate-450">No doctors registered in {result.specialty}.</p>)}
              </div>

              {/* RECOMMENDED HOSPITALS */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-850 text-sm dark:text-white flex items-center gap-1">
                  <Hospital className="w-4 h-4 text-medical-500"/>
                  Affiliated Clinical Centers
                </h4>
                {result.recommendedHospitals.length > 0 ? (<div className="space-y-3">
                    {result.recommendedHospitals.map((hosp) => (<div key={hosp.hospitalId} className="p-3 border border-slate-100 rounded-xl flex items-center justify-between gap-3 dark:border-slate-800">
                        <div className="overflow-hidden">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{hosp.name}</p>
                          <p className="text-[10px] text-slate-400">{hosp.address}</p>
                        </div>
                        <Link to={`/hospitals/${hosp.hospitalId}`} className="px-3 py-1.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300">
                          View Clinic
                        </Link>
                      </div>))}
                  </div>) : (<p className="text-xs text-slate-450">No clinics support {result.specialty}.</p>)}
              </div>
            </div>) : (<div className="bg-slate-50 border border-dashed border-slate-200 rounded-3xl py-24 px-6 text-center min-h-[320px] flex flex-col items-center justify-center dark:bg-slate-900/40 dark:border-slate-800">
              <Sparkles className="w-11 h-11 text-slate-300 mx-auto mb-3 animate-pulse"/>
              <p className="text-base font-semibold text-slate-500 dark:text-slate-400">Waiting for symptom description...</p>
              <p className="text-sm text-slate-400 mt-1.5 max-w-md mx-auto">
                Once analyzed, AI explains what your symptoms suggest and lists matching specialists and doctors.
              </p>
            </div>)}
        </div>

      </div>

      {/* APPOINTMENT BOOKING MODAL */}
      {showBookingModal && selectedDoctor && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md dark:bg-slate-900 dark:border-slate-800 shadow-2xl relative">
            <button onClick={() => setShowBookingModal(false)} className="absolute right-4 top-4 text-slate-450 hover:text-slate-650">
              <X className="w-6 h-6"/>
            </button>

            <h3 className="font-extrabold text-slate-855 text-lg dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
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
                  <input type="text" required placeholder="Describe symptoms..." value={bookingReason} onChange={(e) => setBookingReason(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>

                <button type="submit" disabled={submittingBooking} className="w-full py-3 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350">
                  {submittingBooking ? 'Reserving Slot...' : 'Confirm Appointment Booking'}
                </button>
              </form>)}
          </div>
        </div>)}
    </div>);
};
