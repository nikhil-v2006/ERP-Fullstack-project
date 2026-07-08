require("dotenv").config();
const pool = require("../config/database");

async function setupAndPopulate() {
  try {
    console.log("Setting up schema and populating data...");

    // 1. Core Tables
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

    await pool.query(`CREATE TABLE IF NOT EXISTS attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
      course_id INT NOT NULL,
      date DATE NOT NULL,
      status ENUM('present','absent','late') NOT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS grades (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
      course_id INT NOT NULL,
      exam_type ENUM('midterm','final','assignment','quiz') NOT NULL,
      marks_obtained DECIMAL(5,2),
      max_marks DECIMAL(5,2) NOT NULL,
      grade VARCHAR(2),
      semester INT NOT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS fees (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
      fee_type VARCHAR(50) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      due_date DATE,
      status ENUM('paid','unpaid','partial') NOT NULL DEFAULT 'unpaid',
      paid_amount DECIMAL(10,2) DEFAULT 0,
      paid_date DATE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS announcements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      content TEXT NOT NULL,
      target_audience ENUM('all','students','teacher','admin') NOT NULL DEFAULT 'all',
      author_id INT NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // 2. Insert Data
    console.log("Inserting demo data...");
    
    // Departments
    await pool.query("INSERT IGNORE INTO departments (name, code) VALUES ('Computer Science', 'CS'), ('Electrical Eng', 'EE')");
    const [depts] = await pool.query("SELECT id FROM departments");

    // Announcements
    await pool.query(`INSERT IGNORE INTO announcements (id, title, content, target_audience, author_id) VALUES 
      (1, 'Mid-term Schedule', 'Mid-terms start next week.', 'students', 1),
      (2, 'Faculty Meeting', 'Meeting in block A at 3 PM.', 'teacher', 1)`);

    // Courses
    await pool.query(`INSERT IGNORE INTO courses (code, title, department_id, semester, credits) VALUES 
      ('CS101', 'Intro to Programming', ${depts[0].id}, 1, 4),
      ('CS202', 'Data Structures', ${depts[0].id}, 3, 4)`);
    const [courses] = await pool.query("SELECT id FROM courses");

    // Map Students
    const [users] = await pool.query("SELECT id FROM users WHERE role = 'student'");
    if (users.length > 0) {
      for (const user of users) {
        await pool.query(`INSERT IGNORE INTO students (user_id, roll_no, full_name, department_id, semester, batch_year) 
          VALUES (${user.id}, 'STU-${user.id}', 'Student ${user.id}', ${depts[0].id}, 3, 2024)`);
      }
    }
    const [students] = await pool.query("SELECT id FROM students");

    // Attendance & Grades
    if (students.length > 0 && courses.length > 0) {
      await pool.query(`INSERT IGNORE INTO attendance (student_id, course_id, date, status) VALUES 
        (${students[0].id}, ${courses[0].id}, '2024-03-10', 'present')`);
      
      await pool.query(`INSERT IGNORE INTO grades (student_id, course_id, exam_type, marks_obtained, max_marks, grade, semester) VALUES 
        (${students[0].id}, ${courses[0].id}, 'midterm', 88, 100, 'A', 3)`);
        
      await pool.query(`INSERT IGNORE INTO fees (student_id, fee_type, amount, due_date, status) VALUES 
        (${students[0].id}, 'Tuition', 5000.00, '2024-04-01', 'unpaid')`);
    }

    console.log("Schema setup and population complete.");
    process.exit(0);
  } catch (err) {
    console.error("Setup error:", err);
    process.exit(1);
  }
}

setupAndPopulate();
