import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SessionProvider } from './context/SessionContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import AuthScreen from './screens/AuthScreen.jsx';
import PatientScreen from './screens/PatientScreen.jsx';
import DoctorScreen from './screens/DoctorScreen.jsx';
import SplitScreen from './screens/SplitScreen.jsx';
import ScreenSwitcher from './components/ScreenSwitcher.jsx';

function AppContent() {
  const { currentUser, isAuthenticated } = useAuth();

  // Determine initial view from URL query parameter or authentication state
  const [activeView, setActiveView] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');
      if (viewParam && ['auth', 'patient', 'doctor', 'split'].includes(viewParam)) {
        return viewParam;
      }
    }
    return 'auth';
  });

  // Keep URL query param synchronized
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location);
      url.searchParams.set('view', activeView);
      window.history.replaceState({}, '', url);
    }
  }, [activeView]);

  const handleLogout = () => {
    setActiveView('auth');
  };

  return (
    <div className="relative min-h-screen bg-surface font-body text-on-surface antialiased pt-12 md:pt-14">
      {/* Floating Top Screen Switcher for seamless evaluation & switching */}
      <ScreenSwitcher activeView={activeView} onViewChange={setActiveView} />

      {/* Render Selected Screen */}
      {activeView === 'auth' && (
        <AuthScreen
          onNavigate={(targetView) => {
            setActiveView(targetView);
          }}
        />
      )}

      {activeView === 'patient' && <PatientScreen onLogout={handleLogout} />}

      {activeView === 'doctor' && <DoctorScreen onLogout={handleLogout} />}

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
