import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
// Layout wrappers
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdaptiveLayout } from './layouts/AdaptiveLayout';
// Public pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { HospitalDiscovery } from './pages/hospitals/HospitalDiscovery';
import { HospitalDetail } from './pages/hospitals/HospitalDetail';
import { DoctorDirectory } from './pages/doctors/DoctorDirectory';
import { EmergencyMode } from './pages/emergency/EmergencyMode';
// AI pages
import { AIInjuryAnalyzer } from './pages/ai/AIInjuryAnalyzer';
import { SpecialistRecommender } from './pages/ai/SpecialistRecommender';
import { MedicineScanner } from './pages/ai/MedicineScanner';
// Dashboards & Private pages
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { PatientAppointments } from './pages/patient/PatientAppointments';
import { MedicalRecords } from './pages/patient/MedicalRecords';
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { DoctorAppointments } from './pages/doctor/DoctorAppointments';
import { DoctorProfile } from './pages/doctor/DoctorProfile';
import { AdminDashboard } from './pages/admin/AdminDashboard';
export const App = () => {
    return (<Provider store={store}>
      <BrowserRouter>
        <Routes>
          {/* Public landing & auth layouts */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />}/>
            <Route path="/login" element={<LoginPage />}/>
          </Route>

          {/* Shared tool routes: keeps sidebar when logged in, top navbar when logged out */}
          <Route element={<AdaptiveLayout />}>
            <Route path="/hospitals" element={<HospitalDiscovery />}/>
            <Route path="/hospitals/:id" element={<HospitalDetail />}/>
            <Route path="/doctors" element={<DoctorDirectory />}/>
            <Route path="/injury-analyzer" element={<AIInjuryAnalyzer />}/>
            <Route path="/specialist-recommender" element={<SpecialistRecommender />}/>
            <Route path="/medicine-scanner" element={<MedicineScanner />}/>
            <Route path="/emergency" element={<EmergencyMode />}/>
          </Route>

          {/* Private Dashboards Route Layouts */}
          <Route element={<DashboardLayout />}>
            {/* Patient routes */}
            <Route path="/dashboard/patient" element={<PatientDashboard />}/>
            <Route path="/dashboard/patient/appointments" element={<PatientAppointments />}/>
            <Route path="/dashboard/patient/records" element={<MedicalRecords />}/>
            <Route path="/dashboard/patient/medicine-scanner" element={<MedicineScanner />}/>

            {/* Doctor routes */}
            <Route path="/dashboard/doctor" element={<DoctorDashboard />}/>
            <Route path="/dashboard/doctor/appointments" element={<DoctorAppointments />}/>
            <Route path="/dashboard/doctor/profile" element={<DoctorProfile />}/>

            {/* Admin routes */}
            <Route path="/dashboard/admin" element={<AdminDashboard />}/>
            <Route path="/dashboard/admin/*" element={<Navigate to="/dashboard/admin" replace/>}/>
          </Route>

          {/* Fallback to home */}
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
      </BrowserRouter>
    </Provider>);
};
export default App;
