const express = require("express");
const {
  login,
  refresh,
  logout,
  verifyMfaLogin,
  getStudentDashboard,
  getFacultyDashboard,
  getAdminDashboard
} = require("../controllers/demoAuthController");

const router = express.Router();

// Authentication routes
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/mfa/verify", verifyMfaLogin);

// Dashboard routes
router.get("/student/profile", getStudentDashboard);
router.get("/student/attendance", (req, res) => res.json({ present: 85, total: 100 }));
router.get("/student/results", (req, res) => res.json([]));
router.get("/student/timetable", (req, res) => res.json([]));
router.get("/student/announcements", (req, res) => res.json([]));
router.get("/student/requests", (req, res) => res.json([]));
router.get("/student/placements", (req, res) => res.json([]));

router.get("/faculty/profile", getFacultyDashboard);
router.get("/faculty/dashboard", getFacultyDashboard);
router.get("/faculty/timetable", (req, res) => res.json([]));
router.get("/faculty/announcements", (req, res) => res.json([]));

router.get("/admin/analytics", getAdminDashboard);
router.get("/admin/notifications", getAdminDashboard);
router.get("/admin/analytics/departments", getAdminDashboard);

// Admin management routes (demo data)
router.get("/admin/students", (req, res) => res.json([]));
router.get("/admin/faculty", (req, res) => res.json([]));
router.get("/admin/courses", (req, res) => res.json([]));
router.get("/admin/departments", (req, res) => res.json([]));
router.get("/admin/fees", (req, res) => res.json([]));
router.get("/admin/placements", (req, res) => res.json([]));
router.get("/admin/grievances", (req, res) => res.json([]));
router.get("/uploads", (req, res) => res.json([]));

module.exports = router;
