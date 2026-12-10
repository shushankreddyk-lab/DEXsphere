import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/layout/ErrorBoundary';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AuthModal from './components/layout/AuthModal';
import OAuthOnboarding from './components/layout/OAuthOnboarding';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Home from './pages/Home';

const StudentDash = lazy(() => import('./pages/StudentDash'));
const AdminDash = lazy(() => import('./pages/AdminDash'));
const Verify = lazy(() => import('./pages/Verify'));
const Legal = lazy(() => import('./pages/Legal'));
const NotFound = lazy(() => import('./pages/NotFound'));

function PageLoader() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="animate-pulse space-y-4">
        <div className="h-6 w-48 rounded bg-slate-200" />
        <div className="h-32 w-full rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-white">
              <Navbar />
              <AuthModal />
              <OAuthOnboarding />
              <main className="flex-1">
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/verify" element={<Verify />} />
                    <Route path="/verify/:dexId" element={<Verify />} />
                    <Route path="/privacy" element={<Legal type="privacy" />} />
                    <Route path="/terms" element={<Legal type="terms" />} />
                    <Route path="/conduct" element={<Legal type="conduct" />} />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute requiredRole="student">
                          <StudentDash />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute requiredRole="admin">
                          <AdminDash />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
