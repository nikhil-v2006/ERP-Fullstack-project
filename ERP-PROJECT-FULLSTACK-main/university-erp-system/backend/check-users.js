const pool = require('./config/database');

async function checkUsers() {
  try {
    const [rows] = await pool.query('SELECT id, username, role, full_name FROM users');
    console.log('Users in database:');
    rows.forEach(row => console.log(`ID: ${row.id}, Username: ${row.username}, Role: ${row.role}, Name: ${row.full_name}`));
    process.exit(0);
  } catch (err) {
    console.error('Database error:', err);
    process.exit(1);
  }
}

checkUsers();
