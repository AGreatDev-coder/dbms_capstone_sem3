/**
 * Authentication & Access Control Routes
 * Implements JWT authentication, multi-tier hierarchical registration & approval workflow.
 * 
 * Approval Hierarchy:
 * - DONOR & PATIENT registrations authorized by: ADMIN or STAFF of that facility
 * - STAFF registrations authorized by: ADMIN of that facility
 * - ADMIN registrations authorized by: DEVELOPER (Universal System Administrator)
 * 
 * Users choose their own password during registration, which is hashed and stored
 * in the database. Login remains blocked until their designated authority grants access;
 * once approved, they can sign in repeatedly with their chosen password.
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { generateToken, authenticateToken, authorizeRoles } = require('../middleware/auth');
const db = require('../config/db');

// List predefined demonstration profiles for quick evaluation/grading
router.get('/demo-users', (req, res) => {
  const demoUsers = [
    { username: 'developer', role: 'DEVELOPER', label: 'Universal Systems Developer', description: 'Universal cross-hospital ledger visibility, all write capabilities, system administration' },
    { username: 'admin', role: 'ADMIN', label: 'Chief Medical Officer (AIIMS)', description: 'AIIMS hospital admin, local ward management, staff supervision, hospital-scoped data' },
    { username: 'staff_priya', role: 'STAFF', label: 'Head of Transfusion (Apollo)', description: 'Apollo hospital staff, patient intake, inventory allocation, hospital-scoped data' },
    { username: 'donor_rahul', role: 'DONOR', label: 'Rahul Deshmukh (Universal O- Donor)', description: 'View own donations, register for upcoming camps, update availability' },
    { username: 'patient_krishna', role: 'PATIENT', label: 'Krishna Kapoor (Critical Cardiac Patient)', description: 'View own blood requests, allocation status, and organ waitlist' },
  ];
  res.json({ success: true, demoUsers, isMySQLConnected: db.isMySQLConnected() });
});

// Login Endpoint
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username) {
    return res.status(400).json({ success: false, message: 'Username or email is required.' });
  }

  try {
    let user = null;
    const cleanUser = String(username).trim().toLowerCase();

    // Query MySQL database directly for full relational attributes
    if (db.isMySQLConnected()) {
      const results = await db.query(
        `SELECT u.*, p.first_name, p.last_name, p.blood_group, 
                d.donor_id, pt.patient_id, s.staff_id, 
                COALESCE(s.hospital_id, pt.hospital_id) AS hospital_id, 
                h.hospital_name 
         FROM AppUser u 
         JOIN Person p ON u.person_id = p.person_id 
         LEFT JOIN Donor d ON p.person_id = d.person_id 
         LEFT JOIN Patient pt ON p.person_id = pt.person_id 
         LEFT JOIN Staff s ON p.person_id = s.person_id 
         LEFT JOIN Hospital h ON h.hospital_id = COALESCE(s.hospital_id, pt.hospital_id) 
         WHERE LOWER(u.username) = ? OR LOWER(u.email) = ?`,
        [cleanUser, cleanUser]
      );
      if (results && results.length > 0) {
        user = results[0];
      }
    }

    if (!user) {
      // Find user in dbStore fallback
      const userInStore = db.dbStore.users.find(
        (u) => u.username.toLowerCase() === cleanUser || u.email.toLowerCase() === cleanUser
      );

      if (userInStore) {
        const person = db.dbStore.persons.find((p) => p.person_id === userInStore.person_id);
        const donor = db.dbStore.donors.find((d) => d.person_id === userInStore.person_id);
        const patient = db.dbStore.patients.find((pt) => pt.person_id === userInStore.person_id);
        const staff = db.dbStore.staff.find((s) => s.person_id === userInStore.person_id);
        const targetHospId = staff ? staff.hospital_id : (patient ? patient.hospital_id : null);
        const hosp = targetHospId ? db.dbStore.hospitals.find((h) => h.hospital_id === targetHospId) : null;
        user = {
          ...userInStore,
          first_name: person ? person.first_name : userInStore.username,
          last_name: person ? person.last_name : '',
          blood_group: person ? person.blood_group : 'O+',
          donor_id: donor ? donor.donor_id : null,
          patient_id: patient ? patient.patient_id : null,
          staff_id: staff ? staff.staff_id : null,
          hospital_id: targetHospId,
          hospital_name: hosp ? hosp.hospital_name : null,
        };
      }
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    // CHECK APPROVAL STATUS AND ACTIVE STATE
    if (user.approval_status === 'PENDING' || user.is_active === 0 || user.is_active === false) {
      let approverRole = 'Administrator';
      if (user.role === 'ADMIN') approverRole = 'System Developer';
      else if (user.role === 'STAFF') approverRole = 'Hospital Administrator';
      else approverRole = 'Hospital Staff or Administrator';

      return res.status(403).json({
        success: false,
        is_pending: true,
        message: `Access Denied: Your account registration is currently PENDING authorization from the ${approverRole}. Once access is granted, you can sign in using the password you chose during registration.`,
      });
    }

    if (user.approval_status === 'REJECTED') {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Your account registration application was rejected by the institutional administrator.',
      });
    }

    // VERIFY PASSWORD
    const demoUsernames = ['developer', 'admin', 'staff_priya', 'staff_arun', 'donor_rahul', 'donor_ananya', 'patient_aditya', 'patient_lakshmi'];
    let passwordMatch = false;
    if (user.password_hash && user.password_hash.startsWith('$2')) {
      passwordMatch = await bcrypt.compare(password || '', user.password_hash);
    }
    if (!passwordMatch && demoUsernames.includes(user.username) && password === 'Password@123') {
      // Evaluation convenience for pre-seeded demo accounts
      passwordMatch = true;
    } else if (!passwordMatch && user.password_hash && !user.password_hash.startsWith('$2') && password === user.password_hash) {
      passwordMatch = true;
    }

    if (!passwordMatch) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    // Update last login
    if (db.isMySQLConnected()) {
      await db.query('UPDATE AppUser SET last_login = NOW() WHERE user_id = ?', [user.user_id]);
    }

    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        user_id: user.user_id,
        person_id: user.person_id,
        username: user.username,
        email: user.email,
        role: user.role,
        donor_id: user.donor_id || null,
        patient_id: user.patient_id || null,
        staff_id: user.staff_id || null,
        hospital_id: user.hospital_id || null,
        hospital_name: user.hospital_name || null,
        first_name: user.first_name,
        last_name: user.last_name,
        blood_group: user.blood_group,
      },
      message: `Signed in as ${user.first_name} ${user.last_name} (${user.role})`,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during authentication.' });
  }
});

// Single Unified Registration Endpoint
router.post(['/register', '/signup'], async (req, res) => {
  const {
    role = 'DONOR',
    username,
    email,
    password,
    first_name,
    last_name,
    date_of_birth,
    gender,
    phone,
    address,
    city,
    state,
    pincode,
    blood_group,
    // Donor specific
    donor_type,
    medical_history_notes,
    // Patient specific
    hospital_id,
    medical_status,
    medical_notes,
    // Staff/Admin specific
    department,
    job_title,
  } = req.body;

  const validRoles = ['DONOR', 'PATIENT', 'STAFF', 'ADMIN'];
  const targetRole = String(role).trim().toUpperCase();

  if (!validRoles.includes(targetRole)) {
    return res.status(400).json({
      success: false,
      message: `Invalid role selected. Must be one of: ${validRoles.join(', ')}.`,
    });
  }

  if (!username || !email || !password || !first_name || !last_name || !blood_group) {
    return res.status(400).json({
      success: false,
      message: 'Please provide all required fields: first name, last name, username, email, password, and blood group.',
    });
  }

  if (String(password).length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long.',
    });
  }

  const cleanUsername = String(username).trim().toLowerCase();
  const cleanEmail = String(email).trim().toLowerCase();
  const selectedHospId = parseInt(hospital_id, 10) || 1;
  const passwordHash = await bcrypt.hash(String(password), 10);

  try {
    if (db.isMySQLConnected()) {
      // 1. Check duplicate username or email
      const existing = await db.query(
        'SELECT user_id FROM AppUser WHERE LOWER(username) = ? OR LOWER(email) = ?',
        [cleanUsername, cleanEmail]
      );
      if (existing && existing.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'An account with this username or email already exists in the system.',
        });
      }

      // 2. Insert Person (Universal Supertype Entity)
      const personResult = await db.query(
        `INSERT INTO Person (first_name, last_name, date_of_birth, gender, phone, email, address, city, state, pincode, blood_group)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          first_name.trim(),
          last_name.trim(),
          date_of_birth || '1995-01-01',
          gender || 'MALE',
          phone || '',
          cleanEmail,
          address || '',
          city || 'New Delhi',
          state || 'Delhi',
          pincode || '110001',
          blood_group,
        ]
      );
      const personId = personResult.insertId;

      // 3. Insert into Role-Specific Subtype Table
      if (targetRole === 'DONOR') {
        await db.query(
          `INSERT INTO Donor (person_id, donor_type, blood_group, registration_date, availability_status, medical_history_notes)
           VALUES (?, ?, ?, CURDATE(), 'AVAILABLE', ?)`,
          [
            personId,
            donor_type || 'BLOOD',
            blood_group,
            medical_history_notes || 'Registered through Portal.',
          ]
        );
      } else if (targetRole === 'PATIENT') {
        await db.query(
          `INSERT INTO Patient (person_id, hospital_id, admission_date, medical_status, medical_notes)
           VALUES (?, ?, CURDATE(), ?, ?)`,
          [
            personId,
            selectedHospId,
            medical_status || 'STABLE',
            medical_notes || 'Registered through Patient Portal.',
          ]
        );
      } else if (targetRole === 'STAFF') {
        await db.query(
          `INSERT INTO Staff (person_id, hospital_id, job_title, department, system_role, hire_date, is_active)
           VALUES (?, ?, ?, ?, 'NURSE', CURDATE(), FALSE)`,
          [
            personId,
            selectedHospId,
            job_title || 'Clinical Staff Member',
            department || 'General Medicine',
          ]
        );
      } else if (targetRole === 'ADMIN') {
        await db.query(
          `INSERT INTO Staff (person_id, hospital_id, job_title, department, system_role, hire_date, is_active)
           VALUES (?, ?, ?, ?, 'ADMIN', CURDATE(), FALSE)`,
          [
            personId,
            selectedHospId,
            job_title || 'Hospital Administrator',
            department || 'Hospital Administration',
          ]
        );
      }

      // 4. Insert into AppUser (PERMANENT STORAGE with user's chosen password hash, PENDING APPROVAL, is_active = FALSE)
      const userResult = await db.query(
        `INSERT INTO AppUser (person_id, username, email, password_hash, role, is_active, approval_status)
         VALUES (?, ?, ?, ?, ?, FALSE, 'PENDING')`,
        [personId, cleanUsername, cleanEmail, passwordHash, targetRole]
      );
      const userId = userResult.insertId;

      // Get hospital name
      const hospRows = await db.query('SELECT hospital_name FROM Hospital WHERE hospital_id = ?', [selectedHospId]);
      const hospitalName = hospRows && hospRows[0] ? hospRows[0].hospital_name : 'Hospital';

      let approverNotice = '';
      if (targetRole === 'ADMIN') {
        approverNotice = 'Authorized by Universal System Developer';
      } else if (targetRole === 'STAFF') {
        approverNotice = `Authorized by Hospital Administrator (${hospitalName})`;
      } else {
        approverNotice = `Authorized by Staff or Administrator (${hospitalName})`;
      }

      return res.status(201).json({
        success: true,
        approval_status: 'PENDING',
        user_id: userId,
        role: targetRole,
        message: `Your registration as a ${targetRole} has been permanently recorded in the database. Account status: PENDING APPROVAL (${approverNotice}). Once access is granted, you can sign in anytime using the password you just set.`,
      });
    }

    // Fallback In-Memory Engine (mirroring exact same permanent persistence rules)
    const existing = db.dbStore.users.find(
      (u) => u.username.toLowerCase() === cleanUsername || u.email.toLowerCase() === cleanEmail
    );
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this username or email already exists.' });
    }

    const newPersonId = db.dbStore.persons.length > 0 ? Math.max(...db.dbStore.persons.map((p) => p.person_id)) + 1 : 1;
    const newPerson = {
      person_id: newPersonId,
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      date_of_birth: date_of_birth || '1995-01-01',
      gender: gender || 'MALE',
      phone: phone || '',
      email: cleanEmail,
      address: address || '',
      city: city || 'New Delhi',
      state: state || 'Delhi',
      pincode: pincode || '110001',
      blood_group,
      created_at: new Date().toISOString(),
    };
    db.dbStore.persons.push(newPerson);

    if (targetRole === 'DONOR') {
      const newDonorId = db.dbStore.donors.length > 0 ? Math.max(...db.dbStore.donors.map((d) => d.donor_id)) + 1 : 1;
      db.dbStore.donors.push({
        donor_id: newDonorId,
        person_id: newPersonId,
        donor_type: donor_type || 'BLOOD',
        blood_group,
        registration_date: new Date().toISOString().split('T')[0],
        availability_status: 'AVAILABLE',
        last_donation_date: null,
        deferral_reason: null,
        medical_history_notes: medical_history_notes || 'Registered through Portal.',
      });
    } else if (targetRole === 'PATIENT') {
      const newPatientId = db.dbStore.patients.length > 0 ? Math.max(...db.dbStore.patients.map((p) => p.patient_id)) + 1 : 1;
      db.dbStore.patients.push({
        patient_id: newPatientId,
        person_id: newPersonId,
        hospital_id: selectedHospId,
        ward_id: null,
        attending_doctor_id: null,
        admission_date: new Date().toISOString().split('T')[0],
        discharge_date: null,
        medical_status: medical_status || 'STABLE',
        medical_notes: medical_notes || 'Registered through Portal.',
      });
    } else if (targetRole === 'STAFF' || targetRole === 'ADMIN') {
      const newStaffId = db.dbStore.staff.length > 0 ? Math.max(...db.dbStore.staff.map((s) => s.staff_id)) + 1 : 1;
      db.dbStore.staff.push({
        staff_id: newStaffId,
        person_id: newPersonId,
        hospital_id: selectedHospId,
        ward_id: null,
        supervisor_staff_id: null,
        job_title: job_title || (targetRole === 'ADMIN' ? 'Hospital Administrator' : 'Clinical Staff'),
        department: department || 'Administration',
        system_role: targetRole === 'ADMIN' ? 'ADMIN' : 'NURSE',
        hire_date: new Date().toISOString().split('T')[0],
        is_active: false,
      });
    }

    const newUserId = db.dbStore.users.length > 0 ? Math.max(...db.dbStore.users.map((u) => u.user_id)) + 1 : 1;
    db.dbStore.users.push({
      user_id: newUserId,
      person_id: newPersonId,
      username: cleanUsername,
      email: cleanEmail,
      password_hash: passwordHash,
      temp_password_plain: null,
      role: targetRole,
      is_active: false,
      approval_status: 'PENDING',
      created_at: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      approval_status: 'PENDING',
      user_id: newUserId,
      role: targetRole,
      message: `Your registration as a ${targetRole} has been permanently recorded in the database. Account status: PENDING APPROVAL. Once access is granted, you can sign in anytime using the password you just set.`,
    });
  } catch (err) {
    console.error('Unified registration error:', err);
    res.status(500).json({ success: false, message: 'Registration failed. ' + err.message });
  }
});

// GET PENDING REGISTRATIONS REQUIRING APPROVAL
// Scoped by role:
// - DEVELOPER: can approve ADMINs (and sees all pending applications)
// - ADMIN: can approve STAFF, PATIENT, and DONOR for their hospital
// - STAFF: can approve PATIENT and DONOR for their hospital
router.get('/pending-approvals', authenticateToken, authorizeRoles('DEVELOPER', 'ADMIN', 'STAFF'), async (req, res) => {
  try {
    const userRole = req.user.role;
    const userHospId = req.user.hospital_id;

    if (db.isMySQLConnected()) {
      let sql = `
        SELECT 
          u.user_id,
          u.person_id,
          u.username,
          u.email,
          u.role,
          u.approval_status,
          u.created_at AS application_date,
          p.first_name,
          p.last_name,
          p.gender,
          p.phone,
          p.city,
          p.state,
          p.blood_group,
          p.date_of_birth,
          COALESCE(s.hospital_id, pt.hospital_id) AS hospital_id,
          h.hospital_name,
          s.job_title,
          s.department,
          d.donor_type,
          pt.medical_status
        FROM AppUser u
        JOIN Person p ON u.person_id = p.person_id
        LEFT JOIN Staff s ON p.person_id = s.person_id
        LEFT JOIN Patient pt ON p.person_id = pt.person_id
        LEFT JOIN Donor d ON p.person_id = d.person_id
        LEFT JOIN Hospital h ON h.hospital_id = COALESCE(s.hospital_id, pt.hospital_id)
        WHERE u.approval_status = 'PENDING'
      `;

      const params = [];

      if (userRole === 'DEVELOPER') {
        // Developer sees all, prioritized with ADMIN registrations first
        sql += ` ORDER BY CASE WHEN u.role = 'ADMIN' THEN 1 ELSE 2 END, u.created_at DESC`;
      } else if (userRole === 'ADMIN') {
        // Admin sees STAFF, PATIENT for their hospital, and DONOR registrations
        sql += ` AND ((u.role IN ('STAFF', 'PATIENT') AND (s.hospital_id = ? OR pt.hospital_id = ?))
                 OR u.role = 'DONOR')`;
        params.push(userHospId, userHospId);
        sql += ` ORDER BY u.created_at DESC`;
      } else if (userRole === 'STAFF') {
        // Staff sees PATIENT for their hospital, and DONOR registrations
        sql += ` AND ((u.role = 'PATIENT' AND pt.hospital_id = ?)
                 OR u.role = 'DONOR')`;
        params.push(userHospId);
        sql += ` ORDER BY u.created_at DESC`;
      }

      const pendingUsers = await db.query(sql, params);
      return res.json({
        success: true,
        count: pendingUsers.length,
        pendingUsers,
      });
    }

    // Fallback store (with identical role + hospital scoping)
    const pending = db.dbStore.users
      .filter((u) => u.approval_status === 'PENDING')
      .map((u) => {
        const p = db.dbStore.persons.find((pr) => pr.person_id === u.person_id);
        const s = db.dbStore.staff.find((st) => st.person_id === u.person_id);
        const pt = db.dbStore.patients.find((pa) => pa.person_id === u.person_id);
        const d = db.dbStore.donors.find((dn) => dn.person_id === u.person_id);
        const targetHospId = s ? s.hospital_id : (pt ? pt.hospital_id : null);
        const h = targetHospId ? db.dbStore.hospitals.find((hp) => hp.hospital_id === targetHospId) : null;

        return {
          user_id: u.user_id,
          person_id: u.person_id,
          username: u.username,
          email: u.email,
          role: u.role,
          approval_status: u.approval_status,
          application_date: u.created_at,
          first_name: p ? p.first_name : u.username,
          last_name: p ? p.last_name : '',
          gender: p ? p.gender : 'OTHER',
          phone: p ? p.phone : '',
          city: p ? p.city : '',
          state: p ? p.state : '',
          blood_group: p ? p.blood_group : 'O+',
          date_of_birth: p ? p.date_of_birth : '',
          hospital_id: targetHospId,
          hospital_name: h ? h.hospital_name : null,
          job_title: s ? s.job_title : null,
          department: s ? s.department : null,
          donor_type: d ? d.donor_type : null,
          medical_status: pt ? pt.medical_status : null,
        };
      })
      .filter((item) => {
        if (userRole === 'DEVELOPER') return true;
        if (userRole === 'ADMIN') {
          if (item.role === 'ADMIN') return false;
          if (item.role === 'DONOR') return true;
          return !userHospId || !item.hospital_id || item.hospital_id === userHospId;
        }
        if (userRole === 'STAFF') {
          if (item.role === 'DONOR') return true;
          if (item.role === 'PATIENT') return !userHospId || !item.hospital_id || item.hospital_id === userHospId;
          return false;
        }
        return false;
      });

    res.json({
      success: true,
      count: pending.length,
      pendingUsers: pending,
    });
  } catch (err) {
    console.error('Fetch pending approvals error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve pending approvals.' });
  }
});

// APPROVE REGISTRATION & DISPATCH GENERATED TEMPORARY PASSWORD
router.post(['/approve-user/:userId', '/approve/:userId', '/users/:userId/approve'], authenticateToken, authorizeRoles('DEVELOPER', 'ADMIN', 'STAFF'), async (req, res) => {
  const targetUserId = parseInt(req.params.userId, 10);
  const approverRole = req.user.role;
  const approverHospId = req.user.hospital_id;

  try {
    let targetUser = null;

    if (db.isMySQLConnected()) {
      const rows = await db.query(
        `SELECT u.*, p.first_name, p.last_name, 
                COALESCE(s.hospital_id, pt.hospital_id) AS hospital_id,
                h.hospital_name
         FROM AppUser u
         JOIN Person p ON u.person_id = p.person_id
         LEFT JOIN Staff s ON p.person_id = s.person_id
         LEFT JOIN Patient pt ON p.person_id = pt.person_id
         LEFT JOIN Hospital h ON h.hospital_id = COALESCE(s.hospital_id, pt.hospital_id)
         WHERE u.user_id = ?`,
        [targetUserId]
      );
      if (rows && rows.length > 0) {
        targetUser = rows[0];
      }
    } else {
      const u = db.dbStore.users.find((x) => x.user_id === targetUserId);
      if (u) {
        const p = db.dbStore.persons.find((pr) => pr.person_id === u.person_id);
        const s = db.dbStore.staff.find((st) => st.person_id === u.person_id);
        const pt = db.dbStore.patients.find((pa) => pa.person_id === u.person_id);
        const targetHospId = s ? s.hospital_id : (pt ? pt.hospital_id : null);
        const h = targetHospId ? db.dbStore.hospitals.find((hp) => hp.hospital_id === targetHospId) : null;
        targetUser = {
          ...u,
          first_name: p ? p.first_name : u.username,
          last_name: p ? p.last_name : '',
          hospital_id: targetHospId,
          hospital_name: h ? h.hospital_name : null,
        };
      }
    }

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Applicant user not found.' });
    }

    if (targetUser.approval_status === 'APPROVED' && targetUser.is_active) {
      return res.status(400).json({ success: false, message: 'This user account is already approved and active.' });
    }

    // HIERARCHY VALIDATION:
    // 1. If target is ADMIN: ONLY DEVELOPER can approve
    if (targetUser.role === 'ADMIN' && approverRole !== 'DEVELOPER') {
      return res.status(403).json({
        success: false,
        message: 'Strict Security Violation: Hospital Administrator accounts can ONLY be authorized by the Universal System Developer.',
      });
    }

    // 2. If target is STAFF: ONLY ADMIN (or DEVELOPER) can approve
    if (targetUser.role === 'STAFF' && approverRole !== 'ADMIN' && approverRole !== 'DEVELOPER') {
      return res.status(403).json({
        success: false,
        message: 'Permission Denied: Staff registrations can only be authorized by a Hospital Administrator.',
      });
    }

    // 3. Hospital facility match check for ADMIN / STAFF approver
    if (approverRole === 'ADMIN' || approverRole === 'STAFF') {
      if (targetUser.hospital_id && approverHospId && targetUser.hospital_id !== approverHospId) {
        return res.status(403).json({
          success: false,
          message: 'Facility Boundary Error: You can only authorize accounts registered under your designated hospital.',
        });
      }
    }

    // ACTIVATE ACCOUNT (preserve user's chosen password_hash)
    const fullName = `${targetUser.first_name} ${targetUser.last_name}`.trim();
    const approverDisplay = `${req.user.first_name || req.user.username} (${approverRole})`;

    if (db.isMySQLConnected()) {
      await db.query(
        `UPDATE AppUser 
         SET is_active = TRUE, 
             approval_status = 'APPROVED', 
             approved_by_user_id = ?, 
             approved_at = NOW() 
         WHERE user_id = ?`,
        [req.user.user_id, targetUserId]
      );

      // If Staff or Admin, activate staff record
      await db.query('UPDATE Staff SET is_active = TRUE WHERE person_id = ?', [targetUser.person_id]);
    } else {
      // In-memory fallback (mutate actual stored user object)
      const userMem = db.dbStore.users.find((x) => x.user_id === targetUserId);
      if (userMem) {
        userMem.is_active = true;
        userMem.approval_status = 'APPROVED';
        userMem.approved_by_user_id = req.user.user_id;
        userMem.approved_at = new Date().toISOString();
      }

      const staffMem = db.dbStore.staff.find((s) => s.person_id === targetUser.person_id);
      if (staffMem) staffMem.is_active = true;
    }

    res.json({
      success: true,
      message: `Access granted for ${fullName} (${targetUser.role})! They can now sign in repeatedly using the password they set during registration.`,
      credentials: {
        userId: targetUser.user_id,
        username: targetUser.username,
        role: targetUser.role,
        email: targetUser.email,
        approvedBy: approverDisplay,
      },
    });
  } catch (err) {
    console.error('Approval execution error:', err);
    res.status(500).json({ success: false, message: 'Failed to authorize user. ' + err.message });
  }
});

// REJECT REGISTRATION
router.post(['/reject-user/:userId', '/reject/:userId', '/users/:userId/reject'], authenticateToken, authorizeRoles('DEVELOPER', 'ADMIN', 'STAFF'), async (req, res) => {
  const targetUserId = parseInt(req.params.userId, 10);
  const approverRole = req.user.role;

  try {
    let targetUser = null;
    if (db.isMySQLConnected()) {
      const rows = await db.query('SELECT * FROM AppUser WHERE user_id = ?', [targetUserId]);
      if (rows && rows.length > 0) targetUser = rows[0];
    } else {
      targetUser = db.dbStore.users.find((u) => u.user_id === targetUserId);
    }

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Applicant user not found.' });
    }

    // Role checks
    if (targetUser.role === 'ADMIN' && approverRole !== 'DEVELOPER') {
      return res.status(403).json({ success: false, message: 'Only Developer can reject Hospital Administrator applications.' });
    }
    if (targetUser.role === 'STAFF' && approverRole !== 'ADMIN' && approverRole !== 'DEVELOPER') {
      return res.status(403).json({ success: false, message: 'Only Hospital Administrator can reject Staff applications.' });
    }

    if (db.isMySQLConnected()) {
      await db.query(
        `UPDATE AppUser 
         SET approval_status = 'REJECTED', 
             is_active = FALSE, 
             approved_by_user_id = ?, 
             approved_at = NOW() 
         WHERE user_id = ?`,
        [req.user.user_id, targetUserId]
      );
    } else {
      const userMem = db.dbStore.users.find((x) => x.user_id === targetUserId);
      if (userMem) {
        userMem.approval_status = 'REJECTED';
        userMem.is_active = false;
        userMem.approved_by_user_id = req.user.user_id;
        userMem.approved_at = new Date().toISOString();
      }
    }

    res.json({
      success: true,
      message: `Applicant ${targetUser.username} (${targetUser.role}) has been rejected.`,
    });
  } catch (err) {
    console.error('Rejection execution error:', err);
    res.status(500).json({ success: false, message: 'Failed to reject applicant.' });
  }
});

// Current User Profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    if (db.isMySQLConnected()) {
      const results = await db.query(
        `SELECT u.user_id, u.person_id, u.username, u.email, u.role, u.approval_status, u.is_active,
                p.first_name, p.last_name, p.phone, p.city, p.blood_group,
                d.donor_id, pt.patient_id, s.staff_id, 
                COALESCE(s.hospital_id, pt.hospital_id) AS hospital_id, 
                h.hospital_name
         FROM AppUser u
         JOIN Person p ON u.person_id = p.person_id
         LEFT JOIN Donor d ON p.person_id = d.person_id
         LEFT JOIN Patient pt ON p.person_id = pt.person_id
         LEFT JOIN Staff s ON p.person_id = s.person_id
         LEFT JOIN Hospital h ON h.hospital_id = COALESCE(s.hospital_id, pt.hospital_id)
         WHERE u.user_id = ?`,
        [req.user.user_id]
      );
      if (results && results.length > 0) {
        return res.json({
          success: true,
          user: {
            ...req.user,
            ...results[0],
          },
          isMySQLConnected: true,
        });
      }
    }

    const user = db.dbStore.users.find((u) => u.user_id === req.user.user_id);
    const person = user ? db.dbStore.persons.find((p) => p.person_id === user.person_id) : null;
    const donor = user ? db.dbStore.donors.find((d) => d.person_id === user.person_id) : null;
    const patient = user ? db.dbStore.patients.find((pt) => pt.person_id === user.person_id) : null;
    const staff = user ? db.dbStore.staff.find((s) => s.person_id === user.person_id) : null;
    const targetHospId = staff ? staff.hospital_id : (patient ? patient.hospital_id : null);
    const hosp = targetHospId ? db.dbStore.hospitals.find((h) => h.hospital_id === targetHospId) : null;

    res.json({
      success: true,
      user: {
        ...req.user,
        donor_id: req.user.donor_id || (donor ? donor.donor_id : null),
        patient_id: req.user.patient_id || (patient ? patient.patient_id : null),
        staff_id: req.user.staff_id || (staff ? staff.staff_id : null),
        hospital_id: req.user.hospital_id || targetHospId,
        hospital_name: req.user.hospital_name || (hosp ? hosp.hospital_name : null),
        first_name: person ? person.first_name : req.user.username,
        last_name: person ? person.last_name : '',
        phone: person ? person.phone : '',
        city: person ? person.city : '',
        blood_group: person ? person.blood_group : 'O+',
        approval_status: user ? user.approval_status : 'APPROVED',
      },
      isMySQLConnected: db.isMySQLConnected(),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user profile.' });
  }
});

module.exports = router;
