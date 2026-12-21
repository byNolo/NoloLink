import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, ConfirmProvider } from './components/ui';
import Dashboard from './components/Dashboard';
import NotFound from './pages/NotFound';
import Unauthorized from './pages/Unauthorized';
import ServerError from './pages/ServerError';
import VerifyLinkPage from './pages/VerifyLinkPage';
import ErrorPage from './pages/ErrorPage';
import StatsPage from './pages/StatsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import CampaignsPage from './pages/CampaignsPage';
import ActivityPage from './pages/ActivityPage';
import TermsOfService from './pages/TermsOfService';
import PrivacyPolicy from './pages/PrivacyPolicy';
import OrgSettingsPage from './pages/OrgSettingsPage';
import SuperAdminPage from './pages/SuperAdminPage';
import AcceptInvitePage from './pages/AcceptInvitePage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center text-sm text-zinc-400">
        Loading workspace...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

const Home = () => {
  const { login, isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Dashboard />;
  }

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 text-zinc-100 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[360px] rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative max-w-md w-full bg-[#121215] shadow-2xl shadow-black/60 rounded-2xl p-8 border border-zinc-800 animate-fade-in">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="NoloLink Logo" className="w-20 h-20 mx-auto mb-5" />
          <h1 className="text-4xl font-extrabold bg-linear-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent mb-2 tracking-tight">
            NoloLink
          </h1>
          <p className="text-zinc-400 text-sm">Shorten, track, and secure every link.</p>
        </div>

        <div className="text-center">
          <p className="text-zinc-400 text-sm mb-6">Sign in with your KeyN account to access your workspace.</p>
          <button
            onClick={() => login()}
            className="w-full py-3 px-6 rounded-xl font-semibold text-sm text-white bg-linear-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 transition-all shadow-lg shadow-blue-950/50 border border-sky-400/20 cursor-pointer"
          >
            Login with KeyN
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-zinc-800/80 text-center text-zinc-500 text-xs">
          <p>&copy; 2026 NoloLink byNolo. All rights reserved.</p>
          <div className="mt-2.5 flex justify-center gap-4 font-medium">
            <Link to="/tos" className="hover:text-sky-400 transition-colors">Terms of Service</Link>
            <Link to="/privacy" className="hover:text-sky-400 transition-colors">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ConfirmProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route
                path="/campaigns"
                element={
                  <ProtectedRoute>
                    <CampaignsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/activity"
                element={
                  <ProtectedRoute>
                    <ActivityPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/verify/:shortCode" element={<VerifyLinkPage />} />
              <Route path="/stats/:shortCode" element={<StatsPage />} />
              <Route path="/org/settings" element={<OrgSettingsPage />} />
              <Route path="/admin" element={<SuperAdminPage />} />
              <Route path="/invite/:inviteToken" element={<AcceptInvitePage />} />
              <Route path="/tos" element={<TermsOfService />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/error" element={<ErrorPage />} />
              <Route path="/403" element={<Unauthorized />} />
              <Route path="/404" element={<NotFound />} />
              <Route path="/500" element={<ServerError />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Routes>
          </BrowserRouter>
        </ConfirmProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
