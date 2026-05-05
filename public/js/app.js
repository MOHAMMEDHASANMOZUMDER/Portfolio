/**
 * App Bootstrap
 */
const App = {
  async init() {
    try {
      // Initialize database
      await DB.init();

      // Load runtime config for Vercel and local deployments
      await this.loadRuntimeConfig();

      // Initialize components
      Toast.init();
      ConnectionIndicator.init();

      // Bind navigation events
      document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
          Router.navigate(item.dataset.route);
        });
      });

      // Mobile menu toggle
      document.getElementById('menuToggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('sidebarOverlay').classList.toggle('visible');
      });

      document.getElementById('sidebarOverlay').addEventListener('click', () => {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarOverlay').classList.remove('visible');
      });

      // Sync button
      document.getElementById('syncBtn').addEventListener('click', () => {
        if (navigator.onLine) {
          SyncEngine.triggerSync();
          Toast.info('Syncing', 'Sync started...');
        } else {
          Toast.warning('Offline', 'Cannot sync while offline');
        }
      });

      // Check authentication
      const token = localStorage.getItem('fp_token');
      const user = localStorage.getItem('fp_user');

      if (token && user) {
        this.onAuthSuccess(JSON.parse(user));
      } else {
        this.showLogin();
      }

      // Initialize login view
      LoginView.init();

      // Register service worker
      this.registerServiceWorker();

    } catch (err) {
      console.error('App init error:', err);
      Toast.error('Error', 'Failed to initialize app');
    }
  },

  showLogin() {
    document.getElementById('loginPage').style.display = '';
    document.getElementById('appShell').style.display = 'none';
  },

  async loadRuntimeConfig() {
    try {
      const response = await fetch('/api/config');
      if (!response.ok) return;

      const config = await response.json();
      window.APP_CONFIG = config;
      window.GOOGLE_CLIENT_ID = config.googleClientId || '';
      window.APP_URL = config.appUrl || window.location.origin;
    } catch (err) {
      console.warn('Runtime config unavailable:', err);
      window.APP_CONFIG = window.APP_CONFIG || {};
      window.GOOGLE_CLIENT_ID = window.GOOGLE_CLIENT_ID || '';
      window.APP_URL = window.APP_URL || window.location.origin;
    }
  },

  onAuthSuccess(user) {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('appShell').style.display = '';

    // Update user info in sidebar
    const avatar = document.getElementById('userAvatar');
    const name = document.getElementById('userName');
    const displayName = user.name || (user.email ? user.email.split('@')[0] : 'FP');
    if (avatar) avatar.textContent = displayName.substring(0, 2).toUpperCase();
    if (name) name.textContent = displayName;

    // Initialize sync engine
    SyncEngine.init();

    // Initialize router
    Router.init();
  },

  async registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered:', reg.scope);
      } catch (err) {
        console.warn('SW registration failed:', err);
      }
    }
  }
};

// Boot when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
