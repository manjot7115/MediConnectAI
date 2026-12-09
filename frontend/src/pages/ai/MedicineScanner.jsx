import React, { useState } from 'react';
import { Camera, Upload, X, ShieldAlert, AlertCircle, RefreshCw, FileText } from 'lucide-react';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const MedicineScanner = () => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    // Manual fallback state
    const [manualName, setManualName] = useState('');
    const [showManualForm, setShowManualForm] = useState(false);
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setResult(null);
            setError(null);
            setShowManualForm(false);
        }
    };
    const handleRemoveImage = () => {
        setSelectedFile(null);
        setPreviewUrl(null);
        setResult(null);
        setError(null);
    };
    const handleScanSubmit = async (e) => {
        e.preventDefault();
        if (!selectedFile && !description.trim()) {
            setError("Please upload a medicine label image, enter a medicine name/description, or both.");
            return;
        }
        try {
            setLoading(true);
            setError(null);
            setResult(null);
            const formData = new FormData();
            if (selectedFile) {
                formData.append("file", selectedFile);
            }
            formData.append("description", description.trim());
            const res = await axios.post(`${API_URL}/ocr/medicine`, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data.success) {
                setResult(res.data.data);
            }
        }
        catch (err) {
            setError(err.response?.data?.error?.message || "We couldn't analyze this medicine input. Try a clearer image or enter the medicine name.");
            setShowManualForm(true);
        }
        finally {
            setLoading(false);
        }
    };
    // Simulate manual lookup if OCR is not clear
    const handleManualSearch = async (e) => {
        e.preventDefault();
        if (!manualName.trim())
            return;
        try {
            setLoading(true);
            setError(null);
            const formData = new FormData();
            formData.append("description", manualName.trim());
            const res = await axios.post(`${API_URL}/ocr/medicine`, formData);
            if (res.data.success) {
                setResult(res.data.data);
                setShowManualForm(false);
            }
        }
        catch (err) {
            setError(err.response?.data?.error?.message || `No match found for "${manualName}" in our pharmaceutical dictionary. Please consult a pharmacist.`);
        }
        finally {
            setLoading(false);
        }
    };
    return (<div className="space-y-8 dark:text-slate-100 w-full pb-12">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Camera className="w-6 h-6 text-medical-500"/>
          <span className="text-xs font-bold text-slate-450 uppercase tracking-wider">AI Medicine Scanner & Lookup</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">Medicine Label Scanner</h1>
        <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
          Upload a medicine bottle/strip photo, type the medicine name or description, or provide both together to extract details and precautions.
        </p>
      </div>

      {/* Main Grid: Scanner Left, Result Right */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        
        {/* Left Column: Upload Form */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
          <form onSubmit={handleScanSubmit} className="space-y-5">
            {error && (<div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-red-800 text-xs flex gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500"/>
                <div>
                  <strong className="block font-bold">OCR Read Alert</strong>
                  {error}
                </div>
              </div>)}

            {/* File picker */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Bottle / Strip Image (Optional if typing below)</label>
              {previewUrl ? (<div className="relative rounded-2xl overflow-hidden aspect-video border border-slate-150 bg-slate-50">
                  <img src={previewUrl} alt="Label Scan" className="w-full h-full object-cover"/>
                  <button type="button" onClick={handleRemoveImage} className="absolute top-3 right-3 p-1.5 bg-slate-900/60 hover:bg-slate-900 text-white rounded-full transition-colors">
                    <X className="w-4 h-4"/>
                  </button>
                </div>) : (<div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:bg-slate-50 relative transition-all duration-200 dark:border-slate-800 dark:hover:bg-slate-800/40">
                  <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"/>
                  <Upload className="w-8 h-8 text-slate-350 mx-auto mb-2"/>
                  <p className="text-xs text-slate-655 font-bold dark:text-slate-300">Drag label photo or browse</p>
                  <p className="text-[10px] text-slate-400 mt-1">Accepts JPEG, PNG labels</p>
                </div>)}
            </div>

            {/* Medicine Name / Description */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider block">Medicine Name or Description (Optional if photo uploaded)</label>
              <textarea rows={2} placeholder="e.g. Dolo 650, Paracetamol, Augmentin 625, or paste label text..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
            </div>

            <button type="submit" disabled={loading || (!selectedFile && !description.trim())} className="w-full py-3 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 disabled:bg-slate-350 disabled:shadow-none flex items-center justify-center gap-1.5">
              {loading ? (<>
                  <RefreshCw className="w-4 h-4 animate-spin"/>
                  Analyzing Medicine...
                </>) : 'Analyze Medicine'}
            </button>
          </form>

          {/* Manual Input Fallback panel */}
          {showManualForm && (<div className="pt-4 border-t border-slate-100 dark:border-slate-850 space-y-3">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Manual Medicine Search</h4>
              <form onSubmit={handleManualSearch} className="flex gap-2">
                <input type="text" required placeholder="e.g. Paracetamol, Ibuprofen, Amoxicillin..." value={manualName} onChange={(e) => setManualName(e.target.value)} className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
                <button type="submit" disabled={loading} className="px-4 py-2 bg-slate-800 text-white font-bold rounded-xl text-xs hover:bg-slate-900 transition-colors">
                  Lookup
                </button>
              </form>
            </div>)}
        </div>

        {/* Right Column: Scan Results Output */}
        <div className="space-y-6">
          {result ? (<div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 space-y-5 shadow-lg">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Extracted Medicine Info</p>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${result.analyzerSource && result.analyzerSource !== 'local-fallback'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>
                    {result.analyzerSource === 'local-fallback' ? 'Offline Fallback' : (result.analyzerSource || 'gemini-2.5-flash')}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-850 dark:text-white leading-tight mt-1">
                  {result.medicineName}
                </h3>
                <p className="text-xs text-medical-600 font-semibold mt-1">Active: {result.activeIngredient}</p>
              </div>

              {(result.isMedicineRelated === false || result.matchesDescription === false) && (<div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5 text-xs text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200">
                  <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
                    <ShieldAlert className="w-4 h-4 flex-shrink-0"/>
                    <span>{result.isMedicineRelated === false ? 'Non-Medicine Image Detected' : 'Image & Input Mismatch'}</span>
                  </div>
                  {result.imageDescription && (<p className="text-[11px]">
                      <strong>What AI sees in your image:</strong> {result.imageDescription}
                    </p>)}
                  {result.mismatchReason && (<p className="text-[11px]">
                      <strong>Explanation:</strong> {result.mismatchReason}
                    </p>)}
                </div>)}

              {/* Manufacturer */}
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">Manufacturer</h4>
                <p className="text-slate-800 dark:text-slate-200">{result.manufacturer}</p>
              </div>

              {/* Purpose */}
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">General Purpose</h4>
                <p className="text-slate-650 leading-relaxed dark:text-slate-400">{result.purpose}</p>
              </div>

              {/* Precautions */}
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-red-500 uppercase tracking-wider text-[10px]">Warnings & Precautions</h4>
                <p className="text-slate-650 leading-relaxed dark:text-slate-400 p-2.5 bg-red-50/50 border border-red-50 rounded-xl">
                  {result.precautions}
                </p>
              </div>

              {/* Raw OCR Text block */}
              <div className="space-y-1.5 text-xs">
                <h4 className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5"/>
                  Raw OCR Parsed Blocks
                </h4>
                <pre className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-mono whitespace-pre-wrap max-h-24 overflow-y-auto dark:bg-slate-950 dark:border-slate-850 dark:text-slate-400">
                  {result.extractedText}
                </pre>
              </div>
            </div>) : (<div className="bg-slate-50 border border-dashed border-slate-200 rounded-3xl py-24 px-6 text-center min-h-[340px] flex flex-col items-center justify-center dark:bg-slate-900/40 dark:border-slate-800">
              <Camera className="w-11 h-11 text-slate-300 mx-auto mb-3 animate-pulse"/>
              <p className="text-base font-semibold text-slate-500 dark:text-slate-400">Waiting for label scan...</p>
              <p className="text-sm text-slate-400 mt-1.5 max-w-md mx-auto">
                Upload a medicine photo, type its name, or both to view active ingredients, purpose, and safety precautions.
              </p>
            </div>)}
        </div>

      </div>
    </div>);
};
