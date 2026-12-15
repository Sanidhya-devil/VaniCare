import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SessionProvider } from './context/SessionContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import AuthScreen from './screens/AuthScreen.jsx';
import PatientScreen from './screens/PatientScreen.jsx';
import DoctorScreen from './screens/DoctorScreen.jsx';
import SplitScreen from './screens/SplitScreen.jsx';

function AppContent({ activeView, setActiveView }) {
  const { currentUser, isAuthenticated, logout } = useAuth();

  // Enforce role-based access for patient/doctor single-screen views (keep ?view=split accessible for demo)
  useEffect(() => {
    if (activeView === 'patient') {
      if (!isAuthenticated) {
        setActiveView('auth');
      } else if (currentUser?.role === 'doctor') {
        setActiveView('doctor');
      }
    } else if (activeView === 'doctor') {
      if (!isAuthenticated) {
        setActiveView('auth');
      } else if (currentUser?.role === 'patient') {
        setActiveView('patient');
      }
    }
  }, [activeView, isAuthenticated, currentUser?.role]);

  // Keep URL query param synchronized and reset window scroll to top on view changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      const url = new URL(window.location);
      if (activeView === 'auth') {
        url.searchParams.delete('view');
      } else {
        url.searchParams.set('view', activeView);
      }
      window.history.replaceState({}, '', url);
    }
  }, [activeView]);

  const handleLogout = () => {
    logout();
    setActiveView('auth');
  };

  return (
    <div className="relative min-h-screen bg-surface font-body text-on-surface antialiased">
      {/* 1. Login / Authentication Portal (Default First Page) */}
      {activeView === 'auth' && (
        <AuthScreen
          onNavigate={(targetView) => {
            setActiveView(targetView);
          }}
        />
      )}

      {/* 2. Patient Intake View (Only when Patient logs in) */}
      {activeView === 'patient' && <PatientScreen onLogout={handleLogout} />}

      {/* 3. Doctor Dashboard View (Only when Doctor logs in) */}
      {activeView === 'doctor' && <DoctorScreen onLogout={handleLogout} />}

      {/* 4. Split Screen View (Optional evaluator query parameter '?view=split') */}
      {activeView === 'split' && <SplitScreen onLogout={handleLogout} />}
    </div>
  );
}

export default function App() {
  const [activeView, setActiveView] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');
      if (viewParam && ['auth', 'patient', 'doctor', 'split'].includes(viewParam)) {
        return viewParam;
      }
    }
    try {
      const saved = localStorage.getItem('vanicare_user');
      if (saved) {
        const u = JSON.parse(saved);
        if (u?.role === 'doctor') return 'doctor';
        if (u?.role === 'patient') return 'patient';
      }
    } catch {}
    return 'auth';
  });

  return (
    <ErrorBoundary>
      <AuthProvider>
        <SessionProvider activeView={activeView}>
          <AppContent activeView={activeView} setActiveView={setActiveView} />
        </SessionProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
