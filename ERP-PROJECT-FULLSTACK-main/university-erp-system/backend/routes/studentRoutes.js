const express = require("express");
const {
  getProfile,
  getAttendanceSummary,
  getResults,
  getTimetable,
  createFeedback,
  createGrievance,
  createPlacement,
  createRequest,
  getFees,
  getAnnouncements,
  getRequests,
  getPlacements
} = require("../controllers/studentController");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticate, authorizeRoles("student"));
router.get("/profile", getProfile);
router.get("/attendance", getAttendanceSummary);
router.get("/results", getResults);
router.get("/timetable", getTimetable);
router.get("/fees", getFees);
router.get("/announcements", getAnnouncements);
router.get("/requests", getRequests);
router.get("/placements", getPlacements);
router.post("/feedback", createFeedback);
router.post("/grievances", createGrievance);
router.post("/placements", createPlacement);
router.post("/requests", createRequest);

module.exports = router;
