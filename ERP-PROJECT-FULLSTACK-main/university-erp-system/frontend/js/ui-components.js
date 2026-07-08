// UI Components for better user experience

// Toast Notification System
class ToastManager {
  constructor() {
    this.container = null;
    this.init();
  }

  init() {
    this.container = document.createElement('div');
    this.container.id = 'toast-container';
    this.container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
    `;
    document.body.appendChild(this.container);
  }

  show(message, type = 'info', duration = 4000) {
    const toast = document.createElement('div');
    const icons = {
      success: '✓',
      error: '✗',
      warning: '⚠',
      info: 'ℹ'
    };
    
    const colors = {
      success: 'linear-gradient(135deg, #10b981, #059669)',
      error: 'linear-gradient(135deg, #ef4444, #dc2626)',
      warning: 'linear-gradient(135deg, #f59e0b, #d97706)',
      info: 'linear-gradient(135deg, #3b82f6, #2563eb)'
    };

    toast.style.cssText = `
      background: ${colors[type]};
      color: white;
      padding: 16px 20px;
      border-radius: 12px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 300px;
      max-width: 400px;
      animation: slideIn 0.3s ease-out;
      font-weight: 500;
    `;

    toast.innerHTML = `
      <span style="font-size: 20px;">${icons[type]}</span>
      <span>${message}</span>
    `;

    this.container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => toast.remove(), 300);
    }, duration);

    // Click to dismiss
    toast.addEventListener('click', () => {
      toast.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => toast.remove(), 300);
    });
  }

  success(message, duration) { this.show(message, 'success', duration); }
  error(message, duration) { this.show(message, 'error', duration); }
  warning(message, duration) { this.show(message, 'warning', duration); }
  info(message, duration) { this.show(message, 'info', duration); }
}

// MFA Modal
class MFAModal {
  constructor() {
    this.modal = null;
    this.resolve = null;
    this.reject = null;
    this.init();
  }

  init() {
    this.modal = document.createElement('div');
    this.modal.id = 'mfa-modal';
    this.modal.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-content glass" data-aos="zoom-in">
          <div class="modal-header">
            <h3>Two-Factor Authentication</h3>
            <button class="modal-close">&times;</button>
          </div>
          <div class="modal-body">
            <p>Enter the 6-digit verification code from your authenticator app.</p>
            <div class="mfa-input-container">
              <input type="text" id="mfa-code" maxlength="6" placeholder="000000" autocomplete="one-time-code">
              <div class="mfa-dots">
                <span></span><span></span><span></span><span></span><span></span><span></span>
              </div>
            </div>
            <div class="modal-actions">
              <button class="btn-secondary" id="mfa-cancel">Cancel</button>
              <button class="btn-primary" id="mfa-verify">Verify</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.modal.style.cssText = `
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 10000;
    `;

    // Add styles
    const style = document.createElement('style');
    style.textContent = `
      .modal-backdrop {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .modal-content {
        background: var(--glass);
        border: 1px solid var(--glass-border);
        border-radius: 20px;
        padding: 2rem;
        max-width: 400px;
        width: 90%;
        box-shadow: var(--shadow);
      }
      
      .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
      }
      
      .modal-header h3 {
        margin: 0;
        font-size: 1.5rem;
        font-weight: 600;
      }
      
      .modal-close {
        background: none;
        border: none;
        color: var(--text-2);
        font-size: 1.5rem;
        cursor: pointer;
        padding: 0;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: all 0.2s;
      }
      
      .modal-close:hover {
        background: var(--glass);
        color: var(--text-1);
      }
      
      .modal-body p {
        color: var(--text-2);
        margin-bottom: 1.5rem;
        line-height: 1.6;
      }
      
      .mfa-input-container {
        position: relative;
        margin-bottom: 1.5rem;
      }
      
      #mfa-code {
        width: 100%;
        padding: 1rem;
        font-size: 1.5rem;
        text-align: center;
        letter-spacing: 0.5em;
        background: var(--glass);
        border: 1px solid var(--glass-border);
        border-radius: 12px;
        color: var(--text-1);
        font-family: 'Courier New', monospace;
      }
      
      #mfa-code:focus {
        outline: none;
        border-color: var(--accent-1);
        box-shadow: 0 0 0 3px rgba(79, 124, 255, 0.1);
      }
      
      .mfa-dots {
        display: flex;
        justify-content: center;
        gap: 8px;
        margin-top: 0.5rem;
      }
      
      .mfa-dots span {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--glass-border);
        transition: all 0.2s;
      }
      
      .mfa-dots span.filled {
        background: var(--accent-1);
        transform: scale(1.2);
      }
      
      .modal-actions {
        display: flex;
        gap: 1rem;
        justify-content: flex-end;
      }
      
      .btn-secondary {
        background: var(--glass);
        color: var(--text-1);
        border: 1px solid var(--glass-border);
        padding: 0.75rem 1.5rem;
        border-radius: 999px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .btn-secondary:hover {
        background: var(--glass-strong);
        border-color: var(--accent-1);
      }
      
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(this.modal);

    this.setupEventListeners();
  }

  setupEventListeners() {
    const closeBtn = this.modal.querySelector('.modal-close');
    const cancelBtn = this.modal.querySelector('#mfa-cancel');
    const verifyBtn = this.modal.querySelector('#mfa-verify');
    const codeInput = this.modal.querySelector('#mfa-code');
    const dots = this.modal.querySelectorAll('.mfa-dots span');

    closeBtn.addEventListener('click', () => this.hide());
    cancelBtn.addEventListener('click', () => this.hide());
    
    // Close on backdrop click
    this.modal.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.hide();
    });

    // Handle code input
    codeInput.addEventListener('input', (e) => {
      const value = e.target.value.replace(/\D/g, '').slice(0, 6);
      e.target.value = value;
      
      // Update dots
      dots.forEach((dot, index) => {
        if (index < value.length) {
          dot.classList.add('filled');
        } else {
          dot.classList.remove('filled');
        }
      });

      // Auto-submit when 6 digits
      if (value.length === 6) {
        setTimeout(() => this.verify(value), 100);
      }
    });

    verifyBtn.addEventListener('click', () => {
      const code = codeInput.value;
      if (code.length === 6) {
        this.verify(code);
      } else {
        window.toastManager.error('Please enter a 6-digit code');
      }
    });

    // Handle Enter key
    codeInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && codeInput.value.length === 6) {
        this.verify(codeInput.value);
      }
    });
  }

  show() {
    return new Promise((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;
      this.modal.style.display = 'block';
      this.modal.querySelector('#mfa-code').value = '';
      this.modal.querySelector('#mfa-code').focus();
      
      // Reset dots
      this.modal.querySelectorAll('.mfa-dots span').forEach(dot => {
        dot.classList.remove('filled');
      });
    });
  }

  hide() {
    this.modal.style.display = 'none';
    if (this.reject) {
      this.reject(new Error('MFA cancelled'));
    }
  }

  verify(code) {
    if (this.resolve) {
      this.resolve(code);
    }
    this.hide();
  }
}

// Loading Spinner
class LoadingSpinner {
  constructor() {
    this.spinner = null;
    this.init();
  }

  init() {
    this.spinner = document.createElement('div');
    this.spinner.id = 'loading-spinner';
    this.spinner.innerHTML = `
      <div class="spinner-backdrop">
        <div class="spinner-content">
          <div class="spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    `;

    this.spinner.style.cssText = `
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 9998;
    `;

    const style = document.createElement('style');
    style.textContent = `
      .spinner-backdrop {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .spinner-content {
        text-align: center;
        color: white;
      }
      
      .spinner {
        width: 50px;
        height: 50px;
        border: 3px solid var(--glass-border);
        border-top: 3px solid var(--accent-1);
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin: 0 auto 1rem;
      }
      
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(this.spinner);
  }

  show(message = 'Loading...') {
    this.spinner.querySelector('p').textContent = message;
    this.spinner.style.display = 'block';
  }

  hide() {
    this.spinner.style.display = 'none';
  }
}

// Initialize components
window.toastManager = new ToastManager();
window.mfaModal = new MFAModal();
window.loadingSpinner = new LoadingSpinner();

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then(registration => {
        console.log('ServiceWorker registration successful with scope: ', registration.scope);
      })
      .catch(err => {
        console.log('ServiceWorker registration failed: ', err);
      });
  });
}
