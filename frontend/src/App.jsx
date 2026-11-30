import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { ProtectedRoute, PublicOnly } from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Alat from './pages/Alat';
import DetailAlat from './pages/DetailAlat';
import CetakLabel from './pages/CetakLabel';
import Pengajuan from './pages/Pengajuan';
import Pengembalian from './pages/Pengembalian';
import Laporan from './pages/Laporan';
import Kategori from './pages/Kategori';
import Pengguna from './pages/Pengguna';
import LogAktivitas from './pages/LogAktivitas';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/alat" element={<Alat />} />
        <Route path="/alat/:id" element={<DetailAlat />} />
        <Route path="/cetak-label" element={<CetakLabel />} />
        <Route path="/pengajuan" element={<Pengajuan />} />
        <Route path="/pengembalian" element={<Pengembalian />} />
        <Route path="/laporan" element={<Laporan />} />
        <Route path="/kategori" element={<Kategori />} />
        <Route path="/pengguna" element={<Pengguna />} />
        <Route path="/log" element={<LogAktivitas />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
