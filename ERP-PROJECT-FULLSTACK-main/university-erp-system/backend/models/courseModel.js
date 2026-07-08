const pool = require("../config/database");

async function listCourses() {
  const [rows] = await pool.query(
    "SELECT c.id, c.code, c.title, c.department_id, c.semester, c.credits, d.name AS department_name FROM courses c JOIN departments d ON c.department_id = d.id ORDER BY c.id DESC"
  );
  return rows;
}

async function createCourse(course) {
  const { code, title, department_id, semester, credits } = course;
  const [result] = await pool.query(
    `INSERT INTO courses (code, title, department_id, semester, credits)
     VALUES (?, ?, ?, ?, ?)`,
    [code, title, department_id, semester, credits || 3]
  );
  return result.insertId;
}

async function updateCourse(courseId, updates) {
  const { code, title, department_id, semester, credits } = updates;
  await pool.query(
    `UPDATE courses
     SET code = ?, title = ?, department_id = ?, semester = ?, credits = ?
     WHERE id = ?`,
    [code, title, department_id, semester, credits || 3, courseId]
  );
}

async function deleteCourse(courseId) {
  await pool.query("DELETE FROM courses WHERE id = ?", [courseId]);
}

module.exports = {
  listCourses,
  createCourse,
  updateCourse,
  deleteCourse
};
