const express = require("express");
const {
  login,
  refresh,
  logout,
  verifyMfaLogin,
  getStudentDashboard,
  getFacultyDashboard,
  getAdminDashboard
} = require("../controllers/existingAuthController");
const {
  getStudentDashboardData,
  getFacultyDashboardData,
  getAdminAnalytics
} = require("../controllers/existingDashboardController");
const pool = require("../config/database");

const router = express.Router();

// Test database connection
router.get("/test-db", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT COUNT(*) as userCount FROM users");
    res.json({ 
      status: "Database connected", 
      userCount: rows[0].userCount,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      status: "Database error", 
      error: error.message 
    });
  }
});

// Authentication routes
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/mfa/verify", verifyMfaLogin);

// Dashboard routes (Aggregated for performance)
router.get("/student/dashboard", getStudentDashboardData);
router.get("/student/profile", getStudentDashboardData);
router.get("/faculty/dashboard", getFacultyDashboardData);
router.get("/faculty/profile", getFacultyDashboardData);
router.get("/admin/analytics", getAdminAnalytics);

// Specific Detail routes (fetching from real tables)
router.get("/student/attendance", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM attendance WHERE student_id = ?", [req.user.id]);
    res.json(rows);
  } catch(e) { res.status(500).json([]) }
});

router.get("/student/results", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT g.*, c.title as course_name FROM grades g JOIN courses c ON g.course_id = c.id WHERE g.student_id = ?", [req.user.id]);
    res.json(rows);
  } catch(e) { res.status(500).json([]) }
});

router.get("/student/announcements", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM announcements WHERE target_audience IN ('all', 'students') AND is_active = 1 ORDER BY created_at DESC");
    res.json(rows);
  } catch(e) { res.status(500).json([]) }
});

// Admin management routes (now pulling from real tables)
router.get("/admin/students", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT s.*, d.name as department FROM students s JOIN departments d ON s.department_id = d.id");
    res.json(rows);
  } catch(e) { res.status(500).json([]) }
});

router.get("/admin/faculty", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT f.*, d.name as department FROM faculty f JOIN departments d ON f.department_id = d.id");
    res.json(rows);
  } catch(e) { res.status(500).json([]) }
});

router.get("/admin/courses", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT c.*, d.name as department FROM courses c JOIN departments d ON c.department_id = d.id");
    res.json(rows);
  } catch(e) { res.status(500).json([]) }
});

router.get("/admin/fees", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT f.*, s.full_name as student_name FROM fees f JOIN students s ON f.student_id = s.id");
    res.json(rows);
  } catch(e) { res.status(500).json([]) }
});
router.get("/uploads", (req, res) => res.json([]));

module.exports = router;
