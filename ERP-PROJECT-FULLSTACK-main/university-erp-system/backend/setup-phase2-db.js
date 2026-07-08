require('dotenv').config();
const mysql = require('mysql2/promise');
const pool = require('./config/database');

async function setupDB() {
  try {
    // 1. Create uploads table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS uploads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        role VARCHAR(50),
        category VARCHAR(100),
        original_name VARCHAR(255),
        stored_name VARCHAR(255),
        mime_type VARCHAR(100),
        size_bytes BIGINT,
        path VARCHAR(500),
        related_type VARCHAR(100),
        related_id INT,
        access_level VARCHAR(50) DEFAULT 'Private',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Uploads table created/verified.');

    // 2. Create calendar_events table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS calendar_events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        role VARCHAR(50),
        title VARCHAR(255) NOT NULL,
        event_date DATE NOT NULL,
        start_time TIME,
        location VARCHAR(255),
        event_type VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Calendar events table created/verified.');

    process.exit(0);
  } catch (error) {
    console.error('Error setting up DB:', error);
    process.exit(1);
  }
}

setupDB();
