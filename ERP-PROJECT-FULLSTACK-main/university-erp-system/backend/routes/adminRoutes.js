const express = require("express");
const {
  createDepartment,
  listDepartments,
  updateDepartment,
  deleteDepartment,
  createStudent,
  updateStudent,
  deleteStudent,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  listStudents,
  listFaculty,
  createCourse,
  listCourses,
  updateCourse,
  deleteCourse,
  bulkImportStudents,
  bulkImportFaculty,
  bulkImportCourses,
  analytics,
  notifications,
  departmentAnalytics,
  listUserPreferences,
  updateUserPreferences,
  bulkUpdatePreferences,
  bulkResetDefaults,
  importPreferences,
  uiUsageAnalytics,
  uiUsageTrends,
  uiUsageHeatmap,
  getPreferenceHistory,
  exportAllPreferences,
  getRoleDefaults,
  updateRoleDefaults,
  listFees,
  createFee,
  updateFee,
  deleteFee,
  listPlacements,
  createPlacementAdmin,
  updatePlacement,
  deletePlacement,
  listGrievances,
  updateGrievance,
  deleteGrievance,
  sendNotification
} = require("../controllers/adminController");
const rateLimit = require("../middleware/rateLimit");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");
const { upload } = require("../middleware/upload");

const router = express.Router();

router.use(authenticate, authorizeRoles("admin"));
router.post("/departments", createDepartment);
router.get("/departments", listDepartments);
router.put("/departments/:id", updateDepartment);
router.delete("/departments/:id", deleteDepartment);
router.post("/students", createStudent);
router.get("/students", listStudents);
router.post("/students/bulk", upload.single("file"), bulkImportStudents);
router.put("/students/:id", updateStudent);
router.delete("/students/:id", deleteStudent);
router.post("/faculty", createFaculty);
router.get("/faculty", listFaculty);
router.post("/faculty/bulk", upload.single("file"), bulkImportFaculty);
router.put("/faculty/:id", updateFaculty);
router.delete("/faculty/:id", deleteFaculty);
router.post("/courses", createCourse);
router.get("/courses", listCourses);
router.post("/courses/bulk", upload.single("file"), bulkImportCourses);
router.put("/courses/:id", updateCourse);
router.delete("/courses/:id", deleteCourse);
router.get("/analytics", analytics);
router.get("/notifications", notifications);
router.post("/notifications/send", sendNotification);
router.get("/analytics/departments", departmentAnalytics);
router.get("/preferences", rateLimit({ max: 60 }), listUserPreferences);
router.put("/preferences/:userId", rateLimit({ max: 60 }), updateUserPreferences);
router.post("/preferences/bulk", rateLimit({ max: 30 }), bulkUpdatePreferences);
router.post("/preferences/reset", rateLimit({ max: 30 }), bulkResetDefaults);
router.post("/preferences/import", rateLimit({ max: 20 }), importPreferences);
router.get("/preferences/export", rateLimit({ max: 20 }), exportAllPreferences);
router.get("/preferences/history/:userId", rateLimit({ max: 60 }), getPreferenceHistory);
router.get("/preferences/defaults", rateLimit({ max: 30 }), getRoleDefaults);
router.put("/preferences/defaults", rateLimit({ max: 30 }), updateRoleDefaults);
router.get("/analytics/ui-usage", uiUsageAnalytics);
router.get("/analytics/ui-usage/trends", uiUsageTrends);
router.get("/analytics/ui-usage/heatmap", uiUsageHeatmap);
router.get("/fees", listFees);
router.post("/fees", createFee);
router.put("/fees/:id", updateFee);
router.delete("/fees/:id", deleteFee);
router.get("/placements", listPlacements);
router.post("/placements", createPlacementAdmin);
router.put("/placements/:id", updatePlacement);
router.delete("/placements/:id", deletePlacement);
router.get("/grievances", listGrievances);
router.put("/grievances/:id", updateGrievance);
router.delete("/grievances/:id", deleteGrievance);

module.exports = router;
