const pool = require("../config/database");

async function getStudentByUserId(userId) {
  const [rows] = await pool.query(
    "SELECT s.*, d.name AS department_name FROM students s JOIN departments d ON s.department_id = d.id WHERE s.user_id = ?",
    [userId]
  );
  return rows[0];
}

async function getStudentById(studentId) {
  const [rows] = await pool.query(
    "SELECT s.*, d.name AS department_name FROM students s JOIN departments d ON s.department_id = d.id WHERE s.id = ?",
    [studentId]
  );
  return rows[0];
}

async function listStudents() {
  const [rows] = await pool.query(
    `SELECT s.id, s.roll_no, s.full_name, s.department_id, s.semester, s.batch_year, s.phone, s.address, s.mentor_faculty_id,
            d.name AS department_name, u.username
     FROM students s
     JOIN departments d ON s.department_id = d.id
     JOIN users u ON s.user_id = u.id
     ORDER BY s.id DESC`
  );
  return rows;
}

async function createStudent(student) {
  const {
    user_id,
    roll_no,
    full_name,
    department_id,
    semester,
    batch_year,
    phone,
    address,
    mentor_faculty_id
  } = student;

  const [result] = await pool.query(
    `INSERT INTO students (user_id, roll_no, full_name, department_id, semester, batch_year, phone, address, mentor_faculty_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user_id,
      roll_no,
      full_name,
      department_id,
      semester,
      batch_year,
      phone || null,
      address || null,
      mentor_faculty_id || null
    ]
  );
  return result.insertId;
}

async function updateStudent(studentId, updates) {
  const {
    roll_no,
    full_name,
    department_id,
    semester,
    batch_year,
    phone,
    address,
    mentor_faculty_id
  } = updates;
  await pool.query(
    `UPDATE students
     SET roll_no = ?, full_name = ?, department_id = ?, semester = ?, batch_year = ?,
         phone = ?, address = ?, mentor_faculty_id = ?
     WHERE id = ?`,
    [
      roll_no,
      full_name,
      department_id,
      semester,
      batch_year,
      phone || null,
      address || null,
      mentor_faculty_id || null,
      studentId
    ]
  );
}

async function deleteStudent(studentId) {
  await pool.query("DELETE FROM students WHERE id = ?", [studentId]);
}

module.exports = {
  getStudentByUserId,
  getStudentById,
  listStudents,
  createStudent,
  updateStudent,
  deleteStudent
};
