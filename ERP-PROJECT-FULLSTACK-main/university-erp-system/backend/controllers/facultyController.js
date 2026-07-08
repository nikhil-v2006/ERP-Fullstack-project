const pool = require("../config/database");
const facultyModel = require("../models/facultyModel");

async function getProfile(req, res) {
  const faculty = await facultyModel.getFacultyByUserId(req.user.id);
  if (!faculty) {
    return res.status(404).json({ message: "Faculty profile not found" });
  }
  return res.json(faculty);
}

async function markAttendance(req, res) {
  const { student_id, course_id, attendance_date, status } = req.body;
  const faculty = await facultyModel.getFacultyByUserId(req.user.id);
  if (!faculty || !student_id || !course_id || !attendance_date || !status) {
    return res.status(400).json({ message: "Required fields missing" });
  }

  await pool.query(
    "INSERT INTO attendance (student_id, course_id, attendance_date, status, marked_by) VALUES (?, ?, ?, ?, ?)",
    [student_id, course_id, attendance_date, status, faculty.id]
  );
  return res.status(201).json({ message: "Attendance marked" });
}

async function enterMarks(req, res) {
  const { student_id, course_id, internal_marks, external_marks, grade } = req.body;
  const faculty = await facultyModel.getFacultyByUserId(req.user.id);
  if (!faculty || !student_id || !course_id) {
    return res.status(400).json({ message: "Required fields missing" });
  }

  await pool.query(
    `INSERT INTO results (student_id, course_id, internal_marks, external_marks, grade, published_at)
     VALUES (?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE internal_marks = VALUES(internal_marks),
                             external_marks = VALUES(external_marks),
                             grade = VALUES(grade),
                             published_at = NOW()`,
    [student_id, course_id, internal_marks || 0, external_marks || 0, grade || null]
  );
  return res.status(201).json({ message: "Marks updated" });
}

async function getStudentPerformance(req, res) {
  const { course_id } = req.query;
  if (!course_id) {
    return res.status(400).json({ message: "course_id is required" });
  }

  const [rows] = await pool.query(
    `SELECT s.roll_no, s.full_name, r.internal_marks, r.external_marks, r.grade
     FROM results r
     JOIN students s ON r.student_id = s.id
     WHERE r.course_id = ?
     ORDER BY s.roll_no`,
    [course_id]
  );
  return res.json(rows);
}

async function createAnnouncement(req, res) {
  const { title, body, audience } = req.body;
  if (!title || !body) {
    return res.status(400).json({ message: "title and body are required" });
  }

  await pool.query(
    "INSERT INTO announcements (created_by, title, body, audience) VALUES (?, ?, ?, ?)",
    [req.user.id, title, body, audience || "all"]
  );
  return res.status(201).json({ message: "Announcement sent" });
}

async function getAnnouncements(req, res) {
  const [rows] = await pool.query(
    "SELECT title, body, audience, created_at FROM announcements WHERE audience IN ('all','faculty') ORDER BY created_at DESC LIMIT 20"
  );
  return res.json(rows);
}

async function getDashboardStats(req, res) {
  const faculty = await facultyModel.getFacultyByUserId(req.user.id);
  if (!faculty) {
    return res.status(404).json({ message: "Faculty profile not found" });
  }

  const [[courses]] = await pool.query(
    "SELECT COUNT(*) AS count FROM course_assignments WHERE faculty_id = ?",
    [faculty.id]
  );
  const [[pending]] = await pool.query(
    "SELECT COUNT(*) AS count FROM student_requests WHERE status = 'open'"
  );
  const [[avgScore]] = await pool.query(
    `SELECT AVG(r.internal_marks + r.external_marks) AS avg_score
     FROM results r
     JOIN course_assignments ca ON r.course_id = ca.course_id
     WHERE ca.faculty_id = ?`,
    [faculty.id]
  );
  const [[announcements]] = await pool.query(
    "SELECT COUNT(*) AS count FROM announcements WHERE created_by = ?",
    [req.user.id]
  );

  return res.json({
    courses: courses.count,
    pending_requests: pending.count,
    average_score: avgScore.avg_score || 0,
    announcements: announcements.count
  });
}

async function getTimetable(req, res) {
  const faculty = await facultyModel.getFacultyByUserId(req.user.id);
  if (!faculty) {
    return res.status(404).json({ message: "Faculty profile not found" });
  }

  const [rows] = await pool.query(
    `SELECT t.day_of_week, t.start_time, t.end_time, t.room, c.code, c.title
     FROM timetable t
     JOIN courses c ON t.course_id = c.id
     JOIN course_assignments ca ON ca.course_id = c.id
     WHERE ca.faculty_id = ?
     ORDER BY FIELD(t.day_of_week, 'Mon','Tue','Wed','Thu','Fri','Sat'), t.start_time`,
    [faculty.id]
  );
  return res.json(rows);
}

module.exports = {
  getProfile,
  markAttendance,
  enterMarks,
  getStudentPerformance,
  createAnnouncement,
  getAnnouncements,
  getDashboardStats,
  getTimetable
};
