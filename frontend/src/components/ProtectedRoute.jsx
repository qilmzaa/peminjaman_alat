import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './Loading';

export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader label="Memeriksa sesi Anda..." />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

export function PublicOnly({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader label="Memuat..." />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}
