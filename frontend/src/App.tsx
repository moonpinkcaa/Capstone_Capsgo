import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import PublicLayout from './layouts/PublicLayout';
import OperatorLayout from './layouts/OperatorLayout';
import GuruLayout from './layouts/GuruLayout';
import Home from './pages/public/Home';
import SchoolProfile from './pages/public/SchoolProfile';
import Teachers from './pages/public/Teachers';
import Facilities from './pages/public/Facilities';
import Extracurriculars from './pages/public/Extracurriculars';
import Events from './pages/public/Events';
import Achievements from './pages/public/Achievements';
import Contact from './pages/public/Contact';
import Login from './pages/auth/Login';
import AccountRecovery from './pages/auth/AccountRecovery';
import OperatorDashboard from './pages/operator/Dashboard';
import OperatorContentManager from './pages/operator/ContentManager';
import OperatorSchoolProfile from './pages/operator/SchoolProfileEditor';
import OperatorTeacherAccounts from './pages/operator/TeacherAccounts';
import OperatorClassManager from './pages/operator/ClassManager';
import OperatorScheduleManager from './pages/operator/ScheduleManager';
import OperatorAccounts from './pages/operator/OperatorAccounts';
import GuruDashboard from './pages/guru/Dashboard';
import GuruSchedule from './pages/guru/Schedule';
import GuruClasses from './pages/guru/Classes';
import GuruAttendance from './pages/guru/Attendance';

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
