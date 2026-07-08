const express = require("express");
const {
  getProfile,
  markAttendance,
  enterMarks,
  getStudentPerformance,
  createAnnouncement,
  getAnnouncements,
  getDashboardStats,
  getTimetable
} = require("../controllers/facultyController");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticate, authorizeRoles("faculty"));
router.get("/profile", getProfile);
router.get("/dashboard", getDashboardStats);
router.get("/announcements", getAnnouncements);
router.get("/timetable", getTimetable);
router.post("/attendance", markAttendance);
router.post("/marks", enterMarks);
router.get("/performance", getStudentPerformance);
router.post("/announcements", createAnnouncement);

module.exports = router;
