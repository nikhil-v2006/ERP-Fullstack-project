const pool = require("../config/database");
const studentModel = require("../models/studentModel");

async function getProfile(req, res) {
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student) {
    return res.status(404).json({ message: "Student profile not found" });
  }
  return res.json(student);
}

async function getAttendanceSummary(req, res) {
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student) {
    return res.status(404).json({ message: "Student profile not found" });
  }

  const [rows] = await pool.query(
    `SELECT c.code, c.title,
            SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS present_count,
            COUNT(a.id) AS total_classes
     FROM attendance a
     JOIN courses c ON a.course_id = c.id
     WHERE a.student_id = ?
     GROUP BY c.code, c.title`,
    [student.id]
  );

  return res.json(rows);
}

async function getResults(req, res) {
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student) {
    return res.status(404).json({ message: "Student profile not found" });
  }

  const [rows] = await pool.query(
    `SELECT c.code, c.title, r.internal_marks, r.external_marks, r.grade
     FROM results r
     JOIN courses c ON r.course_id = c.id
     WHERE r.student_id = ?`,
    [student.id]
  );
  return res.json(rows);
}

async function getTimetable(req, res) {
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student) {
    return res.status(404).json({ message: "Student profile not found" });
  }

  const [rows] = await pool.query(
    `SELECT t.day_of_week, t.start_time, t.end_time, t.room, c.code, c.title
     FROM timetable t
     JOIN courses c ON t.course_id = c.id
     WHERE c.department_id = ? AND c.semester = ?
     ORDER BY FIELD(t.day_of_week, 'Mon','Tue','Wed','Thu','Fri','Sat'), t.start_time`,
    [student.department_id, student.semester]
  );
  return res.json(rows);
}

async function createFeedback(req, res) {
  const { course_id, rating, comments } = req.body;
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student || !course_id || !rating) {
    return res.status(400).json({ message: "course_id and rating are required" });
  }

  await pool.query(
    "INSERT INTO feedback (student_id, course_id, rating, comments) VALUES (?, ?, ?, ?)",
    [student.id, course_id, rating, comments || null]
  );
  return res.status(201).json({ message: "Feedback submitted" });
}

async function createGrievance(req, res) {
  const { title, description } = req.body;
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student || !title || !description) {
    return res.status(400).json({ message: "title and description are required" });
  }

  await pool.query(
    "INSERT INTO grievances (student_id, title, description) VALUES (?, ?, ?)",
    [student.id, title, description]
  );
  return res.status(201).json({ message: "Grievance created" });
}

async function createPlacement(req, res) {
  const { company, role, package_lpa } = req.body;
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student || !company || !role) {
    return res.status(400).json({ message: "company and role are required" });
  }

  await pool.query(
    "INSERT INTO placements (student_id, company, role, package_lpa) VALUES (?, ?, ?, ?)",
    [student.id, company, role, package_lpa || null]
  );
  return res.status(201).json({ message: "Placement application submitted" });
}

async function createRequest(req, res) {
  const { category, details } = req.body;
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student || !category || !details) {
    return res.status(400).json({ message: "category and details are required" });
  }

  await pool.query(
    "INSERT INTO student_requests (student_id, category, details) VALUES (?, ?, ?)",
    [student.id, category, details]
  );
  return res.status(201).json({ message: "Request submitted" });
}

async function getFees(req, res) {
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student) {
    return res.status(404).json({ message: "Student profile not found" });
  }

  const [rows] = await pool.query(
    "SELECT fee_type, amount, status, due_date FROM fees WHERE student_id = ?",
    [student.id]
  );
  return res.json(rows);
}

async function getAnnouncements(req, res) {
  const [rows] = await pool.query(
    "SELECT title, body, audience, created_at FROM announcements WHERE audience IN ('all','students') ORDER BY created_at DESC LIMIT 20"
  );
  return res.json(rows);
}

async function getRequests(req, res) {
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student) {
    return res.status(404).json({ message: "Student profile not found" });
  }
  const [rows] = await pool.query(
    "SELECT id, category, status, created_at FROM student_requests WHERE student_id = ? ORDER BY created_at DESC",
    [student.id]
  );
  return res.json(rows);
}

async function getPlacements(req, res) {
  const student = await studentModel.getStudentByUserId(req.user.id);
  if (!student) {
    return res.status(404).json({ message: "Student profile not found" });
  }
  const [rows] = await pool.query(
    "SELECT company, role, status, package_lpa, created_at FROM placements WHERE student_id = ? ORDER BY created_at DESC",
    [student.id]
  );
  return res.json(rows);
}

module.exports = {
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
};
