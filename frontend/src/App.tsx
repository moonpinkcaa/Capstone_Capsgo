import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import PublicLayout from './layouts/PublicLayout';
import OperatorLayout from './layouts/OperatorLayout';
import GuruLayout from './layouts/GuruLayout';
import Home from './pages/public/Home';

// Halaman selain beranda dimuat saat dibuka, agar unduhan awal website lebih kecil & cepat.
const SchoolProfile = lazy(() => import('./pages/public/SchoolProfile'));
const Teachers = lazy(() => import('./pages/public/Teachers'));
const Facilities = lazy(() => import('./pages/public/Facilities'));
const Extracurriculars = lazy(() => import('./pages/public/Extracurriculars'));
const Events = lazy(() => import('./pages/public/Events'));
const Achievements = lazy(() => import('./pages/public/Achievements'));
const Contact = lazy(() => import('./pages/public/Contact'));
const Login = lazy(() => import('./pages/auth/Login'));
const AccountRecovery = lazy(() => import('./pages/auth/AccountRecovery'));
const OperatorDashboard = lazy(() => import('./pages/operator/Dashboard'));
const OperatorContentManager = lazy(() => import('./pages/operator/ContentManager'));
const OperatorSchoolProfile = lazy(() => import('./pages/operator/SchoolProfileEditor'));
const OperatorTeacherAccounts = lazy(() => import('./pages/operator/TeacherAccounts'));
const OperatorClassManager = lazy(() => import('./pages/operator/ClassManager'));
const OperatorScheduleManager = lazy(() => import('./pages/operator/ScheduleManager'));
const OperatorAccounts = lazy(() => import('./pages/operator/OperatorAccounts'));
const GuruDashboard = lazy(() => import('./pages/guru/Dashboard'));
const GuruSchedule = lazy(() => import('./pages/guru/Schedule'));
const GuruClasses = lazy(() => import('./pages/guru/Classes'));
const GuruAttendance = lazy(() => import('./pages/guru/Attendance'));

function ProtectedRoute({ children, role }: { children: React.ReactNode; role: string }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400">Memuat...</div>;
  if (!user) return <Navigate to="/masuk" />;
  if (user.role !== role) return <Navigate to="/" />;
  return <>{children}</>;
}

function AppRoutes() {
  const { loading } = useAuth();

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-slate-400">Memuat...</div>}>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/profil-sekolah" element={<SchoolProfile />} />
        <Route path="/guru" element={<Teachers />} />
        <Route path="/fasilitas" element={<Facilities />} />
        <Route path="/ekstrakurikuler" element={<Extracurriculars />} />
        <Route path="/kegiatan" element={<Events />} />
        <Route path="/prestasi" element={<Achievements />} />
        <Route path="/kontak" element={<Contact />} />
      </Route>
      <Route path="/masuk" element={
        loading ? <div className="flex min-h-screen items-center justify-center text-slate-400">Memuat...</div> : <Login />
      } />
      {/* Tidak ditautkan dari menu/halaman login; hanya dibuka lewat tautan pemulihan resmi. */}
      <Route path="/pemulihan-akun" element={<AccountRecovery />} />
      <Route path="/operator/*" element={
        <ProtectedRoute role="operator"><OperatorLayout /></ProtectedRoute>
      }>
        <Route index element={<OperatorDashboard />} />
        <Route path="profil-sekolah" element={<OperatorSchoolProfile />} />
        <Route path="guru" element={<OperatorContentManager kind="teachers" />} />
        <Route path="fasilitas" element={<OperatorContentManager kind="facilities" />} />
        <Route path="ekstrakurikuler" element={<OperatorContentManager kind="extracurriculars" />} />
        <Route path="kegiatan" element={<OperatorContentManager kind="events" />} />
        <Route path="prestasi" element={<OperatorContentManager kind="achievements" />} />
        <Route path="akun-guru" element={<OperatorTeacherAccounts />} />
        <Route path="kelas-siswa" element={<OperatorClassManager />} />
        <Route path="jadwal-guru" element={<OperatorScheduleManager />} />
        <Route path="akun-operator" element={<OperatorAccounts />} />
      </Route>
      <Route path="/guru/*" element={
        <ProtectedRoute role="guru"><GuruLayout /></ProtectedRoute>
      }>
        <Route index element={<GuruDashboard />} />
        <Route path="jadwal" element={<GuruSchedule />} />
        <Route path="kelas" element={<GuruClasses />} />
        <Route path="absensi" element={<GuruAttendance />} />
      </Route>
    </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
