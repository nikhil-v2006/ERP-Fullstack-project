const express = require("express");
const { authenticate } = require("../middleware/authMiddleware");
const { createEvent, listEvents, deleteEvent } = require("../controllers/calendarController");

const router = express.Router();

router.use(authenticate);

router.get("/", listEvents);
router.post("/", createEvent);
router.delete("/:id", deleteEvent);

module.exports = router;
