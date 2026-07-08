const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const speakeasy = require("speakeasy");

// Demo users for testing without database
const demoUsers = [
  {
    id: 1,
    login_id: 'student@stanford.edu',
    password_hash: '$2a$10$rOzJqQjQjQjQjQjQjQjQjuvzZzZzZzZzZzZzZzZzZzZzZzZzZzZzZzZ', // 'student123'
    role: 'student',
    is_active: 1,
    mfa_enabled: 0,
    full_name: 'Alex Johnson',
    email: 'student@stanford.edu'
  },
  {
    id: 2,
    login_id: 'faculty@stanford.edu',
    password_hash: '$2a$10$rOzJqQjQjQjQjQjQjQjQjuvzZzZzZzZzZzZzZzZzZzZzZzZzZzZzZzZ', // 'faculty123'
    role: 'faculty',
    is_active: 1,
    mfa_enabled: 0,
    full_name: 'Dr. Sarah Smith',
    email: 'faculty@stanford.edu'
  },
  {
    id: 3,
    login_id: 'admin@stanford.edu',
    password_hash: '$2a$10$rOzJqQjQjQjQjQjQjQjQjuvzZzZzZzZzZzZzZzZzZzZzZzZzZzZzZzZ', // 'admin123'
    role: 'admin',
    is_active: 1,
    mfa_enabled: 1,
    full_name: 'John Administrator',
    email: 'admin@stanford.edu'
  }
];

// Hash the demo passwords
async function hashDemoPasswords() {
  const salt = await bcrypt.genSalt(10);
  demoUsers[0].password_hash = await bcrypt.hash('student123', salt);
  demoUsers[1].password_hash = await bcrypt.hash('faculty123', salt);
  demoUsers[2].password_hash = await bcrypt.hash('admin123', salt);
}

function signToken(payload, expiresIn) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: expiresIn || process.env.JWT_EXPIRES_IN || "1d"
  });
}

function parseExpiry(value, fallbackDays) {
  if (!value) return fallbackDays * 24 * 60 * 60 * 1000;
  const match = String(value).match(/^(\d+)([smhd])$/);
  if (!match) return fallbackDays * 24 * 60 * 60 * 1000;
  const qty = Number(match[1]);
  const unit = match[2];
  const unitMap = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return qty * unitMap[unit];
}

async function login(req, res) {
  const { login_id, password, role } = req.body;

  if (!login_id || !password || !role) {
    return res.status(400).json({ message: "login_id, password, and role are required" });
  }

  // Find user in demo data
  const user = demoUsers.find(u => u.login_id === login_id && u.role === role);

  if (!user || user.is_active !== 1) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  if (user.mfa_enabled === 1) {
    const mfaToken = signToken(
      { id: user.id, role: user.role, login_id: user.login_id, mfa_pending: true },
      "10m"
    );
    return res.json({ 
      mfa_required: true, 
      mfa_token: mfaToken, 
      role: user.role,
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        role: user.role
      }
    });
  }

  const token = signToken({ id: user.id, role: user.role, login_id: user.login_id });
  const refresh_token = crypto.randomBytes(40).toString("hex");
  
  return res.json({ 
    token, 
    refresh_token, 
    role: user.role,
    user: {
      id: user.id,
      name: user.full_name,
      email: user.email,
      role: user.role
    }
  });
}

async function verifyMfaLogin(req, res) {
  const { mfa_token, code } = req.body;

  if (!mfa_token || !code) {
    return res.status(400).json({ message: "mfa_token and code are required" });
  }

  try {
    const decoded = jwt.verify(mfa_token, process.env.JWT_SECRET);
    
    if (!decoded.mfa_pending) {
      return res.status(400).json({ message: "Invalid MFA token" });
    }

    // For demo, accept any 6-digit code
    if (!/^\d{6}$/.test(code)) {
      return res.status(401).json({ message: "Invalid MFA code" });
    }

    const user = demoUsers.find(u => u.id === decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const token = signToken({ id: user.id, role: user.role, login_id: user.login_id });
    const refresh_token = crypto.randomBytes(40).toString("hex");
    
    return res.json({ 
      token, 
      refresh_token, 
      role: user.role,
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired MFA token" });
  }
}

async function refresh(req, res) {
  const { refresh_token } = req.body;
  
  if (!refresh_token) {
    return res.status(400).json({ message: "refresh_token is required" });
  }

  // For demo, just issue a new token for admin user
  const token = signToken({ id: 1, role: 'admin', login_id: 'admin@stanford.edu' });
  const new_refresh_token = crypto.randomBytes(40).toString("hex");
  
  return res.json({ token, refresh_token: new_refresh_token });
}

async function logout(req, res) {
  // For demo, just return success
  return res.json({ message: "Logged out successfully" });
}

// Demo dashboard data
async function getStudentDashboard(req, res) {
  return res.json({
    profile: {
      id: 1,
      full_name: 'Alex Johnson',
      roll_no: 'STU001',
      erp_id: 'STU2023001',
      email: 'student@stanford.edu',
      department: 'Computer Science',
      year: 2,
      semester: 4,
      batch_year: 2023,
      avatar: 'https://ui-avatars.com/api/?name=Alex+Johnson&background=3b82f6&color=fff'
    },
    stats: {
      cgpa: 8.5,
      attendance: 76,
      pending_fees: 45000,
      active_courses: 12
    },
    attendance: {
      present: 76,
      total: 100,
      percentage: 76
    },
    results: [
      { code: 'CS201', course: 'Data Structures', grade: 'A+', credits: 4, points: 36 },
      { code: 'CS202', course: 'Algorithms', grade: 'A', credits: 4, points: 32 },
      { code: 'CS203', course: 'Database Systems', grade: 'B+', credits: 3, points: 21 },
      { code: 'CS204', course: 'Web Development', grade: 'A-', credits: 3, points: 24 }
    ],
    timetable: [
      { day: 'Monday', time: '10:00 AM', course: 'Data Structures', room: 'Hall A', type: 'Lecture' },
      { day: 'Tuesday', time: '2:00 PM', course: 'Algorithms', room: 'Hall B', type: 'Lab' },
      { day: 'Wednesday', time: '10:00 AM', course: 'Data Structures', room: 'Hall A', type: 'Lecture' },
      { day: 'Thursday', time: '2:00 PM', course: 'Algorithms', room: 'Hall B', type: 'Lecture' },
      { day: 'Friday', time: '10:00 AM', course: 'Web Development', room: 'Hall A', type: 'Lab' }
    ],
    announcements: [
      { title: 'Assignment Submitted', message: 'CS201 - Data Structures', date: new Date(Date.now() - 7200000).toISOString() },
      { title: 'Fee Payment Received', message: 'Semester 4 Tuition Fees', date: new Date(Date.now() - 86400000).toISOString() },
      { title: 'Grade Published', message: 'CS202 - Algorithms: A', date: new Date(Date.now() - 259200000).toISOString() }
    ],
    files: [
      { name: 'DS_Lecture_Notes.pdf', category: 'Notes', date: '2024-03-15' },
      { name: 'Algorithm_Assignment_1.docx', category: 'Assignments', date: '2024-03-10' }
    ],
    placements: [
      { company: 'Google', role: 'Software Engineer', status: 'Applied', salary: '₹12L - ₹15L' },
      { company: 'Microsoft', role: 'Cloud Intern', status: 'Shortlisted', salary: '₹8L - ₹10L' }
    ]
  });
}

async function getFacultyDashboard(req, res) {
  return res.json({
    profile: {
      id: 2,
      full_name: 'Dr. Sarah Smith',
      employee_id: 'FAC010',
      erp_id: 'FAC2024010',
      email: 'faculty@stanford.edu',
      department: 'Computer Science',
      designation: 'Associate Professor',
      avatar: 'https://ui-avatars.com/api/?name=Dr+Sarah+Smith&background=10b981&color=fff'
    },
    stats: {
      courses: 4,
      active_students: 120,
      pending_grades: 15,
      attendance_accuracy: '98%'
    },
    courses: [
      { code: 'CS201', name: 'Data Structures', students: 45 },
      { code: 'CS202', name: 'Algorithms', students: 38 }
    ],
    timetable: [
      { day: 'Monday', time: '10:00 AM', course: 'Data Structures', room: 'Hall A' },
      { day: 'Tuesday', time: '2:00 PM', course: 'Algorithms', room: 'Hall B' }
    ],
    announcements: [
      { title: 'Faculty Meeting', date: '2024-03-21', message: 'Discussion on semester exams' },
      { title: 'Course Registration Open', date: '2024-03-25', message: 'Fall 2024 registration' }
    ]
  });
}

async function getAdminDashboard(req, res) {
  return res.json({
    analytics: {
      total_students: 183,
      total_faculty: 24,
      total_courses: 42,
      system_health: '98%',
      active_sessions: 15,
      open_grievances: 3
    },
    students: [
      { erp_id: 'STU001', name: 'Alex Johnson', email: 'alex@stanford.edu', department: 'Computer Science', year: 2, status: 'Active' },
      { erp_id: 'STU002', name: 'Jane Smith', email: 'jane@stanford.edu', department: 'Electronics', year: 3, status: 'Active' }
    ],
    faculty: [
      { erp_id: 'FAC010', name: 'Dr. Sarah Smith', email: 'sarah@stanford.edu', department: 'Computer Science', designation: 'Professor' },
      { erp_id: 'FAC011', name: 'Prof. Mike Ross', email: 'mike@stanford.edu', department: 'Law', designation: 'Professor' }
    ],
    notifications: [
      { message: 'New student registration: John Doe', type: 'info', time: '2 mins ago' },
      { message: 'System maintenance scheduled for Sat', type: 'warning', time: '1 hour ago' },
      { message: 'Fee payment processed for Batch 2023', type: 'success', time: '2 hours ago' }
    ],
    departments: [
      { name: 'Computer Science', count: 65, color: '#3b82f6' },
      { name: 'Electronics', count: 45, color: '#10b981' },
      { name: 'Mechanical', count: 38, color: '#f59e0b' },
      { name: 'Civil', count: 35, color: '#8b5cf6' }
    ]
  });
}

// Initialize demo passwords
hashDemoPasswords();

module.exports = {
  login,
  refresh,
  logout,
  verifyMfaLogin,
  getStudentDashboard,
  getFacultyDashboard,
  getAdminDashboard
};
