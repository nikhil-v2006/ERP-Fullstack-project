// Global Notification System for Stanford ERP
class NotificationManager {
  constructor() {
    this.notifications = [];
    this.maxNotifications = 10;
    this.init();
  }

  init() {
    // Create notification container if it doesn't exist
    if (!document.getElementById('globalNotificationContainer')) {
      const container = document.createElement('div');
      container.id = 'globalNotificationContainer';
      container.className = 'fixed top-4 right-4 z-50 space-y-2 max-w-sm';
      document.body.appendChild(container);
    }

    // Load notifications from backend periodically
    this.startPolling();
  }

  startPolling() {
    // Poll for new notifications every 30 seconds
    setInterval(() => {
      this.fetchNotifications();
    }, 30000);

    // Initial fetch
    this.fetchNotifications();
  }

  async fetchNotifications() {
    try {
      const token = localStorage.getItem('token');
      const userInfo = JSON.parse(localStorage.getItem('user_info') || '{}');
      
      if (!token) return;

      const response = await fetch('http://localhost:5000/api/notifications', {
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.processNewNotifications(data.notifications || []);
      }
    } catch (error) {
      console.log('Could not fetch notifications, using demo data');
      this.loadDemoNotifications();
    }
  }

  loadDemoNotifications() {
    const demoNotifications = [
      {
        id: 1,
        title: 'Fee Payment Reminder',
        message: 'Your fee payment for this semester is due on March 31, 2024',
        type: 'warning',
        timestamp: new Date().toISOString(),
        read: false
      },
      {
        id: 2,
        title: 'Exam Schedule Updated',
        message: 'CS201 exam has been rescheduled to April 5, 2024',
        type: 'info',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        read: false
      },
      {
        id: 3,
        title: 'Assignment Graded',
        message: 'Your Data Structures assignment has been graded. Score: 95/100',
        type: 'success',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        read: false
      }
    ];

    this.processNewNotifications(demoNotifications);
  }

  processNewNotifications(newNotifications) {
    newNotifications.forEach(notification => {
      if (!this.notifications.find(n => n.id === notification.id)) {
        this.notifications.unshift(notification);
        this.showNotification(notification);
      }
    });

    // Keep only recent notifications
    this.notifications = this.notifications.slice(0, this.maxNotifications);
  }

  showNotification(notification) {
    const container = document.getElementById('globalNotificationContainer');
    const notificationEl = document.createElement('div');
    
    const typeColors = {
      success: 'bg-green-500/20 border-green-500 text-green-400',
      warning: 'bg-yellow-500/20 border-yellow-500 text-yellow-400',
      error: 'bg-red-500/20 border-red-500 text-red-400',
      info: 'bg-blue-500/20 border-blue-500 text-blue-400'
    };

    const typeIcons = {
      success: '✅',
      warning: '⚠️',
      error: '❌',
      info: 'ℹ️'
    };

    notificationEl.className = `glass p-4 rounded-lg border-l-4 ${typeColors[notification.type]} transform transition-all duration-300 translate-x-full`;
    notificationEl.innerHTML = `
      <div class="flex items-start gap-3">
        <span class="text-lg">${typeIcons[notification.type]}</span>
        <div class="flex-1">
          <h4 class="font-semibold text-sm">${notification.title}</h4>
          <p class="text-xs mt-1 opacity-90">${notification.message}</p>
          <p class="text-xs mt-2 opacity-70">${this.formatTime(notification.timestamp)}</p>
        </div>
        <button onclick="notificationManager.closeNotification(this)" class="text-slate-400 hover:text-white">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>
    `;

    container.appendChild(notificationEl);

    // Animate in
    setTimeout(() => {
      notificationEl.classList.remove('translate-x-full');
      notificationEl.classList.add('translate-x-0');
    }, 100);

    // Auto remove after 5 seconds
    setTimeout(() => {
      this.closeNotification(notificationEl.querySelector('button'));
    }, 5000);
  }

  closeNotification(button) {
    const notificationEl = button.closest('.glass');
    notificationEl.classList.add('translate-x-full');
    setTimeout(() => {
      notificationEl.remove();
    }, 300);
  }

  formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' minutes ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' hours ago';
    return date.toLocaleDateString();
  }

  // Manual notification methods
  success(title, message) {
    this.showNotification({
      id: Date.now(),
      title,
      message,
      type: 'success',
      timestamp: new Date().toISOString()
    });
  }

  warning(title, message) {
    this.showNotification({
      id: Date.now(),
      title,
      message,
      type: 'warning',
      timestamp: new Date().toISOString()
    });
  }

  error(title, message) {
    this.showNotification({
      id: Date.now(),
      title,
      message,
      type: 'error',
      timestamp: new Date().toISOString()
    });
  }

  info(title, message) {
    this.showNotification({
      id: Date.now(),
      title,
      message,
      type: 'info',
      timestamp: new Date().toISOString()
    });
  }

  // Mark notification as read
  async markAsRead(notificationId) {
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:5000/api/notifications/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json'
        }
      });
    } catch (error) {
      console.log('Could not mark notification as read');
    }
  }

  // Get unread count
  getUnreadCount() {
    return this.notifications.filter(n => !n.read).length;
  }
}

// Initialize notification manager
let notificationManager;

document.addEventListener('DOMContentLoaded', function() {
  notificationManager = new NotificationManager();
  
  // Make it globally available
  window.notificationManager = notificationManager;
});

// Add notification styles
const notificationStyles = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
  
  .notification-enter {
    animation: slideIn 0.3s ease-out;
  }
  
  .notification-exit {
    animation: slideOut 0.3s ease-in;
  }
`;

// Add styles to head
const styleSheet = document.createElement('style');
styleSheet.textContent = notificationStyles;
document.head.appendChild(styleSheet);
