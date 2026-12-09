import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Upload, Trash2, Eye, Plus, Calendar, Stethoscope, Hospital, AlertCircle, FilePlus2, X } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const RECORD_CATEGORIES = [
    'Blood Report', 'Prescription', 'X-ray', 'Scan', 'Consultation', 'Other'
];
export const MedicalRecords = () => {
    const { user } = useAppSelector((state) => state.auth);
    const navigate = useNavigate();
    const [records, setRecords] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    // Uploader Form States
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Blood Report');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedDocId, setSelectedDocId] = useState('');
    const [selectedHospId, setSelectedHospId] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadError, setUploadError] = useState(null);
    const [uploading, setUploading] = useState(false);
    // Filter category state
    const [activeCategoryFilter, setActiveCategoryFilter] = useState('All');
    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        fetchRecords();
        fetchMetadata();
    }, [user, navigate]);
    const fetchRecords = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${API_URL}/records?patient_id=${user?.id}`);
            if (res.data.success) {
                setRecords(res.data.data);
            }
        }
        catch (err) {
            console.error('Failed to load records:', err);
        }
        finally {
            setLoading(false);
        }
    };
    const fetchMetadata = async () => {
        try {
            const docRes = await axios.get(`${API_URL}/doctors`);
            const hospRes = await axios.get(`${API_URL}/hospitals`);
            if (docRes.data.success)
                setDoctors(docRes.data.data);
            if (hospRes.data.success)
                setHospitals(hospRes.data.data);
        }
        catch (err) {
            console.error('Metadata load failure:', err);
        }
    };
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            setSelectedFile(e.target.files[0]);
        }
    };
    const handleDeleteRecord = async (recId) => {
        if (!window.confirm("Are you sure you want to permanently delete this medical document?"))
            return;
        try {
            const res = await axios.delete(`${API_URL}/records/${recId}`);
            if (res.data.success) {
                fetchRecords();
            }
        }
        catch (err) {
            console.error('Record deletion failed:', err);
        }
    };
    const handleUploadSubmit = async (e) => {
        e.preventDefault();
        if (!title || !category || !date || !selectedFile) {
            setUploadError("Please fill in all details and choose a file.");
            return;
        }
        try {
            setUploading(true);
            setUploadError(null);
            // Construct multipart form data
            const formData = new FormData();
            formData.append("patientId", user?.id || "");
            formData.append("title", title);
            formData.append("category", category);
            formData.append("date", date);
            if (selectedDocId)
                formData.append("doctorId", selectedDocId);
            if (selectedHospId)
                formData.append("hospitalId", selectedHospId);
            formData.append("file", selectedFile);
            const res = await axios.post(`${API_URL}/records`, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data.success) {
                setShowUploadModal(false);
                setTitle('');
                setCategory('Blood Report');
                setSelectedDocId('');
                setSelectedHospId('');
                setSelectedFile(null);
                fetchRecords();
            }
        }
        catch (err) {
            setUploadError(err.response?.data?.error?.message || "File upload failed. Max size limit exceeded.");
        }
        finally {
            setUploading(false);
        }
    };
    const filteredRecords = activeCategoryFilter === 'All'
        ? records
        : records.filter(r => r.category === activeCategoryFilter);
    return (<div className="space-y-8 dark:text-slate-100 pb-12">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">Secure Medical Records Vault</h1>
          <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
            Upload laboratory blood scans, doctors' prescriptions, and keep diagnostic charts organized.
          </p>
        </div>
        <button onClick={() => setShowUploadModal(true)} className="px-5 py-2.5 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 flex items-center gap-1.5">
          <Plus className="w-4 h-4"/>
          Upload Document
        </button>
      </div>

      {/* Category filters list */}
      <div className="flex gap-2 overflow-x-auto pb-2 select-none">
        {['All', ...RECORD_CATEGORIES].map((cat) => (<button key={cat} onClick={() => setActiveCategoryFilter(cat)} className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all duration-150 whitespace-nowrap ${activeCategoryFilter === cat
                ? 'bg-medical-500 text-white border-medical-550'
                : 'bg-white border-slate-200 text-slate-655 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'}`}>
            {cat}
          </button>))}
      </div>

      {/* Records listing */}
      {loading ? (<div className="text-center py-12 text-slate-500 animate-pulse">Loading medical vault...</div>) : filteredRecords.length > 0 ? (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecords.map((rec) => (<div key={rec.recordId} className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4 dark:bg-slate-900 dark:border-slate-800 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start gap-2">
                <div className="flex gap-3 items-start">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 flex-shrink-0 dark:bg-slate-800 dark:border-slate-750">
                    <FileText className="w-5.5 h-5.5"/>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-white leading-tight">{rec.title}</h4>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-medical-600 mt-1 block">
                      {rec.category}
                    </span>
                  </div>
                </div>
                
                <button onClick={() => handleDeleteRecord(rec.recordId)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors dark:hover:bg-red-950/20" title="Delete Document">
                  <Trash2 className="w-4 h-4"/>
                </button>
              </div>

              {/* Tag metadata details */}
              <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-50 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400"/>
                  <span>Report Date: <strong>{rec.date}</strong></span>
                </div>
                {rec.doctorName && (<div className="flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4 text-slate-400"/>
                    <span>Clinician: {rec.doctorName}</span>
                  </div>)}
                {rec.hospitalName && (<div className="flex items-center gap-1.5">
                    <Hospital className="w-4 h-4 text-slate-400"/>
                    <span>Clinic: {rec.hospitalName}</span>
                  </div>)}
              </div>

              {/* View / Download */}
              <a href={`${API_URL}/records/download/${rec.recordId}`} target="_blank" rel="noopener noreferrer" className="w-full text-center py-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs flex items-center justify-center gap-1 dark:bg-slate-800 dark:border-slate-750 dark:text-slate-350 dark:hover:bg-slate-700/80 transition-colors">
                <Eye className="w-4.5 h-4.5"/>
                Preview File
              </a>
            </div>))}
        </div>) : (<div className="bg-white border border-slate-200 rounded-3xl py-12 text-center dark:bg-slate-900 dark:border-slate-800">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2"/>
          <p className="text-sm font-semibold text-slate-550 dark:text-slate-455">No documents matching filter.</p>
          <p className="text-xs text-slate-400 mt-1">Upload records using the top action button.</p>
        </div>)}

      {/* UPLOADER FORM MODAL */}
      {showUploadModal && (<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md dark:bg-slate-900 dark:border-slate-800 shadow-2xl relative">
            <button onClick={() => setShowUploadModal(false)} className="absolute right-4 top-4 text-slate-450 hover:text-slate-650">
              <X className="w-6 h-6"/>
            </button>

            <h3 className="font-extrabold text-slate-850 text-lg dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4 flex items-center gap-1.5">
              <FilePlus2 className="w-5 h-5 text-medical-500"/>
              Upload Medical Document
            </h3>

            {uploadError && (<p className="text-xs text-red-500 bg-red-50 border border-red-100 p-2.5 rounded-xl mb-3">
                {uploadError}
              </p>)}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Document Title</label>
                <input type="text" required placeholder="e.g. Blood Sugar Report Jan 26" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
                    {RECORD_CATEGORIES.map(c => (<option key={c} value={c}>{c}</option>))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Report Date</label>
                  <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Doctor Tag (Optional)</label>
                  <select value={selectedDocId} onChange={(e) => setSelectedDocId(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
                    <option value="">Select Doctor</option>
                    {doctors.map(d => (<option key={d.doctorId} value={d.doctorId}>{d.name}</option>))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Hospital Tag (Optional)</label>
                  <select value={selectedHospId} onChange={(e) => setSelectedHospId(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
                    <option value="">Select Hospital</option>
                    {hospitals.map(h => (<option key={h.hospitalId} value={h.hospitalId}>{h.name}</option>))}
                  </select>
                </div>
              </div>

              {/* File input */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider block">Upload File</label>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors relative dark:border-slate-800 dark:hover:bg-slate-800/40">
                  <input type="file" required onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"/>
                  <Upload className="w-8 h-8 text-slate-350 mx-auto mb-2"/>
                  <p className="text-xs text-slate-600 font-semibold dark:text-slate-300">
                    {selectedFile ? selectedFile.name : "Click to select or drag PDF/Images"}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">Maximum file size: 10MB</p>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setShowUploadModal(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-655 rounded-xl text-sm font-semibold dark:border-slate-700 dark:hover:bg-slate-800">
                  Cancel
                </button>
                <button type="submit" disabled={uploading} className="px-5 py-2 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350">
                  {uploading ? 'Uploading...' : 'Upload File'}
                </button>
              </div>
            </form>
          </div>
        </div>)}
    </div>);
};
