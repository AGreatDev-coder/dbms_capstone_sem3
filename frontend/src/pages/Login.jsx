import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Input, Select } from '../components/common/FormControls';
import { Button } from '../components/common/Button';
import api from '../services/api';
import {
  LogIn,
  UserPlus,
  ShieldCheck,
  Heart,
  Activity,
  Users,
  Shield,
  CheckCircle,
  AlertCircle,
  Mail,
  Clock,
  ArrowRight
} from 'lucide-react';

const Login = () => {
  const { login, quickLogin, register } = useAuth();
  const navigate = useNavigate();

  // Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState('login');

  // Login form state
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Post-registration submission state modal
  const [registeredNotice, setRegisteredNotice] = useState(null);

  // Hospital options for dropdown
  const [hospitals, setHospitals] = useState([
    { hospital_id: 1, hospital_name: 'All India Institute of Medical Sciences (AIIMS)', city: 'New Delhi' },
    { hospital_id: 2, hospital_name: 'Apollo Multispeciality Hospital', city: 'Chennai' },
    { hospital_id: 3, hospital_name: 'Fortis Memorial Research Institute', city: 'Gurugram' },
    { hospital_id: 4, hospital_name: 'Max Super Speciality Hospital', city: 'New Delhi' },
    { hospital_id: 5, hospital_name: 'Christian Medical College (CMC)', city: 'Vellore' },
    { hospital_id: 6, hospital_name: 'Postgraduate Institute of Medical Education and Research (PGIMER)', city: 'Chandigarh' },
  ]);

  // Unified Registration Form State
  const [formData, setFormData] = useState({
    role: 'DONOR',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    first_name: '',
    last_name: '',
    date_of_birth: '1996-06-15',
    gender: 'MALE',
    phone: '',
    city: 'New Delhi',
    state: 'Delhi',
    blood_group: 'O+',
    address: '',
    // Donor specific
    donor_type: 'BLOOD',
    medical_history_notes: 'Willing and eligible voluntary donor.',
    // Patient specific
    hospital_id: 1,
    medical_status: 'STABLE',
    medical_notes: 'Under observation and inpatient care.',
    // Staff & Admin specific
    department: 'Transfusion Medicine',
    job_title: 'Clinical Phlebotomist',
  });

  useEffect(() => {
    api.get('/hospitals/options')
      .then((res) => {
        if (res.data?.hospitals && res.data.hospitals.length > 0) {
          setHospitals(res.data.hospitals);
        }
      })
      .catch(() => {});
  }, []);

  const personas = [
    {
      username: 'developer',
      role: 'DEVELOPER',
      name: 'System Developer',
      facility: 'Universal System Grid',
      scope: 'Universal data access across all hospitals, full write permissions, authorizes Hospital Admins',
    },
    {
      username: 'admin',
      role: 'ADMIN',
      name: 'Dr. Vikram Sharma',
      facility: 'AIIMS New Delhi',
      scope: 'AIIMS hospital admin, authorises local Staff and Patients, hospital-scoped ledger',
    },
    {
      username: 'staff_priya',
      role: 'STAFF',
      name: 'Dr. Priya Sundaram',
      facility: 'Apollo Multispeciality',
      scope: 'Apollo hospital staff, authorizes Patients & Donors, transfusion allocations',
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
    const res = await quickLogin(uname);
    setLoading(false);
    if (res.success) {
      navigate('/');
    } else {
      setError(res.message);
    }
  };

  const handleUnifiedRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.password || formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please enter the same password in both fields.');
      return;
    }

    setLoading(true);
    const { confirmPassword, ...submitPayload } = formData;
    const res = await register(submitPayload);
    setLoading(false);

    if (res.success) {
      setRegisteredNotice({
        role: formData.role,
        fullName: `${formData.first_name} ${formData.last_name}`,
        email: formData.email,
        username: formData.username,
        message: res.message,
      });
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
              <span>Access Control</span>
              <span className="text-ink">Dual RBAC + Multi-Tier Authorization</span>
            </div>
            <div className="flex justify-between py-1 border-b border-rule/50">
              <span>Security Policy</span>
              <span className="text-ink">Admin/Staff Verified Dispatch</span>
            </div>
            <div className="flex justify-between py-1">
              <span>Record Persistence</span>
              <span className="text-blood font-semibold">100% Relational Engine</span>
            </div>
          </div>

          {/* Institutional Workflow Hierarchy Note */}
          <div className="p-3 border border-rule bg-surface/70 rounded-[2px] space-y-1.5 text-[11px]">
            <p className="font-mono uppercase font-bold text-ink text-[10px] tracking-wider flex items-center space-x-1">
              <Shield className="w-3.5 h-3.5 text-blood" />
              <span>Hierarchical Verification Protocol</span>
            </p>
            <ul className="text-muted space-y-1 list-disc list-inside">
              <li><strong>Donor & Patient:</strong> Verified by Hospital Staff/Admin</li>
              <li><strong>Hospital Staff:</strong> Authorized by Hospital Admin</li>
              <li><strong>Hospital Admin:</strong> Authorized by System Developer</li>
            </ul>
          </div>
        </div>

        {/* Right Form Container */}
        <div className="md:col-span-7 bg-surface border border-rule p-6 rounded-[2px] shadow-sm space-y-5">
          {/* Top Auth Mode Tabs */}
          <div className="border-b border-rule flex space-x-2 pb-2">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setError(''); }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-[2px] transition-colors ${
                authMode === 'login'
                  ? 'bg-ink text-white font-semibold'
                  : 'text-muted hover:text-ink bg-paper'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => { setAuthMode('register'); setError(''); }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-[2px] transition-colors ${
                authMode === 'register'
                  ? 'bg-blood text-white font-semibold'
                  : 'text-muted hover:text-ink bg-paper'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register New User (All Roles)</span>
            </button>
          </div>

          {error && (
            <div className="p-3 border border-blood/30 bg-blood-soft/20 text-blood font-mono text-xs rounded-[2px] flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* MODE 1: STANDARD SIGN IN */}
          {authMode === 'login' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-xl text-ink font-medium">Access Records</h2>
                <p className="text-xs text-muted mt-0.5">
                  Sign in with your authorized username & password, or select an evaluation role below.
                </p>
              </div>

              <form onSubmit={handleManualLogin} className="space-y-3.5">
                <Input
                  label="Username or Institutional Identifier"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin, staff_priya, donor_rahul"
                />

                <Input
                  label="Password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  helperText="Use the password you set during registration (once approved), or Password@123 for demo accounts."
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

          {/* MODE 2: SINGLE UNIFIED REGISTRATION PAGE */}
          {authMode === 'register' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-xl text-ink font-medium">Single Institutional Registration</h2>
                <p className="text-xs text-muted mt-0.5">
                  Select your role and set your own password. Your record is permanently saved, and you can sign in repeatedly with this password once your designated authority grants access.
                </p>
              </div>

              {/* Registration Success Receipt Alert */}
              {registeredNotice ? (
                <div className="p-4 border border-emerald-300 bg-emerald-50 rounded-[2px] space-y-3 font-sans">
                  <div className="flex items-start space-x-2.5">
                    <CheckCircle className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-emerald-900 text-xs uppercase tracking-wider font-mono">
                        Registration Recorded Permanently
                      </h4>
                      <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                        {registeredNotice.message}
                      </p>
                    </div>
                  </div>

                  <div className="bg-surface border border-emerald-200 p-3 rounded-[2px] font-mono text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-muted">Registered Role:</span>
                      <span className="font-bold text-blood">{registeredNotice.role}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Applicant Name:</span>
                      <span className="text-ink font-medium">{registeredNotice.fullName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Username:</span>
                      <span className="text-ink font-semibold">{registeredNotice.username}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Registered Email:</span>
                      <span className="text-ink">{registeredNotice.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Login Password:</span>
                      <span className="text-ink">Your chosen password (locked until approved)</span>
                    </div>
                    <div className="flex justify-between text-blood font-semibold pt-1 border-t border-rule/50">
                      <span>Status:</span>
                      <span>PENDING ADMINISTRATIVE APPROVAL</span>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-1">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setRegisteredNotice(null);
                        setAuthMode('login');
                      }}
                    >
                      Back to Sign In
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleUnifiedRegister} className="space-y-3.5">
                  {/* Step 1: Role Selection */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-mono font-medium text-ink uppercase tracking-wider">
                      Select Registration Role *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'DONOR', label: 'Donor', icon: Heart, desc: 'Blood / Organ' },
                        { id: 'PATIENT', label: 'Patient', icon: Activity, desc: 'Care Recipient' },
                        { id: 'STAFF', label: 'Hospital Staff', icon: Users, desc: 'Doctor, Nurse, Tech' },
                        { id: 'ADMIN', label: 'Hospital Admin', icon: Shield, desc: 'Facility In-Charge' },
                      ].map((item) => {
                        const Icon = item.icon;
                        const isSelected = formData.role === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, role: item.id })}
                            className={`p-2.5 text-left border rounded-[2px] transition-all flex flex-col justify-between ${
                              isSelected
                                ? 'border-blood bg-blood-soft/20 text-ink shadow-sm'
                                : 'border-rule bg-paper hover:bg-surface text-muted'
                            }`}
                          >
                            <div className="flex items-center space-x-1.5">
                              <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-blood' : 'text-muted'}`} />
                              <span className={`text-xs font-semibold ${isSelected ? 'text-ink' : 'text-muted'}`}>
                                {item.label}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-muted mt-1">{item.desc}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Role Authorization Context Banner */}
                    <div className="p-2 border border-rule bg-paper text-[11px] text-muted font-mono flex items-center space-x-2 rounded-[2px]">
                      <Clock className="w-3.5 h-3.5 text-blood shrink-0" />
                      <span>
                        {formData.role === 'ADMIN'
                          ? 'Hospital Administrator requests are authorized by the Universal System Developer.'
                          : formData.role === 'STAFF'
                          ? 'Staff requests are authorized by the Hospital Administrator of that facility.'
                          : 'Donor and Patient requests are verified by Hospital Staff or Administration.'}
                      </span>
                    </div>
                  </div>

                  {/* Demographic Fields (All Roles) */}
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="First Name *"
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      placeholder="e.g. Priya"
                    />
                    <Input
                      label="Last Name *"
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                      placeholder="e.g. Sundaram"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Username *"
                      required
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      placeholder="e.g. priya_s"
                    />
                    <Input
                      label="Email Address *"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="priya@hospital.org"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Choose Password *"
                      type="password"
                      required
                      minLength={6}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Min. 6 characters"
                    />
                    <Input
                      label="Confirm Password *"
                      type="password"
                      required
                      minLength={6}
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      placeholder="Re-enter password"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <Select
                      label="Blood Group *"
                      value={formData.blood_group}
                      onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
                    >
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </Select>

                    <Select
                      label="Gender"
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    >
                      <option value="FEMALE">Female</option>
                      <option value="MALE">Male</option>
                      <option value="OTHER">Other</option>
                    </Select>

                    <Input
                      label="Contact Phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91-9876543210"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Date of Birth"
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    />
                    <Input
                      label="City / Jurisdiction"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="New Delhi"
                    />
                  </div>

                  {/* DYNAMIC ROLE-SPECIFIC FIELDS */}
                  {/* Role = DONOR */}
                  {formData.role === 'DONOR' && (
                    <div className="p-3 border border-rule bg-paper space-y-3 rounded-[2px]">
                      <p className="font-mono text-[10px] uppercase font-bold text-ink">
                        Donor Registry Attributes
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <Select
                          label="Donor Modality *"
                          value={formData.donor_type}
                          onChange={(e) => setFormData({ ...formData, donor_type: e.target.value })}
                        >
                          <option value="BLOOD">Voluntary Blood Donor</option>
                          <option value="ORGAN">Organ Donor (Pledged)</option>
                          <option value="BOTH">Blood & Organ Donor</option>
                        </Select>

                        <Input
                          label="Medical Notes / Health Remarks"
                          value={formData.medical_history_notes}
                          onChange={(e) => setFormData({ ...formData, medical_history_notes: e.target.value })}
                          placeholder="No prior chronic illnesses"
                        />
                      </div>
                    </div>
                  )}

                  {/* Role = PATIENT */}
                  {formData.role === 'PATIENT' && (
                    <div className="p-3 border border-rule bg-paper space-y-3 rounded-[2px]">
                      <p className="font-mono text-[10px] uppercase font-bold text-ink">
                        Patient Inpatient Admission Link
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <Select
                          label="Admitting Hospital Facility *"
                          value={formData.hospital_id}
                          onChange={(e) => setFormData({ ...formData, hospital_id: parseInt(e.target.value, 10) })}
                        >
                          {hospitals.map((h) => (
                            <option key={h.hospital_id} value={h.hospital_id}>
                              {h.hospital_name} ({h.city})
                            </option>
                          ))}
                        </Select>

                        <Select
                          label="Clinical Status"
                          value={formData.medical_status}
                          onChange={(e) => setFormData({ ...formData, medical_status: e.target.value })}
                        >
                          <option value="STABLE">Stable Inpatient</option>
                          <option value="CRITICAL">Critical Priority</option>
                          <option value="RECOVERING">Recovering / Post-Op</option>
                        </Select>
                      </div>
                    </div>
                  )}

                  {/* Role = STAFF or ADMIN */}
                  {(formData.role === 'STAFF' || formData.role === 'ADMIN') && (
                    <div className="p-3 border border-rule bg-paper space-y-3 rounded-[2px]">
                      <p className="font-mono text-[10px] uppercase font-bold text-ink">
                        {formData.role === 'ADMIN' ? 'Hospital Administration Credentials' : 'Staff Clinical Assignment'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Select
                          label="Hospital Facility *"
                          value={formData.hospital_id}
                          onChange={(e) => setFormData({ ...formData, hospital_id: parseInt(e.target.value, 10) })}
                        >
                          {hospitals.map((h) => (
                            <option key={h.hospital_id} value={h.hospital_id}>
                              {h.hospital_name} ({h.city})
                            </option>
                          ))}
                        </Select>

                        <Input
                          label="Department *"
                          required
                          value={formData.department}
                          onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                          placeholder={formData.role === 'ADMIN' ? 'Medical Administration' : 'Transfusion Medicine'}
                        />

                        <Input
                          label="Designation / Job Title *"
                          required
                          value={formData.job_title}
                          onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                          placeholder={formData.role === 'ADMIN' ? 'Chief Medical Superintendent' : 'Senior Phlebotomist'}
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={loading}
                      className="w-full bg-blood hover:bg-blood-hover"
                    >
                      Submit Registration for Administrative Authorization
                    </Button>
                  </div>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="text-xs text-muted hover:text-ink underline underline-offset-2"
                    >
                      Already have an approved account? Back to Sign In
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
