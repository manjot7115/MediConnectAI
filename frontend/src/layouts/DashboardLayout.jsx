import React, { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
    Activity, Calendar, FileText, User, LogOut, Menu, X, Hospital, Stethoscope,
    Brain, ShieldAlert, Heart, Sun, Moon, Camera, ChevronDown, Sparkles
} from 'lucide-react';
import { useAppSelector, useAppDispatch } from '../store';
import { logout } from '../features/authSlice';

export const DashboardLayout = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null); // 'ai' | 'care' | null
    const [darkMode, setDarkMode] = useState(false);
    const navRef = useRef(null);

    const { user } = useAppSelector((state) => state.auth);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        if (!user) {
            navigate('/login');
        }
    }, [user, navigate]);

    useEffect(() => {
        if (darkMode) {
            document.body.classList.add('dark');
        } else {
            document.body.classList.remove('dark');
        }
    }, [darkMode]);

    // Close dropdown & mobile drawer on route change
    useEffect(() => {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
    }, [location.pathname]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (navRef.current && !navRef.current.contains(e.target)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        dispatch(logout());
        navigate('/');
    };

    if (!user) return null;

    const aiItems = [
        { name: 'AI Injury Analyzer', path: '/injury-analyzer', icon: Brain, desc: 'Analyze injury photos & symptoms' },
        { name: 'Specialist Finder', path: '/specialist-recommender', icon: Heart, desc: 'Match symptoms to specialists' },
        { name: 'Medicine Scanner', path: '/dashboard/patient/medicine-scanner', altPath: '/medicine-scanner', icon: Camera, desc: 'Scan medicine labels or lookup' },
    ];

    const careItems = [
        { name: 'My Appointments', path: '/dashboard/patient/appointments', icon: Calendar, desc: 'Upcoming & past visits' },
        { name: 'Medical Records', path: '/dashboard/patient/records', icon: FileText, desc: 'Lab reports & prescriptions' },
    ];

    const isItemActive = (item) =>
        location.pathname === item.path || (item.altPath && location.pathname === item.altPath);

    const isAiActive = aiItems.some(isItemActive);
    const isCareActive = careItems.some(isItemActive);

    const roleLinks = user.role === 'doctor'
        ? [
            { name: 'Doctor Portal', path: '/dashboard/doctor', icon: Activity },
            { name: 'My Appointments', path: '/dashboard/doctor/appointments', icon: Calendar },
            { name: 'My Profile Info', path: '/dashboard/doctor/profile', icon: User },
        ]
        : user.role === 'admin'
            ? [
                { name: 'Admin Control Panel', path: '/dashboard/admin', icon: Activity },
            ]
            : null;

    const allMobileLinks = user.role === 'patient'
        ? [
            { name: 'Overview', path: '/dashboard/patient', icon: Activity },
            { name: 'Hospitals', path: '/hospitals', icon: Hospital },
            { name: 'Doctors', path: '/doctors', icon: Stethoscope },
            ...aiItems,
            ...careItems,
            { name: 'Emergency Portal', path: '/emergency', icon: ShieldAlert, danger: true },
        ]
        : roleLinks || [];

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
            {/* Grouped Top Navbar */}
            <header
                ref={navRef}
                className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 dark:bg-slate-900/95 dark:border-slate-800"
            >
                <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16 md:h-[70px] gap-4">
                        {/* Left: Brand */}
                        <div className="flex items-center gap-3 flex-shrink-0">
                            <Link to="/" className="flex items-center gap-2.5 group">
                                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-medical-500 text-white shadow-sm group-hover:scale-105 transition-transform">
                                    <Activity className="w-5 h-5" />
                                </div>
                                <span className="font-extrabold text-lg md:text-xl text-slate-850 dark:text-white tracking-tight">
                                    MediConnect <span className="text-medical-500">AI</span>
                                </span>
                            </Link>
                        </div>

                        {/* Center: Grouped Navigation (Desktop) */}
                        {user.role === 'patient' ? (
                            <nav className="hidden lg:flex items-center gap-1.5">
                                <Link
                                    to="/dashboard/patient"
                                    className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold transition-colors ${location.pathname === '/dashboard/patient'
                                        ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                                >
                                    Overview
                                </Link>

                                <Link
                                    to="/hospitals"
                                    className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold transition-colors ${location.pathname.startsWith('/hospitals')
                                        ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                                >
                                    Hospitals
                                </Link>

                                <Link
                                    to="/doctors"
                                    className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold transition-colors ${location.pathname === '/doctors'
                                        ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                                >
                                    Doctors
                                </Link>

                                {/* AI Tools Dropdown */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpenDropdown(openDropdown === 'ai' ? null : 'ai')}
                                        className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold inline-flex items-center gap-1.5 transition-colors ${isAiActive || openDropdown === 'ai'
                                            ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                                    >
                                        <Sparkles className="w-4 h-4 text-medical-500" />
                                        AI Tools
                                        <ChevronDown className={`w-4 h-4 transition-transform ${openDropdown === 'ai' ? 'rotate-180' : ''}`} />
                                    </button>

                                    {openDropdown === 'ai' && (
                                        <div className="absolute left-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 space-y-1 dark:bg-slate-900 dark:border-slate-800">
                                            {aiItems.map((item) => {
                                                const Icon = item.icon;
                                                const active = isItemActive(item);
                                                return (
                                                    <Link
                                                        key={item.name}
                                                        to={item.path}
                                                        className={`flex items-start gap-3 p-2.5 rounded-xl transition-colors ${active
                                                            ? 'bg-medical-50 text-medical-700 dark:bg-medical-950/40 dark:text-medical-300'
                                                            : 'hover:bg-slate-50 text-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'}`}
                                                    >
                                                        <div className="w-8 h-8 rounded-lg bg-medical-50 text-medical-600 flex items-center justify-center flex-shrink-0 dark:bg-medical-950/40">
                                                            <Icon className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-bold leading-tight">{item.name}</p>
                                                            <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                                                        </div>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* My Care Dropdown */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpenDropdown(openDropdown === 'care' ? null : 'care')}
                                        className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold inline-flex items-center gap-1.5 transition-colors ${isCareActive || openDropdown === 'care'
                                            ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                                    >
                                        My Care
                                        <ChevronDown className={`w-4 h-4 transition-transform ${openDropdown === 'care' ? 'rotate-180' : ''}`} />
                                    </button>

                                    {openDropdown === 'care' && (
                                        <div className="absolute left-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 space-y-1 dark:bg-slate-900 dark:border-slate-800">
                                            {careItems.map((item) => {
                                                const Icon = item.icon;
                                                const active = isItemActive(item);
                                                return (
                                                    <Link
                                                        key={item.name}
                                                        to={item.path}
                                                        className={`flex items-start gap-3 p-2.5 rounded-xl transition-colors ${active
                                                            ? 'bg-medical-50 text-medical-700 dark:bg-medical-950/40 dark:text-medical-300'
                                                            : 'hover:bg-slate-50 text-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'}`}
                                                    >
                                                        <div className="w-8 h-8 rounded-lg bg-medical-50 text-medical-600 flex items-center justify-center flex-shrink-0 dark:bg-medical-950/40">
                                                            <Icon className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-bold leading-tight">{item.name}</p>
                                                            <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                                                        </div>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                <Link
                                    to="/emergency"
                                    className={`ml-1 px-4 py-2 rounded-full text-sm font-bold border inline-flex items-center gap-1.5 transition-colors ${location.pathname === '/emergency'
                                        ? 'bg-red-600 text-white border-red-600'
                                        : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100 dark:bg-red-950/30 dark:border-red-900 dark:text-red-400'}`}
                                >
                                    <ShieldAlert className="w-4 h-4" />
                                    Emergency
                                </Link>
                            </nav>
                        ) : (
                            <nav className="hidden lg:flex items-center gap-2">
                                {roleLinks?.map((link) => {
                                    const Icon = link.icon;
                                    const active = location.pathname === link.path;
                                    return (
                                        <Link
                                            key={link.name}
                                            to={link.path}
                                            className={`px-4 py-2 rounded-xl text-[15px] font-semibold inline-flex items-center gap-2 transition-colors ${active
                                                ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                                        >
                                            <Icon className="w-4 h-4" />
                                            {link.name}
                                        </Link>
                                    );
                                })}
                            </nav>
                        )}

                        {/* Right: Theme, User Profile & Logout */}
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setDarkMode(!darkMode)}
                                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                                title="Toggle Theme Mode"
                            >
                                {darkMode ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5" />}
                            </button>

                            <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
                                <div className="text-right">
                                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">{user.displayName}</p>
                                    <p className="text-[11px] font-semibold text-slate-400 capitalize">{user.role}</p>
                                </div>
                                <div className="w-9 h-9 rounded-xl bg-medical-500 text-white flex items-center justify-center font-bold shadow-sm">
                                    {user.displayName.charAt(0)}
                                </div>
                            </div>

                            <button
                                onClick={handleLogout}
                                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                                title="Logout"
                            >
                                <LogOut className="w-4 h-4" />
                                <span className="hidden xl:inline">Logout</span>
                            </button>

                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile / Tablet Drawer */}
                {mobileMenuOpen && (
                    <div className="lg:hidden border-t border-slate-100 bg-white dark:bg-slate-900 dark:border-slate-800 px-4 py-3 space-y-1">
                        {allMobileLinks.map((link) => {
                            const Icon = link.icon;
                            const active = isItemActive(link);
                            return (
                                <Link
                                    key={link.name}
                                    to={link.path}
                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${link.danger
                                        ? 'text-red-600 bg-red-50 dark:bg-red-950/20'
                                        : active
                                            ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                                            : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                                >
                                    <Icon className="w-4 h-4" />
                                    {link.name}
                                </Link>
                            );
                        })}
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 mt-2 border-t border-slate-100 dark:border-slate-800"
                        >
                            <LogOut className="w-4 h-4" />
                            Logout ({user.displayName})
                        </button>
                    </div>
                )}
            </header>

            {/* Full-Width Spacious Main Content */}
            <main className="flex-1 w-full">
                <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};
