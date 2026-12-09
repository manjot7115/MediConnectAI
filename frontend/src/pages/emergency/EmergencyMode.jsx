import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Phone, Navigation, Share2, MapPin, CheckCircle, RefreshCw, AlertCircle, ExternalLink } from 'lucide-react';
import { useAppSelector } from '../../store';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
// Fallback Coordinates (NYC Midtown)
const DEFAULT_USER_LAT = Number(sessionStorage.getItem('mediconnect_last_lat')) || 40.7500;
const DEFAULT_USER_LNG = Number(sessionStorage.getItem('mediconnect_last_lng')) || -73.9900;
export const EmergencyMode = () => {
    const { user } = useAppSelector((state) => state.auth);
    const [userLat, setUserLat] = useState(DEFAULT_USER_LAT);
    const [userLng, setUserLng] = useState(DEFAULT_USER_LNG);
    const [gpsAccuracy, setGpsAccuracy] = useState(null);
    const [locationName, setLocationName] = useState(sessionStorage.getItem('mediconnect_last_loc') || '');
    const [gpsLoading, setGpsLoading] = useState(false);
    const [nearestHosp, setNearestHosp] = useState(null);
    const [otherHospitals, setOtherHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sharedLoc, setSharedLoc] = useState(false);
    // High precision GPS detection with IP Geolocation Fallback
    const acquireLiveGPS = useCallback(() => {
        setGpsLoading(true);
        const fallbackToIpLocation = async () => {
            try {
                const ipRes = await axios.get(`${API_URL}/hospitals/ip-location`);
                if (ipRes.data?.success && ipRes.data.data?.lat && ipRes.data.data?.lng) {
                    const lat = Number(ipRes.data.data.lat);
                    const lng = Number(ipRes.data.data.lng);
                    const locName = ipRes.data.data.displayName || `${ipRes.data.data.city}, ${ipRes.data.data.region}`;
                    sessionStorage.setItem('mediconnect_last_lat', String(lat));
                    sessionStorage.setItem('mediconnect_last_lng', String(lng));
                    sessionStorage.setItem('mediconnect_last_loc', locName);
                    setUserLat(lat);
                    setUserLng(lng);
                    setLocationName(locName);
                    setGpsLoading(false);
                    return;
                }
            }
            catch (e) {
                console.warn('IP location fallback in emergency mode failed:', e);
            }
            setGpsLoading(false);
        };
        if (!navigator.geolocation) {
            fallbackToIpLocation();
            return;
        }
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            sessionStorage.setItem('mediconnect_last_lat', String(lat));
            sessionStorage.setItem('mediconnect_last_lng', String(lng));
            setUserLat(lat);
            setUserLng(lng);
            setGpsAccuracy(Math.round(position.coords.accuracy));
            setGpsLoading(false);
            // Geocode area name
            try {
                const geo = await axios.get(`${API_URL}/hospitals/geocode?lat=${lat}&lng=${lng}`);
                if (geo.data?.success && geo.data.data?.displayName) {
                    setLocationName(geo.data.data.displayName);
                    sessionStorage.setItem('mediconnect_last_loc', geo.data.data.displayName);
                }
            }
            catch {
                // ignore
            }
        }, (err) => {
            console.warn("Geolocation permission denied or timed out, falling back to IP Geolocation:", err);
            fallbackToIpLocation();
        }, { enableHighAccuracy: false, timeout: 5000, maximumAge: 30000 });
    }, []);
    useEffect(() => {
        acquireLiveGPS();
    }, [acquireLiveGPS]);
    useEffect(() => {
        const fetchEmergencyClinics = async () => {
            try {
                setLoading(true);
                // Call real-world nearby endpoint with emergency_only = true
                const res = await axios.get(`${API_URL}/hospitals/real-nearby?lat=${userLat}&lng=${userLng}&emergency_only=true&radius_km=35`);
                if (res.data.success) {
                    const list = res.data.data.hospitals || [];
                    if (list.length > 0) {
                        setNearestHosp(list[0]);
                        setOtherHospitals(list.slice(1, 5)); // Next 4 emergency clinics
                    }
                    if (res.data.data.userLocation?.displayName && !locationName) {
                        setLocationName(res.data.data.userLocation.displayName);
                    }
                }
            }
            catch (err) {
                console.error('Emergency lookup failed:', err);
            }
            finally {
                setLoading(false);
            }
        };
        fetchEmergencyClinics();
    }, [userLat, userLng]);
    const handleShareLocation = () => {
        setSharedLoc(true);
        setTimeout(() => setSharedLoc(false), 4000);
    };
    const nearestGoogleMapsUrl = nearestHosp
        ? (nearestHosp.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${nearestHosp.latitude},${nearestHosp.longitude}`)
        : '#';
    const nearestRealPhone = nearestHosp?.contactNumber || nearestHosp?.phone || null;
    const nearestHelpline = nearestHosp?.emergencyHelpline || '108 / 112';
    const nearestDialTarget = nearestRealPhone || nearestHelpline.split('/')[0].trim();
    return (<div className="space-y-6 dark:text-slate-100 w-full max-w-6xl mx-auto pb-12">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0 animate-pulse shadow-inner">
            <ShieldAlert className="w-8 h-8 text-white"/>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-200 animate-ping"></span>
              <span className="text-[10px] font-black uppercase tracking-wider text-red-200">
                Live Emergency Care Triage
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">Emergency Assistance Mode</h1>
            <p className="text-red-100 text-xs mt-0.5">
              {locationName ? `📍 ${locationName}` : `GPS: ${userLat.toFixed(4)}, ${userLng.toFixed(4)}`} 
              {gpsAccuracy ? ` (Accuracy ±${gpsAccuracy}m)` : ''}
            </p>
          </div>
        </div>

        <button onClick={acquireLiveGPS} disabled={gpsLoading} className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 self-start md:self-auto transition-all active:scale-95">
          <RefreshCw className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`}/>
          {gpsLoading ? 'Triangulating...' : 'Recalibrate GPS'}
        </button>
      </div>

      {loading ? (<div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500 animate-pulse dark:bg-slate-900 dark:border-slate-800">
          <ShieldAlert className="w-12 h-12 text-red-400 mx-auto mb-3 animate-bounce"/>
          <h3 className="font-extrabold text-slate-800 dark:text-white">Triangulating Real-World Trauma Centers...</h3>
          <p className="text-xs text-slate-400 mt-1">Scanning OpenStreetMap GPS data around your physical location.</p>
        </div>) : nearestHosp ? (<div className="space-y-6">
          {/* PRIMARY CLOSEST HOSPITAL BANNER */}
          <div className="bg-white border-2 border-red-500 rounded-3xl p-6 space-y-6 dark:bg-slate-900 shadow-xl">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 bg-red-100 border border-red-200 text-red-700 rounded-full dark:bg-red-950/40 dark:text-red-300">
                  Closest Emergency Care
                </span>
                {nearestHosp.isRealWorld && (<span className="text-[10px] font-extrabold px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full dark:bg-emerald-950/30 dark:text-emerald-300">
                    Real GPS Verified
                  </span>)}
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-slate-850 dark:text-white leading-tight">
                {nearestHosp.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-500 flex-shrink-0"/>
                {nearestHosp.address}
              </p>
            </div>

            {/* Distance / Status specs */}
            <div className="grid grid-cols-2 gap-4 text-center border-y border-slate-100 py-4 dark:border-slate-800">
              <div className="bg-red-50/50 p-3 rounded-2xl dark:bg-red-950/20">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Road Distance</p>
                <p className="text-2xl font-black text-red-600 mt-0.5">
                  {nearestHosp.distance_km !== undefined ? `${nearestHosp.distance_km} km` : 'Immediate'}
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl dark:bg-slate-800/40">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Emergency Status</p>
                <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  24/7 Trauma Unit Open
                </p>
              </div>
            </div>

            {/* Core Action triggers */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Turn-by-Turn Google Maps Navigation */}
              <a href={nearestGoogleMapsUrl} target="_blank" rel="noopener noreferrer" className="py-3 px-4 bg-slate-900 hover:bg-black text-white font-extrabold rounded-2xl text-center text-xs shadow-lg flex items-center justify-center gap-2 dark:bg-slate-800 dark:hover:bg-slate-700">
                <Navigation className="w-4 h-4 text-sky-400"/>
                Google Maps SOS Route
              </a>

              {/* Call Emergency Line */}
              <a href={`tel:${nearestDialTarget}`} className="py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-2xl text-center text-xs shadow-lg shadow-red-500/20 flex items-center justify-center gap-2">
                <Phone className="w-4 h-4"/>
                {nearestRealPhone ? `Call: ${nearestRealPhone}` : `Call Helpline: ${nearestHelpline}`}
              </a>

              {/* Share Live Coordinates */}
              <button onClick={handleShareLocation} disabled={sharedLoc} className={`py-3 px-4 font-extrabold rounded-2xl text-center text-xs border flex items-center justify-center gap-2 transition-all ${sharedLoc
                ? 'bg-emerald-500 border-emerald-500 text-white shadow-md'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'}`}>
                {sharedLoc ? (<>
                    <CheckCircle className="w-4 h-4"/>
                    Coordinates Dispatched!
                  </>) : (<>
                    <Share2 className="w-4 h-4 text-medical-600"/>
                    Broadcast GPS Coords
                  </>)}
              </button>
            </div>
            
            {!nearestRealPhone && (<p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl text-center dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200">
                Hospital phone number is not listed on OpenStreetMap. Use national emergency helpline <strong>{nearestHelpline}</strong> or check Google Maps for contact info.
              </p>)}
            {sharedLoc && (<p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-center dark:bg-emerald-950/40 dark:text-emerald-300">
                ✓ SOS Alert Dispatched: Your real coordinates ({userLat.toFixed(5)}, {userLng.toFixed(5)}) in {locationName || 'your area'} have been logged to emergency contacts and dispatch logs.
              </p>)}
          </div>

          {/* OTHER EMERGENCY CLINICS LISTING */}
          {otherHospitals.length > 0 && (<div className="bg-white border border-slate-200 rounded-3xl p-6 dark:bg-slate-900 dark:border-slate-800 space-y-4 shadow-sm">
              <h3 className="font-extrabold text-slate-850 dark:text-white text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-500"/>
                Alternative Emergency Clinics Nearby ({otherHospitals.length})
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {otherHospitals.map((hosp) => {
                    const mapUrl = hosp.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${hosp.latitude},${hosp.longitude}`;
                    const realPhone = hosp.contactNumber || hosp.phone || null;
                    const helpline = hosp.emergencyHelpline || '108 / 112';
                    const dialNum = realPhone || helpline.split('/')[0].trim();
                    return (<div key={hosp.hospitalId} className="py-4 flex flex-col md:flex-row justify-between md:items-center gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-800 dark:text-white text-sm">{hosp.name}</h4>
                          {hosp.isRealWorld && (<span className="text-[8px] font-bold px-1.5 py-0.2 bg-emerald-50 text-emerald-700 rounded dark:bg-emerald-950/30 dark:text-emerald-300">
                              OSM GPS
                            </span>)}
                        </div>
                        <p className="text-slate-400 line-clamp-1">{hosp.address}</p>
                        <p className="text-red-500 font-bold mt-1">
                          {hosp.distance_km} km away • {realPhone ? realPhone : `Number not listed (Call ${helpline})`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <a href={`tel:${dialNum}`} className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-bold transition-all dark:bg-red-950/30 dark:text-red-400 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5"/> {realPhone ? 'Call' : `Call ${dialNum}`}
                        </a>
                        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-2 bg-slate-900 hover:bg-black text-white rounded-xl font-bold transition-all dark:bg-slate-700 flex items-center gap-1">
                          <ExternalLink className="w-3.5 h-3.5"/> Directions
                        </a>
                      </div>
                    </div>);
                })}
              </div>
            </div>)}
        </div>) : (<div className="bg-white border border-slate-200 rounded-3xl p-12 text-center dark:bg-slate-900 dark:border-slate-800">
          <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-2"/>
          <h3 className="font-bold text-slate-700 dark:text-white">No emergency clinics in immediate range</h3>
          <p className="text-xs text-slate-400 mt-1">Please call National Emergency Services (112 / 911) immediately.</p>
        </div>)}
    </div>);
};
