const express = require("express");
const { upload } = require("../middleware/upload");
const {
  mockCloudUpload,
  getMockCloudFiles
} = require("../controllers/cloudStorageController");

const router = express.Router();

// Publicly available routes for demo (no middleware)
router.get("/", getMockCloudFiles);
router.post("/", upload.single("file"), mockCloudUpload);

// In a real app, delete would remove from cloud bucket
router.delete("/:id", (req, res) => res.json({ message: "File removed from cloud storage" }));

module.exports = router;
