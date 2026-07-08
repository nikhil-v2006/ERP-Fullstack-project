const bcrypt = require("bcryptjs");

// Direct MySQL connection without pool
const mysql = require('mysql2/promise');

async function addDemoUsers() {
  console.log("Adding demo users to exam_system database...");
  
  try {
    // Create connection
    const connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: 'root123',
      database: 'exam_system'
    });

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
        role: 'teacher',
        erp_id: 'ADM001',
        year: null,
        department: 'Administration',
        section: null
      }
    ];

    for (const user of demoUsers) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      
      try {
        await connection.execute(
          `INSERT INTO users (username, password, full_name, role, erp_id, year, department, section) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?) 
           ON DUPLICATE KEY UPDATE 
           password = VALUES(password), 
           full_name = VALUES(full_name), 
           role = VALUES(role)`,
          [user.username, hashedPassword, user.full_name, user.role, user.erp_id, user.year, user.department, user.section]
        );
        console.log(`✅ Added/updated user: ${user.username} (${user.role})`);
      } catch (error) {
        console.log(`⚠️  User ${user.username} issue:`, error.message);
      }
    }

    await connection.end();
    
    console.log("\n🎉 Demo users added successfully!");
    console.log("\n📋 Login Credentials:");
    console.log("┌─────────────────────────────┬─────────────┬──────────────┐");
    console.log("│ Username                    │ Password    │ Role         │");
    console.log("├─────────────────────────────┼─────────────┼──────────────┤");
    console.log("│ student@stanford.edu        │ student123  │ Student      │");
    console.log("│ faculty@stanford.edu        │ faculty123  │ Teacher      │");
    console.log("│ admin@stanford.edu          │ admin123    │ Teacher      │");
    console.log("└─────────────────────────────┴─────────────┴──────────────┘");
    console.log("\n🌐 Test at: http://localhost:3000/login.html");

  } catch (error) {
    console.error("❌ Error adding demo users:", error);
  }
}

addDemoUsers();
