// Theme Manager for dark/light mode toggle
class ThemeManager {
  constructor() {
    this.currentTheme = localStorage.getItem('theme') || 'dark';
    this.init();
  }

  init() {
    this.createThemeToggle();
    this.applyTheme(this.currentTheme);
    this.setupThemeStyles();
  }

  setupThemeStyles() {
    const style = document.createElement('style');
    style.id = 'theme-styles';
    style.textContent = `
      :root {
        --bg-1: #0f172a;
        --bg-2: #0b1224;
        --bg-3: #0a0f1f;
        --accent-1: #4f7cff;
        --accent-2: #7b5bff;
        --accent-3: #2afadf;
        --accent-4: #6ee7ff;
        --glass: rgba(255, 255, 255, 0.07);
        --glass-strong: rgba(255, 255, 255, 0.12);
        --glass-border: rgba(255, 255, 255, 0.18);
        --text-1: #e8eefc;
        --text-2: #a7b2d6;
        --text-3: #7f8ab0;
        --shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
        --glow: 0 0 24px rgba(42, 250, 223, 0.25);
      }

      [data-theme="light"] {
        --bg-1: #ffffff;
        --bg-2: #f8fafc;
        --bg-3: #f1f5f9;
        --accent-1: #2563eb;
        --accent-2: #7c3aed;
        --accent-3: #0891b2;
        --accent-4: #06b6d4;
        --glass: rgba(0, 0, 0, 0.05);
        --glass-strong: rgba(0, 0, 0, 0.08);
        --glass-border: rgba(0, 0, 0, 0.1);
        --text-1: #1e293b;
        --text-2: #475569;
        --text-3: #64748b;
        --shadow: 0 18px 40px rgba(0, 0, 0, 0.1);
        --glow: 0 0 24px rgba(37, 99, 235, 0.15);
      }

      .theme-toggle {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1000;
        background: var(--glass);
        border: 1px solid var(--glass-border);
        border-radius: 50px;
        padding: 8px;
        cursor: pointer;
        transition: all 0.3s ease;
        backdrop-filter: blur(10px);
        box-shadow: var(--shadow);
      }

      .theme-toggle:hover {
        transform: scale(1.05);
        box-shadow: var(--glow);
      }

      .theme-toggle-inner {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-radius: 50px;
        background: var(--glass-strong);
        transition: all 0.3s ease;
      }

      .theme-icon {
        width: 20px;
        height: 20px;
        transition: all 0.3s ease;
      }

      .theme-icon.sun {
        color: #fbbf24;
      }

      .theme-icon.moon {
        color: #60a5fa;
      }

      .theme-icon.hidden {
        opacity: 0;
        transform: scale(0);
      }

      .theme-label {
        font-size: 12px;
        font-weight: 600;
        color: var(--text-2);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      /* Smooth transitions for theme changes */
      * {
        transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
      }

      /* Update body background for light theme */
      [data-theme="light"] body {
        background: radial-gradient(circle at top left, #f8fafc 0%, var(--bg-1) 45%, #e2e8f0 100%);
      }

      /* Update glass effects for light theme */
      [data-theme="light"] .glass,
      [data-theme="light"] .glass-strong {
        backdrop-filter: blur(12px);
      }

      /* Update form inputs for light theme */
      [data-theme="light"] .input {
        background: var(--glass);
        border-color: var(--glass-border);
        color: var(--text-1);
      }

      [data-theme="light"] .input:focus {
        border-color: var(--accent-1);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
      }

      /* Update buttons for light theme */
      [data-theme="light"] .btn-primary {
        background: linear-gradient(135deg, var(--accent-1), var(--accent-2));
        color: white;
      }

      [data-theme="light"] .btn-secondary {
        background: var(--glass);
        color: var(--text-1);
        border-color: var(--glass-border);
      }

      /* Update login card for light theme */
      [data-theme="light"] .login-card {
        background: rgba(255, 255, 255, 0.9);
        border: 1px solid rgba(0, 0, 0, 0.1);
      }

      /* Update hero section for light theme */
      [data-theme="light"] .hero {
        background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      }
    `;
    document.head.appendChild(style);
  }

  createThemeToggle() {
    const toggle = document.createElement('button');
    toggle.className = 'theme-toggle';
    toggle.setAttribute('aria-label', 'Toggle theme');
    toggle.innerHTML = `
      <div class="theme-toggle-inner">
        <svg class="theme-icon sun ${this.currentTheme === 'dark' ? '' : 'hidden'}" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 17.5C9.5 17.5 7.5 15.5 7.5 13S9.5 8.5 12 8.5 16.5 10.5 16.5 13 14.5 17.5 12 17.5M12 7C8.7 7 6 9.7 6 13S8.7 19 12 19 18 16.3 18 13 15.3 7 12 7M12 2L14.4 6.4L19 5.7L16.2 9.8L18.6 14L14 12.7L9.4 14L11.8 9.8L9 5.7L13.6 6.4L12 2Z"/>
        </svg>
        <svg class="theme-icon moon ${this.currentTheme === 'light' ? '' : 'hidden'}" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95M17.33,17.97C14.5,17.81 11.7,16.64 9.53,14.5C7.36,12.31 6.2,9.5 6.04,6.68C3.23,9.82 3.34,14.64 6.35,17.66C9.37,20.67 14.19,20.78 17.33,17.97Z"/>
        </svg>
        <span class="theme-label">${this.currentTheme === 'dark' ? 'Dark' : 'Light'}</span>
      </div>
    `;

    toggle.addEventListener('click', () => this.toggleTheme());
    document.body.appendChild(toggle);
  }

  toggleTheme() {
    const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    this.applyTheme(newTheme);
    this.currentTheme = newTheme;
    localStorage.setItem('theme', newTheme);
    
    // Update toggle UI
    const sunIcon = document.querySelector('.theme-icon.sun');
    const moonIcon = document.querySelector('.theme-icon.moon');
    const label = document.querySelector('.theme-label');
    
    if (sunIcon && moonIcon && label) {
      if (newTheme === 'dark') {
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
        label.textContent = 'Dark';
      } else {
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
        label.textContent = 'Light';
      }
    }

    // Show toast notification
    window.toastManager?.info(`Switched to ${newTheme} mode`);
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  getCurrentTheme() {
    return this.currentTheme;
  }
}

// Initialize theme manager
window.themeManager = new ThemeManager();
