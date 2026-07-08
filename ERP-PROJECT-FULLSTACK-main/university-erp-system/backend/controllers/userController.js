const pool = require("../config/database");

async function getPreferences(req, res) {
  const [rows] = await pool.query(
    "SELECT preferences FROM user_preferences WHERE user_id = ?",
    [req.user.id]
  );
  if (!rows.length) {
    return res.status(404).json({ message: "No preferences found" });
  }
  return res.json({ preferences: rows[0].preferences });
}

async function updatePreferences(req, res) {
  const { preferences } = req.body;
  if (!preferences || typeof preferences !== "object") {
    return res.status(400).json({ message: "preferences object required" });
  }
  if (JSON.stringify(preferences).length > 10000) {
    return res.status(400).json({ message: "preferences too large" });
  }
  await pool.query(
    `INSERT INTO user_preferences (user_id, preferences)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE preferences = VALUES(preferences)`,
    [req.user.id, JSON.stringify(preferences)]
  );
  await pool.query(
    `INSERT INTO user_preferences_history (user_id, changed_by_user_id, preferences)
     VALUES (?, ?, ?)`,
    [req.user.id, req.user.id, JSON.stringify(preferences)]
  );
  return res.json({ message: "Preferences saved" });
}

async function recordUiUsage(req, res) {
  const { role, section, action } = req.body;
  if (!role || !section || !action) {
    return res.status(400).json({ message: "role, section, action required" });
  }
  await pool.query(
    `INSERT INTO ui_usage (role, section, action, count)
     VALUES (?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE count = count + 1`,
    [role, section, action]
  );
  await pool.query(
    `INSERT INTO ui_usage_events (role, section, action)
     VALUES (?, ?, ?)`,
    [role, section, action]
  );
  return res.json({ message: "Usage recorded" });
}

module.exports = { getPreferences, updatePreferences, recordUiUsage };
