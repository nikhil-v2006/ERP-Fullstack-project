const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const pool = require("../config/database");

function signToken(payload, expiresIn) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: expiresIn || process.env.JWT_EXPIRES_IN || "1d"
  });
}

async function login(req, res) {
  const { login_id, password, role } = req.body;

  console.log('Login attempt:', { login_id, role, passwordLength: password?.length });

  if (!login_id || !password || !role) {
    console.log('Missing required fields:', { login_id: !!login_id, password: !!password, role: !!role });
    return res.status(400).json({ message: "login_id, password, and role are required" });
  }

  try {
    // First try database
    try {
      // Query user from existing database structure
      const [rows] = await pool.query(
        "SELECT id, username, password, full_name, role, erp_id, department, year, section FROM users WHERE username = ? AND role = ?",
        [login_id, role === 'faculty' ? 'teacher' : role] // Map faculty to teacher
      );
      
      console.log('Database query result:', { found: rows.length > 0, userId: rows[0]?.id });

      const user = rows[0];

      if (!user) {
        throw new Error('User not found in database');
      }

      const isMatch = await bcrypt.compare(password, user.password);
      console.log('Password comparison result:', isMatch);
      
      if (!isMatch) {
        throw new Error('Password mismatch');
      }

      // Create user data for response
      const userData = {
        id: user.id,
        name: user.full_name,
        username: user.username,
        role: user.role === 'teacher' ? 'faculty' : user.role, // Map back to faculty
        erp_id: user.erp_id,
        department: user.department,
        year: user.year,
        section: user.section
      };

      console.log('Database login successful, creating token for user:', userData.id);

      const token = signToken({ 
        id: user.id, 
        role: userData.role, 
        username: user.username 
      });
      
      const refresh_token = crypto.randomBytes(40).toString("hex");
      
      console.log('Sending successful response');
      return res.json({ 
        token, 
        refresh_token, 
        role: userData.role,
        user: userData
      });

    } catch (dbError) {
      console.log('Database login failed, trying demo users:', dbError.message);
      
      // Fallback to demo users
      const demoUsers = {
        'student@stanford.edu': {
          id: 1,
          username: 'student@stanford.edu',
          password: 'student123',
          full_name: 'Demo Student',
          role: 'student',
          erp_id: '241801370001',
          department: 'Computer Science',
          year: '3',
          section: 'A'
        },
        'faculty@stanford.edu': {
          id: 2,
          username: 'faculty@stanford.edu',
          password: 'faculty123',
          full_name: 'Demo Faculty',
          role: 'faculty',
          erp_id: 'FAC001',
          department: 'Computer Science',
          year: null,
          section: null
        },
        'admin@stanford.edu': {
          id: 3,
          username: 'admin@stanford.edu',
          password: 'admin123',
          full_name: 'Demo Admin',
          role: 'admin',
          erp_id: 'ADM001',
          department: 'Administration',
          year: null,
          section: null
        }
      };

      const user = demoUsers[login_id];
      
      console.log('Demo user lookup result:', { found: !!user, userId: user?.id });

      if (!user || user.role !== role) {
        console.log('Demo user not found or role mismatch');
        return res.status(401).json({ message: "Invalid credentials" });
      }

      if (user.password !== password) {
        console.log('Demo password mismatch');
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Create user data for response
      const userData = {
        id: user.id,
        name: user.full_name,
        username: user.username,
        role: user.role,
        erp_id: user.erp_id,
        department: user.department,
        year: user.year,
        section: user.section
      };

      console.log('Demo login successful, creating token for user:', userData.id);

      const token = signToken({ 
        id: user.id, 
        role: userData.role, 
        username: user.username 
      });
      
      const refresh_token = crypto.randomBytes(40).toString("hex");
      
      console.log('Sending successful demo response');
      return res.json({ 
        token, 
        refresh_token, 
        role: userData.role,
        user: userData
      });
    }

  } catch (error) {
    console.error("Login error details:", {
      message: error.message,
      code: error.code,
      sql: error.sql,
      sqlMessage: error.sqlMessage,
      stack: error.stack
    });
    return res.status(500).json({ 
      message: "Server error during login",
      details: error.message 
    });
  }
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

    // Get user data
    const [rows] = await pool.query(
      "SELECT id, username, full_name, role, erp_id, department, year, section FROM users WHERE id = ?",
      [decoded.id]
    );
    
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const userData = {
      id: user.id,
      name: user.full_name,
      username: user.username,
      role: user.role === 'teacher' ? 'faculty' : user.role,
      erp_id: user.erp_id,
      department: user.department,
      year: user.year,
      section: user.section
    };

    const token = signToken({ 
      id: user.id, 
      role: userData.role, 
      username: user.username 
    });
    
    const refresh_token = crypto.randomBytes(40).toString("hex");
    
    return res.json({ 
      token, 
      refresh_token, 
      role: userData.role,
      user: userData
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

  // For demo, just issue a new token
  const token = signToken({ id: 1, role: 'student', username: 'demo' });
  const new_refresh_token = crypto.randomBytes(40).toString("hex");
  
  return res.json({ token, refresh_token: new_refresh_token });
}

async function logout(req, res) {
  return res.json({ message: "Logged out successfully" });
}

// Dashboard data functions for existing database
async function getStudentDashboard(req, res) {
  try {
    // Get student info
    const [userRows] = await pool.query(
      "SELECT id, username, full_name, erp_id, department, year, section FROM users WHERE id = ? AND role = 'student'",
      [req.user.id]
    );
    
    const user = userRows[0];
    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Get attendance data
    const [attendanceRows] = await pool.query(
      "SELECT COUNT(*) as total, SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present FROM attendance WHERE student_id = ?",
      [user.id]
    );

    // Get results
    const [resultRows] = await pool.query(
      "SELECT subject, marks, max_marks, grade FROM results WHERE student_id = ? ORDER BY exam_date DESC LIMIT 5",
      [user.id]
    );

    // Get notices
    const [noticeRows] = await pool.query(
      "SELECT title, content, created_at FROM notices WHERE department = ? OR department = 'All' ORDER BY created_at DESC LIMIT 5",
      [user.department || 'All']
    );

    return res.json({
      profile: {
        id: user.id,
        full_name: user.full_name,
        erp_id: user.erp_id,
        username: user.username,
        department: user.department,
        year: user.year,
        section: user.section
      },
      attendance: attendanceRows[0] || { present: 0, total: 0 },
      results: resultRows,
      announcements: noticeRows,
      timetable: [], // Would need to query timetable table
      requests: [],
      placements: []
    });

  } catch (error) {
    console.error("Dashboard error:", error);
    return res.status(500).json({ message: "Error loading dashboard data" });
  }
}

async function getFacultyDashboard(req, res) {
  try {
    // Get faculty info
    const [userRows] = await pool.query(
      "SELECT id, username, full_name, erp_id, department FROM users WHERE id = ? AND role = 'teacher'",
      [req.user.id]
    );
    
    const user = userRows[0];
    if (!user) {
      return res.status(404).json({ message: "Faculty not found" });
    }

    // Get subjects assigned to this faculty
    const [subjectRows] = await pool.query(
      "SELECT * FROM subjects WHERE department = ?",
      [user.department]
    );

    return res.json({
      profile: {
        id: user.id,
        full_name: user.full_name,
        employee_id: user.erp_id,
        username: user.username,
        department: user.department,
        designation: 'Teacher'
      },
      stats: {
        courses: subjectRows.length,
        pending_requests: 0
      },
      subjects: subjectRows,
      announcements: [],
      timetable: []
    });

  } catch (error) {
    console.error("Faculty dashboard error:", error);
    return res.status(500).json({ message: "Error loading faculty dashboard" });
  }
}

async function getAdminDashboard(req, res) {
  try {
    // Get counts
    const [studentCount] = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'student'");
    const [facultyCount] = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'");
    const [subjectCount] = await pool.query("SELECT COUNT(*) as count FROM subjects");

    return res.json({
      analytics: {
        students: studentCount[0].count,
        faculty: facultyCount[0].count,
        courses: subjectCount[0].count,
        open_grievances: 0
      },
      notifications: [
        { message: 'System running normally', type: 'info' },
        { message: 'Database connected', type: 'success' }
      ]
    });

  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({ message: "Error loading admin dashboard" });
  }
}

module.exports = {
  login,
  refresh,
  logout,
  verifyMfaLogin,
  getStudentDashboard,
  getFacultyDashboard,
  getAdminDashboard
};
