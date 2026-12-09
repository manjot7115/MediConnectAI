import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, Upload, X, ShieldAlert, Sparkles, CheckCircle, Activity, RefreshCw } from 'lucide-react';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const ANALYSIS_STEPS = [
    'Uploading image and description...',
    'Inspecting wound visuals with Gemini 2.5 Flash...',
    'Cross-checking symptom context...',
    'Evaluating severity and red flags...',
    'Preparing tailored first-aid guidance...'
];
export const AIInjuryAnalyzer = () => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [description, setDescription] = useState('');
    // Processing Animation state
    const [analyzing, setAnalyzing] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    // Results State
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setResult(null);
            setError(null);
        }
    };
    const handleRemoveImage = () => {
        setSelectedFile(null);
        setPreviewUrl(null);
        setResult(null);
    };
    const handleAnalyzeSubmit = async (e) => {
        e.preventDefault();
        if (!selectedFile && !description.trim()) {
            setError("Please upload an injury image, describe what happened, or both.");
            return;
        }
        try {
            setAnalyzing(true);
            setError(null);
            setResult(null);
            // Gorgeous step-by-step progress timer simulation
            let step = 0;
            setCurrentStep(0);
            const stepInterval = setInterval(() => {
                if (step < ANALYSIS_STEPS.length - 1) {
                    step++;
                    setCurrentStep(step);
                }
                else {
                    clearInterval(stepInterval);
                }
            }, 700);
            // Trigger actual backend REST call
            const formData = new FormData();
            if (selectedFile) {
                formData.append("file", selectedFile);
            }
            formData.append("description", description.trim());
            const res = await axios.post(`${API_URL}/injury/analyze`, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            // Clear the step simulation and set result
            clearInterval(stepInterval);
            if (res.data.success) {
                setResult(res.data.data);
            }
        }
        catch (err) {
            setError(err.response?.data?.error?.message || "AI Analysis failed. Image resolution may be too large.");
        }
        finally {
            setAnalyzing(false);
        }
    };
    return (<div className="space-y-8 dark:text-slate-100 w-full pb-12">
      {/* Page header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Brain className="w-6 h-6 text-medical-500"/>
          <span className="text-xs font-bold text-slate-450 uppercase tracking-wider">AI Diagnostic Assistant</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-850 dark:text-white">AI Injury Analyzer</h1>
        <p className="text-slate-500 text-sm mt-1 dark:text-slate-400">
          Upload an injury photo, describe what happened, or provide both together to receive AI-powered first-aid guidance.
        </p>
      </div>

      {/* Main Grid: Upload left, Result right */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        
        {/* LEFT COLUMN: UPLOADER & INPUT FORM */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 dark:bg-slate-900 dark:border-slate-800">
          <form onSubmit={handleAnalyzeSubmit} className="space-y-5">
            {error && (<p className="text-xs text-red-500 bg-red-50 border border-red-100 p-2.5 rounded-xl">
                {error}
              </p>)}

            {/* File drag-and-drop / select */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Injury Image (Optional if describing below)</label>
              {previewUrl ? (<div className="relative rounded-2xl overflow-hidden aspect-video border border-slate-150 bg-slate-50">
                  <img src={previewUrl} alt="Injury Preview" className="w-full h-full object-cover"/>
                  <button type="button" onClick={handleRemoveImage} className="absolute top-3 right-3 p-1.5 bg-slate-900/60 hover:bg-slate-900 text-white rounded-full transition-colors">
                    <X className="w-4 h-4"/>
                  </button>
                </div>) : (<div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:bg-slate-50 relative transition-all duration-200 dark:border-slate-800 dark:hover:bg-slate-800/40">
                  <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"/>
                  <Upload className="w-8 h-8 text-slate-350 mx-auto mb-2"/>
                  <p className="text-xs text-slate-655 font-bold dark:text-slate-300">Drag photo or click to browse</p>
                  <p className="text-[10px] text-slate-400 mt-1">Accepts PNG, JPEG up to 10MB</p>
                </div>)}
            </div>

            {/* Incident Description */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-455 uppercase tracking-wider block">What happened? (Optional if photo uploaded)</label>
              <textarea rows={3} placeholder="e.g. I fell off my bicycle while riding on gravel and scraped my knee..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700"/>
            </div>

            <button type="submit" disabled={analyzing || (!selectedFile && !description.trim())} className="w-full py-3 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-sm font-bold shadow-md shadow-medical-100 transition-colors disabled:bg-slate-350 disabled:shadow-none flex items-center justify-center gap-1.5">
              {analyzing ? (<>
                  <RefreshCw className="w-4 h-4 animate-spin"/>
                  Running AI Models...
                </>) : 'Analyze Injury'}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: LOADING / RESULTS DISPLAY */}
        <div className="space-y-6">
          {/* 1. Processing animation */}
          {analyzing && (<div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 space-y-6 text-center shadow-md">
              <Activity className="w-12 h-12 text-medical-500 mx-auto animate-pulse-slow"/>
              <div className="space-y-2">
                <h4 className="font-bold text-slate-800 dark:text-white">Analyzing Injury Visuals</h4>
                <p className="text-xs text-slate-450">Evaluating image and description with AI triage...</p>
              </div>

              {/* Progress steps animation */}
              <div className="space-y-2.5 text-left max-w-xs mx-auto">
                {ANALYSIS_STEPS.map((step, idx) => (<div key={step} className="flex items-center gap-2.5 text-xs">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border ${idx < currentStep
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : idx === currentStep
                        ? 'border-medical-500 text-medical-500'
                        : 'border-slate-200 text-slate-300'}`}>
                      {idx < currentStep && <CheckCircle className="w-3.5 h-3.5"/>}
                    </div>
                    <span className={`${idx === currentStep ? 'font-bold text-medical-600' : 'text-slate-400'}`}>
                      {step}
                    </span>
                  </div>))}
              </div>
            </div>)}

          {/* 2. AI Result Card */}
          {result && (<div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 space-y-5 shadow-lg">
              <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AI Injury Assessment</p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${result.analyzerSource && result.analyzerSource !== 'local-fallback'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>
                      {result.analyzerSource === 'local-fallback' ? 'Offline Fallback' : (result.analyzerSource || 'gemini-2.5-flash')}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-850 dark:text-white leading-tight">
                    {result.prediction}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Confidence</span>
                  <span className="text-lg font-black text-medical-600">{result.confidence}%</span>
                </div>
              </div>

              {result.severity === 'high' && (<div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 dark:bg-red-950/30 dark:border-red-900">
                  <div className="flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200">
                    <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5"/>
                    <span>High-urgency indicators detected. Consider prompt medical evaluation.</span>
                  </div>
                  <Link to="/emergency" className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold whitespace-nowrap">
                    Emergency Care
                  </Link>
                </div>)}

              {(result.isInjuryImage === false || result.matchesDescription === false) && (<div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5 text-xs text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200">
                  <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
                    <ShieldAlert className="w-4 h-4 flex-shrink-0"/>
                    <span>{result.isInjuryImage === false ? 'Non-Injury Image Detected' : 'Image & Description Mismatch'}</span>
                  </div>
                  {result.imageDescription && (<p className="text-[11px]">
                      <strong>What AI sees in your image:</strong> {result.imageDescription}
                    </p>)}
                  {result.mismatchReason && (<p className="text-[11px]">
                      <strong>Explanation:</strong> {result.mismatchReason}
                    </p>)}
                </div>)}

              {result.imageDescription && result.isInjuryImage !== false && result.matchesDescription !== false && (<div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-600 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-300">
                  <strong className="text-slate-700 dark:text-slate-200">Visual Observation:</strong> {result.imageDescription}
                </div>)}

              {/* Injury guidance summary */}
              <p className="text-xs leading-relaxed text-slate-550 dark:text-slate-400">
                {result.guidance}
              </p>

              {/* Do's & Don'ts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Do's</h4>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-655 dark:text-slate-400">
                    {result.dos.map((item, i) => (<li key={i}>{item}</li>))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-red-500 uppercase tracking-wider">Don'ts</h4>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-655 dark:text-slate-400">
                    {result.donts.map((item, i) => (<li key={i}>{item}</li>))}
                  </ul>
                </div>
              </div>

              {/* Warning signs alerts */}
              <div className="p-3.5 bg-amber-50 border border-amber-100 rounded-xl text-[11px] text-amber-800 space-y-1">
                <strong className="block font-bold text-xs uppercase tracking-wider text-amber-700">Warning Signs (Seek Medical Care if present):</strong>
                <ul className="list-disc pl-4 space-y-0.5">
                  {result.warningSigns.map((item, i) => (<li key={i}>{item}</li>))}
                </ul>
              </div>

              {/* Unified Flow CTA */}
              <div className="flex gap-3 pt-2">
                <Link to="/specialist-recommender" className="flex-1 text-center py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300">
                  Consult Specialists
                </Link>
                <Link to="/doctors" className="flex-1 text-center py-2.5 bg-medical-500 hover:bg-medical-600 text-white font-bold rounded-xl text-xs shadow-md shadow-medical-100">
                  Book Appointment
                </Link>
              </div>
            </div>)}

          {/* Empty Default State */}
          {!analyzing && !result && (<div className="bg-slate-50 border border-dashed border-slate-200 rounded-3xl py-24 px-6 text-center min-h-[340px] flex flex-col items-center justify-center dark:bg-slate-900/40 dark:border-slate-800">
              <Sparkles className="w-11 h-11 text-slate-300 mx-auto mb-3 animate-pulse"/>
              <p className="text-base font-semibold text-slate-500 dark:text-slate-400">Waiting for analysis submission...</p>
              <p className="text-sm text-slate-400 mt-1.5 max-w-md mx-auto">
                Upload an injury photo, enter a description, or both to receive AI triage & first-aid advice.
              </p>
            </div>)}
        </div>

      </div>
    </div>);
};
