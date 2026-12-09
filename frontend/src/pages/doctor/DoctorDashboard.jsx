import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Check, X, Clock, FileText, CheckCircle, AlertCircle, User } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const DoctorDashboard = () => {
    const { user } = useAppSelector((state) => state.auth);
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [sharedRecords, setSharedRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    // Modal State for Complete Consultation
    const [showCompleteModal, setShowCompleteModal] = useState(false);
    const [selectedApp, setSelectedApp] = useState(null);
    const [notes, setNotes] = useState('');
    const [prescUrl, setPrescUrl] = useState('');
    const [savingConsult, setSavingConsult] = useState(false);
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
            const [appRes, recRes] = await Promise.all([
                axios.get(`${API_URL}/appointments?doctor_id=${user?.id}`),
                axios.get(`${API_URL}/records?doctor_id=${user?.id}`)
            ]);
            if (appRes.data.success) {
                setAppointments(appRes.data.data);
            }
            if (recRes.data.success) {
                setSharedRecords(recRes.data.data);
            }
        }
        catch (err) {
            console.error('Failed to load appointments:', err);
        }
        finally {
            setLoading(false);
        }
    };
    const handleUpdateStatus = async (appId, status, customNotes = '', customPresc = '') => {
        try {
            const res = await axios.patch(`${API_URL}/appointments/${appId}`, {
                status,
                notes: customNotes,
                prescriptionUrl: customPresc
            });
            if (res.data.success) {
                // Refresh local appointments list
                fetchAppointments();
            }
        }
        catch (err) {
            console.error('Failed to update status:', err);
        }
    };
    const openCompleteModal = (app) => {
        setSelectedApp(app);
        setNotes(app.notes || '');
        setPrescUrl(app.prescriptionUrl || '');
        setShowCompleteModal(true);
    };
    const handleSaveConsultation = async (e) => {
        e.preventDefault();
        if (!selectedApp)
            return;
        try {
            setSavingConsult(true);
            await handleUpdateStatus(selectedApp.appointmentId, 'completed', notes, prescUrl);
            setShowCompleteModal(false);
            setSelectedApp(null);
            setNotes('');
            setPrescUrl('');
        }
        catch (err) {
            console.error('Failed to save consultation notes:', err);
        }
        finally {
            setSavingConsult(false);
        }
    };
    if (!user)
        return null;
    // Derive stats
    const pendingCount = appointments.filter(a => a.status === 'pending').length;
    const confirmedCount = appointments.filter(a => a.status === 'confirmed').length;
    const completedCount = appointments.filter(a => a.status === 'completed').length;
    return (<div className="space-y-8 dark:text-slate-100">
      {/* Welcome Board */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 dark:bg-slate-900 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">Doctor Console</h1>
          <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
            Logged in as <strong className="text-slate-700 dark:text-slate-350">{user.displayName}</strong>. Manage pending visit requests, consultation notes, and your profile.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/dashboard/doctor/appointments" className="px-4 py-2 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5">
            <Calendar className="w-4 h-4"/>
            All Appointments
          </Link>
          <Link to="/dashboard/doctor/profile" className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 dark:bg-slate-800 dark:text-slate-200">
            <User className="w-4 h-4"/>
            Edit Profile & Slots
          </Link>
        </div>
      </div>

      {/* Counters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-150 p-5 rounded-2xl flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Pending Approvals</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white mt-1">{pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center dark:bg-amber-950/20">
            <Clock className="w-5 h-5 animate-pulse"/>
          </div>
        </div>

        <div className="bg-white border border-slate-150 p-5 rounded-2xl flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Confirmed Active</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white mt-1">{confirmedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center dark:bg-medical-950/20">
            <Calendar className="w-5 h-5"/>
          </div>
        </div>

        <div className="bg-white border border-slate-150 p-5 rounded-2xl flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Completed Consultations</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white mt-1">{completedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center dark:bg-emerald-950/20">
            <CheckCircle className="w-5 h-5"/>
          </div>
        </div>
      </div>

      {/* Appointments List Panel */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800">
        <h3 className="text-base font-bold text-slate-800 dark:text-white mb-6">
          Patient Appointment Requests
        </h3>

        {loading ? (<div className="animate-pulse space-y-4 py-3">
            <div className="h-6 bg-slate-100 rounded w-1/4"></div>
            <div className="h-10 bg-slate-100 rounded"></div>
            <div className="h-10 bg-slate-100 rounded"></div>
          </div>) : appointments.length > 0 ? (<div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider dark:border-slate-800">
                  <th className="pb-3 pr-4">Patient Name</th>
                  <th className="pb-3 px-4">Date & Slot</th>
                  <th className="pb-3 px-4">Reason for Visit</th>
                  <th className="pb-3 px-4">Status</th>
                  <th className="pb-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                {appointments.map((app) => (<tr key={app.appointmentId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-4 pr-4 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-medical-50 text-medical-600 font-bold flex items-center justify-center dark:bg-medical-950/20">
                        {app.patientName.charAt(0)}
                      </div>
                      {app.patientName}
                    </td>
                    <td className="py-4 px-4 font-medium">
                      <div className="text-slate-800 dark:text-slate-200">{app.date}</div>
                      <div className="text-xs text-medical-600 mt-0.5">{app.timeSlot}</div>
                    </td>
                    <td className="py-4 px-4 text-slate-500 max-w-xs truncate dark:text-slate-450" title={app.reason}>
                      "{app.reason}"
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-bold uppercase rounded-full border ${app.status === 'confirmed'
                    ? 'bg-emerald-50 border-emerald-100 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900'
                    : app.status === 'pending'
                        ? 'bg-amber-50 border-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900'
                        : app.status === 'completed'
                            ? 'bg-blue-50 border-blue-100 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900'
                            : 'bg-slate-100 border-slate-200 text-slate-550 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'}`}>
                        {app.status}
                      </span>
                    </td>
                    <td className="py-4 pl-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {app.status === 'pending' && (<>
                            <button onClick={() => handleUpdateStatus(app.appointmentId, 'confirmed')} className="p-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 text-emerald-750 rounded-lg transition-colors" title="Confirm Appointment">
                              <Check className="w-4 h-4"/>
                            </button>
                            <button onClick={() => handleUpdateStatus(app.appointmentId, 'cancelled')} className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-100 text-red-750 rounded-lg transition-colors" title="Cancel Request">
                              <X className="w-4 h-4"/>
                            </button>
                          </>)}
                        {app.status === 'confirmed' && (<button onClick={() => openCompleteModal(app)} className="px-3 py-1.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-xs font-bold shadow-md shadow-medical-100 flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5"/>
                            Complete Consultation
                          </button>)}
                        {app.status === 'completed' && (<button onClick={() => openCompleteModal(app)} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold dark:bg-slate-800 dark:border-slate-750 dark:text-slate-300">
                            View Notes
                          </button>)}
                      </div>
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>) : (<div className="py-12 border border-dashed border-slate-200 rounded-2xl text-center dark:border-slate-800">
            <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2"/>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold">No appointments found.</p>
            <p className="text-xs text-slate-400 mt-1">Patients will see your profile directories to reserve slots.</p>
          </div>)}
      </div>

      {/* Shared Patient Reports */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              Shared Patient Reports
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Reports uploaded by patients who tagged you as their clinician.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-medical-50 text-medical-600 dark:bg-medical-950/30 dark:text-medical-300">
            {sharedRecords.length} {sharedRecords.length === 1 ? 'Report' : 'Reports'}
          </span>
        </div>

        {loading ? (<div className="animate-pulse space-y-3 py-2">
            <div className="h-10 bg-slate-100 rounded"></div>
          </div>) : sharedRecords.length > 0 ? (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sharedRecords.map((rec) => (<div key={rec.recordId} className="p-4 border border-slate-100 rounded-2xl flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40 dark:border-slate-800">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-medical-500 flex-shrink-0 dark:bg-slate-900 dark:border-slate-700">
                    <FileText className="w-5 h-5"/>
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="text-sm font-bold text-slate-800 dark:text-white truncate">{rec.title}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {rec.patientName} • {rec.category} • {rec.date}
                    </p>
                  </div>
                </div>
                <a href={`${API_URL}/records/download/${rec.recordId}`} target="_blank" rel="noopener noreferrer" className="px-3.5 py-1.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-xs font-bold flex-shrink-0">
                  View / Download
                </a>
              </div>))}
          </div>) : (<div className="py-8 border border-dashed border-slate-200 rounded-2xl text-center dark:border-slate-800">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-1.5"/>
            <p className="text-xs text-slate-400">No patient reports have been shared with you yet.</p>
          </div>)}
      </div>

      {/* COMPLETE CONSULTATION MODAL */}
      {showCompleteModal && selectedApp && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-lg dark:bg-slate-900 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <h3 className="font-extrabold text-slate-850 text-lg dark:text-white">
                {selectedApp.status === 'completed' ? 'Consultation Record' : 'Complete Patient Consultation'}
              </h3>
              <button onClick={() => setShowCompleteModal(false)} className="text-slate-450 hover:text-slate-650">
                <X className="w-6 h-6"/>
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3 dark:bg-slate-800 dark:border-slate-750">
                <p><strong>Patient:</strong> {selectedApp.patientName}</p>
                <p className="mt-1"><strong>Symptom:</strong> "{selectedApp.reason}"</p>
                <p className="mt-1"><strong>Scheduled Slot:</strong> {selectedApp.date} @ {selectedApp.timeSlot}</p>
              </div>

              <form onSubmit={handleSaveConsultation} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Clinical Notes & Guidance
                  </label>
                  <textarea required disabled={selectedApp.status === 'completed'} rows={4} placeholder="Enter diagnosis description, medicines to take, and next safety precautions..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 disabled:bg-slate-50 disabled:text-slate-550 dark:bg-slate-800 dark:border-slate-700"/>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Prescription Document Link / URL
                  </label>
                  <input type="text" disabled={selectedApp.status === 'completed'} placeholder="e.g. https://storage.googleapis.com/presc-3940.pdf" value={prescUrl} onChange={(e) => setPrescUrl(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 disabled:bg-slate-50 disabled:text-slate-550 dark:bg-slate-800 dark:border-slate-700"/>
                </div>

                {selectedApp.status !== 'completed' && (<div className="flex gap-3 justify-end pt-2">
                    <button type="button" onClick={() => setShowCompleteModal(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-650 rounded-xl text-sm font-semibold dark:border-slate-700 dark:hover:bg-slate-800">
                      Cancel
                    </button>
                    <button type="submit" disabled={savingConsult} className="px-5 py-2 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350">
                      {savingConsult ? 'Saving...' : 'Save Consultation'}
                    </button>
                  </div>)}
              </form>
            </div>
          </div>
        </div>)}
    </div>);
};
