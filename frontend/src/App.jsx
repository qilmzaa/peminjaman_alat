import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { ProtectedRoute, PublicOnly } from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Alat from './pages/Alat';
import DaftarAlat from './pages/DaftarAlat';
import DetailAlat from './pages/DetailAlat';
import CetakLabel from './pages/CetakLabel';
import Pengajuan from './pages/Pengajuan';
import Pengembalian from './pages/Pengembalian';
import PeminjamanSaya from './pages/PeminjamanSaya';
import Laporan from './pages/Laporan';
import Kategori from './pages/Kategori';
import Pengguna from './pages/Pengguna';
import LogAktivitas from './pages/LogAktivitas';
import NotFound from './pages/NotFound';

function AlatByRole() {
  const { user } = useAuth();
  return user?.role === 'peminjam' ? <DaftarAlat /> : <Alat />;
}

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
        path="/register"
        element={
          <PublicOnly>
            <Register />
          </PublicOnly>
        }
      />
      <Route path="/" element={<Landing />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/alat" element={<AlatByRole />} />
        <Route path="/alat/:id" element={<DetailAlat />} />
        <Route
          path="/pengajuan"
          element={
            <ProtectedRoute roles={['admin', 'petugas']}>
              <Pengajuan />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pengembalian"
          element={
            <ProtectedRoute roles={['admin', 'petugas']}>
              <Pengembalian />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laporan"
          element={
            <ProtectedRoute roles={['admin', 'petugas']}>
              <Laporan />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cetak-label"
          element={
            <ProtectedRoute roles={['admin', 'petugas']}>
              <CetakLabel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kategori"
          element={
            <ProtectedRoute roles={['admin']}>
              <Kategori />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pengguna"
          element={
            <ProtectedRoute roles={['admin']}>
              <Pengguna />
            </ProtectedRoute>
          }
        />
        <Route
          path="/log"
          element={
            <ProtectedRoute roles={['admin']}>
              <LogAktivitas />
            </ProtectedRoute>
          }
        />
        <Route
          path="/peminjaman-saya"
          element={
            <ProtectedRoute roles={['peminjam']}>
              <PeminjamanSaya />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
