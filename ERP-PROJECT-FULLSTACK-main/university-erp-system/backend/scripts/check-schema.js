require("dotenv").config();
const pool = require("../config/database");

async function check() {
  const tables = ['users', 'students', 'faculty', 'courses', 'attendance', 'grades', 'results', 'fees', 'notices'];
  for (const table of tables) {
    try {
      const [rows] = await pool.query(`DESCRIBE ${table}`);
      console.log(`--- Schema for ${table} ---`);
      console.log(JSON.stringify(rows, null, 2));
    } catch (e) {
      console.log(`${table} doesn't exist.`);
    }
  }
  process.exit(0);
}
check();
