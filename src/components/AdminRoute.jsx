import { Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';

// Garde de rôle ADMIN côté client. La sécurité réelle est appliquée côté serveur (RLS + backend).
export default function AdminRoute({ children }) {
  const { user, isLoadingAuth } = useAuth();
  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-emerald-400 rounded-full animate-spin"></div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}