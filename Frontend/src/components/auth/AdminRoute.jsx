import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

// Solo protege la interfaz: el backend valida el rol en cada petición.
export default function AdminRoute({ children }) {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const location = useLocation();
  if (loading) return null;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (user.rol !== 'admin') return <Navigate to="/explorar" replace />;
  return children;
}
