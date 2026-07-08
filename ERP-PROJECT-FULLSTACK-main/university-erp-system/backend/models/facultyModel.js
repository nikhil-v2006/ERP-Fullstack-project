const pool = require("../config/database");

async function getFacultyByUserId(userId) {
  const [rows] = await pool.query(
    "SELECT f.*, d.name AS department_name FROM faculty f JOIN departments d ON f.department_id = d.id WHERE f.user_id = ?",
    [userId]
  );
  return rows[0];
}

async function listFaculty() {
  const [rows] = await pool.query(
    `SELECT f.id, f.employee_id, f.full_name, f.department_id, f.designation, f.phone,
            d.name AS department_name, u.email, u.login_id
     FROM faculty f
     JOIN departments d ON f.department_id = d.id
     JOIN users u ON f.user_id = u.id
     ORDER BY f.id DESC`
  );
  return rows;
}

async function createFaculty(faculty) {
  const {
    user_id,
    employee_id,
    full_name,
    department_id,
    designation,
    phone
  } = faculty;

  const [result] = await pool.query(
    `INSERT INTO faculty (user_id, employee_id, full_name, department_id, designation, phone)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      user_id,
      employee_id,
      full_name,
      department_id,
      designation || null,
      phone || null
    ]
  );
  return result.insertId;
}

async function updateFaculty(facultyId, updates) {
  const {
    employee_id,
    full_name,
    department_id,
    designation,
    phone
  } = updates;
  await pool.query(
    `UPDATE faculty
     SET employee_id = ?, full_name = ?, department_id = ?, designation = ?, phone = ?
     WHERE id = ?`,
    [
      employee_id,
      full_name,
      department_id,
      designation || null,
      phone || null,
      facultyId
    ]
  );
}

async function deleteFaculty(facultyId) {
  await pool.query("DELETE FROM faculty WHERE id = ?", [facultyId]);
}

module.exports = {
  getFacultyByUserId,
  listFaculty,
  createFaculty,
  updateFaculty,
  deleteFaculty
};
