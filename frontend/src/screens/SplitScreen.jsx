import React from 'react';
import PatientScreen from './PatientScreen.jsx';
import DoctorScreen from './DoctorScreen.jsx';

export default function SplitScreen({ onLogout }) {
  return (
    <div className="min-h-screen grid grid-cols-1 xl:grid-cols-12 bg-surface">
      {/* Left 40% Patient Voice Screen */}
      <div className="xl:col-span-5 border-r border-outline-variant min-w-0">
        <PatientScreen onLogout={onLogout} compact={true} />
      </div>

      {/* Right 60% Doctor Clinical Dashboard */}
      <div className="xl:col-span-7 min-w-0">
        <DoctorScreen onLogout={onLogout} compact={true} />
      </div>
    </div>
  );
}
