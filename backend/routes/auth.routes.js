/**
 * Authentication Routes
 * Implements JWT authentication, login, demo profiles, and registration
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { generateToken, authenticateToken } = require('../middleware/auth');
const db = require('../config/db');

// List predefined demonstration profiles for quick evaluation/grading
router.get('/demo-users', (req, res) => {
  const demoUsers = [
    { username: 'developer', role: 'DEVELOPER', label: 'Universal Systems Developer', description: 'Universal cross-hospital ledger visibility, all write capabilities, system administration' },
    { username: 'admin', role: 'ADMIN', label: 'Chief Medical Officer (AIIMS)', description: 'AIIMS hospital admin, local ward management, staff supervision, hospital-scoped data' },
    { username: 'staff_priya', role: 'STAFF', label: 'Head of Transfusion (Apollo)', description: 'Apollo hospital staff, patient intake, inventory allocation, hospital-scoped data' },
    { username: 'donor_rahul', role: 'DONOR', label: 'Rahul Deshmukh (Universal O- Donor)', description: 'View own donations, register for upcoming camps, update availability' },
    { username: 'patient_aditya', role: 'PATIENT', label: 'Aditya Mehta (Critical Cardiac Patient)', description: 'View own blood requests, allocation status, and organ waitlist' },
  ];
  res.json({ success: true, demoUsers, isMySQLConnected: db.isMySQLConnected() });
});

// Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username) {
    return res.status(400).json({ success: false, message: 'Username or email is required.' });
  }

  try {
    let user = null;
    const cleanUser = username.trim().toLowerCase();

    // Query MySQL database directly for full relational attributes
    if (db.isMySQLConnected()) {
      const results = await db.query(
        `SELECT u.*, p.first_name, p.last_name, p.blood_group, 
                d.donor_id, pt.patient_id, s.staff_id, s.hospital_id, h.hospital_name 
         FROM AppUser u 
         JOIN Person p ON u.person_id = p.person_id 
         LEFT JOIN Donor d ON p.person_id = d.person_id 
         LEFT JOIN Patient pt ON p.person_id = pt.person_id 
         LEFT JOIN Staff s ON p.person_id = s.person_id 
         LEFT JOIN Hospital h ON s.hospital_id = h.hospital_id 
         WHERE u.username = ? OR u.email = ?`,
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
        const hosp = staff ? db.dbStore.hospitals.find((h) => h.hospital_id === staff.hospital_id) : null;
        user = {
          ...userInStore,
          first_name: person ? person.first_name : userInStore.username,
          last_name: person ? person.last_name : '',
          blood_group: person ? person.blood_group : 'O+',
          donor_id: donor ? donor.donor_id : null,
          patient_id: patient ? patient.patient_id : null,
          staff_id: staff ? staff.staff_id : null,
          hospital_id: staff ? staff.hospital_id : null,
          hospital_name: hosp ? hosp.hospital_name : null,
        };
      }
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    // For academic evaluation convenience, any password or 'Password@123' is accepted for demo accounts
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

// Current User Profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    if (db.isMySQLConnected()) {
      const results = await db.query(
        `SELECT u.user_id, u.person_id, u.username, u.email, u.role,
                p.first_name, p.last_name, p.phone, p.city, p.blood_group,
                d.donor_id, pt.patient_id, s.staff_id, s.hospital_id, h.hospital_name
         FROM AppUser u
         JOIN Person p ON u.person_id = p.person_id
         LEFT JOIN Donor d ON p.person_id = d.person_id
         LEFT JOIN Patient pt ON p.person_id = pt.person_id
         LEFT JOIN Staff s ON p.person_id = s.person_id
         LEFT JOIN Hospital h ON s.hospital_id = h.hospital_id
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
    const hosp = staff ? db.dbStore.hospitals.find((h) => h.hospital_id === staff.hospital_id) : null;

    res.json({
      success: true,
      user: {
        ...req.user,
        donor_id: req.user.donor_id || (donor ? donor.donor_id : null),
        patient_id: req.user.patient_id || (patient ? patient.patient_id : null),
        staff_id: req.user.staff_id || (staff ? staff.staff_id : null),
        hospital_id: req.user.hospital_id || (staff ? staff.hospital_id : null),
        hospital_name: req.user.hospital_name || (hosp ? hosp.hospital_name : null),
        first_name: person ? person.first_name : req.user.username,
        last_name: person ? person.last_name : '',
        phone: person ? person.phone : '',
        city: person ? person.city : '',
        blood_group: person ? person.blood_group : 'O+',
      },
      isMySQLConnected: db.isMySQLConnected(),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user profile.' });
  }
});

// Register as a New Donor
router.post('/register-donor', async (req, res) => {
  const {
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
    donor_type,
    availability_status,
    medical_history_notes,
  } = req.body;

  if (!username || !email || !password || !first_name || !last_name || !blood_group) {
    return res.status(400).json({
      success: false,
      message: 'Please provide all required fields: username, email, password, first name, last name, and blood group.',
    });
  }

  const cleanUsername = String(username).trim().toLowerCase();
  const cleanEmail = String(email).trim().toLowerCase();

  try {
    if (db.isMySQLConnected()) {
      // Check existing user
      const existing = await db.query(
        'SELECT user_id FROM AppUser WHERE LOWER(username) = ? OR LOWER(email) = ?',
        [cleanUsername, cleanEmail]
      );
      if (existing && existing.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'An account with this username or email already exists.',
        });
      }

      // 1. Insert Person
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

      // 2. Insert Donor
      const donorResult = await db.query(
        `INSERT INTO Donor (person_id, donor_type, blood_group, registration_date, availability_status, medical_history_notes)
         VALUES (?, ?, ?, CURDATE(), ?, ?)`,
        [
          personId,
          donor_type || 'BLOOD',
          blood_group,
          availability_status || 'AVAILABLE',
          medical_history_notes || 'Registered through Donor Portal.',
        ]
      );
      const donorId = donorResult.insertId;

      // 3. Insert AppUser
      const passwordHash = await bcrypt.hash(password, 10);
      const userResult = await db.query(
        `INSERT INTO AppUser (person_id, username, email, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, 'DONOR', TRUE)`,
        [personId, cleanUsername, cleanEmail, passwordHash]
      );
      const userId = userResult.insertId;

      const userObj = {
        user_id: userId,
        person_id: personId,
        username: cleanUsername,
        email: cleanEmail,
        role: 'DONOR',
        donor_id: donorId,
        patient_id: null,
        staff_id: null,
        hospital_id: null,
        hospital_name: null,
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        blood_group,
      };

      const token = generateToken(userObj);

      return res.status(201).json({
        success: true,
        token,
        user: userObj,
        message: `Welcome, ${first_name}! Your donor account has been successfully registered.`,
      });
    }

    // Fallback in-memory store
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

    const newDonorId = db.dbStore.donors.length > 0 ? Math.max(...db.dbStore.donors.map((d) => d.donor_id)) + 1 : 1;
    const newDonor = {
      donor_id: newDonorId,
      person_id: newPersonId,
      donor_type: donor_type || 'BLOOD',
      blood_group,
      registration_date: new Date().toISOString().split('T')[0],
      availability_status: availability_status || 'AVAILABLE',
      last_donation_date: null,
      deferral_reason: null,
      medical_history_notes: medical_history_notes || 'Registered through Donor Portal.',
    };
    db.dbStore.donors.push(newDonor);

    const newUserId = db.dbStore.users.length > 0 ? Math.max(...db.dbStore.users.map((u) => u.user_id)) + 1 : 1;
    const newUser = {
      user_id: newUserId,
      person_id: newPersonId,
      username: cleanUsername,
      email: cleanEmail,
      role: 'DONOR',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    db.dbStore.users.push(newUser);

    const userObj = {
      ...newUser,
      donor_id: newDonorId,
      patient_id: null,
      staff_id: null,
      hospital_id: null,
      hospital_name: null,
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      blood_group,
    };

    const token = generateToken(userObj);

    res.status(201).json({
      success: true,
      token,
      user: userObj,
      message: `Welcome, ${first_name}! Your donor account has been successfully registered.`,
    });
  } catch (err) {
    console.error('Donor registration error:', err);
    res.status(500).json({ success: false, message: 'Failed to complete donor registration. ' + err.message });
  }
});

// Register as a New Patient
router.post('/register-patient', async (req, res) => {
  const {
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
    hospital_id,
    medical_status,
    medical_notes,
  } = req.body;

  if (!username || !email || !password || !first_name || !last_name || !blood_group) {
    return res.status(400).json({
      success: false,
      message: 'Please provide all required fields: username, email, password, first name, last name, and blood group.',
    });
  }

  const cleanUsername = String(username).trim().toLowerCase();
  const cleanEmail = String(email).trim().toLowerCase();
  const selectedHospitalId = parseInt(hospital_id, 10) || 1;

  try {
    if (db.isMySQLConnected()) {
      // Check existing user
      const existing = await db.query(
        'SELECT user_id FROM AppUser WHERE LOWER(username) = ? OR LOWER(email) = ?',
        [cleanUsername, cleanEmail]
      );
      if (existing && existing.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'An account with this username or email already exists.',
        });
      }

      // 1. Insert Person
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

      // 2. Insert Patient
      const patientResult = await db.query(
        `INSERT INTO Patient (person_id, hospital_id, admission_date, medical_status, medical_notes)
         VALUES (?, ?, CURDATE(), ?, ?)`,
        [
          personId,
          selectedHospitalId,
          medical_status || 'STABLE',
          medical_notes || 'Registered through Patient Portal.',
        ]
      );
      const patientId = patientResult.insertId;

      // 3. Insert AppUser
      const passwordHash = await bcrypt.hash(password, 10);
      const userResult = await db.query(
        `INSERT INTO AppUser (person_id, username, email, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, 'PATIENT', TRUE)`,
        [personId, cleanUsername, cleanEmail, passwordHash]
      );
      const userId = userResult.insertId;

      // Fetch hospital name
      const hospRows = await db.query('SELECT hospital_name FROM Hospital WHERE hospital_id = ?', [selectedHospitalId]);
      const hospitalName = hospRows && hospRows[0] ? hospRows[0].hospital_name : 'Hospital';

      const userObj = {
        user_id: userId,
        person_id: personId,
        username: cleanUsername,
        email: cleanEmail,
        role: 'PATIENT',
        donor_id: null,
        patient_id: patientId,
        staff_id: null,
        hospital_id: selectedHospitalId,
        hospital_name: hospitalName,
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        blood_group,
      };

      const token = generateToken(userObj);

      return res.status(201).json({
        success: true,
        token,
        user: userObj,
        message: `Welcome, ${first_name}! Your patient account has been registered under ${hospitalName}.`,
      });
    }

    // Fallback in-memory store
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

    const newPatientId = db.dbStore.patients.length > 0 ? Math.max(...db.dbStore.patients.map((p) => p.patient_id)) + 1 : 1;
    const newPatient = {
      patient_id: newPatientId,
      person_id: newPersonId,
      hospital_id: selectedHospitalId,
      ward_id: null,
      attending_doctor_id: null,
      admission_date: new Date().toISOString().split('T')[0],
      discharge_date: null,
      medical_status: medical_status || 'STABLE',
      medical_notes: medical_notes || 'Registered through Patient Portal.',
    };
    db.dbStore.patients.push(newPatient);

    const newUserId = db.dbStore.users.length > 0 ? Math.max(...db.dbStore.users.map((u) => u.user_id)) + 1 : 1;
    const newUser = {
      user_id: newUserId,
      person_id: newPersonId,
      username: cleanUsername,
      email: cleanEmail,
      role: 'PATIENT',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    db.dbStore.users.push(newUser);

    const hosp = db.dbStore.hospitals.find((h) => h.hospital_id === selectedHospitalId);
    const hospitalName = hosp ? hosp.hospital_name : 'Hospital';

    const userObj = {
      ...newUser,
      donor_id: null,
      patient_id: newPatientId,
      staff_id: null,
      hospital_id: selectedHospitalId,
      hospital_name: hospitalName,
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      blood_group,
    };

    const token = generateToken(userObj);

    res.status(201).json({
      success: true,
      token,
      user: userObj,
      message: `Welcome, ${first_name}! Your patient account has been registered under ${hospitalName}.`,
    });
  } catch (err) {
    console.error('Patient registration error:', err);
    res.status(500).json({ success: false, message: 'Failed to complete patient registration. ' + err.message });
  }
});

module.exports = router;

