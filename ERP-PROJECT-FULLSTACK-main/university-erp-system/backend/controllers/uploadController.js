const path = require("path");
const pool = require("../config/database");

const VALID_CATEGORIES = new Set(["assignment", "course_material", "admit_card", "notes", "other"]);

async function uploadFile(req, res) {
  const { category, related_type, related_id } = req.body;
  if (!req.file) {
    return res.status(400).json({ message: "file is required" });
  }
  const resolvedCategory = VALID_CATEGORIES.has(category) ? category : "other";

  const storedPath = path.join(process.env.UPLOAD_DIR || "uploads", req.file.filename);
  const [result] = await pool.query(
    `INSERT INTO uploads
     (user_id, role, category, original_name, stored_name, mime_type, size_bytes, path, related_type, related_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role,
      resolvedCategory,
      req.file.originalname,
      req.file.filename,
      req.file.mimetype,
      req.file.size,
      storedPath,
      related_type || null,
      related_id || null
    ]
  );

  return res.status(201).json({
    id: result.insertId,
    category: resolvedCategory,
    name: req.file.originalname,
    url: `/${storedPath.replace(/\\\\/g, "/")}`
  });
}

async function listUploads(req, res) {
  const { category, role } = req.query;
  const isAdmin = req.user.role === "admin";
  const filters = [];
  const params = [];

  if (!isAdmin) {
    filters.push("user_id = ?");
    params.push(req.user.id);
  } else if (role) {
    filters.push("role = ?");
    params.push(role);
  }
  if (category && VALID_CATEGORIES.has(category)) {
    filters.push("category = ?");
    params.push(category);
  }

  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const [rows] = await pool.query(
    `SELECT id, user_id, role, category, original_name, stored_name, mime_type, size_bytes, path, created_at
     FROM uploads
     ${where}
     ORDER BY id DESC
     LIMIT 100`,
    params
  );

  const mapped = rows.map((row) => ({
    ...row,
    url: `/${row.path.replace(/\\\\/g, "/")}`
  }));
  return res.json(mapped);
}

async function deleteUpload(req, res) {
  const { id } = req.params;
  const [rows] = await pool.query(
    "SELECT id, user_id FROM uploads WHERE id = ?",
    [id]
  );
  const upload = rows[0];
  if (!upload) {
    return res.status(404).json({ message: "Upload not found" });
  }
  if (req.user.role !== "admin" && upload.user_id !== req.user.id) {
    return res.status(403).json({ message: "Forbidden" });
  }

  await pool.query("DELETE FROM uploads WHERE id = ?", [id]);
  return res.json({ message: "Upload deleted" });
}

module.exports = {
  uploadFile,
  listUploads,
  deleteUpload
};
