import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import AdminRoute from '@/components/AdminRoute';
import Layout from '@/components/Layout';
// Auth pages
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
// App pages
import Home from '@/pages/Home';
import Matches from '@/pages/Matches';
import Live from '@/pages/Live';
import RoscaSurveille from '@/pages/RoscaSurveille';
import Generator from '@/pages/Generator';
import Coupons from '@/pages/Coupons';
import Performances from '@/pages/Performances';
import MySpace from '@/pages/MySpace';
import About from '@/pages/About';
import Admin from '@/pages/Admin';
import Lab from '@/pages/Lab';
import Preview from '@/pages/Preview';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-emerald-400 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      {/* Public read-only preview: no account required */}
      <Route path="/apercu" element={<Preview />} />

      {/* Auth routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Authenticated app with layout */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/matchs" element={<Matches />} />
          <Route path="/live" element={<Live />} />
          <Route path="/surveille" element={<RoscaSurveille />} />
          <Route path="/generateur" element={<Generator />} />
          <Route path="/coupons" element={<Coupons />} />
          <Route path="/performances" element={<Performances />} />
          <Route path="/mon-espace" element={<MySpace />} />
          <Route path="/a-propos" element={<About />} />
          {/* Admin-only routes (sécurisés côté serveur via RLS + backend) */}
          <Route path="/administration" element={<AdminRoute><Admin /></AdminRoute>} />
          <Route path="/laboratoire" element={<AdminRoute><Lab /></AdminRoute>} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App