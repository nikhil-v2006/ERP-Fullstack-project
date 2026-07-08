// Demo Authentication for Presentation - Bypasses backend for immediate functionality
class DemoAuth {
  constructor() {
    this.demoUsers = {
      'student@stanford.edu': {
        id: 1,
        name: 'Demo Student',
        username: 'student@stanford.edu',
        role: 'student',
        erp_id: '241801370001',
        department: 'Computer Science',
        year: '3',
        section: 'A'
      },
      'faculty@stanford.edu': {
        id: 2,
        name: 'Demo Faculty',
        username: 'faculty@stanford.edu',
        role: 'faculty',
        erp_id: 'FAC001',
        department: 'Computer Science',
        year: null,
        section: null
      },
      'admin@stanford.edu': {
        id: 3,
        name: 'Demo Admin',
        username: 'admin@stanford.edu',
        role: 'admin',
        erp_id: 'ADM001',
        department: 'Administration',
        year: null,
        section: null
      }
    };
  }

  async login(login_id, password, role) {
    console.log('Demo auth login attempt:', { login_id, password, role });
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('Demo users available:', Object.keys(this.demoUsers));
    const user = this.demoUsers[login_id];
    console.log('Found user:', user);
    
    if (!user) {
      console.log('User not found for login_id:', login_id);
      throw new Error('Invalid credentials - user not found');
    }
    
    if (user.role !== role) {
      console.log('Role mismatch. User role:', user.role, 'Requested role:', role);
      throw new Error('Invalid credentials - role mismatch');
    }
    
    // Check password
    const validPasswords = {
      'student@stanford.edu': 'student123',
      'faculty@stanford.edu': 'faculty123',
      'admin@stanford.edu': 'admin123'
    };
    
    console.log('Valid passwords:', validPasswords);
    console.log('Password check for:', login_id, 'Expected:', validPasswords[login_id], 'Got:', password);
    
    if (validPasswords[login_id] !== password) {
      console.log('Password mismatch for:', login_id);
      throw new Error('Invalid credentials - wrong password');
    }
    
    // Generate fake tokens
    const token = 'demo_token_' + Date.now();
    const refreshToken = 'demo_refresh_' + Date.now();
    
    console.log('Demo auth successful:', user);
    
    return {
      token,
      refresh_token: refreshToken,
      role: user.role,
      user
    };
  }
}

// PDF Generation Utility
class PDFGenerator {
  static generateAdmitCard(studentData) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(220, 38, 38);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('Stanford University', 105, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Examination Admit Card', 105, 30, { align: 'center' });
    
    // Student Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text('Student Information:', 20, 60);
    doc.setFontSize(10);
    doc.text(`Name: ${studentData.name}`, 20, 70);
    doc.text(`ERP ID: ${studentData.erp_id}`, 20, 80);
    doc.text(`Department: ${studentData.department}`, 20, 90);
    doc.text(`Year: ${studentData.year}`, 20, 100);
    doc.text(`Section: ${studentData.section}`, 20, 110);
    
    // Exam Details
    doc.setFontSize(12);
    doc.text('Examination Details:', 20, 130);
    doc.setFontSize(10);
    doc.text('Semester: 6th Semester', 20, 140);
    doc.text('Examination Type: Mid-term', 20, 150);
    doc.text('Period: March 2024', 20, 160);
    
    // Instructions
    doc.setFontSize(12);
    doc.text('Instructions:', 20, 180);
    doc.setFontSize(9);
    doc.text('1. Carry this admit card to the examination hall', 20, 190);
    doc.text('2. Bring valid ID proof (College ID/ Aadhar)', 20, 198);
    doc.text('3. Report 30 minutes before the examination time', 20, 206);
    doc.text('4. Mobile phones and electronic devices are not allowed', 20, 214);
    
    // Footer
    doc.setFontSize(10);
    doc.text('Generated on: ' + new Date().toLocaleDateString(), 105, 280, { align: 'center' });
    
    return doc;
  }
  
  static generateFeeReceipt(studentData, feeData) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(220, 38, 38);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('Stanford University', 105, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Fee Payment Receipt', 105, 30, { align: 'center' });
    
    // Receipt Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text('Receipt Information:', 20, 60);
    doc.setFontSize(10);
    doc.text(`Receipt No: FEE${Date.now()}`, 20, 70);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 80);
    
    // Student Info
    doc.setFontSize(12);
    doc.text('Student Details:', 20, 100);
    doc.setFontSize(10);
    doc.text(`Name: ${studentData.name}`, 20, 110);
    doc.text(`ERP ID: ${studentData.erp_id}`, 20, 120);
    doc.text(`Department: ${studentData.department}`, 20, 130);
    doc.text(`Year: ${studentData.year}`, 20, 140);
    
    // Fee Details
    doc.setFontSize(12);
    doc.text('Fee Details:', 20, 160);
    doc.setFontSize(10);
    doc.text('Tuition Fee: $5,000', 20, 170);
    doc.text('Library Fee: $200', 20, 180);
    doc.text('Lab Fee: $300', 20, 190);
    doc.text('------------------------', 20, 200);
    doc.text('Total: $5,500', 20, 210);
    doc.text('Status: PAID', 20, 220);
    
    // Footer
    doc.setFontSize(10);
    doc.text('This is a computer-generated receipt', 105, 280, { align: 'center' });
    
    return doc;
  }
  
  static generateGradeReport(studentData, gradesData) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(220, 38, 38);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('Stanford University', 105, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Grade Report', 105, 30, { align: 'center' });
    
    // Student Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text('Student Information:', 20, 60);
    doc.setFontSize(10);
    doc.text(`Name: ${studentData.name}`, 20, 70);
    doc.text(`ERP ID: ${studentData.erp_id}`, 20, 80);
    doc.text(`Department: ${studentData.department}`, 20, 90);
    doc.text(`Year: ${studentData.year}`, 20, 100);
    
    // Grade Table
    doc.setFontSize(12);
    doc.text('Course Grades:', 20, 120);
    doc.setFontSize(10);
    
    let yPosition = 130;
    gradesData.forEach(grade => {
      doc.text(`${grade.course}: ${grade.grade}`, 20, yPosition);
      yPosition += 10;
    });
    
    // CGPA
    doc.setFontSize(12);
    doc.text(`Current CGPA: ${gradesData.reduce((sum, g) => sum + g.points, 0) / gradesData.length}`, 20, yPosition + 10);
    
    // Footer
    doc.setFontSize(10);
    doc.text('Generated on: ' + new Date().toLocaleDateString(), 105, 280, { align: 'center' });
    
    return doc;
  }
}

// Download Functions
window.downloadAdmitCard = function() {
  const studentData = {
    name: 'Demo Student',
    erp_id: '241801370001',
    department: 'Computer Science',
    year: '3',
    section: 'A'
  };
  
  try {
    const doc = PDFGenerator.generateAdmitCard(studentData);
    doc.save('admit_card.pdf');
    
    if (window.toastManager) {
      window.toastManager.success('Admit card downloaded successfully!');
    }
  } catch (error) {
    console.error('Error generating admit card:', error);
    if (window.toastManager) {
      window.toastManager.error('Failed to generate admit card');
    }
  }
};

window.downloadFeeReceipt = function() {
  const studentData = {
    name: 'Demo Student',
    erp_id: '241801370001',
    department: 'Computer Science',
    year: '3'
  };
  
  const feeData = {
    tuition: 5000,
    library: 200,
    lab: 300,
    total: 5500
  };
  
  try {
    const doc = PDFGenerator.generateFeeReceipt(studentData, feeData);
    doc.save('fee_receipt.pdf');
    
    if (window.toastManager) {
      window.toastManager.success('Fee receipt downloaded successfully!');
    }
  } catch (error) {
    console.error('Error generating fee receipt:', error);
    if (window.toastManager) {
      window.toastManager.error('Failed to generate fee receipt');
    }
  }
};

window.downloadGradeReport = function() {
  const studentData = {
    name: 'Demo Student',
    erp_id: '241801370001',
    department: 'Computer Science',
    year: '3'
  };
  
  const gradesData = [
    { course: 'CS201 - Data Structures', grade: 'A+', points: 10 },
    { course: 'CS202 - Algorithms', grade: 'A', points: 9 },
    { course: 'CS203 - Database Systems', grade: 'B+', points: 8 },
    { course: 'HS301 - Soft Skills', grade: 'A', points: 9 }
  ];
  
  try {
    const doc = PDFGenerator.generateGradeReport(studentData, gradesData);
    doc.save('grade_report.pdf');
    
    if (window.toastManager) {
      window.toastManager.success('Grade report downloaded successfully!');
    }
  } catch (error) {
    console.error('Error generating grade report:', error);
    if (window.toastManager) {
      window.toastManager.error('Failed to generate grade report');
    }
  }
};

// Replace the original login function with demo version
const demoAuth = new DemoAuth();

// Override the login function
async function login(event) {
  event.preventDefault();
  
  const form = event.target;
  const login_id = form.login_id.value.trim();
  const password = form.password.value;
  const role = form.role.value;
  const messageEl = document.getElementById("loginMessage");
  const submitBtn = form.querySelector('button[type="submit"]');

  // Clear previous messages
  messageEl.classList.add("hidden");
  
  // Validate inputs
  if (!login_id || !password || !role) {
    if (window.toastManager) {
      window.toastManager.error('Please fill in all required fields');
    }
    return;
  }

  // Show loading state
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner-small"></span> Signing in...';
  
  if (window.loadingSpinner) {
    window.loadingSpinner.show('Authenticating...');
  }

  try {
    // Use demo authentication
    const data = await demoAuth.login(login_id, password, role);
    
    // Store tokens and user info
    localStorage.setItem("token", data.token);
    localStorage.setItem("refresh_token", data.refresh_token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("user_info", JSON.stringify(data.user));
    
    // Create multi-session
    if (window.multiSessionManager && data.user) {
      window.multiSessionManager.createSession(
        data.user,
        data.token,
        data.refresh_token
      );
    }
    
    if (window.toastManager) {
      window.toastManager.success('Login successful!');
    }
    
    // Redirect to appropriate isolated dashboard
    setTimeout(() => {
      const dashboards = {
        'student': 'student-dashboard-isolated.html',
        'faculty': 'faculty-dashboard-isolated.html', 
        'admin': 'admin-dashboard-isolated.html'
      };
      window.location.href = dashboards[role] || 'student-dashboard-isolated.html';
    }, 1000);
    
  } catch (error) {
    console.error('Demo login error:', error);
    if (window.toastManager) {
      window.toastManager.error(error.message || 'Login failed');
    }
    messageEl.textContent = error.message || 'Login failed';
    messageEl.classList.remove("hidden");
  } finally {
    // Reset loading state
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
    if (window.loadingSpinner) {
      window.loadingSpinner.hide();
    }
  }
}

// Export for use in other scripts
window.demoLogin = login;
