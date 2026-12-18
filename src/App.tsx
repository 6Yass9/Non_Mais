import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import LandingPage from './pages/LandingPage';
import WelcomeGateway from './pages/WelcomeGateway';
import RouteLoadingScreen from './components/RouteLoadingScreen';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './components/layout/DashboardLayout';
import ParentDashboard from './pages/dashboards/ParentDashboard';
import AVSDashboard from './pages/dashboards/AVSDashboard';
import AdminDashboard from './pages/dashboards/AdminDashboard';
import TrainerDashboard from './pages/dashboards/TrainerDashboard';
import CourseCatalog from './pages/dashboards/CourseCatalog';
import CoursePlayer from './pages/dashboards/CoursePlayer';
import LoadingScreen from './components/LoadingScreen';
import DemoAppointmentPage from './pages/DemoAppointmentPage';
import ProPage from './pages/ProPage';
import ProSessionPage from './pages/ProSessionPage';
import ParentMatching from './pages/dashboards/ParentMatching';
import CommunityPage from './pages/dashboards/CommunityPage';
import { PageTransition } from './components/PageTransition';
import { useAuth } from './contexts/AuthContext';

function RoleGuard({ allow, children }: { allow: Array<'parent'|'avs'|'user'|'trainer'|'admin'>; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-[40vh] grid place-items-center text-slate-500">Chargement de votre session…</div>;
  if (!user) return <Navigate to="/login?platform=non-mais" replace />;
  if (!allow.includes(user.role)) return <Navigate to={user.role === 'user' ? '/pro' : user.role === 'admin' ? '/dashboard/admin' : `/dashboard/${user.role}`} replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return <Router><PageTransition><RouteLoadingScreen /><Routes>
    <Route path="/" element={<WelcomeGateway />} />
    <Route path="/non-mais" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/demo" element={<DemoAppointmentPage />} />
    <Route path="/pro" element={<ProPage />} />
    <Route path="/pro/session/:id" element={<ProSessionPage />} />
    <Route path="/dashboard" element={<DashboardLayout />}>
      <Route index element={<Navigate to="/login" replace />} />
      <Route path="parent" element={<RoleGuard allow={["parent"]}><ParentDashboard /></RoleGuard>} />
      <Route path="parent/catalogue" element={<RoleGuard allow={["parent"]}><CourseCatalog /></RoleGuard>} />
      <Route path="parent/matching" element={<RoleGuard allow={["parent"]}><ParentMatching /></RoleGuard>} />
      <Route path="parent/community" element={<RoleGuard allow={["parent"]}><CommunityPage /></RoleGuard>} />
      <Route path="parent/course/:id" element={<RoleGuard allow={["parent"]}><CoursePlayer /></RoleGuard>} />
      <Route path="avs" element={<RoleGuard allow={["avs"]}><AVSDashboard /></RoleGuard>} />
      <Route path="avs/catalogue" element={<RoleGuard allow={["avs"]}><CourseCatalog /></RoleGuard>} />
      <Route path="avs/community" element={<RoleGuard allow={["avs"]}><CommunityPage /></RoleGuard>} />
      <Route path="avs/certificats" element={<RoleGuard allow={["avs"]}><div className="p-10"><h1 className="text-2xl font-bold">Mes Certificats</h1></div></RoleGuard>} />
      <Route path="avs/course/:id" element={<RoleGuard allow={["avs"]}><CoursePlayer /></RoleGuard>} />
      <Route path="trainer" element={<RoleGuard allow={["trainer"]}><TrainerDashboard /></RoleGuard>} />
      <Route path="user" element={<RoleGuard allow={["user"]}><Navigate to="/pro" replace /></RoleGuard>} />
      <Route path="admin" element={<RoleGuard allow={["admin"]}><AdminDashboard /></RoleGuard>} />
      <Route path="admin/catalogue" element={<RoleGuard allow={["admin"]}><CourseCatalog /></RoleGuard>} />
      <Route path="admin/community" element={<RoleGuard allow={["admin"]}><CommunityPage /></RoleGuard>} />
    </Route>
  </Routes></PageTransition></Router>;
}

export default function App() { return <><LoadingScreen /><AuthProvider><AppRoutes /></AuthProvider></>; }
