import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SessionProvider } from './context/SessionContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import AuthScreen from './screens/AuthScreen.jsx';
import PatientScreen from './screens/PatientScreen.jsx';
import DoctorScreen from './screens/DoctorScreen.jsx';
import SplitScreen from './screens/SplitScreen.jsx';

function AppContent() {
  const { currentUser, isAuthenticated, logout } = useAuth();

  // Determine initial view from URL query parameter or authentication state
  const [activeView, setActiveView] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');
      if (viewParam && ['auth', 'patient', 'doctor', 'split'].includes(viewParam)) {
        return viewParam;
      }
    }
    // If user is already authenticated, direct to their role screen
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
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SessionProvider>
          <AppContent />
        </SessionProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
