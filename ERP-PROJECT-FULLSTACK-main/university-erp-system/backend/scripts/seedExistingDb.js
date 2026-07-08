const bcrypt = require("bcryptjs");
const pool = require("../config/database");

async function seedExistingDatabase() {
  console.log("Seeding existing exam_system database with demo data...");

  try {
    // Create demo users for the existing structure
    const demoUsers = [
      {
        username: 'student@stanford.edu',
        password: 'student123',
        full_name: 'Alex Johnson',
        role: 'student',
        erp_id: 'STU001',
        year: 2,
        department: 'Computer Science',
        section: 'A'
      },
      {
        username: 'faculty@stanford.edu',
        password: 'faculty123',
        full_name: 'Dr. Sarah Smith',
        role: 'teacher',
        erp_id: 'FAC001',
        year: null,
        department: 'Computer Science',
        section: null
      },
      {
        username: 'admin@stanford.edu',
        password: 'admin123',
        full_name: 'John Administrator',
        role: 'teacher', // Using teacher as admin since admin role doesn't exist
        erp_id: 'ADM001',
        year: null,
        department: 'Administration',
        section: null
      }
    ];

    // Hash passwords and insert users
    for (const user of demoUsers) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      
      try {
        await pool.query(
          `INSERT INTO users (username, password, full_name, role, erp_id, year, department, section) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?) 
           ON DUPLICATE KEY UPDATE 
           password = VALUES(password), 
           full_name = VALUES(full_name), 
           role = VALUES(role)`,
          [user.username, hashedPassword, user.full_name, user.role, user.erp_id, user.year, user.department, user.section]
        );
        console.log(`✅ Created/updated user: ${user.username} (${user.role})`);
      } catch (error) {
        console.log(`⚠️  User ${user.username} might already exist:`, error.message);
      }
    }

    // Add some sample departments if they don't exist
    const departments = [
      'Computer Science',
      'Electrical Engineering',
      'Mechanical Engineering',
      'Civil Engineering'
    ];

    for (const dept of departments) {
      try {
        await pool.query(
          `INSERT IGNORE INTO departments (name) VALUES (?)`,
          [dept]
        );
        console.log(`✅ Added department: ${dept}`);
      } catch (error) {
        console.log(`⚠️  Department ${dept} might already exist:`, error.message);
      }
    }

    // Add some sample subjects
    const subjects = [
      { name: 'Data Structures', code: 'CS201', department: 'Computer Science' },
      { name: 'Algorithms', code: 'CS202', department: 'Computer Science' },
      { name: 'Database Systems', code: 'CS203', department: 'Computer Science' },
      { name: 'Digital Logic', code: 'EE101', department: 'Electrical Engineering' }
    ];

    for (const subject of subjects) {
      try {
        await pool.query(
          `INSERT IGNORE INTO subjects (name, code, department) VALUES (?, ?, ?)`,
          [subject.name, subject.code, subject.department]
        );
        console.log(`✅ Added subject: ${subject.name}`);
      } catch (error) {
        console.log(`⚠️  Subject ${subject.name} might already exist:`, error.message);
      }
    }

    // Add some sample notices
    const notices = [
      {
        title: 'Mid-term Exams Next Week',
        content: 'Mid-term examinations will commence from next Monday. Please prepare accordingly.',
        department: 'Computer Science'
      },
      {
        title: 'Holiday Notice',
        content: 'University will remain closed on Friday for maintenance.',
        department: 'All'
      }
    ];

    for (const notice of notices) {
      try {
        await pool.query(
          `INSERT IGNORE INTO notices (title, content, department) VALUES (?, ?, ?)`,
          [notice.title, notice.content, notice.department]
        );
        console.log(`✅ Added notice: ${notice.title}`);
      } catch (error) {
        console.log(`⚠️  Notice might already exist:`, error.message);
      }
    }

    console.log("\n🎉 Database seeding completed successfully!");
    console.log("\n📋 Demo Credentials:");
    console.log("┌─────────────────────────────┬─────────────┬──────────────┐");
    console.log("│ Email                        │ Password    │ Role         │");
    console.log("├─────────────────────────────┼─────────────┼──────────────┤");
    console.log("│ student@stanford.edu        │ student123  │ Student      │");
    console.log("│ faculty@stanford.edu        │ faculty123  │ Teacher      │");
    console.log("│ admin@stanford.edu          │ admin123    │ Teacher      │");
    console.log("└─────────────────────────────┴─────────────┴──────────────┘");

  } catch (error) {
    console.error("❌ Seeding failed:", error);
  } finally {
    await pool.end();
  }
}

seedExistingDatabase();
