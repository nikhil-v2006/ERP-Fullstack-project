// Data fetching utility for Stanford ERP dashboards
class DataFetcher {
  constructor() {
    this.baseURL = window.location.hostname === 'localhost' ? 
      'http://localhost:5000/api' : 
      `${window.location.origin}/api`;
    this.token = localStorage.getItem('token');
  }

  async get(endpoint) {
    try {
      // Get fresh token each time
      const token = localStorage.getItem('token');
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Error fetching ${endpoint}:`, error);
      throw error;
    }
  }

  async post(endpoint, data) {
    try {
      // Get fresh token each time
      const token = localStorage.getItem('token');
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Error posting to ${endpoint}:`, error);
      throw error;
    }
  }

  // Student data fetching methods
  async getStudentProfile() {
    return this.get('/student/profile');
  }

  async getStudentAttendance() {
    return this.get('/student/attendance');
  }

  async getStudentResults() {
    return this.get('/student/results');
  }

  async getStudentTimetable() {
    return this.get('/student/timetable');
  }

  async getStudentFees() {
    return this.get('/student/fees');
  }

  async getStudentAnnouncements() {
    return this.get('/student/announcements');
  }

  async getStudentRequests() {
    return this.get('/student/requests');
  }

  async getStudentPlacements() {
    return this.get('/student/placements');
  }

  // Faculty data fetching methods
  async getFacultyProfile() {
    return this.get('/faculty/profile');
  }

  async getFacultyDashboard() {
    return this.get('/faculty/dashboard');
  }

  async getFacultyTimetable() {
    return this.get('/faculty/timetable');
  }

  async getFacultyAnnouncements() {
    return this.get('/faculty/announcements');
  }

  async markAttendance(attendanceData) {
    return this.post('/faculty/attendance', attendanceData);
  }

  async enterMarks(marksData) {
    return this.post('/faculty/marks', marksData);
  }

  // Admin data fetching methods
  async getAdminAnalytics() {
    return this.get('/admin/analytics');
  }

  async getAdminStudents() {
    return this.get('/admin/students');
  }

  async getAdminFaculty() {
    return this.get('/admin/faculty');
  }

  async getAdminCourses() {
    return this.get('/admin/courses');
  }

  async getAdminDepartments() {
    return this.get('/admin/departments');
  }

  async getAdminFees() {
    return this.get('/admin/fees');
  }

  async getAdminPlacements() {
    return this.get('/admin/placements');
  }

  async getAdminGrievances() {
    return this.get('/admin/grievances');
  }

  // Generic data fetching with fallback to demo data
  async fetchWithFallback(endpoint, demoData) {
    try {
      const data = await this.get(endpoint);
      return data;
    } catch (error) {
      console.warn(`Failed to fetch ${endpoint}, using demo data:`, error);
      return demoData;
    }
  }
}

// Create global data fetcher instance
window.dataFetcher = new DataFetcher();

// Demo data for fallback
const demoData = {
  student: {
    profile: {
      name: "John Doe",
      erp_id: "STU2023001",
      email: "student@stanford.edu",
      department: "Computer Science",
      year: 3,
      semester: 6,
      cgpa: 8.5,
      section: "A"
    },
    attendance: {
      present: 76,
      total: 100,
      percentage: 76,
      monthly: [
        { month: "January", present: 22, total: 25, percentage: 88 },
        { month: "February", present: 20, total: 24, percentage: 83 },
        { month: "March", present: 19, total: 25, percentage: 76 }
      ]
    },
    results: [
      { course: "CS201", name: "Data Structures", credits: 4, grade: "A+", points: 10 },
      { course: "CS202", name: "Algorithms", credits: 4, grade: "A", points: 9 },
      { course: "CS203", name: "Databases", credits: 3, grade: "B+", points: 8 },
      { course: "CS204", name: "Web Development", credits: 3, grade: "A-", points: 9 }
    ],
    fees: {
      tuition: 40000,
      library: 3000,
      lab: 2000,
      hostel: 15000,
      total: 60000,
      paid: 15000,
      pending: 45000
    },
    announcements: [
      { id: 1, title: "Mid-term Exam Schedule", date: "2024-03-15", message: "Mid-term exams will start from March 25" },
      { id: 2, title: "Fee Payment Reminder", date: "2024-03-10", message: "Please pay your fees before the end of this month" }
    ],
    calendar: [
      { id: "stu-cal-1", title: "Data Structures Quiz", date: "2024-03-20", time: "10:00", location: "Room 204", type: "Assessment" },
      { id: "stu-cal-2", title: "Algorithms Lab", date: "2024-03-22", time: "14:00", location: "Lab B", type: "Class" },
      { id: "stu-cal-3", title: "Placement Workshop", date: "2024-03-26", time: "11:30", location: "Auditorium", type: "Event" }
    ],
    files: [
      { id: "stu-file-1", name: "Algorithms_Notes.pdf", category: "Notes", size: 1240000, uploaded_by: "Dr. Jane Smith", date: "2024-03-12", access: "Class Only" },
      { id: "stu-file-2", name: "Lab_Assignment_2.docx", category: "Assignments", size: 560000, uploaded_by: "You", date: "2024-03-16", access: "Private" },
      { id: "stu-file-3", name: "Placement_Eligibility.xlsx", category: "Career", size: 980000, uploaded_by: "Placements Office", date: "2024-03-18", access: "All Students" }
    ],
    placements: [
      { company: "Google", role: "Software Engineer", package: "30 LPA", deadline: "2024-03-20" },
      { company: "Microsoft", role: "Product Manager", package: "25 LPA", deadline: "2024-03-25" }
    ]
  },
  faculty: {
    profile: {
      name: "Dr. Jane Smith",
      erp_id: "FAC2023001",
      email: "faculty@stanford.edu",
      department: "Computer Science",
      designation: "Professor"
    },
    dashboard: {
      courses: 3,
      students: 144,
      pending_requests: 5,
      average_grade: "B+"
    },
    courses: [
      { code: "CS201", name: "Data Structures", students: 48, credits: 4 },
      { code: "CS202", name: "Algorithms", students: 52, credits: 4 },
      { code: "CS203L", name: "Database Lab", students: 44, credits: 2 }
    ],
    announcements: [
      { id: 1, title: "Assignment Submission", date: "2024-03-15", message: "Submit your assignments by Friday" },
      { id: 2, title: "Extra Class", date: "2024-03-14", message: "Extra class on Saturday at 10 AM" }
    ],
    calendar: [
      { id: "fac-cal-1", title: "CS201 Lecture", date: "2024-03-19", time: "09:00", location: "Room 110", type: "Class" },
      { id: "fac-cal-2", title: "Office Hours", date: "2024-03-20", time: "15:00", location: "Faculty Wing", type: "Office Hours" },
      { id: "fac-cal-3", title: "Curriculum Review", date: "2024-03-23", time: "12:00", location: "Meeting Room 3", type: "Meeting" }
    ],
    files: [
      { id: "fac-file-1", name: "CS201_Assignment_3.pdf", category: "Assignments", size: 740000, uploaded_by: "You", date: "2024-03-12", access: "Class Only" },
      { id: "fac-file-2", name: "Grading_Rubric.xlsx", category: "Assessments", size: 420000, uploaded_by: "You", date: "2024-03-14", access: "Faculty" },
      { id: "fac-file-3", name: "Research_Seminar_Schedule.pdf", category: "Research", size: 1550000, uploaded_by: "Research Office", date: "2024-03-17", access: "Faculty" }
    ]
  },
  admin: {
    analytics: {
      total_students: 183,
      total_faculty: 24,
      total_courses: 42,
      system_health: 98,
      departments: [
        { name: "Computer Science", students: 85, faculty: 12 },
        { name: "Electronics", students: 58, faculty: 8 },
        { name: "Mechanical", students: 40, faculty: 4 }
      ]
    },
    calendar: [
      { id: "adm-cal-1", title: "Semester Start", date: "2024-03-18", time: "09:00", location: "Campus Wide", type: "Academic" },
      { id: "adm-cal-2", title: "Midterm Week", date: "2024-03-25", time: "08:00", location: "Examination Wing", type: "Assessment" },
      { id: "adm-cal-3", title: "Senate Meeting", date: "2024-03-28", time: "16:00", location: "Board Room", type: "Meeting" }
    ],
    files: [
      { id: "adm-file-1", name: "Accreditation_Report.pdf", category: "Compliance", size: 2560000, uploaded_by: "Admin Office", date: "2024-03-08", access: "Admin" },
      { id: "adm-file-2", name: "Budget_FY2024.xlsx", category: "Finance", size: 1880000, uploaded_by: "Finance Team", date: "2024-03-10", access: "Admin" },
      { id: "adm-file-3", name: "Faculty_Headcount.csv", category: "HR", size: 620000, uploaded_by: "HR", date: "2024-03-15", access: "Admin" }
    ],
    students: [
      { erp_id: "STU2023001", name: "John Doe", department: "CS", year: 3, cgpa: 8.5 },
      { erp_id: "STU2023002", name: "Jane Wilson", department: "CS", year: 3, cgpa: 9.1 },
      { erp_id: "STU2023003", name: "Bob Johnson", department: "ECE", year: 2, cgpa: 7.8 }
    ],
    faculty: [
      { erp_id: "FAC2023001", name: "Dr. Jane Smith", department: "CS", designation: "Professor" },
      { erp_id: "FAC2023002", name: "Dr. John Davis", department: "CS", designation: "Associate Professor" },
      { erp_id: "FAC2023003", name: "Dr. Sarah Wilson", department: "ECE", designation: "Assistant Professor" }
    ],
    courses: [
      { code: "CS201", name: "Data Structures", department: "CS", credits: 4, faculty: "Dr. Jane Smith" },
      { code: "CS202", name: "Algorithms", department: "CS", credits: 4, faculty: "Dr. John Davis" },
      { code: "ECE101", name: "Digital Electronics", department: "ECE", credits: 3, faculty: "Dr. Sarah Wilson" }
    ]
  }
};

// Export demo data for use in dashboards
window.demoData = demoData;
