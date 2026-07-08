require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("../config/database");

async function ensureDepartment(name, code) {
  await pool.query(
    "INSERT INTO departments (name, code) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)",
    [name, code]
  );
  const [[row]] = await pool.query("SELECT id FROM departments WHERE code = ?", [code]);
  return row.id;
}

async function ensureUser({ login_id, password, role, email }) {
  const [rows] = await pool.query(
    "SELECT id FROM users WHERE username = ?",
    [login_id]
  );
  if (rows.length) {
    return rows[0].id;
  }
  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
    [login_id, hash, role]
  );
  return result.insertId;
}

async function ensureFaculty({ user_id, employee_id, full_name, department_id, designation, phone }) {
  const [rows] = await pool.query("SELECT id FROM faculty WHERE employee_id = ?", [employee_id]);
  if (rows.length) return rows[0].id;
  const [result] = await pool.query(
    `INSERT INTO faculty (user_id, employee_id, full_name, department_id, designation, phone)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [user_id, employee_id, full_name, department_id, designation, phone]
  );
  return result.insertId;
}

async function ensureStudent({
  user_id,
  roll_no,
  full_name,
  department_id,
  semester,
  batch_year
}) {
  const [rows] = await pool.query("SELECT id FROM students WHERE roll_no = ?", [roll_no]);
  if (rows.length) return rows[0].id;
  const [result] = await pool.query(
    `INSERT INTO students (user_id, roll_no, full_name, department_id, semester, batch_year)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      user_id,
      roll_no,
      full_name,
      department_id,
      semester,
      batch_year
    ]
  );
  return result.insertId;
}

async function ensureCourse({ code, title, department_id, semester, credits }) {
  await pool.query(
    `INSERT INTO courses (code, title, department_id, semester, credits)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE title = VALUES(title)`,
    [code, title, department_id, semester, credits]
  );
  const [[row]] = await pool.query("SELECT id FROM courses WHERE code = ?", [code]);
  return row.id;
}

async function ensureCourseAssignment(course_id, faculty_id) {
  await pool.query(
    `INSERT IGNORE INTO course_assignments (course_id, faculty_id, academic_year)
     VALUES (?, ?, '2025-2026')`,
    [course_id, faculty_id]
  );
}

async function ensureEnrollment(student_id, course_id) {
  await pool.query(
    `INSERT IGNORE INTO enrollments (student_id, course_id, academic_year)
     VALUES (?, ?, '2025-2026')`,
    [student_id, course_id]
  );
}

async function seed() {
  console.log("Seeding ERP demo data...");

  // Create tables if not exist
  await pool.query(`CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student','teacher','admin') NOT NULL,
    full_name VARCHAR(120),
    erp_id VARCHAR(50),
    department VARCHAR(100),
    year VARCHAR(10),
    section VARCHAR(10),
    mfa_enabled TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await pool.query(`CREATE TABLE IF NOT EXISTS faculty (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    department_id INT NOT NULL,
    designation VARCHAR(100),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (department_id) REFERENCES departments(id)
  )`);

  await pool.query(`CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    roll_no VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    department_id INT NOT NULL,
    semester INT NOT NULL,
    batch_year INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);

  await pool.query(`CREATE TABLE IF NOT EXISTS courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    department_id INT NOT NULL,
    semester INT NOT NULL,
    credits INT NOT NULL DEFAULT 3
  )`);

  await pool.query(`DROP TABLE IF EXISTS fees`);
  await pool.query(`CREATE TABLE IF NOT EXISTS fees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    fee_type VARCHAR(100) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('paid','unpaid','partial') NOT NULL DEFAULT 'unpaid',
    due_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id)
  )`);

  const cseId = await ensureDepartment("Computer Science", "CSE");
  const eceId = await ensureDepartment("Electronics", "ECE");
  const mbaId = await ensureDepartment("Business Administration", "MBA");

  const adminUserId = await ensureUser({
    login_id: "admin001",
    password: "Admin@123",
    role: "teacher"
  });

  const facUser1 = await ensureUser({
    login_id: "fac001",
    password: "Faculty@123",
    role: "teacher"
  });
  const facUser2 = await ensureUser({
    login_id: "fac002",
    password: "Faculty@123",
    role: "teacher"
  });

  const faculty1 = await ensureFaculty({
    user_id: facUser1,
    employee_id: "F-1001",
    full_name: "Dr. Anika Rao",
    department_id: cseId,
    designation: "Professor",
    phone: "9000000001"
  });
  const faculty2 = await ensureFaculty({
    user_id: facUser2,
    employee_id: "F-1002",
    full_name: "Prof. Aarav Mehta",
    department_id: eceId,
    designation: "Associate Professor",
    phone: "9000000002"
  });

  const stuUser1 = await ensureUser({
    login_id: "stu001",
    password: "Student@123",
    role: "student"
  });
  const stuUser2 = await ensureUser({
    login_id: "stu002",
    password: "Student@123",
    role: "student"
  });
  const stuUser3 = await ensureUser({
    login_id: "stu003",
    password: "Student@123",
    role: "student"
  });

  const student1 = await ensureStudent({
    user_id: stuUser1,
    roll_no: "CSE-2026-001",
    full_name: "Isha Verma",
    department_id: cseId,
    semester: 5,
    batch_year: 2024
  });
  const student2 = await ensureStudent({
    user_id: stuUser2,
    roll_no: "ECE-2026-002",
    full_name: "Karan Singh",
    department_id: eceId,
    semester: 5,
    batch_year: 2024
  });
  const student3 = await ensureStudent({
    user_id: stuUser3,
    roll_no: "MBA-2026-003",
    full_name: "Neha Kapoor",
    department_id: mbaId,
    semester: 3,
    batch_year: 2025
  });

  const course1 = await ensureCourse({
    code: "CSE-204",
    title: "Algorithms & Data Structures",
    department_id: cseId,
    semester: 5,
    credits: 4
  });
  const course2 = await ensureCourse({
    code: "ECE-210",
    title: "Digital Signal Processing",
    department_id: eceId,
    semester: 5,
    credits: 4
  });
  const course3 = await ensureCourse({
    code: "MBA-130",
    title: "Strategic Management",
    department_id: mbaId,
    semester: 3,
    credits: 3
  });

  // await ensureCourseAssignment(course1, faculty1);
  // await ensureCourseAssignment(course2, faculty2);
  // await ensureCourseAssignment(course3, faculty1);

  // await ensureEnrollment(student1, course1);
  // await ensureEnrollment(student2, course2);
  // await ensureEnrollment(student3, course3);

  // await pool.query(
  //   `INSERT INTO attendance (student_id, course_id, attendance_date, status, marked_by)
  //    VALUES (?, ?, '2026-03-10', 'present', ?),
  //           (?, ?, '2026-03-11', 'absent', ?),
  //           (?, ?, '2026-03-12', 'present', ?)`,
  //   [student1, course1, faculty1, student1, course1, faculty1, student1, course1, faculty1]
  // );

  // await pool.query(
  //   `INSERT INTO results (student_id, course_id, internal_marks, external_marks, grade, published_at)
  //    VALUES (?, ?, 28, 65, 'A', NOW())
  //    ON DUPLICATE KEY UPDATE internal_marks = VALUES(internal_marks), external_marks = VALUES(external_marks), grade = VALUES(grade)`,
  //   [student1, course1]
  // );

  await pool.query(
    `INSERT INTO fees (student_id, fee_type, amount, status, due_date)
     VALUES (?, 'Semester Fee', 55000, 'paid', '2026-02-01')
     ON DUPLICATE KEY UPDATE status = VALUES(status)`,
    [student1]
  );

  // await pool.query(
  //   `INSERT INTO placements (student_id, company, role, status, package_lpa)
  //    VALUES (?, 'Tesla Labs', 'Software Intern', 'shortlisted', 18.5)
  //    ON DUPLICATE KEY UPDATE status = VALUES(status)`,
  //   [student1]
  // );

  // await pool.query(
  //   `INSERT INTO feedback (student_id, course_id, rating, comments)
  //    VALUES (?, ?, 5, 'Excellent course delivery')
  //    ON DUPLICATE KEY UPDATE rating = VALUES(rating)`,
  //   [student1, course1]
  // );

  // await pool.query(
  //   `INSERT INTO grievances (student_id, title, description, status)
  //    VALUES (?, 'Lab Equipment', 'Project lab needs GPU upgrade', 'in_progress')
  //    ON DUPLICATE KEY UPDATE status = VALUES(status)`,
  //   [student1]
  // );

  // await pool.query(
  //   `INSERT INTO timetable (course_id, day_of_week, start_time, end_time, room)
  //    VALUES (?, 'Mon', '09:00:00', '10:30:00', 'Lab 3'),
  //           (?, 'Wed', '11:00:00', '12:30:00', 'Lab 3')
  //    ON DUPLICATE KEY UPDATE room = VALUES(room)`,
  //   [course1, course1]
  // );

  // await pool.query(
  //   `INSERT INTO announcements (created_by, title, body, audience)
  //    VALUES (?, 'Placement Drive', 'Tesla Labs virtual drive on April 2.', 'students')
  //    ON DUPLICATE KEY UPDATE body = VALUES(body)`,
  //   [adminUserId]
  // );

  // await pool.query(
  //   `INSERT INTO student_requests (student_id, category, details, status)
  //    VALUES (?, 'Bonafide Certificate', 'Need for scholarship application', 'open')
  //    ON DUPLICATE KEY UPDATE status = VALUES(status)`,
  //   [student1]
  // );

  console.log("Seed complete. Demo logins:");
  console.log("Admin: admin001 / Admin@123");
  console.log("Faculty: fac001 / Faculty@123");
  console.log("Student: stu001 / Student@123");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
  })
  .finally(() => {
    pool.end();
  });
