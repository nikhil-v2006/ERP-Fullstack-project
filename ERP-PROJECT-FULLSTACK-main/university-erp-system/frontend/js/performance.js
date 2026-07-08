// Performance Optimization Module
class PerformanceOptimizer {
  constructor() {
    this.init();
  }

  init() {
    this.setupLazyLoading();
    this.setupImageOptimization();
    this.setupResourceHints();
    this.setupCaching();
    this.setupDebouncing();
    this.setupThrottling();
    this.monitorPerformance();
  }

  // Lazy Loading for Images and Components
  setupLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.classList.remove('lazy');
          observer.unobserve(img);
        }
      });
    });

    images.forEach(img => imageObserver.observe(img));

    // Lazy load components
    const components = document.querySelectorAll('[data-lazy-component]');
    const componentObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const component = entry.target;
          const componentName = component.dataset.lazyComponent;
          this.loadComponent(component, componentName);
          observer.unobserve(component);
        }
      });
    });

    components.forEach(comp => componentObserver.observe(comp));
  }

  // Image Optimization
  setupImageOptimization() {
    // Add loading="lazy" to all images that don't have it
    document.querySelectorAll('img:not([loading])').forEach(img => {
      img.loading = 'lazy';
    });

    // Optimize images based on device pixel ratio
    const dpr = window.devicePixelRatio || 1;
    document.querySelectorAll('img[data-src]').forEach(img => {
      if (dpr > 1) {
        const highResSrc = img.dataset.src.replace(/\.(jpg|jpeg|png|webp)$/, `@2x.$1`);
        img.dataset.src = highResSrc;
      }
    });
  }

  // Resource Hints for Better Loading
  setupResourceHints() {
    // DNS prefetch for external domains
    const externalDomains = [
      'fonts.googleapis.com',
      'cdn.tailwindcss.com',
      'unpkg.com'
    ];

    externalDomains.forEach(domain => {
      const link = document.createElement('link');
      link.rel = 'dns-prefetch';
      link.href = `//${domain}`;
      document.head.appendChild(link);
    });

    // Preconnect for critical resources
    const preconnectDomains = ['fonts.googleapis.com', 'fonts.gstatic.com'];
    preconnectDomains.forEach(domain => {
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = `https://${domain}`;
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
    });
  }

  // Simple Caching System
  setupCaching() {
    // Cache API responses
    const originalFetch = window.fetch;
    const cache = new Map();

    window.fetch = async function(url, options) {
      const cacheKey = `${url}_${JSON.stringify(options)}`;
      
      // Check cache for GET requests
      if (!options || options.method === 'GET') {
        if (cache.has(cacheKey)) {
          const cached = cache.get(cacheKey);
          if (Date.now() - cached.timestamp < 300000) { // 5 minutes
            return Promise.resolve(cached.response);
          }
        }
      }

      // Make request
      const response = await originalFetch(url, options);
      
      // Cache GET requests
      if (!options || options.method === 'GET') {
        const clonedResponse = response.clone();
        cache.set(cacheKey, {
          response: clonedResponse,
          timestamp: Date.now()
        });
      }

      return response;
    };
  }

  // Debouncing for Search and Input Events
  setupDebouncing() {
    const debounce = (func, wait) => {
      let timeout;
      return function executedFunction(...args) {
        const later = () => {
          clearTimeout(timeout);
          func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
      };
    };

    // Debounce search inputs
    document.querySelectorAll('input[type="search"], input[data-debounce]').forEach(input => {
      const originalHandler = input.oninput || input.onchange;
      const debouncedHandler = debounce(originalHandler, 300);
      input.addEventListener('input', debouncedHandler);
    });
  }

  // Throttling for Scroll and Resize Events
  setupThrottling() {
    const throttle = (func, limit) => {
      let inThrottle;
      return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
          func.apply(context, args);
          inThrottle = true;
          setTimeout(() => inThrottle = false, limit);
        }
      };
    };

    // Throttle scroll events
    const originalScrollHandler = window.onscroll;
    window.onscroll = throttle(originalScrollHandler || (() => {}), 100);

    // Throttle resize events
    const originalResizeHandler = window.onresize;
    window.onresize = throttle(originalResizeHandler || (() => {}), 250);
  }

  // Performance Monitoring
  monitorPerformance() {
    // Log performance metrics
    if ('performance' in window) {
      window.addEventListener('load', () => {
        setTimeout(() => {
          const perfData = performance.getEntriesByType('navigation')[0];
          const metrics = {
            domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
            loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
            firstPaint: performance.getEntriesByType('paint').find(p => p.name === 'first-paint')?.startTime,
            firstContentfulPaint: performance.getEntriesByType('paint').find(p => p.name === 'first-contentful-paint')?.startTime
          };

          console.log('Performance Metrics:', metrics);
          
          // Show warning if load time is slow
          if (metrics.loadComplete > 3000) {
            window.toastManager?.warning('Page loading is slower than expected. Check your connection.');
          }
        }, 0);
      });
    }

    // Monitor memory usage (if available)
    if ('memory' in performance) {
      setInterval(() => {
        const memory = performance.memory;
        if (memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.9) {
          console.warn('High memory usage detected:', {
            used: Math.round(memory.usedJSHeapSize / 1048576) + 'MB',
            total: Math.round(memory.totalJSHeapSize / 1048576) + 'MB',
            limit: Math.round(memory.jsHeapSizeLimit / 1048576) + 'MB'
          });
        }
      }, 30000); // Check every 30 seconds
    }
  }

  // Dynamic Component Loading
  async loadComponent(container, componentName) {
    try {
      window.loadingSpinner?.show('Loading component...');
      
      // Simulate component loading (replace with actual component loading logic)
      await new Promise(resolve => setTimeout(resolve, 500));
      
      container.innerHTML = `
        <div class="glass p-6 rounded-xl">
          <h3 class="text-xl font-semibold mb-4">${componentName}</h3>
          <p class="text-slate-300">Component loaded dynamically!</p>
        </div>
      `;
      
      container.classList.add('loaded');
      window.loadingSpinner?.hide();
    } catch (error) {
      console.error('Failed to load component:', error);
      window.toastManager?.error('Failed to load component');
      window.loadingSpinner?.hide();
    }
  }

  // Optimize animations for performance
  optimizeAnimations() {
    // Reduce animation complexity on low-end devices
    const isLowEndDevice = navigator.hardwareConcurrency <= 2 || 
                           navigator.deviceMemory <= 2;
    
    if (isLowEndDevice) {
      document.documentElement.style.setProperty('--animation-duration', '0.2s');
      
      // Disable parallax effects
      document.querySelectorAll('[data-parallax]').forEach(el => {
        el.style.transform = 'none';
      });
    }

    // Use CSS transforms instead of changing layout properties
    document.querySelectorAll('.animated').forEach(el => {
      el.style.willChange = 'transform';
    });
  }
}

// Initialize performance optimizer
window.performanceOptimizer = new PerformanceOptimizer();

// Export for use in other modules
window.PerformanceOptimizer = PerformanceOptimizer;
