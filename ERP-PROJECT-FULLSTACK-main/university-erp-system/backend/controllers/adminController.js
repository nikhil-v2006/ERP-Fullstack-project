const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const studentModel = require("../models/studentModel");
const facultyModel = require("../models/facultyModel");
const courseModel = require("../models/courseModel");
const { sendEmail, sendSms } = require("../services/notificationService");
const fs = require("fs");

const DEFAULT_BULK_PASSWORD = process.env.BULK_DEFAULT_PASSWORD || "Welcome@123";

function parseCsvText(csvText) {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const rows = lines.slice(1).map((line, index) => {
    const values = line.split(",").map((value) => value.trim());
    const record = {};
    headers.forEach((header, colIndex) => {
      record[header] = values[colIndex] || "";
    });
    return { rowNumber: index + 2, record };
  });
  return { headers, rows };
}

async function loadDepartmentMap(connection) {
  const [rows] = await connection.query("SELECT id, name, code FROM departments");
  const map = new Map();
  rows.forEach((row) => {
    if (row.name) {
      map.set(row.name.toLowerCase(), row.id);
    }
    if (row.code) {
      map.set(row.code.toLowerCase(), row.id);
    }
  });
  return map;
}

function resolveDepartmentId(departmentMap, value) {
  if (!value) return null;
  return departmentMap.get(value.toLowerCase()) || null;
}

function computeSemesterAndBatch(record) {
  const semester = Number(record.semester || 0);
  const batchYear = Number(record.batch_year || 0);
  const year = Number(record.year || 0);
  if (semester && batchYear) {
    return { semester, batch_year: batchYear };
  }
  if (year) {
    const currentYear = new Date().getFullYear();
    const derivedBatch = currentYear - year + 1;
    const derivedSemester = year * 2;
    return { semester: derivedSemester, batch_year: derivedBatch };
  }
  return { semester: null, batch_year: null };
}

async function findOrCreateUser(connection, { login_id, password, email, role }) {
  const [rows] = await connection.query(
    "SELECT id, role FROM users WHERE login_id = ?",
    [login_id]
  );
  if (rows.length > 0) {
    if (rows[0].role !== role) {
      return { error: `login_id already used by ${rows[0].role}` };
    }
    await connection.query("UPDATE users SET email = ? WHERE id = ?", [email, rows[0].id]);
    return { user_id: rows[0].id };
  }
  const hashed = await bcrypt.hash(password, 10);
  const [userResult] = await connection.query(
    "INSERT INTO users (login_id, password_hash, role, email) VALUES (?, ?, ?, ?)",
    [login_id, hashed, role, email]
  );
  return { user_id: userResult.insertId };
}

async function bulkImportStudents(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "CSV file is required" });
  }
  const errors = [];
  let inserted = 0;
  let updated = 0;

  const csvText = await fs.promises.readFile(req.file.path, "utf8");
  await fs.promises.unlink(req.file.path);

  const { rows } = parseCsvText(csvText);
  const connection = await pool.getConnection();
  try {
    const departmentMap = await loadDepartmentMap(connection);

    for (const { rowNumber, record } of rows) {
      const erp_id = record.erp_id || record.roll_no || record.rollno;
      const name = record.name || record.full_name || record.fullname;
      const email = record.email;
      const departmentValue = record.department || record.department_name || record.dept;
      const department_id = resolveDepartmentId(departmentMap, departmentValue);
      const { semester, batch_year } = computeSemesterAndBatch(record);
      const login_id = record.login_id || erp_id;
      const password = record.password || DEFAULT_BULK_PASSWORD;

      if (!erp_id || !name || !email || !department_id) {
        errors.push({ row: rowNumber, field: "required", message: "Missing required fields" });
        continue;
      }
      if (!semester || !batch_year) {
        errors.push({ row: rowNumber, field: "semester", message: "Provide semester and batch_year or year" });
        continue;
      }

      const [existing] = await connection.query(
        "SELECT id, user_id FROM students WHERE roll_no = ?",
        [erp_id]
      );

      if (existing.length > 0) {
        await connection.query(
          `UPDATE students SET full_name = ?, department_id = ?, semester = ?, batch_year = ? WHERE id = ?`,
          [name, department_id, semester, batch_year, existing[0].id]
        );
        await connection.query("UPDATE users SET email = ? WHERE id = ?", [email, existing[0].user_id]);
        updated += 1;
        continue;
      }

      const userResult = await findOrCreateUser(connection, {
        login_id,
        password,
        email,
        role: "student"
      });
      if (userResult.error) {
        errors.push({ row: rowNumber, field: "login_id", message: userResult.error });
        continue;
      }

      await connection.query(
        `INSERT INTO students (user_id, roll_no, full_name, department_id, semester, batch_year)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userResult.user_id, erp_id, name, department_id, semester, batch_year]
      );
      inserted += 1;
    }

    return res.json({ inserted, updated, errors });
  } catch (err) {
    return res.status(500).json({ message: "Bulk import failed", error: err.message });
  } finally {
    connection.release();
  }
}

async function bulkImportFaculty(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "CSV file is required" });
  }
  const errors = [];
  let inserted = 0;
  let updated = 0;

  const csvText = await fs.promises.readFile(req.file.path, "utf8");
  await fs.promises.unlink(req.file.path);

  const { rows } = parseCsvText(csvText);
  const connection = await pool.getConnection();
  try {
    const departmentMap = await loadDepartmentMap(connection);

    for (const { rowNumber, record } of rows) {
      const employee_id = record.erp_id || record.employee_id || record.employeeid;
      const name = record.name || record.full_name || record.fullname;
      const email = record.email;
      const departmentValue = record.department || record.department_name || record.dept;
      const department_id = resolveDepartmentId(departmentMap, departmentValue);
      const login_id = record.login_id || employee_id;
      const password = record.password || DEFAULT_BULK_PASSWORD;
      const designation = record.designation || record.role || "Lecturer";
      const experience = record.experience || null;

      if (!employee_id || !name || !email || !department_id) {
        errors.push({ row: rowNumber, field: "required", message: "Missing required fields" });
        continue;
      }

      const [existing] = await connection.query(
        "SELECT id, user_id FROM faculty WHERE employee_id = ?",
        [employee_id]
      );

      if (existing.length > 0) {
        await connection.query(
          `UPDATE faculty SET full_name = ?, department_id = ?, designation = ?, phone = ? WHERE id = ?`,
          [name, department_id, designation, null, existing[0].id]
        );
        await connection.query("UPDATE users SET email = ? WHERE id = ?", [email, existing[0].user_id]);
        updated += 1;
        continue;
      }

      const userResult = await findOrCreateUser(connection, {
        login_id,
        password,
        email,
        role: "faculty"
      });
      if (userResult.error) {
        errors.push({ row: rowNumber, field: "login_id", message: userResult.error });
        continue;
      }

      await connection.query(
        `INSERT INTO faculty (user_id, employee_id, full_name, department_id, designation)
         VALUES (?, ?, ?, ?, ?)`,
        [userResult.user_id, employee_id, name, department_id, designation]
      );
      inserted += 1;
    }

    return res.json({ inserted, updated, errors });
  } catch (err) {
    return res.status(500).json({ message: "Bulk import failed", error: err.message });
  } finally {
    connection.release();
  }
}

async function bulkImportCourses(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "CSV file is required" });
  }
  const errors = [];
  let inserted = 0;
  let updated = 0;

  const csvText = await fs.promises.readFile(req.file.path, "utf8");
  await fs.promises.unlink(req.file.path);

  const { rows } = parseCsvText(csvText);
  const connection = await pool.getConnection();
  try {
    const departmentMap = await loadDepartmentMap(connection);

    for (const { rowNumber, record } of rows) {
      const code = record.code || record.course_code || record.coursecode;
      const title = record.name || record.title || record.course_name || record.coursename;
      const departmentValue = record.department || record.department_name || record.dept;
      const department_id = resolveDepartmentId(departmentMap, departmentValue);
      const credits = Number(record.credits || 3);
      const semester = Number(record.semester || 1);

      if (!code || !title || !department_id) {
        errors.push({ row: rowNumber, field: "required", message: "Missing required fields" });
        continue;
      }

      const [existing] = await connection.query(
        "SELECT id FROM courses WHERE code = ?",
        [code]
      );

      if (existing.length > 0) {
        await connection.query(
          `UPDATE courses SET title = ?, department_id = ?, semester = ?, credits = ? WHERE id = ?`,
          [title, department_id, semester, credits, existing[0].id]
        );
        updated += 1;
        continue;
      }

      await connection.query(
        `INSERT INTO courses (code, title, department_id, semester, credits)
         VALUES (?, ?, ?, ?, ?)`,
        [code, title, department_id, semester, credits]
      );
      inserted += 1;
    }

    return res.json({ inserted, updated, errors });
  } catch (err) {
    return res.status(500).json({ message: "Bulk import failed", error: err.message });
  } finally {
    connection.release();
  }
}

async function createDepartment(req, res) {
  const { name, code } = req.body;
  if (!name || !code) {
    return res.status(400).json({ message: "name and code are required" });
  }
  const [result] = await pool.query(
    "INSERT INTO departments (name, code) VALUES (?, ?)",
    [name, code]
  );
  return res.status(201).json({ department_id: result.insertId });
}

async function listDepartments(req, res) {
  const [rows] = await pool.query(
    "SELECT id, name, code FROM departments ORDER BY name"
  );
  return res.json(rows);
}

async function updateDepartment(req, res) {
  const { id } = req.params;
  const { name, code } = req.body;
  if (!name || !code) {
    return res.status(400).json({ message: "name and code are required" });
  }
  await pool.query(
    "UPDATE departments SET name = ?, code = ? WHERE id = ?",
    [name, code, id]
  );
  return res.json({ message: "Department updated" });
}

async function deleteDepartment(req, res) {
  const { id } = req.params;
  await pool.query("DELETE FROM departments WHERE id = ?", [id]);
  return res.json({ message: "Department deleted" });
}

async function createStudent(req, res) {
  const {
    login_id,
    password,
    email,
    roll_no,
    full_name,
    department_id,
    semester,
    batch_year,
    phone,
    address,
    mentor_faculty_id
  } = req.body;

  if (!login_id || !password || !email || !roll_no || !full_name || !department_id || !semester || !batch_year) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const hashed = await bcrypt.hash(password, 10);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [userResult] = await connection.query(
      "INSERT INTO users (login_id, password_hash, role, email) VALUES (?, ?, 'student', ?)",
      [login_id, hashed, email]
    );
    const [studentResult] = await connection.query(
      `INSERT INTO students (user_id, roll_no, full_name, department_id, semester, batch_year, phone, address, mentor_faculty_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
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
    await connection.commit();
    return res.status(201).json({ student_id: studentResult.insertId });
  } catch (err) {
    await connection.rollback();
    return res.status(400).json({ message: "Unable to create student", error: err.code });
  } finally {
    connection.release();
  }
}

async function createFaculty(req, res) {
  const {
    login_id,
    password,
    email,
    employee_id,
    full_name,
    department_id,
    designation,
    phone
  } = req.body;

  if (!login_id || !password || !email || !employee_id || !full_name || !department_id) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const hashed = await bcrypt.hash(password, 10);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [userResult] = await connection.query(
      "INSERT INTO users (login_id, password_hash, role, email) VALUES (?, ?, 'faculty', ?)",
      [login_id, hashed, email]
    );
    const [facultyResult] = await connection.query(
      `INSERT INTO faculty (user_id, employee_id, full_name, department_id, designation, phone)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        employee_id,
        full_name,
        department_id,
        designation || null,
        phone || null
      ]
    );
    await connection.commit();
    return res.status(201).json({ faculty_id: facultyResult.insertId });
  } catch (err) {
    await connection.rollback();
    return res.status(400).json({ message: "Unable to create faculty", error: err.code });
  } finally {
    connection.release();
  }
}

async function listStudents(req, res) {
  const rows = await studentModel.listStudents();
  return res.json(rows);
}

async function listFaculty(req, res) {
  const rows = await facultyModel.listFaculty();
  return res.json(rows);
}

async function updateStudent(req, res) {
  const { id } = req.params;
  const {
    roll_no,
    full_name,
    department_id,
    semester,
    batch_year,
    phone,
    address,
    mentor_faculty_id
  } = req.body;

  if (!roll_no || !full_name || !department_id || !semester || !batch_year) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  await studentModel.updateStudent(id, {
    roll_no,
    full_name,
    department_id,
    semester,
    batch_year,
    phone,
    address,
    mentor_faculty_id
  });
  return res.json({ message: "Student updated" });
}

async function deleteStudent(req, res) {
  const { id } = req.params;
  await studentModel.deleteStudent(id);
  return res.json({ message: "Student deleted" });
}

async function updateFaculty(req, res) {
  const { id } = req.params;
  const {
    employee_id,
    full_name,
    department_id,
    designation,
    phone
  } = req.body;

  if (!employee_id || !full_name || !department_id) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  await facultyModel.updateFaculty(id, {
    employee_id,
    full_name,
    department_id,
    designation,
    phone
  });
  return res.json({ message: "Faculty updated" });
}

async function deleteFaculty(req, res) {
  const { id } = req.params;
  await facultyModel.deleteFaculty(id);
  return res.json({ message: "Faculty deleted" });
}

async function createCourse(req, res) {
  const { code, title, department_id, semester, credits } = req.body;
  if (!code || !title || !department_id || !semester) {
    return res.status(400).json({ message: "Missing required fields" });
  }
  const courseId = await courseModel.createCourse({
    code,
    title,
    department_id,
    semester,
    credits
  });
  return res.status(201).json({ course_id: courseId });
}

async function listCourses(req, res) {
  const rows = await courseModel.listCourses();
  return res.json(rows);
}

async function updateCourse(req, res) {
  const { id } = req.params;
  const { code, title, department_id, semester, credits } = req.body;
  if (!code || !title || !department_id || !semester) {
    return res.status(400).json({ message: "Missing required fields" });
  }
  await courseModel.updateCourse(id, {
    code,
    title,
    department_id,
    semester,
    credits
  });
  return res.json({ message: "Course updated" });
}

async function deleteCourse(req, res) {
  const { id } = req.params;
  await courseModel.deleteCourse(id);
  return res.json({ message: "Course deleted" });
}

async function analytics(req, res) {
  const [[students]] = await pool.query("SELECT COUNT(*) AS count FROM students");
  const [[faculty]] = await pool.query("SELECT COUNT(*) AS count FROM faculty");
  const [[courses]] = await pool.query("SELECT COUNT(*) AS count FROM courses");
  const [[grievances]] = await pool.query("SELECT COUNT(*) AS count FROM grievances WHERE status <> 'resolved'");

  return res.json({
    students: students.count,
    faculty: faculty.count,
    courses: courses.count,
    open_grievances: grievances.count
  });
}

async function notifications(req, res) {
  const [grievanceRows] = await pool.query(
    "SELECT title, status, created_at FROM grievances ORDER BY created_at DESC LIMIT 3"
  );
  const [requestRows] = await pool.query(
    "SELECT category, status, created_at FROM student_requests ORDER BY created_at DESC LIMIT 3"
  );
  const [placementRows] = await pool.query(
    "SELECT company, role, status, created_at FROM placements ORDER BY created_at DESC LIMIT 3"
  );

  const items = [
    ...grievanceRows.map((g) => ({
      type: "Grievance",
      message: `${g.title} (${g.status})`,
      created_at: g.created_at
    })),
    ...requestRows.map((r) => ({
      type: "Request",
      message: `${r.category} (${r.status})`,
      created_at: r.created_at
    })),
    ...placementRows.map((p) => ({
      type: "Placement",
      message: `${p.company} - ${p.role} (${p.status})`,
      created_at: p.created_at
    }))
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return res.json(items.slice(0, 6));
}

async function departmentAnalytics(req, res) {
  const [rows] = await pool.query(
    `SELECT d.name,
            COUNT(DISTINCT s.id) AS students,
            COUNT(DISTINCT f.id) AS faculty,
            COUNT(DISTINCT c.id) AS courses
     FROM departments d
     LEFT JOIN students s ON s.department_id = d.id
     LEFT JOIN faculty f ON f.department_id = d.id
     LEFT JOIN courses c ON c.department_id = d.id
     GROUP BY d.id
     ORDER BY d.name`
  );
  return res.json(rows);
}

async function listUserPreferences(req, res) {
  const [rows] = await pool.query(
    `SELECT u.id, u.login_id, u.role, u.email, up.preferences
     FROM users u
     LEFT JOIN user_preferences up ON up.user_id = u.id
     ORDER BY u.id DESC`
  );
  return res.json(rows);
}

async function updateUserPreferences(req, res) {
  const { userId } = req.params;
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
    [userId, JSON.stringify(preferences)]
  );
  await pool.query(
    `INSERT INTO user_preferences_history (user_id, changed_by_user_id, preferences)
     VALUES (?, ?, ?)`,
    [userId, req.user.id, JSON.stringify(preferences)]
  );
  return res.json({ message: "User preferences updated" });
}

async function bulkUpdatePreferences(req, res) {
  const { preferences, role } = req.body;
  if (!preferences || typeof preferences !== "object") {
    return res.status(400).json({ message: "preferences object required" });
  }
  if (JSON.stringify(preferences).length > 10000) {
    return res.status(400).json({ message: "preferences too large" });
  }

  const [users] = role
    ? await pool.query("SELECT id FROM users WHERE role = ?", [role])
    : await pool.query("SELECT id FROM users");

  if (!users.length) {
    return res.status(404).json({ message: "No users found for bulk update" });
  }

  const values = users.map((u) => [u.id, JSON.stringify(preferences)]);
  await pool.query(
    `INSERT INTO user_preferences (user_id, preferences)
     VALUES ?
     ON DUPLICATE KEY UPDATE preferences = VALUES(preferences)`,
    [values]
  );
  const historyValues = users.map((u) => [u.id, req.user.id, JSON.stringify(preferences)]);
  await pool.query(
    `INSERT INTO user_preferences_history (user_id, changed_by_user_id, preferences)
     VALUES ?`,
    [historyValues]
  );

  return res.json({ message: "Bulk preferences applied", count: users.length });
}

async function bulkResetDefaults(req, res) {
  const { defaults, role } = req.body;
  let resolvedDefaults = defaults;
  if (!resolvedDefaults) {
    const [rows] = await pool.query(
      "SELECT role, preferences FROM role_defaults"
    );
    resolvedDefaults = rows.reduce((acc, row) => {
      acc[row.role] = row.preferences;
      return acc;
    }, {});
  }
  if (!resolvedDefaults || typeof resolvedDefaults !== "object") {
    return res.status(400).json({ message: "defaults object required" });
  }

  const [users] = role
    ? await pool.query("SELECT id, role FROM users WHERE role = ?", [role])
    : await pool.query("SELECT id, role FROM users");

  if (!users.length) {
    return res.status(404).json({ message: "No users found for reset" });
  }

  const values = users.map((u) => [u.id, JSON.stringify(resolvedDefaults[u.role] || {})]);
  await pool.query(
    `INSERT INTO user_preferences (user_id, preferences)
     VALUES ?
     ON DUPLICATE KEY UPDATE preferences = VALUES(preferences)`,
    [values]
  );
  const historyValues = users.map((u) => [u.id, req.user.id, JSON.stringify(resolvedDefaults[u.role] || {})]);
  await pool.query(
    `INSERT INTO user_preferences_history (user_id, changed_by_user_id, preferences)
     VALUES ?`,
    [historyValues]
  );

  return res.json({ message: "Defaults reset applied", count: users.length });
}

async function importPreferences(req, res) {
  const { users } = req.body;
  if (!Array.isArray(users) || !users.length) {
    return res.status(400).json({ message: "users array required" });
  }
  if (users.length > 500) {
    return res.status(400).json({ message: "too many users in one import" });
  }
  const values = users.map((u) => [u.id, JSON.stringify(u.preferences || {})]);
  await pool.query(
    `INSERT INTO user_preferences (user_id, preferences)
     VALUES ?
     ON DUPLICATE KEY UPDATE preferences = VALUES(preferences)`,
    [values]
  );
  const historyValues = users.map((u) => [u.id, req.user.id, JSON.stringify(u.preferences || {})]);
  await pool.query(
    `INSERT INTO user_preferences_history (user_id, changed_by_user_id, preferences)
     VALUES ?`,
    [historyValues]
  );
  return res.json({ message: "Imported preferences applied", count: users.length });
}

async function getRoleDefaults(req, res) {
  const [rows] = await pool.query(
    "SELECT role, preferences FROM role_defaults"
  );
  return res.json(rows);
}

async function updateRoleDefaults(req, res) {
  const { role, preferences } = req.body;
  if (!role || !preferences || typeof preferences !== "object") {
    return res.status(400).json({ message: "role and preferences required" });
  }
  if (JSON.stringify(preferences).length > 10000) {
    return res.status(400).json({ message: "preferences too large" });
  }
  await pool.query(
    `INSERT INTO role_defaults (role, preferences)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE preferences = VALUES(preferences)`,
    [role, JSON.stringify(preferences)]
  );
  return res.json({ message: "Role defaults updated" });
}

async function uiUsageAnalytics(req, res) {
  const [rows] = await pool.query(
    `SELECT role, section, action, count
     FROM ui_usage
     ORDER BY count DESC`
  );
  return res.json(rows);
}

async function uiUsageTrends(req, res) {
  const [rows] = await pool.query(
    `SELECT DATE(created_at) AS day, COUNT(*) AS count
     FROM ui_usage_events
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
     GROUP BY day
     ORDER BY day`
  );
  return res.json(rows);
}

async function uiUsageHeatmap(req, res) {
  const [rows] = await pool.query(
    `SELECT role, section, SUM(count) AS total
     FROM ui_usage
     GROUP BY role, section`
  );
  return res.json(rows);
}

async function getPreferenceHistory(req, res) {
  const { userId } = req.params;
  const [rows] = await pool.query(
    `SELECT h.id, h.created_at, u.login_id AS changed_by, h.preferences
     FROM user_preferences_history h
     JOIN users u ON u.id = h.changed_by_user_id
     WHERE h.user_id = ?
     ORDER BY h.created_at DESC
     LIMIT 20`,
    [userId]
  );
  return res.json(rows);
}

async function exportAllPreferences(req, res) {
  const [rows] = await pool.query(
    `SELECT u.id, u.login_id, u.role, u.email, up.preferences
     FROM users u
     LEFT JOIN user_preferences up ON up.user_id = u.id
     ORDER BY u.id`
  );
  return res.json({ users: rows });
}

// Fees CRUD
async function listFees(req, res) {
  const [rows] = await pool.query(
    `SELECT f.id, f.student_id, s.roll_no, s.full_name, f.fee_type, f.amount, f.status, f.due_date
     FROM fees f
     JOIN students s ON f.student_id = s.id
     ORDER BY f.id DESC`
  );
  return res.json(rows);
}

async function createFee(req, res) {
  const { student_id, fee_type, amount, status, due_date } = req.body;
  if (!student_id || !fee_type || !amount) {
    return res.status(400).json({ message: "student_id, fee_type, amount required" });
  }
  const [result] = await pool.query(
    `INSERT INTO fees (student_id, fee_type, amount, status, due_date)
     VALUES (?, ?, ?, ?, ?)`,
    [student_id, fee_type, amount, status || "unpaid", due_date || null]
  );
  return res.status(201).json({ id: result.insertId });
}

async function updateFee(req, res) {
  const { id } = req.params;
  const { student_id, fee_type, amount, status, due_date } = req.body;
  await pool.query(
    `UPDATE fees SET student_id = ?, fee_type = ?, amount = ?, status = ?, due_date = ? WHERE id = ?`,
    [student_id, fee_type, amount, status, due_date, id]
  );
  return res.json({ message: "Fee updated" });
}

async function deleteFee(req, res) {
  const { id } = req.params;
  await pool.query("DELETE FROM fees WHERE id = ?", [id]);
  return res.json({ message: "Fee deleted" });
}

// Placements CRUD
async function listPlacements(req, res) {
  const [rows] = await pool.query(
    `SELECT p.id, p.student_id, s.roll_no, s.full_name, p.company, p.role, p.status, p.package_lpa
     FROM placements p
     JOIN students s ON p.student_id = s.id
     ORDER BY p.id DESC`
  );
  return res.json(rows);
}

async function createPlacementAdmin(req, res) {
  const { student_id, company, role, status, package_lpa } = req.body;
  if (!student_id || !company || !role) {
    return res.status(400).json({ message: "student_id, company, role required" });
  }
  const [result] = await pool.query(
    `INSERT INTO placements (student_id, company, role, status, package_lpa)
     VALUES (?, ?, ?, ?, ?)`,
    [student_id, company, role, status || "applied", package_lpa || null]
  );
  return res.status(201).json({ id: result.insertId });
}

async function updatePlacement(req, res) {
  const { id } = req.params;
  const { student_id, company, role, status, package_lpa } = req.body;
  await pool.query(
    `UPDATE placements SET student_id = ?, company = ?, role = ?, status = ?, package_lpa = ? WHERE id = ?`,
    [student_id, company, role, status, package_lpa, id]
  );
  return res.json({ message: "Placement updated" });
}

async function deletePlacement(req, res) {
  const { id } = req.params;
  await pool.query("DELETE FROM placements WHERE id = ?", [id]);
  return res.json({ message: "Placement deleted" });
}

// Grievances CRUD
async function listGrievances(req, res) {
  const [rows] = await pool.query(
    `SELECT g.id, s.roll_no, s.full_name, g.title, g.status, g.created_at
     FROM grievances g
     JOIN students s ON g.student_id = s.id
     ORDER BY g.id DESC`
  );
  return res.json(rows);
}

async function updateGrievance(req, res) {
  const { id } = req.params;
  const { status } = req.body;
  await pool.query(
    `UPDATE grievances SET status = ? WHERE id = ?`,
    [status, id]
  );
  return res.json({ message: "Grievance updated" });
}

async function deleteGrievance(req, res) {
  const { id } = req.params;
  await pool.query("DELETE FROM grievances WHERE id = ?", [id]);
  return res.json({ message: "Grievance deleted" });
}

async function sendNotification(req, res) {
  const { channel, message, subject, role, user_id } = req.body;
  if (!channel || !message) {
    return res.status(400).json({ message: "channel and message required" });
  }
  if (!["email", "sms"].includes(channel)) {
    return res.status(400).json({ message: "channel must be email or sms" });
  }

  let users = [];
  if (user_id) {
    const [rows] = await pool.query(
      "SELECT id, role, email FROM users WHERE id = ?",
      [user_id]
    );
    users = rows;
  } else if (role) {
    const [rows] = await pool.query(
      "SELECT id, role, email FROM users WHERE role = ?",
      [role]
    );
    users = rows;
  } else {
    return res.status(400).json({ message: "user_id or role is required" });
  }

  const results = [];
  for (const user of users) {
    let recipient = user.email;
    if (channel === "sms") {
      if (user.role === "student") {
        const [[row]] = await pool.query("SELECT phone FROM students WHERE user_id = ?", [user.id]);
        recipient = row?.phone || null;
      } else if (user.role === "faculty") {
        const [[row]] = await pool.query("SELECT phone FROM faculty WHERE user_id = ?", [user.id]);
        recipient = row?.phone || null;
      }
    }

    let status = "failed";
    let error = null;
    try {
      if (!recipient) {
        throw new Error("Missing recipient");
      }
      if (channel === "email") {
        const resp = await sendEmail({ to: recipient, subject, message });
        status = resp.status;
        error = resp.error || null;
      } else {
        const resp = await sendSms({ to: recipient, message });
        status = resp.status;
        error = resp.error || null;
      }
    } catch (err) {
      status = "failed";
      error = err.message;
    }

    await pool.query(
      `INSERT INTO notification_logs (user_id, role, channel, recipient, subject, message, status, error_message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user.id, user.role, channel, recipient, subject || null, message, status, error]
    );

    results.push({ user_id: user.id, status, error });
  }

  return res.json({ count: results.length, results });
}

module.exports = {
  createDepartment,
  listDepartments,
  updateDepartment,
  deleteDepartment,
  createStudent,
  updateStudent,
  deleteStudent,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  listStudents,
  listFaculty,
  createCourse,
  listCourses,
  updateCourse,
  deleteCourse,
  bulkImportStudents,
  bulkImportFaculty,
  bulkImportCourses,
  analytics,
  notifications,
  departmentAnalytics,
  listUserPreferences,
  updateUserPreferences,
  bulkUpdatePreferences,
  bulkResetDefaults,
  importPreferences,
  uiUsageAnalytics,
  uiUsageTrends,
  uiUsageHeatmap,
  getPreferenceHistory,
  exportAllPreferences,
  getRoleDefaults,
  updateRoleDefaults,
  listFees,
  createFee,
  updateFee,
  deleteFee,
  listPlacements,
  createPlacementAdmin,
  updatePlacement,
  deletePlacement,
  listGrievances,
  updateGrievance,
  deleteGrievance,
  sendNotification
};
