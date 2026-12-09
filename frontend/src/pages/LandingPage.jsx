import React from 'react';
import { Link } from 'react-router-dom';
import { Brain, Hospital, Stethoscope, Calendar, FileText, ShieldAlert, MapPin, Heart, Activity, CheckCircle, ChevronRight } from 'lucide-react';
export const LandingPage = () => {
    return (<div className="relative overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      {/* 1. Hero Section */}
      <section className="relative py-16 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
        <div className="flex-1 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-medical-50 border border-medical-100 text-medical-700 text-xs font-semibold rounded-full dark:bg-medical-950/20 dark:text-medical-400 dark:border-medical-900">
            <Activity className="w-3.5 h-3.5 animate-pulse"/>
            AI-Powered Healthcare Ecosystem
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            Healthcare, <br />
            <span className="bg-gradient-to-r from-medical-600 to-medical-400 bg-clip-text text-transparent">
              Connected Intelligently.
            </span>
          </h1>
          <p className="text-slate-500 text-base sm:text-lg max-w-xl mx-auto lg:mx-0 dark:text-slate-400">
            Find hospitals, discover specialists, manage appointments, organize medical records and get AI-powered preliminary healthcare assistance from one platform.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Link to="/hospitals" className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-medical-600 to-medical-500 hover:from-medical-700 hover:to-medical-600 text-white font-bold rounded-xl text-center shadow-lg shadow-medical-100 transition-all duration-200 flex items-center justify-center gap-2">
              Find Healthcare
              <ChevronRight className="w-4 h-4"/>
            </Link>
            <Link to="/injury-analyzer" className="w-full sm:w-auto px-6 py-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-center shadow-md dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 transition-all duration-200 flex items-center justify-center gap-2">
              Try AI Injury Analyzer
            </Link>
          </div>
        </div>

        {/* Hero Right Visual: Premium Interactive Mock Panels */}
        <div className="flex-1 relative w-full max-w-lg mx-auto select-none">
          {/* Main Visual Frame */}
          <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-white border border-slate-100 p-8 space-y-6 dark:bg-slate-900 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-medical-100 dark:bg-medical-950/20 text-medical-600 dark:text-medical-400 flex items-center justify-center font-bold">
                  MC
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white leading-none">Diagnostic Scan</h4>
                  <p className="text-[10px] text-slate-400">Analysis reference #3940</p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900">
                AI Stable Match
              </span>
            </div>

            {/* Simulated Medical Graph */}
            <div className="h-32 bg-slate-50 rounded-2xl flex items-end justify-between p-4 dark:bg-slate-800">
              <div className="w-8 bg-medical-200 h-1/3 rounded-md dark:bg-medical-900"></div>
              <div className="w-8 bg-medical-300 h-1/2 rounded-md dark:bg-medical-800"></div>
              <div className="w-8 bg-medical-500 h-3/4 rounded-md dark:bg-medical-700"></div>
              <div className="w-8 bg-medical-400 h-2/3 rounded-md dark:bg-medical-800"></div>
              <div className="w-8 bg-medical-600 h-full rounded-md dark:bg-medical-600"></div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                <div className="w-6 h-6 rounded-full bg-slate-200 border border-white flex items-center justify-center text-[8px] font-bold dark:border-slate-900 text-slate-700">Dr</div>
                <div className="w-6 h-6 rounded-full bg-slate-300 border border-white flex items-center justify-center text-[8px] font-bold dark:border-slate-900 text-slate-700">Pt</div>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">10+ doctors active in NYC area now.</span>
            </div>
          </div>

          {/* Floating Card 1: Doctor Profile Panel */}
          <div className="absolute -top-6 -left-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xl flex items-center gap-3 max-w-xs animate-bounce" style={{ animationDuration: '6s' }}>
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              SJ
            </div>
            <div>
              <p className="text-xs font-bold text-slate-850 dark:text-white">Dr. Sarah Jenkins</p>
              <p className="text-[10px] text-slate-400">Orthopedics • Available Today</p>
            </div>
          </div>

          {/* Floating Card 2: AI Injury Response */}
          <div className="absolute -bottom-6 -right-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xl flex items-center gap-3 max-w-xs animate-pulse-slow">
            <div className="w-10 h-10 rounded-full bg-medical-100 dark:bg-medical-950/20 text-medical-600 dark:text-medical-400 flex items-center justify-center">
              <Brain className="w-5 h-5"/>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-850 dark:text-white leading-none">Abrasion Detected</p>
              <p className="text-[10px] text-emerald-500 font-semibold mt-0.5">87% Match Accuracy</p>
            </div>
          </div>

          {/* Floating Card 3: Location Tracker */}
          <div className="absolute bottom-1/3 -left-12 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-3 shadow-lg flex items-center gap-2.5 animate-pulse">
            <MapPin className="w-4.5 h-4.5 text-red-500"/>
            <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">City General • 1.2 mi</span>
          </div>
        </div>
      </section>

      {/* 2. Trust indicators */}
      <section className="bg-white border-y border-slate-100 dark:bg-slate-900 dark:border-slate-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="flex flex-col items-center space-y-2">
            <CheckCircle className="w-8 h-8 text-medical-500"/>
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Secure Authentication</h4>
            <p className="text-xs text-slate-400">Encrypted Token Auth</p>
          </div>
          <div className="flex flex-col items-center space-y-2">
            <Brain className="w-8 h-8 text-medical-500"/>
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">AI Assistance</h4>
            <p className="text-xs text-slate-400">Preliminary Decision Support</p>
          </div>
          <div className="flex flex-col items-center space-y-2">
            <MapPin className="w-8 h-8 text-medical-500"/>
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Location-Aware</h4>
            <p className="text-xs text-slate-400">Google Maps Integration</p>
          </div>
          <div className="flex flex-col items-center space-y-2">
            <Heart className="w-8 h-8 text-medical-500"/>
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Patient-Centered</h4>
            <p className="text-xs text-slate-400">Unified Care Journey</p>
          </div>
        </div>
      </section>

      {/* 3. Core Features Showcase */}
      <section className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center space-y-4 max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
            A Unified Health Ecosystem
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            MediConnect AI bridges the gap between patient discovery, preliminary AI triage assistants, and verified doctor clinics.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Card 1: Injury Analyzer */}
          <div className="flex flex-col bg-white border border-slate-100 hover:shadow-xl hover:-translate-y-1 rounded-3xl p-6 transition-all duration-300 dark:bg-slate-900 dark:border-slate-800">
            <div className="w-12 h-12 rounded-2xl bg-medical-50 border border-medical-100 text-medical-500 flex items-center justify-center mb-5 dark:bg-medical-950/20 dark:border-medical-900">
              <Brain className="w-6 h-6"/>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 dark:text-white">AI Injury Analyzer</h3>
            <p className="text-sm text-slate-500 mb-6 flex-grow dark:text-slate-400">
              Upload a picture of an abrasion, minor cut, or burn and receive category-based safety rules and first-aid guidelines.
            </p>
            <Link to="/injury-analyzer" className="text-sm font-bold text-medical-500 hover:text-medical-600 flex items-center gap-1">
              Test Analyzer
              <ChevronRight className="w-4 h-4"/>
            </Link>
          </div>

          {/* Card 2: Discovery */}
          <div className="flex flex-col bg-white border border-slate-100 hover:shadow-xl hover:-translate-y-1 rounded-3xl p-6 transition-all duration-300 dark:bg-slate-900 dark:border-slate-800">
            <div className="w-12 h-12 rounded-2xl bg-medical-50 border border-medical-100 text-medical-500 flex items-center justify-center mb-5 dark:bg-medical-950/20 dark:border-medical-900">
              <Hospital className="w-6 h-6"/>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 dark:text-white">Find Nearby Hospitals</h3>
            <p className="text-sm text-slate-500 mb-6 flex-grow dark:text-slate-400">
              Locate fully equipped clinics around you with distance summaries, department catalogs, and verified operational schedules.
            </p>
            <Link to="/hospitals" className="text-sm font-bold text-medical-500 hover:text-medical-600 flex items-center gap-1">
              Search Clinics
              <ChevronRight className="w-4 h-4"/>
            </Link>
          </div>

          {/* Card 3: Specialist */}
          <div className="flex flex-col bg-white border border-slate-100 hover:shadow-xl hover:-translate-y-1 rounded-3xl p-6 transition-all duration-300 dark:bg-slate-900 dark:border-slate-800">
            <div className="w-12 h-12 rounded-2xl bg-medical-50 border border-medical-100 text-medical-500 flex items-center justify-center mb-5 dark:bg-medical-950/20 dark:border-medical-900">
              <Stethoscope className="w-6 h-6"/>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 dark:text-white">Find Specialists</h3>
            <p className="text-sm text-slate-500 mb-6 flex-grow dark:text-slate-400">
              Enter your symptom description (e.g. joint click, knee pain) and receive matching clinical department suggestions and doctors.
            </p>
            <Link to="/specialist-recommender" className="text-sm font-bold text-medical-500 hover:text-medical-600 flex items-center gap-1">
              Ask Recommender
              <ChevronRight className="w-4 h-4"/>
            </Link>
          </div>

          {/* Card 4: Appointments */}
          <div className="flex flex-col bg-white border border-slate-100 hover:shadow-xl hover:-translate-y-1 rounded-3xl p-6 transition-all duration-300 dark:bg-slate-900 dark:border-slate-800">
            <div className="w-12 h-12 rounded-2xl bg-medical-50 border border-medical-100 text-medical-500 flex items-center justify-center mb-5 dark:bg-medical-950/20 dark:border-medical-900">
              <Calendar className="w-6 h-6"/>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 dark:text-white">Book Appointments</h3>
            <p className="text-sm text-slate-500 mb-6 flex-grow dark:text-slate-400">
              Choose your doctor, secure calendar dates, request consultations, and check appointment feedback through a patient dashboard.
            </p>
            <Link to="/doctors" className="text-sm font-bold text-medical-500 hover:text-medical-600 flex items-center gap-1">
              Search Doctors
              <ChevronRight className="w-4 h-4"/>
            </Link>
          </div>

          {/* Card 5: Records */}
          <div className="flex flex-col bg-white border border-slate-100 hover:shadow-xl hover:-translate-y-1 rounded-3xl p-6 transition-all duration-300 dark:bg-slate-900 dark:border-slate-800">
            <div className="w-12 h-12 rounded-2xl bg-medical-50 border border-medical-100 text-medical-500 flex items-center justify-center mb-5 dark:bg-medical-950/20 dark:border-medical-900">
              <FileText className="w-6 h-6"/>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 dark:text-white">Medical Records</h3>
            <p className="text-sm text-slate-500 mb-6 flex-grow dark:text-slate-400">
              Securely store laboratory blood reports, scans, PDF prescriptions, and tag them by doctor and date.
            </p>
            <Link to="/login" className="text-sm font-bold text-medical-500 hover:text-medical-600 flex items-center gap-1">
              Upload Files
              <ChevronRight className="w-4 h-4"/>
            </Link>
          </div>

          {/* Card 6: Emergency Mode */}
          <div className="flex flex-col bg-white border border-slate-100 hover:shadow-xl hover:-translate-y-1 rounded-3xl p-6 border-red-100 dark:border-red-950 dark:bg-slate-900">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 text-red-500 flex items-center justify-center mb-5 dark:bg-red-950/20 dark:border-red-900">
              <ShieldAlert className="w-6 h-6 animate-pulse"/>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 dark:text-white text-red-500">Emergency Mode</h3>
            <p className="text-sm text-slate-500 mb-6 flex-grow dark:text-slate-400">
              One-click trigger geolocates your browser and pins the closest open hospital with emergency facilities and contact numbers.
            </p>
            <Link to="/emergency" className="text-sm font-bold text-red-500 hover:text-red-600 flex items-center gap-1">
              Open Portal
              <ChevronRight className="w-4 h-4"/>
            </Link>
          </div>
        </div>
      </section>

      {/* 4. How It Works */}
      <section className="bg-slate-100 dark:bg-slate-900/50 py-16 lg:py-24 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
              How It Works
            </h2>
            <p className="text-slate-500 dark:text-slate-400">
              Simplifying the patient path in four streamlined phases.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-medical-500 text-white flex items-center justify-center font-bold text-lg mx-auto shadow-md shadow-medical-200">
                01
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Tell Us</h3>
              <p className="text-xs text-slate-550 dark:text-slate-400">Enter symptoms or upload an injury photo.</p>
            </div>
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-medical-500 text-white flex items-center justify-center font-bold text-lg mx-auto shadow-md shadow-medical-200">
                02
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Get Assistance</h3>
              <p className="text-xs text-slate-550 dark:text-slate-400">Receive preliminary AI guidelines.</p>
            </div>
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-medical-500 text-white flex items-center justify-center font-bold text-lg mx-auto shadow-md shadow-medical-200">
                03
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Find Care</h3>
              <p className="text-xs text-slate-550 dark:text-slate-400">Discover matching specialists & clinics.</p>
            </div>
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-medical-500 text-white flex items-center justify-center font-bold text-lg mx-auto shadow-md shadow-medical-200">
                04
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Book Slots</h3>
              <p className="text-xs text-slate-550 dark:text-slate-400">Select doctor details and reserve appointments.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Call To Action Footer Banner */}
      <section className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="bg-gradient-to-br from-medical-600 to-medical-700 rounded-3xl p-8 md:p-12 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-8 text-left">
          <div className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-extrabold">Ready to connect to better healthcare?</h2>
            <p className="text-medical-100 text-sm max-w-xl">
              Sign up today as a patient, doctor, or hospital coordinator to manage bookings, track schedules, or use decision assistants.
            </p>
          </div>
          <Link to="/login" className="w-full md:w-auto px-6 py-3.5 bg-white hover:bg-slate-50 text-medical-700 font-bold rounded-xl text-center shadow-lg hover:scale-105 transition-all duration-200 whitespace-nowrap block">
            Get Started (Demo Mode)
          </Link>
        </div>
      </section>
    </div>);
};
