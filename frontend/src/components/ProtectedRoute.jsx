import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './Loading';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader label="Memeriksa sesi Anda..." />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (user.role !== 'admin') return <Navigate to="/login" replace />;
  return children;
}

export function PublicOnly({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader label="Memuat..." />;
  if (user?.role === 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}
