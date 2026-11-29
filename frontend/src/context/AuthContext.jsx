import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('vanicare_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authChannel, setAuthChannel] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel('vanicare_auth');
      channel.onmessage = (event) => {
        if (event.data?.type === 'AUTH_UPDATE') {
          setCurrentUser(event.data.user);
        }
      };
      setAuthChannel(channel);
      return () => channel.close();
    }
  }, []);

  const loginPatient = (patientData) => {
    const tokenNum = Math.floor(105 + Math.random() * 890);
    const user = {
      role: 'patient',
      id: patientData.id || `OPD-${tokenNum}`,
      token: patientData.token || `OPD #${tokenNum}`,
      name: patientData.name || 'नया मरीज़ (Patient)',
      age: patientData.age || 34,
      gender: patientData.gender || 'Male / पुरुष',
      mobile: patientData.mobile || '+91 98765 43210',
      assignedDoctor: 'Dr. Rajesh Mehta',
      assignedRoom: 'OPD Room #3',
      loginTime: new Date().toLocaleTimeString()
    };
    setCurrentUser(user);
    try {
      localStorage.setItem('vanicare_user', JSON.stringify(user));
    } catch {}
    authChannel?.postMessage({ type: 'AUTH_UPDATE', user });
    return user;
  };

  const loginDoctor = (doctorData = {}) => {
    const user = {
      role: 'doctor',
      name: doctorData.name || 'Dr. Rajesh Mehta',
      qualification: 'MBBS, MD (Internal Medicine)',
      regNumber: doctorData.regNumber || 'MCI-2018-847291',
      council: doctorData.council || 'Delhi Medical Council',
      isVerified: true,
      room: 'OPD Room #3',
      hospital: 'District Hospital Jaipur',
      loginTime: new Date().toLocaleTimeString()
    };
    setCurrentUser(user);
    try {
      localStorage.setItem('vanicare_user', JSON.stringify(user));
    } catch {}
    authChannel?.postMessage({ type: 'AUTH_UPDATE', user });
    return user;
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('vanicare_user');
    } catch {}
    authChannel?.postMessage({ type: 'AUTH_UPDATE', user: null });
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loginPatient,
        loginDoctor,
        logout,
        isAuthenticated: !!currentUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
