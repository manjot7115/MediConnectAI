import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Star, ShieldAlert, CheckCircle, Navigation, Layers, ArrowRight, X, Shuffle, AlertCircle, Compass, ExternalLink, RefreshCw, Radio } from 'lucide-react';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
// Fallback Coordinates if GPS unavailable (NYC Midtown)
const DEFAULT_USER_LAT = Number(sessionStorage.getItem('mediconnect_last_lat')) || 40.7500;
const DEFAULT_USER_LNG = Number(sessionStorage.getItem('mediconnect_last_lng')) || -73.9900;
export const HospitalDiscovery = () => {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  // Geolocation & Real-World GPS state
  const [userLat, setUserLat] = useState(DEFAULT_USER_LAT);
  const [userLng, setUserLng] = useState(DEFAULT_USER_LNG);
  const [gpsStatus, setGpsStatus] = useState(sessionStorage.getItem('mediconnect_last_lat') ? 'Live GPS Active' : 'Detecting GPS...');
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationName, setLocationName] = useState(sessionStorage.getItem('mediconnect_last_loc') || '');
  const [dataSource, setDataSource] = useState('real');
  // Manual City / Location Search State
  const [showCitySearch, setShowCitySearch] = useState(false);
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [citySearchResults, setCitySearchResults] = useState([]);
  const [searchingCity, setSearchingCity] = useState(false);
  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [maxDistance, setMaxDistance] = useState(25); // in km
  // Map / Navigation State
  const [selectedHospForMap, setSelectedHospForMap] = useState(null);
  const [showRoute, setShowRoute] = useState(false);
  // Hospital Comparison State
  const [compareList, setCompareList] = useState([]);
  const [showComparison, setShowComparison] = useState(false);
  // Set Manual Custom Location
  const setCustomLocation = (lat, lng, name) => {
    sessionStorage.setItem('mediconnect_last_lat', String(lat));
    sessionStorage.setItem('mediconnect_last_lng', String(lng));
    sessionStorage.setItem('mediconnect_last_loc', name);
    setUserLat(lat);
    setUserLng(lng);
    setLocationName(name);
    setGpsStatus(`Custom Location: ${name.split(',')[0]}`);
    setShowCitySearch(false);
    setCitySearchQuery('');
    setCitySearchResults([]);
  };
  // Search places via backend Nominatim proxy
  const handleSearchPlaces = async (query) => {
    setCitySearchQuery(query);
    if (!query || query.trim().length < 2) {
      setCitySearchResults([]);
      return;
    }
    try {
      setSearchingCity(true);
      const res = await axios.get(`${API_URL}/hospitals/search-places?q=${encodeURIComponent(query)}`);
      if (res.data?.success) {
        setCitySearchResults(res.data.data || []);
      }
    }
    catch (err) {
      console.warn('Failed to search places:', err);
    }
    finally {
      setSearchingCity(false);
    }
  };
  // High accuracy GPS detector with IP Geolocation Fallback
  const acquireLiveGPS = useCallback(() => {
    setGpsLoading(true);
    setGpsStatus('Requesting High-Precision GPS...');
    const fallbackToIpLocation = async () => {
      try {
        setGpsStatus('Detecting Live Location via Network/IP...');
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
          setGpsStatus(`Live Location Active (${ipRes.data.data.city || 'Network GPS'})`);
          setGpsLoading(false);
          return;
        }
      }
      catch (e) {
        console.warn('IP location fallback failed:', e);
      }
      setGpsStatus('GPS Unavailable (Pick Location Manually)');
      setGpsLoading(false);
    };
    if (!navigator.geolocation) {
      fallbackToIpLocation();
      return;
    }
    navigator.geolocation.getCurrentPosition(async (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const acc = Math.round(position.coords.accuracy);
      sessionStorage.setItem('mediconnect_last_lat', String(lat));
      sessionStorage.setItem('mediconnect_last_lng', String(lng));
      setUserLat(lat);
      setUserLng(lng);
      setGpsAccuracy(acc);
      setGpsStatus(`Live GPS Active (±${acc}m)`);
      setGpsLoading(false);
      // Reverse geocode to get real area name
      try {
        const geoRes = await axios.get(`${API_URL}/hospitals/geocode?lat=${lat}&lng=${lng}`);
        if (geoRes.data?.success && geoRes.data.data?.displayName) {
          setLocationName(geoRes.data.data.displayName);
          sessionStorage.setItem('mediconnect_last_loc', geoRes.data.data.displayName);
        }
      }
      catch {
        // ignore geocode error
      }
    }, (error) => {
      console.warn('High precision GPS failed, falling back to IP Geolocation:', error.message);
      fallbackToIpLocation();
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  }, []);
  // Request GPS on mount
  useEffect(() => {
    acquireLiveGPS();
  }, [acquireLiveGPS]);
  // Fetch hospitals whenever coords, source, or emergency status changes
  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        setLoading(true);
        if (dataSource === 'real') {
          // Call real-world OpenStreetMap Overpass endpoint
          const res = await axios.get(`${API_URL}/hospitals/real-nearby?lat=${userLat}&lng=${userLng}&radius_km=${maxDistance}&emergency_only=${emergencyOnly}`);
          if (res.data.success) {
            const list = res.data.data.hospitals || [];
            setHospitals(list);
            if (res.data.data.userLocation?.displayName && !locationName) {
              setLocationName(res.data.data.userLocation.displayName);
            }
            if (list.length > 0) {
              setSelectedHospForMap(list[0]);
            }
          }
        }
        else {
          // Call MediConnect Partner Network endpoint
          const res = await axios.get(`${API_URL}/hospitals/nearby?lat=${userLat}&lng=${userLng}&max_distance_km=${maxDistance}&emergency_only=${emergencyOnly}`);
          if (res.data.success) {
            const list = res.data.data || [];
            setHospitals(list);
            if (list.length > 0) {
              setSelectedHospForMap(list[0]);
            }
          }
        }
      }
      catch (err) {
        console.error('Failed to fetch hospitals:', err);
      }
      finally {
        setLoading(false);
      }
    };
    fetchHospitals();
  }, [userLat, userLng, dataSource, maxDistance, emergencyOnly]);
  // Handle hospital card click: trigger route mapping
  const handleSelectHospital = (hosp) => {
    setSelectedHospForMap(hosp);
    setShowRoute(true);
  };
  // Comparison toggle
  const toggleCompare = (hosp) => {
    if (compareList.some(h => h.hospitalId === hosp.hospitalId)) {
      setCompareList(compareList.filter(h => h.hospitalId !== hosp.hospitalId));
    }
    else {
      if (compareList.length >= 3) {
        alert("You can compare a maximum of 3 hospitals.");
        return;
      }
      setCompareList([...compareList, hosp]);
    }
  };
  // Filtering on local array for instant response
  const filteredHospitals = hospitals.filter((h) => {
    const matchesSearch = h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.address.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = !selectedDept ||
      (h.departments && h.departments.some((d) => d.toLowerCase() === selectedDept.toLowerCase()));
    const matchesEmergency = !emergencyOnly || h.emergencyAvailable;
    const matchesRating = (h.rating || 0) >= minRating;
    const matchesDistance = (h.distance_km || 0) <= maxDistance;
    return matchesSearch && matchesDept && matchesEmergency && matchesRating && matchesDistance;
  });
  // Calculate coordinates in relative map percentages dynamically for any region worldwide!
  const getRelativePosition = (lat, lng) => {
    const allLats = [userLat, ...filteredHospitals.map(h => h.latitude)].filter(Boolean);
    const allLngs = [userLng, ...filteredHospitals.map(h => h.longitude)].filter(Boolean);
    const minLat = Math.min(...allLats) - 0.01;
    const maxLat = Math.max(...allLats) + 0.01;
    const minLng = Math.min(...allLngs) - 0.01;
    const maxLng = Math.max(...allLngs) + 0.01;
    const latSpan = maxLat - minLat || 0.02;
    const lngSpan = maxLng - minLng || 0.02;
    const x = ((lng - minLng) / lngSpan) * 100;
    const y = 100 - ((lat - minLat) / latSpan) * 100;
    return {
      x: Math.max(6, Math.min(94, x)),
      y: Math.max(6, Math.min(94, y))
    };
  };
  const userPos = getRelativePosition(userLat, userLng);
  const selectedHospPos = selectedHospForMap
    ? getRelativePosition(selectedHospForMap.latitude, selectedHospForMap.longitude)
    : null;
  const POPULAR_CITIES = [
    { name: "Delhi NCR", lat: 28.6139, lng: 77.2090 },
    { name: "Mumbai", lat: 19.0760, lng: 72.8777 },
    { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
    { name: "Chandigarh", lat: 30.7333, lng: 76.7794 },
    { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
    { name: "Noida", lat: 28.5355, lng: 77.3910 },
    { name: "Lucknow", lat: 26.8467, lng: 80.9462 },
    { name: "Hyderabad", lat: 17.3850, lng: 78.4867 },
  ];
  return (<div className="space-y-6 dark:text-slate-100 pb-12">
    {/* Real Live GPS Notification Bar */}
    <div className="bg-gradient-to-r from-medical-600 via-sky-600 to-indigo-600 rounded-3xl p-5 text-white shadow-xl shadow-medical-900/10 flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center flex-shrink-0 shadow-inner">
            <Compass className={`w-6 h-6 ${gpsLoading ? 'animate-spin' : 'animate-pulse'}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-xs font-black uppercase tracking-wider text-emerald-200">
                {gpsStatus}
              </span>
            </div>
            <h2 className="text-lg md:text-xl font-black mt-0.5 leading-tight">
              {locationName ? `📍 ${locationName}` : `GPS: ${userLat.toFixed(4)}, ${userLng.toFixed(4)}`}
            </h2>

          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={acquireLiveGPS} disabled={gpsLoading} className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
            {gpsLoading ? 'Locating...' : 'Detect GPS'}
          </button>

          <button onClick={() => setShowCitySearch(!showCitySearch)} className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95">
            <MapPin className="w-3.5 h-3.5" />
            {showCitySearch ? 'Close City Search' : '🔍 Change City / Area'}
          </button>

          {/* Real vs Network Data Source Toggle */}
          <div className="bg-black/20 p-1 rounded-xl flex items-center gap-1 backdrop-blur-md border border-white/10">
            <button onClick={() => setDataSource('real')} className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1 ${dataSource === 'real'
              ? 'bg-white text-medical-700 shadow-md'
              : 'text-white/80 hover:text-white'}`}>
              <Radio className="w-3 h-3 text-emerald-500" />
              Real World GPS
            </button>
            <button onClick={() => setDataSource('network')} className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${dataSource === 'network'
              ? 'bg-white text-medical-700 shadow-md'
              : 'text-white/80 hover:text-white'}`}>
              Partner Clinics
            </button>
          </div>
        </div>
      </div>

      {/* City Search Popdown / Quick Selector */}
      {showCitySearch && (<div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl text-slate-800 dark:text-slate-100 shadow-2xl border border-white/20 animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Type any city, town or area (e.g. Rohini Delhi, Jaipur, Chandigarh, Sector 62 Noida)..." value={citySearchQuery} onChange={(e) => handleSearchPlaces(e.target.value)} autoFocus className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-medical-500" />
            {searchingCity && (<RefreshCw className="absolute right-3 top-2.5 w-4 h-4 animate-spin text-medical-500" />)}
          </div>
        </div>

        {/* Live Search Suggestions Dropdown */}
        {citySearchResults.length > 0 && (<div className="mt-2.5 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-48 overflow-y-auto">
          {citySearchResults.map((place, idx) => (<button key={idx} onClick={() => setCustomLocation(place.lat, place.lng, place.displayName)} className="w-full text-left px-3.5 py-2 hover:bg-medical-50 dark:hover:bg-slate-700/50 flex items-center gap-2.5 text-xs transition-colors">
            <MapPin className="w-3.5 h-3.5 text-medical-500 flex-shrink-0" />
            <span className="truncate">{place.displayName}</span>
          </button>))}
        </div>)}

        {/* Popular Quick Presets */}
        <div className="mt-3 pt-2.5 border-t border-slate-200/50 dark:border-slate-800 flex items-center gap-1.5 flex-wrap text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Quick Select:</span>
          {POPULAR_CITIES.map((c) => (<button key={c.name} onClick={() => setCustomLocation(c.lat, c.lng, c.name)} className="px-2.5 py-1 bg-slate-100 hover:bg-medical-50 hover:text-medical-600 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold transition-all">
            {c.name}
          </button>))}
        </div>
      </div>)}
    </div>

    {/* Main Layout Split panel */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

      {/* LEFT COLUMN: FILTERS (Span 3) */}
      <div className="lg:col-span-3 bg-white border border-slate-200 rounded-3xl p-5 space-y-6 dark:bg-slate-900 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-bold text-slate-850 dark:text-white text-xs uppercase tracking-wider">
            Filter Options
          </h3>
          <span className="text-[10px] font-bold text-medical-600 bg-medical-50 dark:bg-medical-950/30 px-2 py-0.5 rounded-full">
            {filteredHospitals.length} Found
          </span>
        </div>

        {/* Search Input */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Keywords</label>
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Hospital name or street..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700" />
          </div>
        </div>

        {/* Department Selection */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Specialty / Department</label>
          <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 dark:bg-slate-800 dark:border-slate-700">
            <option value="">All Specialties</option>
            <option value="Emergency">Emergency & Trauma</option>
            <option value="General Medicine">General Medicine</option>
            <option value="Cardiology">Cardiology</option>
            <option value="Orthopedics">Orthopedics</option>
            <option value="Dermatology">Dermatology</option>
            <option value="Pediatrics">Pediatrics</option>
            <option value="Gynecology">Gynecology</option>
          </select>
        </div>

        {/* Distance Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Search Radius</label>
            <span className="text-medical-600 font-bold">{maxDistance} km</span>
          </div>
          <input type="range" min={2} max={35} value={maxDistance} onChange={(e) => setMaxDistance(Number(e.target.value))} className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-medical-550 dark:bg-slate-700" />
        </div>

        {/* Minimum Rating Selection */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Minimum Rating</label>
          <div className="flex gap-1.5">
            {[0, 3, 4, 4.5].map((stars) => (<button key={stars} onClick={() => setMinRating(stars)} className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg border text-center transition-all ${minRating === stars
              ? 'bg-medical-500 text-white border-medical-550'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'}`}>
              {stars === 0 ? 'All' : `${stars} ★+`}
            </button>))}
          </div>
        </div>

        {/* Emergency availability toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-650 dark:text-slate-400 flex items-center gap-1">
            <ShieldAlert className="w-4 h-4 text-red-500" />
            Emergency 24/7 Only
          </span>
          <button onClick={() => setEmergencyOnly(!emergencyOnly)} className={`w-10 h-6 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${emergencyOnly ? 'bg-red-500' : 'bg-slate-350'}`}>
            <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-200 ${emergencyOnly ? 'translate-x-4' : 'translate-x-0'}`} />
          </button>
        </div>

        {compareList.length > 0 && (<button onClick={() => setShowComparison(true)} className="w-full py-2.5 bg-gradient-to-r from-medical-600 to-medical-500 text-white font-bold rounded-xl text-xs shadow-md flex items-center justify-center gap-1.5">
          <Shuffle className="w-4 h-4" />
          Compare Selected ({compareList.length})
        </button>)}
      </div>

      {/* MID COLUMN: CLINICS LISTING (Span 5) */}
      <div className="lg:col-span-5 space-y-4 max-h-[82vh] overflow-y-auto pr-2">
        {loading ? (<div className="animate-pulse space-y-4">
          <div className="h-32 bg-white border border-slate-100 rounded-3xl dark:bg-slate-800/50"></div>
          <div className="h-32 bg-white border border-slate-100 rounded-3xl dark:bg-slate-800/50"></div>
          <div className="h-32 bg-white border border-slate-100 rounded-3xl dark:bg-slate-800/50"></div>
        </div>) : filteredHospitals.length > 0 ? (filteredHospitals.map((hosp) => {
          const isSelected = selectedHospForMap?.hospitalId === hosp.hospitalId;
          const isCompared = compareList.some(h => h.hospitalId === hosp.hospitalId);
          const googleMapsLink = hosp.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${hosp.latitude},${hosp.longitude}`;
          return (<div key={hosp.hospitalId} className={`bg-white border hover:shadow-lg rounded-3xl p-5 transition-all duration-200 flex flex-col gap-3 dark:bg-slate-900 dark:border-slate-800 ${isSelected ? 'ring-2 ring-medical-500 border-transparent shadow-md' : 'border-slate-200'}`}>
            {/* Top info row */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="font-extrabold text-slate-850 text-base leading-tight truncate dark:text-white">
                    {hosp.name}
                  </h4>
                  {hosp.isRealWorld && (<span className="text-[9px] font-black px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full dark:bg-emerald-950/30 dark:text-emerald-300">
                    Real GPS
                  </span>)}
                  {hosp.emergencyAvailable && (<span className="text-[9px] font-extrabold px-2 py-0.5 bg-red-50 border border-red-100 text-red-600 rounded-full dark:bg-red-950/20 dark:text-red-400">
                    24/7 Emergency
                  </span>)}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 line-clamp-1">
                  <MapPin className="w-3.5 h-3.5 text-medical-500 flex-shrink-0" />
                  {hosp.address}
                </p>
              </div>

              {/* Distance Badge */}
              <div className="text-right flex-shrink-0">
                <span className="inline-block px-2.5 py-1 bg-sky-50 border border-sky-100 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300 rounded-xl text-xs font-black">
                  {hosp.distance_km !== undefined ? `${hosp.distance_km} km` : 'Near'}
                </span>
              </div>
            </div>

            {/* Rating & Hours */}
            <div className="flex items-center gap-3 text-xs text-slate-500 font-semibold dark:text-slate-400">
              <span className="flex items-center gap-1 text-amber-500 font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                {hosp.rating || 4.5}
              </span>
              <span>•</span>
              <span className="text-slate-400 text-[11px] truncate">
                {hosp.visitingHours || 'Open for Care'}
              </span>
            </div>

            {/* Department Badges */}
            {hosp.departments && hosp.departments.length > 0 && (<div className="flex flex-wrap gap-1">
              {hosp.departments.slice(0, 3).map((dept) => (<span key={dept} className="text-[9px] font-bold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg dark:bg-slate-800 dark:text-slate-300">
                {dept}
              </span>))}
              {hosp.departments.length > 3 && (<span className="text-[9px] font-bold text-slate-400">+{hosp.departments.length - 3} more</span>)}
            </div>)}

            {/* Action Buttons Panel */}
            <div className="flex items-center gap-2 pt-3 justify-between flex-wrap border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                {/* Live Google Maps Turn-by-Turn Button */}
                <a href={googleMapsLink} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm dark:bg-slate-700" title="Open real turn-by-turn navigation in Google Maps">
                  <ExternalLink className="w-3 h-3 text-sky-400" />
                  Google Maps
                </a>

                <button onClick={() => handleSelectHospital(hosp)} className="px-3 py-1.5 bg-medical-50 hover:bg-medical-100 text-medical-700 rounded-xl text-xs font-bold transition-all dark:bg-medical-950/30 dark:text-medical-300 flex items-center gap-1">
                  <Navigation className="w-3 h-3" />
                  Radar
                </button>

                <button onClick={() => toggleCompare(hosp)} className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${isCompared
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'}`}>
                  {isCompared ? 'Comparing' : 'Compare'}
                </button>
              </div>

              {!hosp.isRealWorld ? (<Link to={`/hospitals/${hosp.hospitalId}`} className="text-xs font-bold text-medical-600 hover:text-medical-700 flex items-center gap-0.5">
                Doctors & Slots
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>) : hosp.contactNumber ? (<a href={`tel:${hosp.contactNumber}`} className="text-[11px] text-medical-600 hover:underline font-semibold">
                Call: {hosp.contactNumber}
              </a>) : (<a href={hosp.website} target="_blank" rel="noopener noreferrer" className="text-[11px] text-slate-400 hover:text-medical-600 font-semibold">
                Phone not listed • Maps
              </a>)}
            </div>
          </div>);
        })) : (<div className="bg-white border border-slate-200 rounded-3xl py-12 px-6 text-center dark:bg-slate-900 dark:border-slate-800">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-650 dark:text-slate-300">No clinics found within {maxDistance} km.</p>
          <p className="text-xs text-slate-400 mt-1">Try expanding your search radius or switching to Partner Clinics mode.</p>
          <button onClick={() => setMaxDistance(30)} className="mt-4 px-4 py-2 bg-medical-500 hover:bg-medical-600 text-white text-xs font-bold rounded-xl">
            Expand Radius to 30 km
          </button>
        </div>)}
      </div>

      {/* RIGHT COLUMN: INTERACTIVE MAP VIEWER (Span 4) */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 dark:bg-slate-900 dark:border-slate-800 flex flex-col space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-850 dark:text-white text-sm flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-medical-500" />
            Live Geolocation Radar
          </h3>
          <span className="text-[10px] text-slate-400 font-bold">
            Center: {userLat.toFixed(2)}, {userLng.toFixed(2)}
          </span>
        </div>

        {/* SVG Canvas Map Dynamic Worldwide Simulation */}
        <div className="relative aspect-square w-full rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden select-none">
          {/* Radar Grid Circles */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
            <div className="w-3/4 h-3/4 rounded-full border border-sky-400 animate-ping"></div>
            <div className="w-1/2 h-1/2 rounded-full border border-sky-400 absolute"></div>
            <div className="w-full h-full rounded-full border border-sky-400 absolute"></div>
          </div>

          {/* Radar Sweep Effect */}
          <div className="absolute inset-0 bg-gradient-to-tr from-sky-500/10 via-transparent to-transparent pointer-events-none"></div>

          {/* SVG Routing Lines */}
          {showRoute && selectedHospPos && (<svg className="absolute inset-0 w-full h-full pointer-events-none">
            <line x1={`${userPos.x}%`} y1={`${userPos.y}%`} x2={`${selectedHospPos.x}%`} y2={`${selectedHospPos.y}%`} stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4,4" className="animate-pulse" />
          </svg>)}

          {/* User coordinate node pin */}
          <div className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center bg-emerald-500 rounded-full border-2 border-white shadow-xl z-25 hover:scale-125 transition-transform duration-200 cursor-pointer" style={{ left: `${userPos.x}%`, top: `${userPos.y}%` }} title={`You are here (${userLat.toFixed(4)}, ${userLng.toFixed(4)})`}>
            <div className="w-3 h-3 bg-white rounded-full"></div>
          </div>

          {/* Hospitals pin mapping */}
          {filteredHospitals.map((hosp) => {
            const hPos = getRelativePosition(hosp.latitude, hosp.longitude);
            const isSelected = selectedHospForMap?.hospitalId === hosp.hospitalId;
            return (<button key={hosp.hospitalId} onClick={() => setSelectedHospForMap(hosp)} className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-xl shadow-lg border-2 z-20 hover:scale-125 transition-all duration-200 ${isSelected
              ? 'bg-sky-500 border-white text-white scale-125 z-30 ring-2 ring-sky-300'
              : hosp.emergencyAvailable
                ? 'bg-red-500 border-white text-white'
                : 'bg-white border-slate-300 text-slate-800'}`} style={{ left: `${hPos.x}%`, top: `${hPos.y}%` }} title={`${hosp.name} (${hosp.distance_km} km)`}>
              <MapPin className="w-3.5 h-3.5" />
            </button>);
          })}
        </div>

        {/* Selected hospital quick preview panel */}
        {selectedHospForMap && (<div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 dark:bg-slate-800/60 dark:border-slate-700 text-xs">
          <div className="flex justify-between items-start font-bold text-slate-850 dark:text-white pb-1.5 border-b border-slate-200 dark:border-slate-700">
            <span className="truncate pr-2 font-extrabold">{selectedHospForMap.name}</span>
            <span className="text-medical-600 font-extrabold flex-shrink-0">
              {selectedHospForMap.distance_km !== undefined ? `${selectedHospForMap.distance_km} km` : ''}
            </span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 line-clamp-2 text-[11px]">
            {selectedHospForMap.address}
          </p>
          <div className="pt-2 flex items-center justify-between">
            <a href={selectedHospForMap.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${selectedHospForMap.latitude},${selectedHospForMap.longitude}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-medical-600 hover:bg-medical-700 text-white rounded-xl font-bold flex items-center gap-1 shadow-md shadow-medical-200">
              <ExternalLink className="w-3.5 h-3.5" />
              Google Maps Directions
            </a>
            <span className="text-slate-400 text-[10px]">
              GPS: {selectedHospForMap.latitude?.toFixed(3)}, {selectedHospForMap.longitude?.toFixed(3)}
            </span>
          </div>
        </div>)}
      </div>

    </div>

    {/* COMPARISON MODAL DIALOG */}
    {showComparison && (<div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-4xl dark:bg-slate-900 dark:border-slate-800 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">
          <h3 className="font-extrabold text-slate-850 text-lg dark:text-white flex items-center gap-2">
            <Shuffle className="w-5 h-5 text-medical-500" />
            Hospital Comparison Matrix
          </h3>
          <button onClick={() => setShowComparison(false)} className="text-slate-400 hover:text-slate-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-slate-200 dark:border-slate-800 text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50">
                <th className="p-3 border border-slate-200 dark:border-slate-800 font-bold">Parameters</th>
                {compareList.map((h) => (<th key={h.hospitalId} className="p-3 border border-slate-200 dark:border-slate-800 font-bold min-w-[200px]">
                  {h.name}
                </th>))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              <tr>
                <td className="p-3 border border-slate-200 dark:border-slate-800 font-semibold bg-slate-50/50 dark:bg-slate-850">Distance</td>
                {compareList.map((h) => (<td key={h.hospitalId} className="p-3 border border-slate-200 dark:border-slate-800 font-bold text-medical-600">
                  {h.distance_km} km away
                </td>))}
              </tr>
              <tr>
                <td className="p-3 border border-slate-200 dark:border-slate-800 font-semibold bg-slate-50/50 dark:bg-slate-850">Emergency 24/7</td>
                {compareList.map((h) => (<td key={h.hospitalId} className="p-3 border border-slate-200 dark:border-slate-800 font-semibold">
                  {h.emergencyAvailable ? (<span className="text-red-500 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" /> Available 24/7
                  </span>) : (<span className="text-slate-400">Regular Hours</span>)}
                </td>))}
              </tr>
              <tr>
                <td className="p-3 border border-slate-200 dark:border-slate-800 font-semibold bg-slate-50/50 dark:bg-slate-850">Google Maps</td>
                {compareList.map((h) => (<td key={h.hospitalId} className="p-3 border border-slate-200 dark:border-slate-800">
                  <a href={h.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${h.latitude},${h.longitude}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1">
                    <ExternalLink className="w-3.5 h-3.5" />
                    Directions
                  </a>
                </td>))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>)}
  </div>);
};
