import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Input, Select } from '../components/common/FormControls';
import { Button } from '../components/common/Button';
import api from '../services/api';
import { Heart, UserPlus, LogIn, Activity, ShieldCheck } from 'lucide-react';

const Login = () => {
  const { login, quickLogin, registerDonor, registerPatient } = useAuth();
  const navigate = useNavigate();

  // Mode: 'login' | 'register-donor' | 'register-patient'
  const [authMode, setAuthMode] = useState('login');

  // Login form state
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Hospital options for Patient registration
  const [hospitals, setHospitals] = useState([
    { hospital_id: 1, hospital_name: 'All India Institute of Medical Sciences (AIIMS)', city: 'New Delhi' },
    { hospital_id: 2, hospital_name: 'Apollo Multispeciality Hospital', city: 'Chennai' },
    { hospital_id: 3, hospital_name: 'Fortis Memorial Research Institute', city: 'Gurugram' },
    { hospital_id: 4, hospital_name: 'Max Super Speciality Hospital', city: 'New Delhi' },
    { hospital_id: 5, hospital_name: 'Christian Medical College (CMC)', city: 'Vellore' },
    { hospital_id: 6, hospital_name: 'Postgraduate Institute of Medical Education and Research (PGIMER)', city: 'Chandigarh' },
  ]);

  // Donor Registration form state
  const [donorForm, setDonorForm] = useState({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    date_of_birth: '1998-05-15',
    gender: 'MALE',
    phone: '',
    city: 'New Delhi',
    state: 'Delhi',
    blood_group: 'O+',
    donor_type: 'BLOOD',
    availability_status: 'AVAILABLE',
    medical_history_notes: 'Fit and willing voluntary donor.',
  });

  // Patient Registration form state
  const [patientForm, setPatientForm] = useState({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    date_of_birth: '1992-08-20',
    gender: 'FEMALE',
    phone: '',
    city: 'New Delhi',
    state: 'Delhi',
    blood_group: 'B+',
    hospital_id: 1,
    medical_status: 'STABLE',
    medical_notes: 'Under physician care and evaluation.',
  });

  useEffect(() => {
    // Fetch live hospital options if available
    api.get('/hospitals/options')
      .then((res) => {
        if (res.data && res.data.hospitals && res.data.hospitals.length > 0) {
          setHospitals(res.data.hospitals);
        }
      })
      .catch(() => {
        // Fallback to static list
      });
  }, []);

  const personas = [
    {
      username: 'developer',
      role: 'DEVELOPER',
      name: 'System Developer',
      facility: 'Universal System Grid',
      scope: 'Universal data access across all hospitals, full write permissions, schema & system orchestration',
    },
    {
      username: 'admin',
      role: 'ADMIN',
      name: 'Dr. Vikram Sharma',
      facility: 'AIIMS New Delhi',
      scope: 'AIIMS hospital admin, local ward management, staff hierarchy supervision (Hospital-scoped)',
    },
    {
      username: 'staff_priya',
      role: 'STAFF',
      name: 'Dr. Priya Sundaram',
      facility: 'Apollo Multispeciality',
      scope: 'Apollo hospital staff, patient intake, transfusion allocations, phlebotomy (Hospital-scoped)',
    },
    {
      username: 'donor_rahul',
      role: 'DONOR',
      name: 'Rahul Deshmukh (O-)',
      facility: 'Community Registry',
      scope: 'Donation history ledger, camp registrations, organ pledge',
    },
    {
      username: 'patient_krishna',
      role: 'PATIENT',
      name: 'Krishna Kapoor (AB-)',
      facility: 'Cardiovascular Care',
      scope: 'Inpatient #20001 status, transfusion requisition tracking',
    },
  ];

  const handleManualLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    const res = await login(username, password);
    setLoading(false);

    if (res.success) {
      navigate('/');
    } else {
      setError(res.message);
    }
  };

  const handleSelectPersona = async (uname) => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    const res = await quickLogin(uname);
    setLoading(false);
    if (res.success) {
      navigate('/');
    } else {
      setError(res.message);
    }
  };

  const handleDonorRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    const res = await registerDonor(donorForm);
    setLoading(false);

    if (res.success) {
      setSuccessMsg(res.message || 'Donor registration successful!');
      setTimeout(() => navigate('/'), 800);
    } else {
      setError(res.message);
    }
  };

  const handlePatientRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    const res = await registerPatient(patientForm);
    setLoading(false);

    if (res.success) {
      setSuccessMsg(res.message || 'Patient registration successful!');
      setTimeout(() => navigate('/'), 800);
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Editorial Statement */}
        <div className="md:col-span-5 space-y-4 pt-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Healthcare DBMS Capstone Platform
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-ink font-semibold leading-tight tracking-tight">
            LIFE<span className="text-blood">–LINK</span>
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            Centralized blood bank and organ donor network management system.
            A 3NF normalized relational schema enforcing multi-attribute specialization,
            ACID row-locking transactions, and perishable inventory rules on MySQL 8.0.
          </p>

          <div className="pt-4 border-t border-rule space-y-2 text-[11px] text-muted font-mono">
            <div className="flex justify-between py-1 border-b border-rule/50">
              <span>Database Engine</span>
              <span className="text-ink">MySQL 8.0.x (InnoDB)</span>
            </div>
            <div className="flex justify-between py-1 border-b border-rule/50">
              <span>Authentication</span>
              <span className="text-ink">Stateless JWT + Dual RBAC</span>
            </div>
            <div className="flex justify-between py-1 border-b border-rule/50">
              <span>Supported Roles</span>
              <span className="text-ink">DEVELOPER, ADMIN, STAFF, DONOR, PATIENT</span>
            </div>
            <div className="flex justify-between py-1">
              <span>Self-Service Portals</span>
              <span className="text-blood font-semibold">Active (Donor & Patient)</span>
            </div>
          </div>
        </div>

        {/* Right Form Container */}
        <div className="md:col-span-7 bg-surface border border-rule p-6 rounded-[2px] shadow-sm space-y-5">
          {/* Top Auth Mode Tabs */}
          <div className="border-b border-rule flex space-x-1 pb-1">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setError(''); setSuccessMsg(''); }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-t-[2px] transition-colors ${
                authMode === 'login'
                  ? 'border-b-2 border-blood text-ink font-semibold bg-paper'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <LogIn className="w-3.5 h-3.5 text-blood" />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => { setAuthMode('register-donor'); setError(''); setSuccessMsg(''); }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-t-[2px] transition-colors ${
                authMode === 'register-donor'
                  ? 'border-b-2 border-blood text-ink font-semibold bg-paper'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-blood" />
              <span>Register Donor</span>
            </button>

            <button
              type="button"
              onClick={() => { setAuthMode('register-patient'); setError(''); setSuccessMsg(''); }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-t-[2px] transition-colors ${
                authMode === 'register-patient'
                  ? 'border-b-2 border-blood text-ink font-semibold bg-paper'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-blood" />
              <span>Register Patient</span>
            </button>
          </div>

          {error && (
            <div className="p-3 border border-blood/30 bg-blood-soft/20 text-blood font-mono text-xs rounded-[2px]">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 border border-emerald-300 bg-emerald-50 text-emerald-800 font-mono text-xs rounded-[2px]">
              {successMsg}
            </div>
          )}

          {/* MODE 1: STANDARD SIGN IN */}
          {authMode === 'login' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-xl text-ink font-medium">Access Records</h2>
                <p className="text-xs text-muted mt-0.5">
                  Sign in with your username & password, or select an evaluation role below.
                </p>
              </div>

              <form onSubmit={handleManualLogin} className="space-y-3.5">
                <Input
                  label="Username or System Identifier"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin, donor_rahul, patient_krishna"
                />

                <Input
                  label="Password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  helperText="Default password: Password@123"
                />

                <div className="pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={loading}
                    className="w-full"
                  >
                    Authenticate Session
                  </Button>
                </div>
              </form>

              {/* Demonstration Accounts Plain Table */}
              <div className="pt-4 border-t border-rule space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                    Evaluation Roster (One-Click)
                  </p>
                  <span className="text-[10px] font-mono text-muted">Password@123</span>
                </div>

                <div className="border border-rule rounded-[2px] overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-paper border-b border-rule text-muted uppercase text-[10px] font-mono tracking-wider">
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3">Official / User</th>
                        <th className="py-2 px-3">Facility / Scope</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule bg-surface font-mono">
                      {personas.map((p) => (
                        <tr key={p.username} className="hover:bg-paper transition-colors">
                          <td className="py-2 px-3 font-semibold text-ink">
                            <span className={`inline-block ${p.role === 'ADMIN' ? 'text-blood' : p.role === 'DONOR' ? 'text-red-600' : p.role === 'PATIENT' ? 'text-blue-600' : 'text-ink'}`}>
                              {p.role}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-sans text-ink">
                            <div>{p.name}</div>
                            <div className="text-[10px] font-mono text-muted">{p.username}</div>
                          </td>
                          <td className="py-2 px-3 font-sans text-muted text-[11px]">
                            {p.facility}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleSelectPersona(p.username)}
                              disabled={loading}
                              className="text-blood hover:text-blood-hover font-sans text-xs underline underline-offset-2 font-medium"
                            >
                              Sign in
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* MODE 2: REGISTER AS DONOR */}
          {authMode === 'register-donor' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-xl text-ink font-medium">Donor Self-Registration</h2>
                <p className="text-xs text-muted mt-0.5">
                  Create an institutional donor identity. You will be able to schedule blood donations, track camp logs, and pledge organs.
                </p>
              </div>

              <form onSubmit={handleDonorRegister} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="First Name *"
                    required
                    value={donorForm.first_name}
                    onChange={(e) => setDonorForm({ ...donorForm, first_name: e.target.value })}
                    placeholder="Rahul"
                  />
                  <Input
                    label="Last Name *"
                    required
                    value={donorForm.last_name}
                    onChange={(e) => setDonorForm({ ...donorForm, last_name: e.target.value })}
                    placeholder="Deshmukh"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Username *"
                    required
                    value={donorForm.username}
                    onChange={(e) => setDonorForm({ ...donorForm, username: e.target.value })}
                    placeholder="e.g. rahul_d"
                  />
                  <Input
                    label="Email Address *"
                    type="email"
                    required
                    value={donorForm.email}
                    onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })}
                    placeholder="rahul@example.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Password *"
                    type="password"
                    required
                    value={donorForm.password}
                    onChange={(e) => setDonorForm({ ...donorForm, password: e.target.value })}
                    placeholder="Create a password"
                  />
                  <Input
                    label="Contact Phone"
                    type="tel"
                    value={donorForm.phone}
                    onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })}
                    placeholder="+91-9876543210"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <Select
                    label="Blood Group *"
                    value={donorForm.blood_group}
                    onChange={(e) => setDonorForm({ ...donorForm, blood_group: e.target.value })}
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </Select>

                  <Select
                    label="Donor Type *"
                    value={donorForm.donor_type}
                    onChange={(e) => setDonorForm({ ...donorForm, donor_type: e.target.value })}
                  >
                    <option value="BLOOD">Blood Donor</option>
                    <option value="ORGAN">Organ Donor</option>
                    <option value="BOTH">Blood & Organ</option>
                  </Select>

                  <Select
                    label="Gender"
                    value={donorForm.gender}
                    onChange={(e) => setDonorForm({ ...donorForm, gender: e.target.value })}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Date of Birth"
                    type="date"
                    value={donorForm.date_of_birth}
                    onChange={(e) => setDonorForm({ ...donorForm, date_of_birth: e.target.value })}
                  />
                  <Input
                    label="City"
                    value={donorForm.city}
                    onChange={(e) => setDonorForm({ ...donorForm, city: e.target.value })}
                    placeholder="New Delhi"
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={loading}
                    className="w-full bg-blood hover:bg-blood-hover"
                  >
                    Complete Donor Registration & Log In
                  </Button>
                </div>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="text-xs text-muted hover:text-ink underline underline-offset-2"
                  >
                    Already have an account? Back to Sign In
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* MODE 3: REGISTER AS PATIENT */}
          {authMode === 'register-patient' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-xl text-ink font-medium">Patient Care Registration</h2>
                <p className="text-xs text-muted mt-0.5">
                  Register as an admitted or outpatient care recipient to submit blood unit requisitions and track organ waitlist status.
                </p>
              </div>

              <form onSubmit={handlePatientRegister} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="First Name *"
                    required
                    value={patientForm.first_name}
                    onChange={(e) => setPatientForm({ ...patientForm, first_name: e.target.value })}
                    placeholder="Priya"
                  />
                  <Input
                    label="Last Name *"
                    required
                    value={patientForm.last_name}
                    onChange={(e) => setPatientForm({ ...patientForm, last_name: e.target.value })}
                    placeholder="Chopra"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Username *"
                    required
                    value={patientForm.username}
                    onChange={(e) => setPatientForm({ ...patientForm, username: e.target.value })}
                    placeholder="e.g. priya_c"
                  />
                  <Input
                    label="Email Address *"
                    type="email"
                    required
                    value={patientForm.email}
                    onChange={(e) => setPatientForm({ ...patientForm, email: e.target.value })}
                    placeholder="priya@example.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Password *"
                    type="password"
                    required
                    value={patientForm.password}
                    onChange={(e) => setPatientForm({ ...patientForm, password: e.target.value })}
                    placeholder="Create a password"
                  />
                  <Input
                    label="Contact Phone"
                    type="tel"
                    value={patientForm.phone}
                    onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                    placeholder="+91-9876543210"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <Select
                    label="Blood Group *"
                    value={patientForm.blood_group}
                    onChange={(e) => setPatientForm({ ...patientForm, blood_group: e.target.value })}
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </Select>

                  <Select
                    label="Medical Status"
                    value={patientForm.medical_status}
                    onChange={(e) => setPatientForm({ ...patientForm, medical_status: e.target.value })}
                  >
                    <option value="STABLE">Stable</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="RECOVERING">Recovering</option>
                  </Select>

                  <Select
                    label="Gender"
                    value={patientForm.gender}
                    onChange={(e) => setPatientForm({ ...patientForm, gender: e.target.value })}
                  >
                    <option value="FEMALE">Female</option>
                    <option value="MALE">Male</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </div>

                <Select
                  label="Hospital / Medical Facility *"
                  value={patientForm.hospital_id}
                  onChange={(e) => setPatientForm({ ...patientForm, hospital_id: parseInt(e.target.value, 10) })}
                >
                  {hospitals.map((h) => (
                    <option key={h.hospital_id} value={h.hospital_id}>
                      {h.hospital_name} ({h.city})
                    </option>
                  ))}
                </Select>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Date of Birth"
                    type="date"
                    value={patientForm.date_of_birth}
                    onChange={(e) => setPatientForm({ ...patientForm, date_of_birth: e.target.value })}
                  />
                  <Input
                    label="City"
                    value={patientForm.city}
                    onChange={(e) => setPatientForm({ ...patientForm, city: e.target.value })}
                    placeholder="New Delhi"
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={loading}
                    className="w-full"
                  >
                    Complete Patient Registration & Log In
                  </Button>
                </div>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="text-xs text-muted hover:text-ink underline underline-offset-2"
                  >
                    Already have an account? Back to Sign In
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
