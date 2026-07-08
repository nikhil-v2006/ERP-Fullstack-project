const pool = require("../config/database");

/**
 * STUDENT DASHBOARD DATA
 */
async function getStudentDashboardData(req, res) {
  const userId = req.user.id;
  try {
    // 1. Get student basic profile
    const [students] = await pool.query(
      `SELECT s.*, d.name as department_name, d.code as department_code 
       FROM students s 
       JOIN departments d ON s.department_id = d.id 
       WHERE s.user_id = ?`,
      [userId]
    );
    const student = students[0];
    if (!student) return res.status(404).json({ message: "Student record not found" });

    // 2. Get attendance summary
    const [attendance] = await pool.query(
      `SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'present' THEN 1 END) as present
       FROM attendance WHERE student_id = ?`,
      [student.id]
    );

    // 3. Get recent results/grades
    const [grades] = await pool.query(
      `SELECT g.*, c.title as course_name, c.code as course_code 
       FROM grades g
       JOIN courses c ON g.course_id = c.id
       WHERE g.student_id = ? 
       ORDER BY g.created_at DESC LIMIT 5`,
      [student.id]
    );

    // 4. Get pending fees
    const [fees] = await pool.query(
      "SELECT * FROM fees WHERE student_id = ? AND status != 'paid'",
      [student.id]
    );

    // 5. Get recent announcements
    const [announcements] = await pool.query(
      `SELECT * FROM announcements 
       WHERE target_audience IN ('all', 'students') AND is_active = 1 
       ORDER BY created_at DESC LIMIT 5`
    );

    res.json({
      profile: student,
      attendance: attendance[0] || { present: 0, total: 0 },
      results: grades,
      fees: fees,
      announcements: announcements
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ message: "Error loading dashboard", error: error.message });
  }
}

/**
 * FACULTY DASHBOARD DATA
 */
async function getFacultyDashboardData(req, res) {
  const userId = req.user.id;
  try {
    const [faculties] = await pool.query(
      `SELECT f.*, d.name as department_name 
       FROM faculty f 
       JOIN departments d ON f.department_id = d.id 
       WHERE f.user_id = ?`,
      [userId]
    );
    const faculty = faculties[0];
    if (!faculty) return res.status(404).json({ message: "Faculty record not found" });

    // Courses taught by this faculty (assuming a mapping or just department matching for demo)
    const [courses] = await pool.query(
      "SELECT * FROM courses WHERE department_id = ?",
      [faculty.department_id]
    );

    // Recent announcements
    const [announcements] = await pool.query(
      `SELECT * FROM announcements 
       WHERE target_audience IN ('all', 'faculty') AND is_active = 1 
       ORDER BY created_at DESC LIMIT 5`
    );

    res.json({
      profile: faculty,
      courses: courses,
      announcements: announcements
    });
  } catch (error) {
    res.status(500).json({ message: "Error loading faculty dashboard", error: error.message });
  }
}

/**
 * ADMIN ANALYTICS DATA
 */
async function getAdminAnalytics(req, res) {
  try {
    const [userCounts] = await pool.query("SELECT role, COUNT(*) as count FROM users GROUP BY role");
    const [deptCounts] = await pool.query("SELECT COUNT(*) as count FROM departments");
    const [recentLogs] = await pool.query("SELECT * FROM ui_usage_logs ORDER BY timestamp DESC LIMIT 10");
    
    // Revenue stats
    const [fees] = await pool.query(
      "SELECT SUM(paid_amount) as totalRevenue, SUM(amount - paid_amount) as pendingRevenue FROM fees"
    );

    res.json({
      userStats: userCounts,
      departmentCount: deptCounts[0]?.count || 0,
      revenue: fees[0] || { totalRevenue: 0, pendingRevenue: 0 },
      recentActivity: recentLogs
    });
  } catch (error) {
    res.status(500).json({ message: "Error loading admin analytics", error: error.message });
  }
}

module.exports = {
  getStudentDashboardData,
  getFacultyDashboardData,
  getAdminAnalytics
};
