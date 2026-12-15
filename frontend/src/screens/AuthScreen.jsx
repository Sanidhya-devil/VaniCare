import React, { useState, useEffect } from 'react';
import {
  Activity,
  ShieldCheck,
  Languages,
  Touchpad,
  User,
  Stethoscope,
  Bolt,
  CheckCircle,
  Eye,
  EyeOff,
  Verified,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSession } from '../context/SessionContext.jsx';

export default function AuthScreen({ onNavigate }) {
  const { loginPatient, loginDoctor } = useAuth();
  const { initPatientSession } = useSession();
  const [role, setRole] = useState('patient'); // 'patient' | 'doctor'
  const [patientStep, setPatientStep] = useState(1); // 1: mobile, 2: otp, 3: profile

  // Patient State
  const [mobile, setMobile] = useState('9876543210');
  const [otpDigits, setOtpDigits] = useState(['4', '8', '2', '9', '1', '0']);
  const [otpTimer, setOtpTimer] = useState(30);
  const [otpError, setOtpError] = useState('');
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(1);
  const [name, setName] = useState('Ramesh Kumar');
  const [age, setAge] = useState('34');
  const [gender, setGender] = useState('Male / पुरुष');
  const [mobileError, setMobileError] = useState(false);

  // Doctor State
  const [doctorEmail, setDoctorEmail] = useState('dr.rajesh@vanicare.in');
  const [doctorPassword, setDoctorPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [council, setCouncil] = useState('Delhi Medical Council');
  const [regNumber, setRegNumber] = useState('MCI-2018-847291');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDoctorVerified, setIsDoctorVerified] = useState(false);
  const [doctorError, setDoctorError] = useState('');

  // OTP Countdown timer
  useEffect(() => {
    let timer;
    if (patientStep === 2 && otpTimer > 0) {
      timer = setInterval(() => setOtpTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [patientStep, otpTimer]);

  const handleSendPatientOtp = () => {
    if (/^\d{10}$/.test(mobile)) {
      setMobileError(false);
      setOtpError('');
      setMaxUnlockedStep((prev) => Math.max(prev, 2));
      setPatientStep(2);
      setOtpTimer(30);
    } else {
      setMobileError(true);
    }
  };

  const handleVerifyPatientOtp = () => {
    const code = otpDigits.join('');
    if (!/^\d{6}$/.test(code)) {
      setOtpError('Please enter all 6 numeric OTP digits.');
      return;
    }
    setOtpError('');
    setMaxUnlockedStep(3);
    setPatientStep(3);
  };

  const handleCompletePatientOnboarding = () => {
    const user = loginPatient({
      name,
      age: parseInt(age, 10) || 34,
      gender,
      mobile: '+91 ' + mobile
    });
    if (initPatientSession) initPatientSession(user);
    if (onNavigate) onNavigate('patient');
  };

  const handleDemoPatientBypass = () => {
    const user = loginPatient({
      name: 'Ramesh Kumar',
      age: 34,
      gender: 'Male / पुरुष',
      mobile: '+91 98765 43210'
    });
    if (initPatientSession) initPatientSession(user);
    if (onNavigate) onNavigate('patient');
  };

  const handleVerifyLicense = () => {
    setIsVerifying(true);
    setDoctorError('');
    setTimeout(() => {
      setIsVerifying(false);
      if (regNumber.length >= 6) {
        setIsDoctorVerified(true);
      } else {
        setDoctorError('Please enter a valid 6-12 character registration number');
      }
    }, 600);
  };

  const handleDoctorLogin = () => {
    if (!doctorEmail.trim() || !doctorPassword.trim()) {
      setDoctorError('Please enter physician email and password.');
      return;
    }
    if (!isDoctorVerified) {
      setDoctorError('Please verify your Medical Council registration first.');
      return;
    }
    loginDoctor({
      name: 'Dr. Rajesh Mehta',
      regNumber,
      council
    });
    if (onNavigate) onNavigate('doctor');
  };

  const handleDemoDoctorBypass = () => {
    setIsDoctorVerified(true);
    loginDoctor({
      name: 'Dr. Rajesh Mehta',
      regNumber: 'MCI-2018-847291',
      council: 'Delhi Medical Council'
    });
    if (onNavigate) onNavigate('doctor');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-100">
      {/* Left Brand & Trust Panel (Slate Charcoal + White + Green) */}
      <aside className="lg:col-span-5 bg-slate-950 text-white border-r border-slate-800 p-gutter-lg md:p-12 flex flex-col justify-between gap-gutter-xl shadow-xl">
        <div className="flex flex-col gap-gutter-xl">
          {/* Brand Mark */}
          <div className="flex items-center gap-gutter-sm">
            <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-xs">
              <Activity className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <span className="font-headline text-headline-md tracking-tight block font-bold text-white">
                VaniCare
              </span>
              <span className="font-label text-label-sm text-emerald-400 font-semibold tracking-wider">
                CLINICAL VOICE INTAKE · OPD
              </span>
            </div>
          </div>

          {/* Bilingual Hero Tagline */}
          <div className="flex flex-col gap-gutter-md max-w-md">
            <p className="font-devanagari text-display-lg-mobile md:text-display-lg text-white font-bold leading-tight">
              आवाज़ से देखभाल
            </p>
            <h1 className="font-headline text-title-lg text-emerald-400 font-semibold leading-relaxed">
              Zero-Typing Clinical Intake for Indian Outpatient Clinics
            </h1>
            <p className="font-body text-body-md text-slate-300 leading-relaxed">
              Patients speak naturally in Hindi or Hinglish. Physicians receive structured English S-O-A-P notes in real time with verbatim evidence.
            </p>
          </div>

          {/* 3 Concise Trust Indicators */}
          <ul className="flex flex-col gap-gutter-md max-w-md pt-gutter-md border-t border-slate-800">
            <li className="flex items-start gap-gutter-md">
              <ShieldCheck className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-label text-label-lg text-white font-semibold">
                  SQLite WAL + DPDP Act Purge
                </p>
                <p className="font-body text-body-sm text-slate-400">
                  Persistent hospital queue with 1-click DPDP Act 2023 record purge upon consultation handoff.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-gutter-md">
              <Languages className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-label text-label-lg text-white font-semibold">
                  Bilingual Hindi &amp; Hinglish AI
                </p>
                <p className="font-body text-body-sm text-slate-400">
                  Real-time Devanagari &amp; Romanized Hinglish voice capture with verbal read-back confirmation.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-gutter-md">
              <Touchpad className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-label text-label-lg text-white font-semibold">
                  Zero-Jargon Patient Kiosk
                </p>
                <p className="font-body text-body-sm text-slate-400">
                  Accessible waiting-room tablet interface with 11-symptom touch fallback grid.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <footer className="flex items-center justify-between text-body-sm text-slate-400 pt-gutter-lg border-t border-slate-800/80">
          <span className="font-mono text-mono-sm">PORTAL: /auth</span>
          <span className="font-body text-body-sm">VaniCare OPD v2.4</span>
        </footer>
      </aside>

      {/* Right Main Authentication Workspace */}
      <main className="lg:col-span-7 flex items-center justify-center p-gutter-md md:p-gutter-xl bg-slate-100">
        <div className="w-full max-w-lg flex flex-col gap-gutter-lg">
          {/* Elevated Auth Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-gutter-lg md:p-gutter-xl shadow-md flex flex-col gap-gutter-lg">
            {/* Segmented Role Switcher (Slate Charcoal Container) */}
            <div className="w-full">
              <div
                role="tablist"
                aria-label="Select authentication role"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-900 border border-slate-800 shadow-xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'patient'}
                  onClick={() => setRole('patient')}
                  className={`py-2.5 px-gutter-md rounded-lg flex items-center justify-center gap-gutter-sm transition-all font-label text-label-lg ${
                    role === 'patient'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'text-slate-100 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <User className={`w-4 h-4 ${role === 'patient' ? 'text-emerald-600' : 'text-slate-200'}`} />
                  <span>Patient (रोगी)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'doctor'}
                  onClick={() => setRole('doctor')}
                  className={`py-2.5 px-gutter-md rounded-lg flex items-center justify-center gap-gutter-sm transition-all font-label text-label-lg ${
                    role === 'doctor'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'text-slate-100 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Stethoscope className={`w-4 h-4 ${role === 'doctor' ? 'text-emerald-600' : 'text-slate-200'}`} />
                  <span>Doctor (चिकित्सक)</span>
                </button>
              </div>
            </div>

            {/* PANEL 1: PATIENT AUTH */}
            {role === 'patient' && (
              <div className="flex flex-col gap-gutter-lg">
                {/* Step Progress Pills */}
                <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant">
                  <button
                    type="button"
                    onClick={() => setPatientStep(1)}
                    className={`flex items-center gap-gutter-xs font-label text-label-md ${
                      patientStep >= 1 ? 'text-primary font-bold' : 'text-on-surface-variant'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-mono-sm ${
                        patientStep === 1
                          ? 'bg-primary text-on-primary'
                          : 'bg-routine-container text-on-routine-container font-semibold'
                      }`}
                    >
                      1
                    </span>
                    <span>Mobile</span>
                  </button>
                  <span className="flex-1 h-px bg-outline-variant" />
                  <button
                    type="button"
                    disabled={maxUnlockedStep < 2}
                    onClick={() => maxUnlockedStep >= 2 && setPatientStep(2)}
                    className={`flex items-center gap-gutter-xs font-label text-label-md ${
                      patientStep >= 2 ? 'text-primary font-bold' : 'text-on-surface-variant'
                    } ${maxUnlockedStep < 2 ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-mono-sm ${
                        patientStep === 2
                          ? 'bg-primary text-on-primary'
                          : patientStep > 2
                          ? 'bg-routine-container text-on-routine-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      2
                    </span>
                    <span>OTP</span>
                  </button>
                  <span className="flex-1 h-px bg-outline-variant" />
                  <button
                    type="button"
                    disabled={maxUnlockedStep < 3}
                    onClick={() => maxUnlockedStep >= 3 && setPatientStep(3)}
                    className={`flex items-center gap-gutter-xs font-label text-label-md ${
                      patientStep === 3 ? 'text-primary font-bold' : 'text-on-surface-variant'
                    } ${maxUnlockedStep < 3 ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-mono-sm ${
                        patientStep === 3
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      3
                    </span>
                    <span>Profile</span>
                  </button>
                </div>

                {/* Patient Step 1: Mobile */}
                {patientStep === 1 && (
                  <div className="flex flex-col gap-gutter-lg animate-bubble">
                    <div>
                      <h2 className="font-headline text-headline-md text-on-surface font-bold">
                        Patient Check-In (रोगी पंजीकरण)
                      </h2>
                      <p className="font-body text-body-md text-on-surface-variant">
                        Enter your 10-digit Indian mobile number to receive a 6-digit SMS OTP.
                      </p>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="patient-mobile"
                        className="font-label text-label-md text-on-surface font-semibold"
                      >
                        Mobile Number (मोबाइल नंबर)
                      </label>
                      <div className="flex items-stretch gap-gutter-sm">
                        <div className="inline-flex items-center gap-gutter-xs px-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface shrink-0">
                          <span className="font-label text-label-md font-semibold">IN</span>
                          <span className="font-mono text-mono-md tabular-nums font-bold">+91</span>
                        </div>
                        <input
                          id="patient-mobile"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                          placeholder="98765 43210"
                          className="w-full px-3.5 py-3 rounded-xl bg-surface-container-lowest border border-outline-variant font-mono text-headline-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none tabular-nums"
                        />
                      </div>
                      {mobileError && (
                        <p role="alert" className="font-body text-body-sm text-error">
                          Please enter a valid 10-digit Indian mobile number.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-gutter-sm">
                      <button
                        type="button"
                        onClick={handleSendPatientOtp}
                        className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-xl bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg font-bold shadow-md transition-colors"
                      >
                        <span>Send OTP (ओटीपी भेजें)</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDemoPatientBypass}
                        className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-xl bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low font-label text-label-md font-semibold transition-colors"
                      >
                        <Bolt className="w-4 h-4 text-primary" />
                        <span>Quick Demo Bypass (Ramesh Kumar, 34M)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Patient Step 2: 6-Digit OTP */}
                {patientStep === 2 && (
                  <div className="flex flex-col gap-gutter-lg animate-bubble">
                    <div className="flex items-start justify-between gap-gutter-md">
                      <div>
                        <h2 className="font-headline text-headline-md text-on-surface font-bold">
                          Enter 6-Digit OTP (ओटीपी दर्ज करें)
                        </h2>
                        <p className="font-body text-body-md text-on-surface-variant">
                          Sent via SMS to{' '}
                          <span className="font-mono text-on-surface font-semibold">
                            +91 {mobile}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPatientStep(1)}
                        className="font-label text-label-sm text-primary hover:underline shrink-0"
                      >
                        Edit mobile
                      </button>
                    </div>

                    <div className="flex flex-col gap-gutter-sm">
                      <label className="font-label text-label-md text-on-surface font-semibold">
                        Verification Code (सत्यापन कोड)
                      </label>
                      <div className="grid grid-cols-6 gap-gutter-sm">
                        {otpDigits.map((digit, idx) => (
                          <input
                            key={idx}
                            id={`patient-otp-${idx}`}
                            name={`otp-${idx}`}
                            aria-label={`OTP digit ${idx + 1}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\D/g, '').slice(-1);
                              const next = [...otpDigits];
                              next[idx] = val;
                              setOtpDigits(next);
                              setOtpError('');
                            }}
                            className="h-13 w-full text-center rounded-xl bg-surface-container-lowest border border-outline-variant font-mono text-headline-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none tabular-nums font-bold"
                          />
                        ))}
                      </div>
                      {otpError && (
                        <p role="alert" className="font-body text-body-sm text-error">
                          {otpError}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-gutter-xs">
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          Resend OTP in{' '}
                          <strong className="font-mono text-on-surface">
                            00:{otpTimer < 10 ? '0' + otpTimer : otpTimer}
                          </strong>
                        </span>
                        {otpTimer === 0 ? (
                          <button
                            type="button"
                            onClick={() => setOtpTimer(30)}
                            className="font-label text-label-sm text-primary hover:underline font-semibold"
                          >
                            Resend OTP
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setOtpDigits(['1', '2', '3', '4', '5', '6'])}
                            className="text-label-sm text-primary font-mono hover:underline"
                          >
                            Fill 123456
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleVerifyPatientOtp}
                      className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-xl bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg font-bold shadow-md transition-colors"
                    >
                      <span>Verify &amp; Continue →</span>
                    </button>
                  </div>
                )}

                {/* Patient Step 3: Demographics */}
                {patientStep === 3 && (
                  <div className="flex flex-col gap-gutter-lg animate-bubble">
                    <div>
                      <h2 className="font-headline text-headline-md text-on-surface font-bold">
                        Basic Details (प्राथमिक विवरण)
                      </h2>
                      <p className="font-body text-body-md text-on-surface-variant">
                        Helps Dr. Rajesh Mehta prepare your OPD chart before consultation.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                      <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface font-semibold">
                          Full Name (पूरा नाम)
                        </span>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Ramesh Kumar"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface font-semibold">
                          Age (उम्र)
                        </span>
                        <input
                          type="number"
                          min="1"
                          max="120"
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface font-semibold">
                        Gender (लिंग)
                      </span>
                      <div className="grid grid-cols-3 gap-gutter-sm">
                        {['Male / पुरुष', 'Female / महिला', 'Other / अन्य'].map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGender(g)}
                            className={`py-2.5 px-3 rounded-xl border font-label text-label-md transition-all ${
                              gender === g
                                ? 'border-primary bg-primary-container text-on-primary-container font-bold'
                                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCompletePatientOnboarding}
                      className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-xl bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg font-bold shadow-md transition-colors"
                    >
                      <span>Start Voice Check-In (शुरू करें) →</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* PANEL 2: DOCTOR AUTH & NMC VERIFICATION */}
            {role === 'doctor' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleDoctorLogin();
                }}
                className="flex flex-col gap-gutter-lg animate-bubble"
              >
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface font-bold">
                    Physician Sign-In &amp; NMC Check
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Verify your Medical Council Registration to access OPD Room #3.
                  </p>
                </div>

                {/* Email & Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label htmlFor="doctor-email" className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface font-semibold">
                      Physician Email
                    </span>
                    <input
                      id="doctor-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      value={doctorEmail}
                      onChange={(e) => setDoctorEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                    />
                  </label>

                  <label htmlFor="doctor-password" className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface font-semibold">
                      Password
                    </span>
                    <div className="relative flex items-center">
                      <input
                        id="doctor-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={doctorPassword}
                        onChange={(e) => setDoctorPassword(e.target.value)}
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-2.5 text-outline hover:text-on-surface"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </label>
                </div>

                {/* Medical Council Verification Block */}
                <div className="rounded-xl bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                    <span className="font-label text-label-md text-on-surface font-semibold">
                      Medical Council Registration
                    </span>
                    <span
                      role="status"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm font-semibold border ${
                        isDoctorVerified
                          ? 'bg-routine-container text-on-routine-container border-routine/40'
                          : 'bg-surface-container text-on-surface-variant border-outline-variant'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isDoctorVerified ? 'bg-routine' : 'bg-outline'
                        }`}
                      />
                      <span>{isDoctorVerified ? 'NMC Verified' : 'Pending Check'}</span>
                    </span>
                  </div>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Registering Medical Council
                    </span>
                    <select
                      value={council}
                      onChange={(e) => setCouncil(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                    >
                      <option value="Delhi Medical Council">Delhi Medical Council</option>
                      <option value="National Medical Commission (NMC)">
                        National Medical Commission (NMC)
                      </option>
                      <option value="Maharashtra Medical Council">
                        Maharashtra Medical Council
                      </option>
                      <option value="Karnataka Medical Council">
                        Karnataka Medical Council
                      </option>
                      <option value="Rajasthan Medical Council">
                        Rajasthan Medical Council
                      </option>
                    </select>
                  </label>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="reg-number"
                      className="font-body text-body-sm text-on-surface-variant"
                    >
                      Registration Number (पंजीकरण संख्या)
                    </label>
                    <div className="flex items-stretch gap-gutter-sm">
                      <input
                        id="reg-number"
                        type="text"
                        value={regNumber}
                        onChange={(e) => {
                          setRegNumber(e.target.value);
                          setIsDoctorVerified(false);
                        }}
                        placeholder="e.g. MCI-2018-847291"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyLicense}
                        disabled={isVerifying}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-label text-label-md font-semibold transition-colors shrink-0 shadow-xs"
                      >
                        <Verified className="w-4 h-4" />
                        <span>{isVerifying ? 'Checking...' : 'Verify License'}</span>
                      </button>
                    </div>
                    {doctorError && (
                      <p className="font-body text-body-sm text-error mt-1">{doctorError}</p>
                    )}
                  </div>

                  {/* Credential Badge Card (Revealed on Verified) */}
                  {isDoctorVerified && (
                    <div className="rounded-xl bg-routine-container border border-routine/40 p-gutter-md flex items-center justify-between gap-gutter-md animate-bubble">
                      <div className="flex items-center gap-gutter-md">
                        <div className="w-10 h-10 rounded-full bg-routine text-on-routine flex items-center justify-center shrink-0">
                          <CheckCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-title text-title-md text-on-routine-container font-bold">
                            Dr. Rajesh Mehta, MBBS, MD
                          </p>
                          <p className="font-mono text-mono-sm text-on-routine-container font-medium">
                            {regNumber} · {council}
                          </p>
                        </div>
                      </div>
                      <span className="font-devanagari text-devanagari-sm text-on-routine-container font-bold shrink-0">
                        सत्यापित चिकित्सक ✅
                      </span>
                    </div>
                  )}
                </div>

                {/* Primary CTA */}
                <div className="flex flex-col gap-gutter-sm">
                  <button
                    type="button"
                    onClick={handleDoctorLogin}
                    disabled={!isDoctorVerified}
                    className={`w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-xl font-label text-label-lg font-bold transition-all shadow-md ${
                      isDoctorVerified
                        ? 'bg-primary text-on-primary hover:bg-on-primary-container cursor-pointer'
                        : 'bg-surface-container-high text-outline cursor-not-allowed opacity-60'
                    }`}
                  >
                    <span>Enter OPD Dashboard (ओपीडी में प्रवेश) →</span>
                  </button>

                  <div className="flex items-center justify-between pt-gutter-xs">
                    <button
                      type="button"
                      onClick={handleDemoDoctorBypass}
                      className="font-label text-label-md text-primary hover:underline font-semibold"
                    >
                      Quick Demo Doctor Bypass
                    </button>
                    <span className="font-mono text-label-xs text-outline">
                      NMC Sandbox Auth
                    </span>
                  </div>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
