import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Stethoscope, Clock, Star, CheckCircle, AlertCircle, Building2, Save } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const SPECIALTIES = [
    'General Medicine', 'Cardiology', 'Orthopedics', 'Dermatology',
    'Pediatrics', 'Neurology', 'ENT', 'Ophthalmology', 'Gynecology'
];
const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DEFAULT_SLOTS = [
    '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'
];

export const DoctorProfile = () => {
    const { user } = useAppSelector((state) => state.auth);
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState('');
    const [error, setError] = useState('');

    const [profile, setProfile] = useState(null);
    const [name, setName] = useState('');
    const [specialization, setSpecialization] = useState('General Medicine');
    const [qualification, setQualification] = useState('');
    const [experience, setExperience] = useState(1);
    const [consultationFee, setConsultationFee] = useState(100);
    const [clinicName, setClinicName] = useState('');
    const [clinicAddress, setClinicAddress] = useState('');
    const [days, setDays] = useState(['Monday', 'Wednesday', 'Friday']);
    const [slots, setSlots] = useState(['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM']);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        const fetchProfile = async () => {
            try {
                setLoading(true);
                setError('');
                const res = await axios.get(`${API_URL}/doctors/${user.id}`);
                if (res.data?.success && res.data.data) {
                    const d = res.data.data;
                    setProfile(d);
                    setName(d.name || user.displayName || '');
                    setSpecialization(d.specialization || 'General Medicine');
                    setQualification(d.qualification || '');
                    setExperience(Number(d.experience ?? 1));
                    setConsultationFee(Number(d.consultationFee ?? 100));
                    setClinicName(d.clinicName || d.hospitalName || '');
                    setClinicAddress(d.clinicAddress || '');
                    setDays(d.availability?.days || ['Monday', 'Wednesday', 'Friday']);
                    setSlots(d.availability?.slots || ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM']);
                }
            } catch (err) {
                setError(err.response?.data?.error?.message || 'Could not load clinician profile.');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [user, navigate]);

    const toggleDay = (day) => {
        setDays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
    };

    const toggleSlot = (slot) => {
        setSlots((prev) => prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!user) return;
        setSaving(true);
        setSavedMsg('');
        setError('');
        try {
            const payload = {
                name: name.trim(),
                specialization,
                qualification: qualification.trim(),
                experience: Number(experience) || 0,
                consultationFee: Number(consultationFee) || 0,
                clinicName: clinicName.trim(),
                clinicAddress: clinicAddress.trim(),
                availability: { days, slots }
            };
            const res = await axios.patch(`${API_URL}/doctors/${user.id}`, payload);
            if (res.data?.success) {
                setProfile((prev) => ({ ...(prev || {}), ...res.data.data }));
                setSavedMsg('Profile and schedule updated in MongoDB Atlas!');
                setTimeout(() => setSavedMsg(''), 4000);
            }
        } catch (err) {
            setError(err.response?.data?.error?.message || 'Failed to update doctor profile.');
        } finally {
            setSaving(false);
        }
    };

    if (!user) return null;

    return (
        <div className="space-y-8 dark:text-slate-100 w-full pb-12">
            {/* Header */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 dark:bg-slate-900 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-medical-50 border border-medical-100 flex items-center justify-center flex-shrink-0 dark:bg-medical-950/30 dark:border-medical-900">
                        {profile?.imageUrl ? (
                            <img src={profile.imageUrl} alt={name || user.displayName} className="w-full h-full object-cover" />
                        ) : (
                            <User className="w-8 h-8 text-medical-500" />
                        )}
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">
                                {name || user.displayName}
                            </h1>
                            {profile?.rating && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                    {profile.rating}
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-medical-600 font-semibold mt-0.5">
                            {specialization} {qualification ? `• ${qualification}` : ''}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5" />
                            {profile?.hospitalName || clinicName || 'Independent / Online Consultation'}
                        </p>
                    </div>
                </div>
            </div>

            {savedMsg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300">
                    <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span>{savedMsg}</span>
                </div>
            )}

            {error && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold flex items-center gap-2 dark:bg-red-950/30 dark:border-red-900 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {loading ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-8 animate-pulse space-y-4 dark:bg-slate-900 dark:border-slate-800">
                    <div className="h-6 bg-slate-100 rounded w-1/3" />
                    <div className="h-10 bg-slate-100 rounded" />
                    <div className="h-10 bg-slate-100 rounded" />
                </div>
            ) : (
                <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 space-y-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                        <Stethoscope className="w-5 h-5 text-medical-500" />
                        <h2 className="text-base font-bold text-slate-850 dark:text-white">Clinician Profile & Consultation Settings</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Display Name</label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Specialization</label>
                            <select
                                value={specialization}
                                onChange={(e) => setSpecialization(e.target.value)}
                                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                            >
                                {SPECIALTIES.map((sp) => (
                                    <option key={sp} value={sp}>{sp}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Qualification</label>
                            <input
                                type="text"
                                required
                                value={qualification}
                                onChange={(e) => setQualification(e.target.value)}
                                placeholder="e.g. MBBS, MD"
                                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Experience (Yrs)</label>
                                <input
                                    type="number"
                                    min={0}
                                    value={experience}
                                    onChange={(e) => setExperience(e.target.value)}
                                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Fee ($)</label>
                                <input
                                    type="number"
                                    min={0}
                                    value={consultationFee}
                                    onChange={(e) => setConsultationFee(e.target.value)}
                                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Hospital / Clinic Name</label>
                            <input
                                type="text"
                                value={clinicName}
                                onChange={(e) => setClinicName(e.target.value)}
                                placeholder="Partner Hospital or Own Clinic"
                                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Practice Address / City</label>
                            <input
                                type="text"
                                value={clinicAddress}
                                onChange={(e) => setClinicAddress(e.target.value)}
                                placeholder="e.g. Sector 14, Gurugram or Online"
                                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                            />
                        </div>
                    </div>

                    {/* Available Days */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-medical-500" />
                            Available Days
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {ALL_DAYS.map((day) => {
                                const active = days.includes(day);
                                return (
                                    <button
                                        key={day}
                                        type="button"
                                        onClick={() => toggleDay(day)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${active
                                            ? 'bg-medical-500 text-white border-medical-500'
                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'}`}
                                    >
                                        {day}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Available Slots */}
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                            Bookable Time Slots
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {DEFAULT_SLOTS.map((slot) => {
                                const active = slots.includes(slot);
                                return (
                                    <button
                                        key={slot}
                                        type="button"
                                        onClick={() => toggleSlot(slot)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${active
                                            ? 'bg-emerald-500 text-white border-emerald-500'
                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'}`}
                                    >
                                        {slot}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-6 py-2.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 flex items-center gap-2 disabled:bg-slate-300"
                        >
                            <Save className="w-4 h-4" />
                            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};
