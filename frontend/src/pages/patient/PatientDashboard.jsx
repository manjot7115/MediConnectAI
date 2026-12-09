import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, FileText, Heart, Brain, Clock, ShieldAlert, Plus, MapPin, CheckCircle, ChevronRight, Hospital } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const PatientDashboard = () => {
    const { user, token } = useAppSelector((state) => state.auth);
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [records, setRecords] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        const fetchData = async () => {
            try {
                setLoading(true);
                // Fetch appointments for current patient
                const appRes = await axios.get(`${API_URL}/appointments?patient_id=${user.id}`);
                // Fetch medical records
                const recRes = await axios.get(`${API_URL}/records?patient_id=${user.id}`);
                // Fetch all hospitals
                const hospRes = await axios.get(`${API_URL}/hospitals`);
                if (appRes.data.success)
                    setAppointments(appRes.data.data);
                if (recRes.data.success)
                    setRecords(recRes.data.data);
                if (hospRes.data.success)
                    setHospitals(hospRes.data.data.slice(0, 3)); // show top 3 hospitals
            }
            catch (err) {
                console.error('Failed to load dashboard data:', err);
            }
            finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [user, navigate]);
    if (!user)
        return null;
    // Derive stats
    const activeAppointments = appointments.filter(a => a.status === 'confirmed' || a.status === 'pending');
    const completedAppointments = appointments.filter(a => a.status === 'completed');
    const nextAppointment = activeAppointments[0] || null; // sorted by date descending/ascending
    return (<div className="space-y-8 dark:text-slate-100">
      {/* 1. Header welcome card */}
      <div className="bg-gradient-to-br from-medical-600 to-medical-500 rounded-3xl p-7 md:p-9 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2.5 relative z-10">
          <span className="text-xs font-bold px-3 py-1 bg-white/15 rounded-full border border-white/15 uppercase tracking-wider inline-block">
            Patient Portal
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Good morning, {user.displayName}
          </h1>
          <p className="text-medical-50 text-base max-w-xl">
            Welcome to your MediConnect health console. Review upcoming appointments or upload lab files.
          </p>
        </div>
        <div className="flex gap-3 relative z-10 w-full md:w-auto">
          <Link to="/emergency" className="flex-1 md:flex-none px-5 py-3 bg-red-650 hover:bg-red-700 text-white font-bold rounded-xl text-center text-sm shadow-lg shadow-red-950/20 flex items-center justify-center gap-2 animate-pulse">
            <ShieldAlert className="w-4 h-4"/>
            Emergency Mode
          </Link>
          <Link to="/doctors" className="flex-1 md:flex-none px-5 py-3 bg-white text-medical-600 hover:bg-slate-50 font-bold rounded-xl text-center text-sm shadow-md flex items-center justify-center gap-2">
            <Plus className="w-4 h-4"/>
            Book Visit
          </Link>
        </div>
        {/* Background glow node */}
        <div className="absolute right-0 top-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
      </div>

      {/* 2. Statistical Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6">
        <div className="bg-white p-6 border border-slate-150 rounded-2xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Appointments</span>
            <Calendar className="w-5 h-5 text-medical-500"/>
          </div>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white">{activeAppointments.length}</p>
          <p className="text-xs text-slate-400 mt-1.5">Pending or Confirmed</p>
        </div>

        <div className="bg-white p-6 border border-slate-150 rounded-2xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Records</span>
            <FileText className="w-5 h-5 text-medical-500"/>
          </div>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white">{records.length}</p>
          <p className="text-xs text-slate-400 mt-1.5">Uploaded Health Reports</p>
        </div>

        <div className="bg-white p-6 border border-slate-150 rounded-2xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Completed Visits</span>
            <CheckCircle className="w-5 h-5 text-emerald-500"/>
          </div>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white">{completedAppointments.length}</p>
          <p className="text-xs text-slate-400 mt-1.5">Past consultations</p>
        </div>

        <div className="bg-white p-6 border border-slate-150 rounded-2xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Heart Rate</span>
            <Heart className="w-5 h-5 text-red-500"/>
          </div>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white">72 bpm</p>
          <p className="text-xs text-slate-400 mt-1.5">Synced health tracker</p>
        </div>
      </div>

      {/* 3. Main Dashboard grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        {/* Left Columns (Span 2): Next Appointment + Shortcuts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Next Appointment Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-7 dark:bg-slate-900 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-5 flex items-center justify-between">
              Next Scheduled Appointment
              <Link to="/dashboard/patient/appointments" className="text-sm text-medical-500 hover:underline flex items-center gap-0.5 font-semibold">
                See all
                <ChevronRight className="w-4 h-4"/>
              </Link>
            </h3>

            {loading ? (<div className="animate-pulse space-y-4 py-3">
                <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                <div className="h-10 bg-slate-200 rounded"></div>
              </div>) : nextAppointment ? (<div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 dark:bg-slate-800/40 dark:border-slate-800">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full border ${nextAppointment.status === 'confirmed'
                ? 'bg-emerald-50 border-emerald-100 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900'
                : 'bg-amber-50 border-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900'}`}>
                      {nextAppointment.status}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5"/>
                      Booked {nextAppointment.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <h4 className="text-xl font-bold text-slate-800 dark:text-white">{nextAppointment.doctorName}</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{nextAppointment.doctorSpecialty} • {nextAppointment.hospitalName}</p>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Reason: "{nextAppointment.reason}"</p>
                </div>
                <div className="bg-white border border-slate-100 rounded-xl p-4 text-center md:min-w-[140px] dark:bg-slate-900 dark:border-slate-800">
                  <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Date & Time</p>
                  <p className="text-base font-bold text-slate-800 dark:text-white mt-1">{nextAppointment.date}</p>
                  <p className="text-sm font-semibold text-medical-600 mt-0.5">{nextAppointment.timeSlot}</p>
                </div>
              </div>) : (<div className="border border-dashed border-slate-200 rounded-2xl py-12 text-center dark:border-slate-800">
                <Calendar className="w-9 h-9 text-slate-350 mx-auto mb-2.5"/>
                <p className="text-base text-slate-500 dark:text-slate-400 font-medium">No upcoming consultations found.</p>
                <Link to="/doctors" className="text-sm text-medical-500 font-bold hover:underline mt-2 inline-block">
                  Schedule Doctor Visit
                </Link>
              </div>)}
          </div>

          {/* Quick AI & Assistant Shortcuts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Link to="/injury-analyzer" className="bg-white border border-slate-200 hover:shadow-lg rounded-2xl p-6 flex items-start gap-4 transition-all duration-200 dark:bg-slate-900 dark:border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-medical-50 border border-medical-100 text-medical-500 flex items-center justify-center flex-shrink-0 dark:bg-medical-950/20 dark:border-medical-900">
                <Brain className="w-6 h-6"/>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 text-base dark:text-white">AI Injury Analyzer</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400">Upload photo or describe injury for quick safety feedback.</p>
              </div>
            </Link>

            <Link to="/specialist-recommender" className="bg-white border border-slate-200 hover:shadow-lg rounded-2xl p-6 flex items-start gap-4 transition-all duration-200 dark:bg-slate-900 dark:border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-medical-50 border border-medical-100 text-medical-500 flex items-center justify-center flex-shrink-0 dark:bg-medical-950/20 dark:border-medical-900">
                <Heart className="w-6 h-6 text-medical-500"/>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 text-base dark:text-white">Specialist Recommender</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400">Find clinic departments and doctors using symptoms text.</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Right Column: Health Files + Clinics Near Me */}
        <div className="space-y-6">
          {/* Recent Health Records */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-7 dark:bg-slate-900 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-5 flex items-center justify-between">
              Recent Health Documents
              <Link to="/dashboard/patient/records" className="text-sm text-medical-500 hover:underline flex items-center gap-0.5 font-semibold">
                Upload
                <ChevronRight className="w-4 h-4"/>
              </Link>
            </h3>

            {loading ? (<div className="animate-pulse space-y-3 py-2">
                <div className="h-8 bg-slate-100 rounded"></div>
                <div className="h-8 bg-slate-100 rounded"></div>
              </div>) : records.length > 0 ? (<div className="space-y-3">
                {records.slice(0, 3).map((rec) => (<div key={rec.recordId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100 dark:bg-slate-800/40 dark:border-slate-800">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <FileText className="w-5 h-5 text-slate-400 flex-shrink-0"/>
                      <div className="overflow-hidden">
                        <p className="text-sm font-bold text-slate-800 truncate dark:text-slate-200">{rec.title}</p>
                        <p className="text-xs text-slate-400">{rec.category} • {rec.date}</p>
                      </div>
                    </div>
                    <a href={`${API_URL}/records/download/${rec.recordId}`} target="_blank" rel="noopener noreferrer" className="text-sm text-medical-500 hover:underline font-semibold">
                      View
                    </a>
                  </div>))}
              </div>) : (<div className="py-8 text-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-2xl dark:border-slate-800">
                No record files uploaded yet.
              </div>)}
          </div>

          {/* Quick Nearby Clinic Recommendations */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-7 dark:bg-slate-900 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-5">
              Local Clinics & Hospitals
            </h3>

            {loading ? (<div className="animate-pulse space-y-3">
                <div className="h-10 bg-slate-100 rounded"></div>
                <div className="h-10 bg-slate-100 rounded"></div>
              </div>) : hospitals.length > 0 ? (<div className="space-y-3.5">
                {hospitals.map((hosp) => (<div key={hosp.hospitalId} className="flex items-center justify-between p-3.5 border border-slate-100 rounded-xl dark:border-slate-850">
                    <div className="flex gap-3 items-center overflow-hidden">
                      <div className="w-11 h-11 rounded-xl overflow-hidden flex-shrink-0 bg-medical-50 flex items-center justify-center dark:bg-slate-800">
                        {hosp.imageUrl ? (<img src={hosp.imageUrl} alt={hosp.name} onError={(e) => {
                e.currentTarget.style.display = 'none';
            }} className="w-full h-full object-cover"/>) : (<Hospital className="w-5 h-5 text-medical-500"/>)}
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="text-sm font-bold text-slate-800 dark:text-white truncate">{hosp.name}</h4>
                        <p className="text-xs text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-350 flex-shrink-0"/>
                          {hosp.address}
                        </p>
                      </div>
                    </div>
                    <Link to={`/hospitals/${hosp.hospitalId}`} className="text-sm text-medical-500 font-bold hover:underline flex-shrink-0 ml-2">
                      Details
                    </Link>
                  </div>))}
              </div>) : (<p className="text-sm text-slate-400">No clinics found.</p>)}
          </div>
        </div>

      </div>
    </div>);
};
