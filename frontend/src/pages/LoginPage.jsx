import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
    Activity, Mail, Lock, ShieldAlert, User, ArrowRight,
    CheckCircle, Eye, EyeOff, Phone, Stethoscope, Building2, Globe
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import { loginUser, registerUser, clearError } from '../features/authSlice';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const SPECIALTIES = [
    'General Medicine', 'Cardiology', 'Orthopedics', 'Dermatology',
    'Pediatrics', 'Neurology', 'ENT', 'Ophthalmology', 'Gynecology'
];

const getPasswordStrength = (pwd) => {
    if (!pwd) return { label: '', width: '0%', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 10) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: 'Weak', width: '33%', color: 'bg-red-500' };
    if (score <= 2) return { label: 'Fair', width: '66%', color: 'bg-amber-500' };
    return { label: 'Strong', width: '100%', color: 'bg-emerald-500' };
};

export const LoginPage = () => {
    const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
    const [showPassword, setShowPassword] = useState(false);
    const [localError, setLocalError] = useState(null);

    // Sign In fields
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // Sign Up fields
    const [role, setRole] = useState('patient'); // 'patient' | 'doctor'
    const [displayName, setDisplayName] = useState('');
    const [signupEmail, setSignupEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [signupPassword, setSignupPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreedTerms, setAgreedTerms] = useState(true);

    // Doctor Sign Up fields
    const [practiceType, setPracticeType] = useState('hospital'); // 'hospital' | 'clinic' | 'independent'
    const [specialization, setSpecialization] = useState('General Medicine');
    const [qualification, setQualification] = useState('');
    const [experience, setExperience] = useState(3);
    const [consultationFee, setConsultationFee] = useState(100);
    const [hospitalId, setHospitalId] = useState('');
    const [clinicName, setClinicName] = useState('');
    const [clinicAddress, setClinicAddress] = useState('');
    const [hospitals, setHospitals] = useState([]);

    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { user, loading, error } = useAppSelector((state) => state.auth);

    useEffect(() => {
        dispatch(clearError());
        const loadHospitals = async () => {
            try {
                const res = await axios.get(`${API_URL}/hospitals`);
                if (res.data?.success && Array.isArray(res.data.data)) {
                    setHospitals(res.data.data);
                    if (res.data.data.length > 0) {
                        setHospitalId(res.data.data[0].hospitalId);
                    }
                }
            } catch (e) {
                console.warn('Could not load partner hospitals for doctor signup:', e);
            }
        };
        loadHospitals();
    }, [dispatch]);

    const switchMode = (nextMode) => {
        setMode(nextMode);
        setLocalError(null);
        dispatch(clearError());
    };

    const handleSignIn = async (e) => {
        e.preventDefault();
        setLocalError(null);
        if (!email.trim() || !password) {
            setLocalError('Please enter both your email address and password.');
            return;
        }
        const res = await dispatch(loginUser({ email: email.trim(), password }));
        if (res.meta.requestStatus === 'fulfilled' && res.payload?.user?.role) {
            navigate(`/dashboard/${res.payload.user.role}`);
        }
    };

    const handleSignUp = async (e) => {
        e.preventDefault();
        setLocalError(null);
        if (!displayName.trim() || !signupEmail.trim() || !signupPassword) {
            setLocalError('Please fill in all required account details.');
            return;
        }
        if (signupPassword.length < 6) {
            setLocalError('Password must be at least 6 characters.');
            return;
        }
        if (signupPassword !== confirmPassword) {
            setLocalError('Passwords do not match.');
            return;
        }
        if (!agreedTerms) {
            setLocalError('Please accept the Terms of Use & Privacy Policy to continue.');
            return;
        }

        const payload = {
            email: signupEmail.trim(),
            password: signupPassword,
            displayName: displayName.trim(),
            role,
            phoneNumber: phoneNumber.trim() || undefined,
        };

        if (role === 'doctor') {
            if (!qualification.trim()) {
                setLocalError('Please enter your medical qualification (e.g. MBBS, MD).');
                return;
            }
            if (practiceType === 'hospital' && !hospitalId) {
                setLocalError('Please select a partner hospital, or choose Own Clinic / Independent Practice.');
                return;
            }
            if (practiceType === 'clinic' && !clinicName.trim()) {
                setLocalError('Please enter your private clinic name.');
                return;
            }
            payload.practiceType = practiceType;
            payload.specialization = specialization;
            payload.qualification = qualification.trim();
            payload.experience = Number(experience) || 1;
            payload.consultationFee = Number(consultationFee) || 100;
            payload.hospitalId = practiceType === 'hospital' ? hospitalId : undefined;
            payload.clinicName = practiceType === 'clinic' ? clinicName.trim() : undefined;
            payload.clinicAddress = clinicAddress.trim() || undefined;
        }

        const res = await dispatch(registerUser(payload));
        if (res.meta.requestStatus === 'fulfilled' && res.payload?.user?.role) {
            navigate(`/dashboard/${res.payload.user.role}`);
        }
    };

    const strength = getPasswordStrength(signupPassword);
    const activeError = localError || error;

    return (
        <div className="flex flex-col lg:flex-row min-h-[90vh] bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
            {/* Left Column: Healthcare Branding */}
            <div className="flex-1 flex flex-col justify-center px-8 lg:px-16 py-12 bg-gradient-to-br from-medical-600 via-medical-500 to-medical-700 text-white select-none">
                <div className="max-w-md space-y-6">
                    <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md">
                            <Activity className="w-6 h-6 animate-pulse-slow" />
                        </div>
                        <span className="font-extrabold text-2xl tracking-tight">MediConnect AI</span>
                    </div>
                    <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
                        Healthcare, Connected Intelligently.
                    </h1>
                    <p className="text-medical-100 text-base leading-relaxed">
                        Book verified clinicians, manage digital health records, scan prescriptions, and run AI-powered injury and symptom triage from one unified portal.
                    </p>
                    <div className="pt-6 border-t border-white/10 space-y-2.5 text-medical-100 text-xs">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-300" />
                            <span>Patients & Doctors create verified accounts instantly</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-300" />
                            <span>Partner hospitals managed & verified by Platform Admin</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-300" />
                            <span>JWT-secured sessions & MongoDB Atlas persistence</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Column: Unified Sign In / Create Account Card */}
            <div className="flex-1 flex flex-col justify-center items-center px-6 py-10 bg-white dark:bg-slate-950">
                <div className="w-full max-w-lg space-y-6 p-7 sm:p-8 border border-slate-100 rounded-3xl shadow-xl shadow-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
                    {/* Segmented Tab Switcher */}
                    <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl dark:bg-slate-800">
                        <button
                            type="button"
                            onClick={() => switchMode('signin')}
                            className={`py-2.5 text-sm font-bold rounded-xl transition-all ${mode === 'signin'
                                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'}`}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            onClick={() => switchMode('signup')}
                            className={`py-2.5 text-sm font-bold rounded-xl transition-all ${mode === 'signup'
                                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'}`}
                        >
                            Create Account
                        </button>
                    </div>

                    {user && (
                        <div className="p-3.5 bg-medical-50 border border-medical-200 rounded-2xl flex items-center justify-between text-xs text-medical-800 dark:bg-medical-950/30 dark:border-medical-900 dark:text-medical-300">
                            <div className="flex items-center gap-2">
                                <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                <span>Active: <strong>{user.displayName}</strong> ({user.role})</span>
                            </div>
                            <Link to={`/dashboard/${user.role}`} className="font-bold text-medical-600 hover:text-medical-700 underline flex items-center gap-0.5">
                                Dashboard <ArrowRight className="w-3 h-3" />
                            </Link>
                        </div>
                    )}

                    {activeError && (
                        <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-red-700 text-xs flex gap-2 dark:bg-red-950/30 dark:border-red-900 dark:text-red-300">
                            <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-500 mt-0.5" />
                            <span>{activeError}</span>
                        </div>
                    )}

                    {mode === 'signin' ? (
                        /* SIGN IN FORM (Unified for Patient, Doctor, Admin) */
                        <form className="space-y-4" onSubmit={handleSignIn}>
                            <div>
                                <h2 className="text-xl font-extrabold text-slate-800 dark:text-white">Welcome back</h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Sign in as a Patient, Doctor, or Platform Admin — your portal opens automatically.
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider dark:text-slate-400">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                                    <input
                                        type="email"
                                        required
                                        placeholder="you@mediconnect.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider dark:text-slate-400">
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 text-sm font-bold text-white bg-medical-500 rounded-xl hover:bg-medical-600 transition-colors shadow-md shadow-medical-100 disabled:bg-slate-300 disabled:shadow-none"
                            >
                                {loading ? 'Signing In...' : 'Sign In'}
                            </button>
                        </form>
                    ) : (
                        /* CREATE ACCOUNT FORM (Patient & Doctor) */
                        <form className="space-y-4" onSubmit={handleSignUp}>
                            <div>
                                <h2 className="text-xl font-extrabold text-slate-800 dark:text-white">Create your account</h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Patients & Doctors register directly. Partner hospitals are verified by Platform Admin.
                                </p>
                            </div>

                            {/* Role Selector */}
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setRole('patient')}
                                    className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${role === 'patient'
                                        ? 'border-medical-500 bg-medical-50/70 text-medical-700 dark:bg-medical-950/30 dark:text-medical-300'
                                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'}`}
                                >
                                    <User className="w-5 h-5 flex-shrink-0" />
                                    <div>
                                        <p className="text-xs font-bold">Patient</p>
                                        <p className="text-[10px] opacity-75">Book & manage care</p>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRole('doctor')}
                                    className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${role === 'doctor'
                                        ? 'border-medical-500 bg-medical-50/70 text-medical-700 dark:bg-medical-950/30 dark:text-medical-300'
                                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'}`}
                                >
                                    <Stethoscope className="w-5 h-5 flex-shrink-0" />
                                    <div>
                                        <p className="text-xs font-bold">Doctor</p>
                                        <p className="text-[10px] opacity-75">Consult & manage slots</p>
                                    </div>
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder={role === 'doctor' ? 'Dr. Priya Sharma' : 'Jane Doe'}
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Phone (Optional)</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                                        <input
                                            type="tel"
                                            placeholder="+91-9876543210"
                                            value={phoneNumber}
                                            onChange={(e) => setPhoneNumber(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    placeholder="name@example.com"
                                    value={signupEmail}
                                    onChange={(e) => setSignupEmail(e.target.value)}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>

                            {role === 'doctor' && (
                                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 dark:bg-slate-800/60 dark:border-slate-700">
                                    <p className="text-[11px] font-bold text-medical-600 uppercase tracking-wider">Clinician Profile & Practice</p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase">Specialization</label>
                                            <select
                                                value={specialization}
                                                onChange={(e) => setSpecialization(e.target.value)}
                                                className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                            >
                                                {SPECIALTIES.map((sp) => (
                                                    <option key={sp} value={sp}>{sp}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase">Qualification</label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="MBBS, MD"
                                                value={qualification}
                                                onChange={(e) => setQualification(e.target.value)}
                                                className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase">Experience (Yrs)</label>
                                            <input
                                                type="number"
                                                min={0}
                                                value={experience}
                                                onChange={(e) => setExperience(e.target.value)}
                                                className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase">Fee ($)</label>
                                            <input
                                                type="number"
                                                min={10}
                                                value={consultationFee}
                                                onChange={(e) => setConsultationFee(e.target.value)}
                                                className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                            />
                                        </div>
                                    </div>

                                    {/* Practice Type: Partner Hospital vs Own Clinic vs Independent */}
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Where do you practice?</label>
                                        <div className="grid grid-cols-3 gap-1.5">
                                            {[
                                                { id: 'hospital', label: 'Partner Hospital', icon: Building2 },
                                                { id: 'clinic', label: 'Own Clinic', icon: Stethoscope },
                                                { id: 'independent', label: 'Independent', icon: Globe },
                                            ].map((opt) => {
                                                const Icon = opt.icon;
                                                return (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() => setPracticeType(opt.id)}
                                                        className={`px-2 py-2 rounded-xl border text-[10px] font-bold flex flex-col items-center gap-1 transition-all ${practiceType === opt.id
                                                            ? 'border-medical-500 bg-medical-50 text-medical-700 dark:bg-medical-950/40 dark:text-medical-300'
                                                            : 'border-slate-200 bg-white text-slate-600 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'}`}
                                                    >
                                                        <Icon className="w-3.5 h-3.5" />
                                                        {opt.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {practiceType === 'hospital' && (
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase">Select Partner Hospital</label>
                                            <select
                                                value={hospitalId}
                                                onChange={(e) => setHospitalId(e.target.value)}
                                                className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                            >
                                                {hospitals.map((h) => (
                                                    <option key={h.hospitalId} value={h.hospitalId}>{h.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    {practiceType === 'clinic' && (
                                        <div className="space-y-2">
                                            <input
                                                type="text"
                                                required
                                                placeholder="Clinic / Hospital Name (e.g. Sharma Skin Clinic)"
                                                value={clinicName}
                                                onChange={(e) => setClinicName(e.target.value)}
                                                className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                            />
                                            <input
                                                type="text"
                                                placeholder="Clinic Address / City"
                                                value={clinicAddress}
                                                onChange={(e) => setClinicAddress(e.target.value)}
                                                className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                            />
                                        </div>
                                    )}

                                    {practiceType === 'independent' && (
                                        <input
                                            type="text"
                                            placeholder="City / Telehealth note (e.g. Online & Delhi NCR)"
                                            value={clinicAddress}
                                            onChange={(e) => setClinicAddress(e.target.value)}
                                            className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs dark:bg-slate-900 dark:border-slate-700"
                                        />
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Password</label>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        placeholder="Min 6 chars"
                                        value={signupPassword}
                                        onChange={(e) => setSignupPassword(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Confirm Password</label>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        placeholder="Repeat password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"
                                    />
                                </div>
                            </div>

                            {signupPassword && (
                                <div className="space-y-1">
                                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden dark:bg-slate-800">
                                        <div className={`h-full transition-all duration-300 ${strength.color}`} style={{ width: strength.width }} />
                                    </div>
                                    <p className="text-[10px] text-slate-400">Password strength: <strong className="text-slate-600 dark:text-slate-300">{strength.label}</strong></p>
                                </div>
                            )}

                            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={agreedTerms}
                                    onChange={(e) => setAgreedTerms(e.target.checked)}
                                    className="rounded border-slate-300 text-medical-500 focus:ring-medical-500"
                                />
                                <span>I agree to MediConnect's Terms of Use & Privacy Policy.</span>
                            </label>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 text-sm font-bold text-white bg-medical-500 rounded-xl hover:bg-medical-600 transition-colors shadow-md shadow-medical-100 disabled:bg-slate-300 disabled:shadow-none"
                            >
                                {loading ? 'Creating Account...' : `Create ${role === 'doctor' ? 'Doctor' : 'Patient'} Account`}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};
