import React, { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
    Activity, Heart, Menu, X, ShieldAlert, Brain, Camera, ChevronDown, Sparkles
} from 'lucide-react';
import { useAppSelector, useAppDispatch } from '../store';
import { logout } from '../features/authSlice';

export const PublicLayout = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [aiMenuOpen, setAiMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const navRef = useRef(null);
    const { user } = useAppSelector((state) => state.auth);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        setAiMenuOpen(false);
        setIsOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (navRef.current && !navRef.current.contains(e.target)) {
                setAiMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        dispatch(logout());
        navigate('/');
    };

    const aiItems = [
        { name: 'AI Injury Analyzer', path: '/injury-analyzer', icon: Brain, desc: 'Analyze injury photos & symptoms' },
        { name: 'Specialist Finder', path: '/specialist-recommender', icon: Heart, desc: 'Match symptoms to specialists' },
        { name: 'Medicine Scanner', path: '/medicine-scanner', icon: Camera, desc: 'Scan medicine labels or lookup' },
    ];

    const isAiActive = aiItems.some((item) => location.pathname === item.path);

    const mobileNavLinks = [
        { name: 'Home', path: '/' },
        { name: 'Hospitals', path: '/hospitals' },
        { name: 'Doctors', path: '/doctors' },
        ...aiItems,
        { name: 'Emergency', path: '/emergency', highlight: true },
    ];

    return (<div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Sticky Header Navbar (Matches DashboardLayout Option-A style) */}
      <header ref={navRef} className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200 dark:bg-slate-900/95 dark:border-slate-800'
            : 'bg-white/80 backdrop-blur-md border-b border-slate-100 dark:bg-slate-900/80 dark:border-slate-800/60'}`}>
        <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-[70px] gap-4">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
              <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-medical-500 text-white shadow-sm group-hover:scale-105 transition-transform duration-200">
                <Activity className="w-5 h-5"/>
              </div>
              <span className="font-extrabold text-lg md:text-xl tracking-tight text-slate-850 dark:text-white whitespace-nowrap">
                MediConnect <span className="text-medical-500">AI</span>
              </span>
            </Link>

            {/* Desktop Grouped Navigation */}
            <nav className="hidden lg:flex items-center gap-1.5">
              <Link to="/" className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold whitespace-nowrap transition-colors ${location.pathname === '/'
                ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                Home
              </Link>

              <Link to="/hospitals" className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold whitespace-nowrap transition-colors ${location.pathname.startsWith('/hospitals')
                ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                Hospitals
              </Link>

              <Link to="/doctors" className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold whitespace-nowrap transition-colors ${location.pathname === '/doctors'
                ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                Doctors
              </Link>

              {/* AI Tools Dropdown */}
              <div className="relative">
                <button
                    type="button"
                    onClick={() => setAiMenuOpen(!aiMenuOpen)}
                    className={`px-3.5 py-2 rounded-xl text-[15px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${isAiActive || aiMenuOpen
                        ? 'bg-medical-50 text-medical-600 dark:bg-medical-950/40 dark:text-medical-400'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                >
                  <Sparkles className="w-4 h-4 text-medical-500"/>
                  AI Tools
                  <ChevronDown className={`w-4 h-4 transition-transform ${aiMenuOpen ? 'rotate-180' : ''}`}/>
                </button>

                {aiMenuOpen && (
                  <div className="absolute left-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 space-y-1 dark:bg-slate-900 dark:border-slate-800">
                    {aiItems.map((item) => {
                        const Icon = item.icon;
                        const active = location.pathname === item.path;
                        return (
                            <Link
                                key={item.name}
                                to={item.path}
                                className={`flex items-start gap-3 p-2.5 rounded-xl transition-colors ${active
                                    ? 'bg-medical-50 text-medical-700 dark:bg-medical-950/40 dark:text-medical-300'
                                    : 'hover:bg-slate-50 text-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'}`}
                            >
                              <div className="w-8 h-8 rounded-lg bg-medical-50 text-medical-600 flex items-center justify-center flex-shrink-0 dark:bg-medical-950/40">
                                <Icon className="w-4 h-4"/>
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

              <Link to="/emergency" className={`ml-1 px-4 py-2 rounded-full text-sm font-bold border whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${location.pathname === '/emergency'
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100 dark:bg-red-950/30 dark:border-red-900 dark:text-red-400'}`}>
                <ShieldAlert className="w-4 h-4"/>
                Emergency
              </Link>
            </nav>

            {/* User CTA Action */}
            <div className="hidden lg:flex items-center gap-3 flex-shrink-0">
              {user ? (<div className="flex items-center gap-3">
                  <Link to={`/dashboard/${user.role}`} className="px-4 py-2 text-sm font-semibold text-white bg-medical-500 rounded-xl hover:bg-medical-600 shadow-md shadow-medical-100 transition-all duration-200 whitespace-nowrap">
                    Dashboard
                  </Link>
                  <button onClick={handleLogout} className="text-sm font-medium text-slate-500 hover:text-red-500 transition-colors whitespace-nowrap">
                    Logout
                  </button>
                </div>) : (<Link to="/login" className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-medical-600 to-medical-500 hover:from-medical-550 hover:to-medical-600 rounded-xl hover:scale-[1.02] shadow-lg shadow-medical-100 active:scale-95 transition-all duration-200 whitespace-nowrap">
                  Get Started
                </Link>)}
            </div>

            {/* Mobile Menu Button */}
            <div className="lg:hidden flex items-center">
              <button onClick={() => setIsOpen(!isOpen)} className="text-slate-600 hover:text-medical-600 dark:text-slate-300 dark:hover:text-medical-400 focus:outline-none">
                {isOpen ? <X className="w-6 h-6"/> : <Menu className="w-6 h-6"/>}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isOpen && (<div className="lg:hidden bg-white/95 backdrop-blur-md border-b border-slate-100 dark:bg-slate-900/95 dark:border-slate-800">
            <div className="px-3 pt-2 pb-3 space-y-1">
              {mobileNavLinks.map((link) => (<Link key={link.name} to={link.path} onClick={() => setIsOpen(false)} className={`block px-3 py-2 rounded-xl text-sm font-semibold ${link.highlight
                    ? 'text-red-600 bg-red-50'
                    : location.pathname === link.path
                        ? 'text-medical-600 bg-medical-50'
                        : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                  {link.name}
                </Link>))}
              <div className="pt-3 pb-1 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                {user ? (<>
                    <Link to={`/dashboard/${user.role}`} onClick={() => setIsOpen(false)} className="w-full text-center px-4 py-2 text-sm font-semibold text-white bg-medical-500 rounded-lg hover:bg-medical-600">
                      Dashboard
                    </Link>
                    <button onClick={() => {
                    setIsOpen(false);
                    handleLogout();
                }} className="w-full text-center px-4 py-2 text-sm font-semibold text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50">
                      Logout
                    </button>
                  </>) : (<Link to="/login" onClick={() => setIsOpen(false)} className="w-full text-center px-4 py-2 text-sm font-semibold text-white bg-medical-500 rounded-lg hover:bg-medical-600">
                    Login / Sign Up
                  </Link>)}
              </div>
            </div>
          </div>)}
      </header>

      {/* Main Content Body */}
      <main className="flex-grow pt-20 md:pt-24">
        {location.pathname === '/' || location.pathname === '/login' ? (
          <Outlet />
        ) : (
          <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
            <Outlet />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-medical-500 text-white">
                  <Activity className="w-4.5 h-4.5"/>
                </div>
                <span className="font-bold text-lg text-slate-800 dark:text-white">
                  MediConnect AI
                </span>
              </div>
              <p className="text-slate-500 text-sm max-w-sm dark:text-slate-400">
                Smart healthcare assistance, trusted information, and connected care — all in one place. Connecting you to better healthcare.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-800 text-sm tracking-wider uppercase mb-4 dark:text-slate-100">
                Core Features
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link to="/injury-analyzer" className="text-slate-500 hover:text-medical-600 dark:text-slate-400">
                    AI Injury Analyzer
                  </Link>
                </li>
                <li>
                  <Link to="/specialist-recommender" className="text-slate-500 hover:text-medical-600 dark:text-slate-400">
                    Specialist Finder
                  </Link>
                </li>
                <li>
                  <Link to="/medicine-scanner" className="text-slate-500 hover:text-medical-600 dark:text-slate-400">
                    Medicine Scanner
                  </Link>
                </li>
                <li>
                  <Link to="/hospitals" className="text-slate-500 hover:text-medical-600 dark:text-slate-400">
                    Hospital Directory
                  </Link>
                </li>
                <li>
                  <Link to="/doctors" className="text-slate-500 hover:text-medical-600 dark:text-slate-400">
                    Find Doctors
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-slate-800 text-sm tracking-wider uppercase mb-4 dark:text-slate-100">
                Support & Privacy
              </h3>
              <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li className="hover:text-medical-600 cursor-pointer">Privacy Notice</li>
                <li className="hover:text-medical-600 cursor-pointer">Terms of Use</li>
                <li className="hover:text-medical-600 cursor-pointer">Contact Support</li>
                <li>
                  <Link to="/emergency" className="text-red-500 font-medium hover:underline">
                    Emergency Portal
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-400">
            &copy; {new Date().getFullYear()} MediConnect AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>);
};
