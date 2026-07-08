const pool = require("../config/database");

async function createEvent(req, res) {
  const { title, event_date, start_time, location, event_type } = req.body;
  if (!title || !event_date) {
    return res.status(400).json({ message: "title and event_date are required" });
  }

  const [result] = await pool.query(
    `INSERT INTO calendar_events (user_id, role, title, event_date, start_time, location, event_type)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, req.user.role, title, event_date, start_time || null, location || null, event_type || 'Event']
  );

  return res.status(201).json({
    id: result.insertId,
    title,
    event_date,
    start_time,
    location,
    event_type
  });
}

async function listEvents(req, res) {
  // Simple logic: fetch all events. An admin or anyone can see them.
  // For a real ERP, filter based on role/access logic.
  const [rows] = await pool.query(
    `SELECT id, user_id, role, title, DATE_FORMAT(event_date, '%Y-%m-%d') as date, TIME_FORMAT(start_time, '%H:%i') as time, location, event_type as type
     FROM calendar_events
     ORDER BY event_date ASC
     LIMIT 500`
  );

  return res.json(rows);
}

async function deleteEvent(req, res) {
  const { id } = req.params;
  const [rows] = await pool.query(
    "SELECT id, user_id FROM calendar_events WHERE id = ?",
    [id]
  );
  if (!rows[0]) return res.status(404).json({ message: "Event not found" });

  if (req.user.role !== "admin" && rows[0].user_id !== req.user.id) {
    return res.status(403).json({ message: "Forbidden" });
  }

  await pool.query("DELETE FROM calendar_events WHERE id = ?", [id]);
  return res.json({ message: "Event deleted" });
}

module.exports = { createEvent, listEvents, deleteEvent };
