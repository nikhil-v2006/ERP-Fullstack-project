// Multi-Session Management for Stanford ERP
class MultiSessionManager {
  constructor() {
    this.sessions = new Map();
    this.currentSession = null;
    this.maxSessions = 5;
    this.init();
  }

  init() {
    this.loadSessions();
    this.setupSessionMonitoring();
    this.updateUI();
  }

  // Load all sessions from localStorage
  loadSessions() {
    const sessionData = localStorage.getItem('erp_sessions');
    if (sessionData) {
      try {
        const sessions = JSON.parse(sessionData);
        this.sessions = new Map(Object.entries(sessions));
      } catch (e) {
        console.error('Failed to load sessions:', e);
        this.sessions = new Map();
      }
    }
  }

  // Save sessions to localStorage
  saveSessions() {
    const sessionsObj = Object.fromEntries(this.sessions);
    localStorage.setItem('erp_sessions', JSON.stringify(sessionsObj));
  }

  // Create a new session
  createSession(userData, token, refreshToken) {
    const sessionId = this.generateSessionId();
    const session = {
      id: sessionId,
      user: userData,
      token: token,
      refreshToken: refreshToken,
      loginTime: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
      isActive: true,
      tabId: this.generateTabId()
    };

    this.sessions.set(sessionId, session);
    this.currentSession = sessionId;
    this.saveSessions();
    this.updateUI();

    console.log('New session created:', sessionId);
    return sessionId;
  }

  // Switch to a different session
  switchSession(sessionId) {
    if (this.sessions.has(sessionId)) {
      this.currentSession = sessionId;
      const session = this.sessions.get(sessionId);
      session.lastActivity = new Date().toISOString();
      
      // Update current auth tokens
      localStorage.setItem('token', session.token);
      localStorage.setItem('refresh_token', session.refreshToken);
      localStorage.setItem('user_info', JSON.stringify(session.user));
      
      this.saveSessions();
      this.updateUI();
      
      // Reload page to reflect new user
      window.location.reload();
    }
  }

  // Logout a specific session
  logoutSession(sessionId) {
    if (this.sessions.has(sessionId)) {
      this.sessions.delete(sessionId);
      
      // If logging out current session, switch to another or logout completely
      if (sessionId === this.currentSession) {
        const remainingSessions = Array.from(this.sessions.keys());
        if (remainingSessions.length > 0) {
          this.switchSession(remainingSessions[0]);
        } else {
          this.logoutAll();
        }
      }
      
      this.saveSessions();
      this.updateUI();
    }
  }

  // Logout all sessions
  logoutAll() {
    this.sessions.clear();
    this.currentSession = null;
    localStorage.removeItem('erp_sessions');
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_info');
    window.location.href = 'login.html';
  }

  // Get active sessions
  getActiveSessions() {
    return Array.from(this.sessions.values()).filter(session => session.isActive);
  }

  // Generate unique session ID
  generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // Generate unique tab ID
  generateTabId() {
    return 'tab_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // Update UI with session information
  updateUI() {
    const activeSessions = this.getActiveSessions();
    const sessionSwitcher = document.getElementById('sessionSwitcher');
    const currentUserInfo = document.getElementById('currentUserInfo');
    
    if (sessionSwitcher) {
      this.renderSessionSwitcher(sessionSwitcher, activeSessions);
    }
    
    if (currentUserInfo) {
      this.renderCurrentUserInfo(currentUserInfo);
    }
  }

  // Render session switcher UI
  renderSessionSwitcher(container, sessions) {
    container.innerHTML = '';
    
    if (sessions.length <= 1) {
      return; // Don't show switcher if only one session
    }

    const switcherDiv = document.createElement('div');
    switcherDiv.className = 'session-switcher glass p-4 rounded-lg mb-4';
    switcherDiv.innerHTML = `
      <h3 class="text-sm font-semibold mb-3">Active Sessions (${sessions.length})</h3>
      <div class="space-y-2">
        ${sessions.map(session => this.renderSessionItem(session)).join('')}
      </div>
      <button class="text-xs text-cyan-400 mt-3 hover:text-cyan-300" onclick="multiSessionManager.logoutAll()">
        Logout All Sessions
      </button>
    `;
    
    container.appendChild(switcherDiv);
  }

  // Render individual session item
  renderSessionItem(session) {
    const isActive = session.id === this.currentSession;
    const loginTime = new Date(session.loginTime).toLocaleTimeString();
    const roleColor = {
      'student': 'text-blue-400',
      'faculty': 'text-green-400',
      'admin': 'text-purple-400'
    }[session.user.role] || 'text-gray-400';

    return `
      <div class="session-item flex items-center justify-between p-2 rounded ${isActive ? 'bg-cyan-500/10 border border-cyan-500/30' : 'border border-slate-700'}">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-full bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center">
            <span class="text-white text-xs font-bold">${session.user.name.charAt(0).toUpperCase()}</span>
          </div>
          <div>
            <p class="text-sm font-semibold">${session.user.name}</p>
            <p class="text-xs ${roleColor}">${session.user.role.toUpperCase()}</p>
            <p class="text-xs text-slate-400">Since ${loginTime}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          ${isActive ? '<span class="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">Current</span>' : ''}
          <button class="text-xs btn-primary" onclick="multiSessionManager.switchSession('${session.id}')">
            Switch
          </button>
          <button class="text-xs text-red-400 hover:text-red-300" onclick="multiSessionManager.logoutSession('${session.id}')">
            ×
          </button>
        </div>
      </div>
    `;
  }

  // Render current user info
  renderCurrentUserInfo(container) {
    if (!this.currentSession || !this.sessions.has(this.currentSession)) {
      return;
    }

    const session = this.sessions.get(this.currentSession);
    container.innerHTML = `
      <div class="current-session-info">
        <p class="text-xs text-slate-400">Current Session:</p>
        <p class="text-sm font-semibold">${session.user.name}</p>
        <p class="text-xs text-cyan-400">${session.user.role.toUpperCase()}</p>
      </div>
    `;
  }

  // Setup session monitoring
  setupSessionMonitoring() {
    // Monitor storage changes from other tabs
    window.addEventListener('storage', (e) => {
      if (e.key === 'erp_sessions') {
        this.loadSessions();
        this.updateUI();
      }
    });

    // Update last activity periodically
    setInterval(() => {
      if (this.currentSession && this.sessions.has(this.currentSession)) {
        const session = this.sessions.get(this.currentSession);
        session.lastActivity = new Date().toISOString();
        this.saveSessions();
      }
    }, 60000); // Update every minute

    // Cleanup old inactive sessions
    this.cleanupOldSessions();
  }

  // Clean up old inactive sessions
  cleanupOldSessions() {
    const now = new Date();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours

    for (const [sessionId, session] of this.sessions.entries()) {
      const sessionAge = now - new Date(session.lastActivity);
      if (sessionAge > maxAge) {
        this.sessions.delete(sessionId);
      }
    }

    this.saveSessions();
  }
}

// Initialize multi-session manager
const multiSessionManager = new MultiSessionManager();

// Export for use in other scripts
window.multiSessionManager = multiSessionManager;
