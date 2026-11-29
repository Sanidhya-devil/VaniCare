import React from 'react';
import PatientScreen from './PatientScreen.jsx';
import DoctorScreen from './DoctorScreen.jsx';

export default function SplitScreen({ onLogout }) {
  return (
    <div className="min-h-screen grid grid-cols-1 xl:grid-cols-12 bg-surface">
      {/* Left 40% Patient Voice Screen */}
      <div className="xl:col-span-5 border-r border-outline-variant">
        <PatientScreen onLogout={onLogout} />
      </div>

      {/* Right 60% Doctor Clinical Dashboard */}
      <div className="xl:col-span-7">
        <DoctorScreen onLogout={onLogout} />
      </div>
    </div>
  );
}
