const express = require("express");
const { getPreferences, updatePreferences, recordUiUsage } = require("../controllers/userController");
const { authenticate } = require("../middleware/authMiddleware");
const rateLimit = require("../middleware/rateLimit");

const router = express.Router();

router.use(authenticate);
router.get("/preferences", rateLimit({ max: 120 }), getPreferences);
router.put("/preferences", rateLimit({ max: 60 }), updatePreferences);
router.post("/ui-usage", rateLimit({ max: 240 }), recordUiUsage);

module.exports = router;
