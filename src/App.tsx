import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './components/layout/DashboardLayout';
import ParentDashboard from './pages/dashboards/ParentDashboard';
import AVSDashboard from './pages/dashboards/AVSDashboard';
import AdminDashboard from './pages/dashboards/AdminDashboard';
import CourseCatalog from './pages/dashboards/CourseCatalog';
import CoursePlayer from './pages/dashboards/CoursePlayer';
import LoadingScreen from './components/LoadingScreen';
import DemoAppointmentPage from './pages/DemoAppointmentPage';
import ProPage from './pages/ProPage';
import ProSessionPage from './pages/ProSessionPage';
import ParentMatching from './pages/dashboards/ParentMatching';
import CommunityPage from './pages/dashboards/CommunityPage';
import { PageTransition } from './components/PageTransition';

function AppRoutes() {
  return <Router><PageTransition><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/demo" element={<DemoAppointmentPage />} />
    <Route path="/pro" element={<ProPage />} />
    <Route path="/pro/session/:id" element={<ProSessionPage />} />
    <Route path="/dashboard" element={<DashboardLayout />}>
      <Route index element={<Navigate to="/login" replace />} />
      <Route path="parent" element={<ParentDashboard />} />
      <Route path="parent/catalogue" element={<CourseCatalog />} />
      <Route path="parent/matching" element={<ParentMatching />} />
      <Route path="parent/community" element={<CommunityPage />} />
      <Route path="parent/course/:id" element={<CoursePlayer />} />
      <Route path="avs" element={<AVSDashboard />} />
      <Route path="avs/catalogue" element={<CourseCatalog />} />
      <Route path="avs/community" element={<CommunityPage />} />
      <Route path="avs/certificats" element={<div className="p-10"><h1 className="text-2xl font-bold">Mes Certificats</h1></div>} />
      <Route path="avs/course/:id" element={<CoursePlayer />} />
      <Route path="user" element={<Navigate to="/pro" replace />} />
      <Route path="admin" element={<AdminDashboard />} />
      <Route path="admin/catalogue" element={<CourseCatalog />} />
      <Route path="admin/community" element={<CommunityPage />} />
    </Route>
  </Routes></PageTransition></Router>;
}

export default function App() { return <><LoadingScreen /><AuthProvider><AppRoutes /></AuthProvider></>; }
