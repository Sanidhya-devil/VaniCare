import React from 'react';
import { KeyRound, User, Stethoscope, SplitSquareVertical } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function ScreenSwitcher({ activeView, onViewChange }) {
  const { currentUser } = useAuth();

  return (
    <aside aria-label="Screen View Navigation" className="fixed top-3 left-1/2 -translate-x-1/2 z-50 animate-bubble">
      <div className="flex items-center gap-1 bg-surface-container-lowest/90 backdrop-blur-md border border-outline-variant/80 rounded-full p-1 shadow-lg ring-1 ring-primary/10">
        {/* Auth Portal Button */}
        <button
          type="button"
          onClick={() => onViewChange('auth')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-sm font-semibold transition-all ${
            activeView === 'auth'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Login / Auth</span>
        </button>

        {/* Patient Screen Button */}
        <button
          type="button"
          onClick={() => onViewChange('patient')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-sm font-semibold transition-all ${
            activeView === 'patient'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Patient Screen (मरीज़)</span>
        </button>

        {/* Doctor Screen Button */}
        <button
          type="button"
          onClick={() => onViewChange('doctor')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-sm font-semibold transition-all ${
            activeView === 'doctor'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Doctor Screen (डॉक्टर)</span>
        </button>

        {/* Split View Button */}
        <button
          type="button"
          onClick={() => onViewChange('split')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-sm font-semibold transition-all ${
            activeView === 'split'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
          }`}
        >
          <SplitSquareVertical className="w-3.5 h-3.5" />
          <span>Split Demo View</span>
        </button>

        {/* Current user badge if logged in */}
        {currentUser && (
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant/60 ml-1">
            Logged in: {currentUser.name} ({currentUser.role})
          </span>
        )}
      </div>
    </aside>
  );
}
