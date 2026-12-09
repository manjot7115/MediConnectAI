import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, FileText, Star, MessageSquare, X } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const PatientAppointments = () => {
    const { user } = useAppSelector((state) => state.auth);
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    // Review Modal States
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [reviewApp, setReviewApp] = useState(null);
    const [reviewType, setReviewType] = useState('doctor');
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);
    const [reviewError, setReviewError] = useState(null);
    // View Notes States
    const [showNotesModal, setShowNotesModal] = useState(false);
    const [selectedAppForNotes, setSelectedAppForNotes] = useState(null);
    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        fetchAppointments();
    }, [user, navigate]);
    const fetchAppointments = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${API_URL}/appointments?patient_id=${user?.id}`);
            if (res.data.success) {
                setAppointments(res.data.data);
            }
        }
        catch (err) {
            console.error('Failed to fetch appointments:', err);
        }
        finally {
            setLoading(false);
        }
    };
    const handleCancelAppointment = async (appId) => {
        if (!window.confirm("Are you sure you want to cancel this appointment request?"))
            return;
        try {
            const res = await axios.patch(`${API_URL}/appointments/${appId}`, {
                status: 'cancelled'
            });
            if (res.data.success) {
                fetchAppointments();
            }
        }
        catch (err) {
            console.error('Failed to cancel appointment:', err);
        }
    };
    const openReviewModal = (app, type) => {
        setReviewApp(app);
        setReviewType(type);
        setRating(5);
        setComment('');
        setReviewError(null);
        setShowReviewModal(true);
    };
    const handlePostReview = async (e) => {
        e.preventDefault();
        if (!reviewApp || !comment.trim())
            return;
        try {
            setSubmittingReview(true);
            setReviewError(null);
            const targetId = reviewType === 'doctor' ? reviewApp.doctorId : reviewApp.hospitalId;
            const res = await axios.post(`${API_URL}/reviews`, {
                appointmentId: reviewApp.appointmentId,
                targetId,
                targetType: reviewType,
                rating,
                comment
            });
            if (res.data.success) {
                setShowReviewModal(false);
                setReviewApp(null);
                alert("Review posted successfully! Thank you.");
            }
        }
        catch (err) {
            setReviewError(err.response?.data?.error?.message || "Failed to submit review.");
        }
        finally {
            setSubmittingReview(false);
        }
    };
    if (!user)
        return null;
    return (<div className="space-y-8 dark:text-slate-100 pb-12">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">My Consultations Calendar</h1>
        <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
          Track upcoming appointments, view doctor medical reports, and leave clinical clinic feedback.
        </p>
      </div>

      {loading ? (<div className="text-center py-12 text-slate-505 animate-pulse">Loading appointments catalog...</div>) : appointments.length > 0 ? (<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {appointments.map((app) => (<div key={app.appointmentId} className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4 dark:bg-slate-900 dark:border-slate-800 hover:shadow-md transition-shadow duration-200">
              {/* Card Header Status */}
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className={`inline-flex px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full border ${app.status === 'confirmed'
                    ? 'bg-emerald-50 border-emerald-100 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900'
                    : app.status === 'pending'
                        ? 'bg-amber-50 border-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900'
                        : app.status === 'completed'
                            ? 'bg-blue-50 border-blue-100 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900'
                            : 'bg-slate-100 border-slate-200 text-slate-550 dark:bg-slate-800 dark:text-slate-400'}`}>
                    {app.status}
                  </span>
                  <p className="text-[10px] text-slate-400">ID: {app.appointmentId}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-800 dark:text-white">{app.date}</p>
                  <p className="text-xs font-semibold text-medical-600 mt-0.5">{app.timeSlot}</p>
                </div>
              </div>

              {/* Consultation Details */}
              <div className="space-y-1 text-xs">
                <p className="text-slate-800 dark:text-slate-200">
                  <strong>Consultant:</strong> {app.doctorName}
                </p>
                <p className="text-slate-450 dark:text-slate-400 text-[11px]">
                  {app.doctorSpecialty} • {app.hospitalName}
                </p>
                <p className="text-slate-600 dark:text-slate-400 italic">
                  Reason: "{app.reason}"
                </p>
              </div>

              {/* Action Buttons Panel */}
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 flex-wrap justify-between">
                <div>
                  {(app.status === 'pending' || app.status === 'confirmed') && (<button onClick={() => handleCancelAppointment(app.appointmentId)} className="px-3.5 py-1.5 border border-red-200 hover:bg-red-50 text-red-500 rounded-xl text-xs font-semibold dark:border-red-950 dark:hover:bg-red-950/20">
                      Cancel Booking
                    </button>)}
                  {app.status === 'completed' && (<div className="flex gap-2">
                      <button onClick={() => {
                        setSelectedAppForNotes(app);
                        setShowNotesModal(true);
                    }} className="px-3.5 py-1.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold dark:bg-slate-800 dark:border-slate-750 dark:text-slate-300 flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5"/>
                        Clinical Report
                      </button>
                    </div>)}
                </div>

                {app.status === 'completed' && (<div className="flex gap-1.5 flex-wrap">
                    <button onClick={() => openReviewModal(app, 'doctor')} className="px-3 py-1.5 bg-medical-50 hover:bg-medical-100 text-medical-600 rounded-lg text-[10px] font-bold dark:bg-medical-950/30 dark:text-medical-400 flex items-center gap-0.5">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-400"/>
                      Review Doctor
                    </button>
                    <button onClick={() => openReviewModal(app, 'hospital')} className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-350 flex items-center gap-0.5">
                      <MessageSquare className="w-3 h-3 text-slate-400"/>
                      Review Clinic
                    </button>
                  </div>)}
              </div>
            </div>))}
        </div>) : (<div className="bg-white border border-slate-200 rounded-3xl py-12 text-center dark:bg-slate-900 dark:border-slate-800">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-bounce"/>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No scheduled appointments found.</p>
          <p className="text-xs text-slate-400 mt-1">Book consultations by visiting doctors or hospital catalog panels.</p>
        </div>)}

      {/* VERIFIED REVIEW SUBMISSION MODAL */}
      {showReviewModal && reviewApp && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md dark:bg-slate-900 dark:border-slate-800 shadow-2xl relative">
            <button onClick={() => {
                setShowReviewModal(false);
                setReviewApp(null);
            }} className="absolute right-4 top-4 text-slate-450 hover:text-slate-650">
              <X className="w-6 h-6"/>
            </button>

            <h3 className="font-extrabold text-slate-850 text-lg dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4 flex items-center gap-1">
              <Star className="w-5 h-5 text-amber-500 fill-amber-450"/>
              Write Verified Review
            </h3>

            {reviewError && (<p className="text-xs text-red-500 bg-red-50 p-2 border border-red-100 rounded-xl mb-3">
                {reviewError}
              </p>)}

            <div className="text-xs bg-slate-50 border border-slate-100 rounded-xl p-3 mb-4 dark:bg-slate-800 dark:border-slate-750">
              <p><strong>Care Item:</strong> {reviewType === 'doctor' ? reviewApp.doctorName : reviewApp.hospitalName}</p>
              <p className="mt-0.5"><strong>Date:</strong> {reviewApp.date}</p>
            </div>

            <form onSubmit={handlePostReview} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider block">Rating Star Scale</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (<button key={star} type="button" onClick={() => setRating(star)} className="focus:outline-none">
                      <Star className={`w-7 h-7 ${star <= rating ? 'fill-amber-400 text-amber-450' : 'text-slate-300'}`}/>
                    </button>))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider block">Comments & Feedback</label>
                <textarea required rows={4} placeholder="How was your consultation experience? What went well or could be improved?..." value={comment} onChange={(e) => setComment(e.target.value)} className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
              </div>

              <button type="submit" disabled={submittingReview} className="w-full py-3 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350">
                {submittingReview ? 'Posting Review...' : 'Submit Feedback'}
              </button>
            </form>
          </div>
        </div>)}

      {/* VIEW CLINICAL NOTES MODAL */}
      {showNotesModal && selectedAppForNotes && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md dark:bg-slate-900 dark:border-slate-800 shadow-2xl relative">
            <button onClick={() => {
                setShowNotesModal(false);
                setSelectedAppForNotes(null);
            }} className="absolute right-4 top-4 text-slate-450 hover:text-slate-650">
              <X className="w-6 h-6"/>
            </button>

            <h3 className="font-extrabold text-slate-850 text-lg dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              Consultation Clinical Report
            </h3>

            <div className="space-y-4">
              <div className="text-xs bg-slate-50 border border-slate-100 rounded-xl p-3 dark:bg-slate-800 dark:border-slate-750 space-y-1">
                <p><strong>Consultant:</strong> {selectedAppForNotes.doctorName}</p>
                <p><strong>Specialty:</strong> {selectedAppForNotes.doctorSpecialty}</p>
                <p><strong>Hospital:</strong> {selectedAppForNotes.hospitalName}</p>
                <p><strong>Date & Time:</strong> {selectedAppForNotes.date} @ {selectedAppForNotes.timeSlot}</p>
              </div>

              <div className="space-y-1">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Clinical Notes</h4>
                <div className="p-3 bg-slate-50/50 border border-slate-150 rounded-xl text-xs leading-relaxed dark:bg-slate-800/20 dark:border-slate-800">
                  {selectedAppForNotes.notes || "No additional consultation details added by doctor."}
                </div>
              </div>

              {selectedAppForNotes.prescriptionUrl && (<div className="pt-2">
                  <a href={selectedAppForNotes.prescriptionUrl} target="_blank" rel="noopener noreferrer" className="w-full text-center py-2.5 bg-medical-500 hover:bg-medical-600 text-white font-bold rounded-xl text-xs shadow-md shadow-medical-100 block">
                    Download Prescription File
                  </a>
                </div>)}
            </div>
          </div>
        </div>)}
    </div>);
};
