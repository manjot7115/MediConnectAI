import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Check, X, FileText, AlertCircle, Search } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export const DoctorAppointments = () => {
    const { user } = useAppSelector((state) => state.auth);
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Complete Consultation Modal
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
            const res = await axios.get(`${API_URL}/appointments?doctor_id=${user?.id}`);
            if (res.data.success) {
                setAppointments(res.data.data);
            }
        } catch (err) {
            console.error('Failed to load appointments:', err);
        } finally {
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
                fetchAppointments();
            }
        } catch (err) {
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
        if (!selectedApp) return;
        try {
            setSavingConsult(true);
            await handleUpdateStatus(selectedApp.appointmentId, 'completed', notes, prescUrl);
            setShowCompleteModal(false);
            setSelectedApp(null);
            setNotes('');
            setPrescUrl('');
        } catch (err) {
            console.error('Failed to save consultation notes:', err);
        } finally {
            setSavingConsult(false);
        }
    };

    if (!user) return null;

    const filteredAppointments = appointments.filter((app) => {
        const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
        const q = searchQuery.trim().toLowerCase();
        const matchesQuery = !q
            || (app.patientName || '').toLowerCase().includes(q)
            || (app.reason || '').toLowerCase().includes(q)
            || (app.date || '').includes(q);
        return matchesStatus && matchesQuery;
    });

    return (
        <div className="space-y-6 dark:text-slate-100 pb-12">
            {/* Header */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 text-medical-600 text-xs font-bold uppercase tracking-wider mb-1">
                        <Calendar className="w-4 h-4" />
                        Appointments Schedule
                    </div>
                    <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">My Appointments</h1>
                    <p className="text-slate-500 text-sm mt-0.5 dark:text-slate-400">
                        Filter, confirm, complete consultations, and review patient visit history.
                    </p>
                </div>

                {/* Search Box */}
                <div className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                        type="text"
                        placeholder="Search patient, reason, date..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                    />
                </div>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex flex-wrap gap-2">
                {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => {
                    const count = status === 'all' ? appointments.length : appointments.filter((a) => a.status === status).length;
                    const active = statusFilter === status;
                    return (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize border transition-colors ${active
                                ? 'bg-medical-500 text-white border-medical-500 shadow-sm'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'}`}
                        >
                            {status} ({count})
                        </button>
                    );
                })}
            </div>

            {/* Table */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800">
                {loading ? (
                    <div className="animate-pulse space-y-4 py-3">
                        <div className="h-10 bg-slate-100 rounded" />
                        <div className="h-10 bg-slate-100 rounded" />
                    </div>
                ) : filteredAppointments.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider dark:border-slate-800">
                                    <th className="pb-3 pr-4">Patient</th>
                                    <th className="pb-3 px-4">Date & Slot</th>
                                    <th className="pb-3 px-4">Reason</th>
                                    <th className="pb-3 px-4">Status</th>
                                    <th className="pb-3 pl-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                                {filteredAppointments.map((app) => (
                                    <tr key={app.appointmentId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                                        <td className="py-4 pr-4 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-medical-50 text-medical-600 font-bold flex items-center justify-center dark:bg-medical-950/20">
                                                {(app.patientName || 'P').charAt(0)}
                                            </div>
                                            {app.patientName}
                                        </td>
                                        <td className="py-4 px-4 font-medium">
                                            <div className="text-slate-800 dark:text-slate-200">{app.date}</div>
                                            <div className="text-xs text-medical-600 mt-0.5">{app.timeSlot}</div>
                                        </td>
                                        <td className="py-4 px-4 text-slate-500 max-w-xs truncate dark:text-slate-400" title={app.reason}>
                                            "{app.reason}"
                                        </td>
                                        <td className="py-4 px-4">
                                            <span className={`inline-flex px-2 py-0.5 text-xs font-bold uppercase rounded-full border ${app.status === 'confirmed'
                                                ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                                                : app.status === 'pending'
                                                    ? 'bg-amber-50 border-amber-100 text-amber-700'
                                                    : app.status === 'completed'
                                                        ? 'bg-blue-50 border-blue-100 text-blue-700'
                                                        : 'bg-slate-100 border-slate-200 text-slate-550'}`}>
                                                {app.status}
                                            </span>
                                        </td>
                                        <td className="py-4 pl-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {app.status === 'pending' && (
                                                    <>
                                                        <button onClick={() => handleUpdateStatus(app.appointmentId, 'confirmed')} className="p-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 text-emerald-700 rounded-lg" title="Confirm">
                                                            <Check className="w-4 h-4" />
                                                        </button>
                                                        <button onClick={() => handleUpdateStatus(app.appointmentId, 'cancelled')} className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-100 text-red-700 rounded-lg" title="Cancel">
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                                {app.status === 'confirmed' && (
                                                    <button onClick={() => openCompleteModal(app)} className="px-3 py-1.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-xs font-bold flex items-center gap-1">
                                                        <FileText className="w-3.5 h-3.5" />
                                                        Complete
                                                    </button>
                                                )}
                                                {app.status === 'completed' && (
                                                    <button onClick={() => openCompleteModal(app)} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300">
                                                        View Notes
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="py-12 border border-dashed border-slate-200 rounded-2xl text-center dark:border-slate-800">
                        <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold">No appointments match this filter.</p>
                    </div>
                )}
            </div>

            {showCompleteModal && selectedApp && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-lg dark:bg-slate-900 dark:border-slate-800 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
                            <h3 className="font-extrabold text-slate-850 text-lg dark:text-white">
                                {selectedApp.status === 'completed' ? 'Consultation Record' : 'Complete Patient Consultation'}
                            </h3>
                            <button onClick={() => setShowCompleteModal(false)} className="text-slate-450 hover:text-slate-650">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3 dark:bg-slate-800">
                                <p><strong>Patient:</strong> {selectedApp.patientName}</p>
                                <p className="mt-1"><strong>Symptom:</strong> "{selectedApp.reason}"</p>
                                <p className="mt-1"><strong>Scheduled Slot:</strong> {selectedApp.date} @ {selectedApp.timeSlot}</p>
                            </div>

                            <form onSubmit={handleSaveConsultation} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Clinical Notes & Guidance</label>
                                    <textarea required disabled={selectedApp.status === 'completed'} rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Prescription Link / URL</label>
                                    <input type="text" disabled={selectedApp.status === 'completed'} value={prescUrl} onChange={(e) => setPrescUrl(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700" />
                                </div>
                                {selectedApp.status !== 'completed' && (
                                    <div className="flex gap-3 justify-end pt-2">
                                        <button type="button" onClick={() => setShowCompleteModal(false)} className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold">Cancel</button>
                                        <button type="submit" disabled={savingConsult} className="px-5 py-2 bg-medical-500 text-white rounded-xl text-sm font-bold">
                                            {savingConsult ? 'Saving...' : 'Save Consultation'}
                                        </button>
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
