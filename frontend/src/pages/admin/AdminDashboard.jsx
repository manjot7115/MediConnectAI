import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Hospital, Calendar, Plus, Trash2, ShieldAlert, X, Star } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const AdminDashboard = () => {
    const { user } = useAppSelector((state) => state.auth);
    const navigate = useNavigate();
    const [doctors, setDoctors] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    // Forms
    const [showDoctorModal, setShowDoctorModal] = useState(false);
    const [docName, setDocName] = useState('');
    const [docSpecialty, setDocSpecialty] = useState('General Medicine');
    const [docQual, setDocQual] = useState('');
    const [docExp, setDocExp] = useState(5);
    const [docFee, setDocFee] = useState(100);
    const [docHosp, setDocHosp] = useState('');
    const [submittingDoc, setSubmittingDoc] = useState(false);
    // Add Hospital Modal States
    const [showHospitalModal, setShowHospitalModal] = useState(false);
    const [hospName, setHospName] = useState('');
    const [hospAddress, setHospAddress] = useState('');
    const [hospPhone, setHospPhone] = useState('');
    const [hospHours, setHospHours] = useState('08:00 AM - 09:00 PM');
    const [hospEmergency, setHospEmergency] = useState(true);
    const [hospDepts, setHospDepts] = useState(['General Medicine', 'Cardiology', 'Orthopedics']);
    const [submittingHosp, setSubmittingHosp] = useState(false);
    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        fetchData();
    }, [user, navigate]);
    const fetchData = async () => {
        try {
            setLoading(true);
            const docRes = await axios.get(`${API_URL}/doctors`);
            const hospRes = await axios.get(`${API_URL}/hospitals`);
            const appRes = await axios.get(`${API_URL}/appointments`);
            if (docRes.data.success)
                setDoctors(docRes.data.data);
            if (hospRes.data.success) {
                setHospitals(hospRes.data.data);
                if (hospRes.data.data.length > 0) {
                    setDocHosp(hospRes.data.data[0].hospitalId);
                }
            }
            if (appRes.data.success)
                setAppointments(appRes.data.data);
        }
        catch (err) {
            console.error('Failed to load admin stats:', err);
        }
        finally {
            setLoading(false);
        }
    };
    const handleToggleEmergency = async (hospId, currentStatus) => {
        try {
            const res = await axios.patch(`${API_URL}/hospitals/${hospId}`, {
                emergencyAvailable: !currentStatus
            });
            if (res.data.success) {
                fetchData();
            }
        }
        catch (err) {
            console.error('Toggle emergency failed:', err);
        }
    };
    const handleAddHospital = async (e) => {
        e.preventDefault();
        if (!hospName.trim() || !hospAddress.trim() || !hospPhone.trim())
            return;
        try {
            setSubmittingHosp(true);
            const res = await axios.post(`${API_URL}/hospitals`, {
                name: hospName.trim(),
                address: hospAddress.trim(),
                latitude: 28.6139,
                longitude: 77.2090,
                phone: hospPhone.trim(),
                emergencyAvailable: hospEmergency,
                visitingHours: hospHours.trim() || '08:00 AM - 09:00 PM',
                departments: hospDepts.length > 0 ? hospDepts : ['General Medicine'],
                facilities: hospEmergency ? ['24/7 Emergency', 'ICU', 'Pharmacy', 'Lab'] : ['OPD', 'Pharmacy', 'Lab'],
                imageUrl: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=600'
            });
            if (res.data.success) {
                setShowHospitalModal(false);
                setHospName('');
                setHospAddress('');
                setHospPhone('');
                fetchData();
            }
        }
        catch (err) {
            console.error('Failed to add hospital:', err);
        }
        finally {
            setSubmittingHosp(false);
        }
    };
    const handleDeleteDoctor = async (docId) => {
        if (!window.confirm("Are you sure you want to delete this doctor's profile?"))
            return;
        try {
            const res = await axios.delete(`${API_URL}/doctors/${docId}`);
            if (res.data.success) {
                fetchData();
            }
        }
        catch (err) {
            console.error('Failed to delete doctor:', err);
        }
    };
    const handleAddDoctor = async (e) => {
        e.preventDefault();
        if (!docName || !docQual || !docHosp)
            return;
        try {
            setSubmittingDoc(true);
            // Generate standard mock UUID for new doctor
            const mockDocId = `doc_${Math.floor(Math.random() * 10000)}`;
            const res = await axios.post(`${API_URL}/doctors`, {
                doctorId: mockDocId,
                hospitalId: docHosp,
                name: docName,
                specialization: docSpecialty,
                qualification: docQual,
                experience: Number(docExp),
                consultationFee: Number(docFee),
                availability: {
                    days: ["Monday", "Wednesday", "Friday"],
                    slots: ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM"]
                },
                imageUrl: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300"
            });
            if (res.data.success) {
                setShowDoctorModal(false);
                setDocName('');
                setDocQual('');
                setDocExp(5);
                setDocFee(100);
                fetchData();
            }
        }
        catch (err) {
            console.error('Failed to create doctor:', err);
        }
        finally {
            setSubmittingDoc(false);
        }
    };
    if (!user)
        return null;
    // Chart aggregations
    const statusCounts = appointments.reduce((acc, app) => {
        const s = app.status || 'pending';
        acc[s] = (acc[s] || 0) + 1;
        return acc;
    }, {});
    const statusPieData = [
        { name: 'Pending', value: statusCounts['pending'] || 0, color: '#f59e0b' },
        { name: 'Confirmed', value: statusCounts['confirmed'] || 0, color: '#0ea5e9' },
        { name: 'Completed', value: statusCounts['completed'] || 0, color: '#10b981' },
        { name: 'Cancelled', value: statusCounts['cancelled'] || 0, color: '#ef4444' },
    ].filter(d => d.value > 0);
    // Group appointments by date
    const dateCounts = appointments.reduce((acc, app) => {
        const d = app.date || 'Unknown';
        acc[d] = (acc[d] || 0) + 1;
        return acc;
    }, {});
    const appointmentTimelineData = Object.keys(dateCounts)
        .map(date => ({ date, count: dateCounts[date] }))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-7); // last 7 days
    return (<div className="space-y-8 dark:text-slate-100">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">Admin Control Panel</h1>
          <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
            Welcome back, {user.displayName}. System stats, emergency logs, and clinician records.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => setShowHospitalModal(true)} className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-md flex items-center gap-1.5 dark:bg-slate-700 dark:hover:bg-slate-600">
            <Plus className="w-4 h-4"/>
            Add Hospital
          </button>
          <button onClick={() => setShowDoctorModal(true)} className="px-5 py-2.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 flex items-center gap-1.5">
            <Plus className="w-4 h-4"/>
            Add Doctor Profile
          </button>
        </div>
      </div>

      {/* Stats Counters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-150 p-5 rounded-2xl flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Total Doctors</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white mt-1">{doctors.length}</p>
          </div>
          <Users className="w-8 h-8 text-medical-500"/>
        </div>

        <div className="bg-white border border-slate-150 p-5 rounded-2xl flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Clinics & Hospitals</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white mt-1">{hospitals.length}</p>
          </div>
          <Hospital className="w-8 h-8 text-medical-500"/>
        </div>

        <div className="bg-white border border-slate-150 p-5 rounded-2xl flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Appointments Tracked</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white mt-1">{appointments.length}</p>
          </div>
          <Calendar className="w-8 h-8 text-medical-500"/>
        </div>
      </div>

      {/* Visual Analytics Section */}
      {appointments.length > 0 && (<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Daily Appointments chart */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white mb-6 uppercase tracking-wider">
              Appointments Timeline (Last 7 Days)
            </h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={appointmentTimelineData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                  <XAxis dataKey="date" tick={{ fontSize: 10 }}/>
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }}/>
                  <Tooltip />
                  <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Distribution Pie Chart */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white mb-6 uppercase tracking-wider">
              Appointments Split
            </h4>
            <div className="h-64 flex flex-col items-center justify-center">
              {statusPieData.length > 0 ? (<ResponsiveContainer width="100%" height="80%">
                  <PieChart>
                    <Pie data={statusPieData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {statusPieData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color}/>))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>) : (<p className="text-xs text-slate-400">No active bookings.</p>)}
              {/* Legend indicators */}
              <div className="flex flex-wrap gap-4 mt-2 justify-center">
                {statusPieData.map((d) => (<div key={d.name} className="flex items-center gap-1.5 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }}/>
                    <span className="text-slate-500 font-medium">{d.name} ({d.value})</span>
                  </div>))}
              </div>
            </div>
          </div>
        </div>)}

      {/* Hospital Clinic Operations Control */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800">
        <h3 className="text-base font-bold text-slate-850 dark:text-white mb-4">
          Hospital Operations & Emergency Toggle
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hospitals.map((hosp) => (<div key={hosp.hospitalId} className="p-4 border border-slate-100 rounded-2xl flex items-center justify-between dark:border-slate-800">
              <div className="overflow-hidden pr-3">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white truncate">{hosp.name}</h4>
                <p className="text-xs text-slate-400 truncate mt-0.5">{hosp.address}</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400"/>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-350">{hosp.rating} Rating</span>
                </div>
              </div>
              <button onClick={() => handleToggleEmergency(hosp.hospitalId, hosp.emergencyAvailable)} className={`px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-all duration-200 flex items-center gap-1 ${hosp.emergencyAvailable
                ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-100'
                : 'bg-slate-100 text-slate-650 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}>
                <ShieldAlert className="w-3.5 h-3.5"/>
                {hosp.emergencyAvailable ? 'Emergency ON' : 'Emergency OFF'}
              </button>
            </div>))}
        </div>
      </div>

      {/* Doctor directory settings */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800">
        <h3 className="text-base font-bold text-slate-850 dark:text-white mb-4">
          Doctor Roster Management
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider dark:border-slate-800">
                <th className="pb-3">Doctor Name</th>
                <th className="pb-3 px-4">Specialization</th>
                <th className="pb-3 px-4">Hospital ID</th>
                <th className="pb-3 px-4">Consultation Fee</th>
                <th className="pb-3 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {doctors.map((doc) => (<tr key={doc.doctorId}>
                  <td className="py-3 font-bold text-slate-800 dark:text-slate-200">{doc.name}</td>
                  <td className="py-3 px-4">{doc.specialization}</td>
                  <td className="py-3 px-4 text-xs">{hospitals.find(h => h.hospitalId === doc.hospitalId)?.name || doc.clinicName || doc.hospitalId}</td>
                  <td className="py-3 px-4">${doc.consultationFee}</td>
                  <td className="py-3 text-right">
                    <button onClick={() => handleDeleteDoctor(doc.doctorId)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Remove Clinician Profile">
                      <Trash2 className="w-4 h-4"/>
                    </button>
                  </td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD DOCTOR MODAL */}
      {showDoctorModal && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md dark:bg-slate-900 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <h3 className="font-extrabold text-slate-850 text-lg dark:text-white">Add Doctor Profile</h3>
              <button onClick={() => setShowDoctorModal(false)} className="text-slate-450 hover:text-slate-650">
                <X className="w-6 h-6"/>
              </button>
            </div>

            <form onSubmit={handleAddDoctor} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Full Name</label>
                <input type="text" required placeholder="e.g. Dr. John Watson" value={docName} onChange={(e) => setDocName(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Specialization</label>
                  <select value={docSpecialty} onChange={(e) => setDocSpecialty(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
                    <option value="General Medicine">General Medicine</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Neurology">Neurology</option>
                    <option value="ENT">ENT</option>
                    <option value="Ophthalmology">Ophthalmology</option>
                    <option value="Gynecology">Gynecology</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Hospital Association</label>
                  <select value={docHosp} onChange={(e) => setDocHosp(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
                    {hospitals.map((hosp) => (<option key={hosp.hospitalId} value={hosp.hospitalId}>
                        {hosp.name}
                      </option>))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Qualification</label>
                <input type="text" required placeholder="e.g. MD - Cardiology, FACC" value={docQual} onChange={(e) => setDocQual(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Experience (Years)</label>
                  <input type="number" required min={1} value={docExp} onChange={(e) => setDocExp(Number(e.target.value))} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Consultation Fee ($)</label>
                  <input type="number" required min={10} value={docFee} onChange={(e) => setDocFee(Number(e.target.value))} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setShowDoctorModal(false)} className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-650 rounded-xl text-sm font-semibold dark:border-slate-700 dark:hover:bg-slate-800">
                  Cancel
                </button>
                <button type="submit" disabled={submittingDoc} className="px-5 py-2.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350">
                  {submittingDoc ? 'Creating...' : 'Register Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>)}

      {/* ADD HOSPITAL MODAL */}
      {showHospitalModal && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md dark:bg-slate-900 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <h3 className="font-extrabold text-slate-850 text-lg dark:text-white">Add Partner Hospital</h3>
              <button onClick={() => setShowHospitalModal(false)} className="text-slate-450 hover:text-slate-650">
                <X className="w-6 h-6"/>
              </button>
            </div>

            <form onSubmit={handleAddHospital} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Hospital Name</label>
                <input type="text" required placeholder="e.g. Apollo Care Hospital" value={hospName} onChange={(e) => setHospName(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Address</label>
                <input type="text" required placeholder="e.g. Sector 18, Gurugram" value={hospAddress} onChange={(e) => setHospAddress(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Phone</label>
                  <input type="text" required placeholder="+91-11-40001234" value={hospPhone} onChange={(e) => setHospPhone(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Visiting Hours</label>
                  <input type="text" value={hospHours} onChange={(e) => setHospHours(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Departments</label>
                <div className="flex flex-wrap gap-1.5">
                  {['General Medicine', 'Cardiology', 'Orthopedics', 'Dermatology', 'Pediatrics', 'Neurology', 'ENT', 'Ophthalmology', 'Gynecology'].map((dept) => {
                    const active = hospDepts.includes(dept);
                    return (<button key={dept} type="button" onClick={() => setHospDepts(active ? hospDepts.filter(d => d !== dept) : [...hospDepts, dept])} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${active ? 'bg-medical-500 text-white border-medical-500' : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'}`}>
                        {dept}
                      </button>);
                })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={hospEmergency} onChange={(e) => setHospEmergency(e.target.checked)} className="rounded border-slate-300 text-red-500 focus:ring-red-500"/>
                <span>24/7 Emergency Services Available</span>
              </label>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setShowHospitalModal(false)} className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-650 rounded-xl text-sm font-semibold dark:border-slate-700 dark:hover:bg-slate-800">
                  Cancel
                </button>
                <button type="submit" disabled={submittingHosp} className="px-5 py-2.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350">
                  {submittingHosp ? 'Adding...' : 'Add Hospital'}
                </button>
              </div>
            </form>
          </div>
        </div>)}
    </div>);
};
