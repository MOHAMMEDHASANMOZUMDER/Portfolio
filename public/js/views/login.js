/**
 * Login View — Premium authentication UI
 * Supports: Email registration, Email login, Google OAuth,
 *           Email verification, Forgot/Reset password,
 *           Password visibility toggle, Password strength meter
 */
const LoginView = {
  isRegister: false,
  pendingEmail: null,
  resetToken: null,

  init() {
    // Main auth form
    const form = document.getElementById('authForm');
    const toggleLink = document.getElementById('authToggleLink');

    form.addEventListener('submit', e => {
      e.preventDefault();
      this.handleSubmit();
    });

    toggleLink.addEventListener('click', e => {
      e.preventDefault();
      this.toggleMode();
    });

    // Google Sign-In
    const googleBtn = document.getElementById('googleSignInBtn');
    googleBtn.addEventListener('click', () => this.initGoogleSignIn());

    // Forgot password
    document.getElementById('forgotPasswordLink').addEventListener('click', e => {
      e.preventDefault();
      this.showPanel('forgotPanel');
    });

    document.getElementById('forgotForm').addEventListener('submit', e => {
      e.preventDefault();
      this.handleForgotPassword();
    });

    document.getElementById('backToLoginFromForgot').addEventListener('click', e => {
      e.preventDefault();
      this.showPanel('authPanel');
    });

    // Reset password
    document.getElementById('resetForm').addEventListener('submit', e => {
      e.preventDefault();
      this.handleResetPassword();
    });

    // Verification panel
    document.getElementById('resendVerificationBtn').addEventListener('click', () => {
      this.handleResendVerification();
    });

    document.getElementById('backToLoginLink').addEventListener('click', e => {
      e.preventDefault();
      this.showPanel('authPanel');
    });

    // Password visibility toggle
    const passwordToggle = document.getElementById('passwordToggle');
    if (passwordToggle) {
      passwordToggle.addEventListener('click', () => this.togglePasswordVisibility());
    }

    // Password strength meter
    const passwordInput = document.getElementById('authPassword');
    if (passwordInput) {
      passwordInput.addEventListener('input', () => this.updatePasswordStrength());
    }

    // Check URL for verification result or reset token
    this.checkUrlParams();
  },

  /**
   * Toggle password visibility
   */
  togglePasswordVisibility() {
    const input = document.getElementById('authPassword');
    const toggle = document.getElementById('passwordToggle');
    if (!input || !toggle) return;

    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';

    // Update icon
    toggle.innerHTML = isPassword
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  },

  /**
   * Update password strength meter
   */
  updatePasswordStrength() {
    if (!this.isRegister) return;

    const password = document.getElementById('authPassword').value;
    const strengthEl = document.getElementById('passwordStrength');
    const textEl = document.getElementById('strengthText');
    const segments = [
      document.getElementById('strengthSeg1'),
      document.getElementById('strengthSeg2'),
      document.getElementById('strengthSeg3'),
      document.getElementById('strengthSeg4'),
    ];

    if (!strengthEl) return;

    if (!password) {
      strengthEl.style.display = 'none';
      return;
    }

    strengthEl.style.display = '';

    // Calculate strength
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const level = score <= 1 ? 'weak' : score <= 2 ? 'fair' : score <= 3 ? 'good' : 'strong';
    const labels = { weak: 'Weak password', fair: 'Fair password', good: 'Good password', strong: 'Strong password' };
    const activeCount = score <= 1 ? 1 : score <= 2 ? 2 : score <= 3 ? 3 : 4;

    segments.forEach((seg, i) => {
      seg.className = 'password-strength-segment';
      if (i < activeCount) {
        seg.classList.add('active', level);
      }
    });

    textEl.textContent = labels[level];
    textEl.className = 'password-strength-text ' + level;
  },

  /**
   * Check URL for ?verified= or ?reset= parameters
   */
  checkUrlParams() {
    const params = new URLSearchParams(window.location.search);

    if (params.has('verified')) {
      const status = params.get('verified');
      if (status === 'success') {
        this.showPanel('authPanel');
        const successEl = document.getElementById('authSuccess');
        successEl.textContent = '✓ Email verified successfully! You can now sign in.';
        successEl.style.display = 'block';
      } else if (status === 'expired') {
        this.showPanel('authPanel');
        const errorEl = document.getElementById('authError');
        errorEl.textContent = 'Verification link expired. Please request a new one.';
        errorEl.style.display = 'block';
      }
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    }

    if (params.has('reset')) {
      this.resetToken = params.get('reset');
      this.showPanel('resetPanel');
      window.history.replaceState({}, '', window.location.pathname);
    }
  },

  /**
   * Switch between login/register mode
   */
  toggleMode() {
    this.isRegister = !this.isRegister;
    document.getElementById('authFormTitle').textContent = this.isRegister ? 'Create account' : 'Welcome back';
    document.getElementById('authFormSubtitle').textContent = this.isRegister
      ? 'Set up your FieldPulse account'
      : 'Sign in to your FieldPulse account';
    document.getElementById('nameField').style.display = this.isRegister ? '' : 'none';
    document.getElementById('authSubmitBtn').querySelector('.btn-text').textContent = this.isRegister ? 'Create Account' : 'Sign In';
    document.getElementById('authToggleText').textContent = this.isRegister ? 'Already have an account?' : "Don't have an account?";
    document.getElementById('authToggleLink').textContent = this.isRegister ? 'Sign in' : 'Create one';
    document.getElementById('forgotPasswordLink').style.display = this.isRegister ? 'none' : '';

    // Confirm password field visibility
    const confirmField = document.getElementById('confirmPasswordField');
    if (confirmField) confirmField.style.display = this.isRegister ? '' : 'none';

    // Password strength meter visibility
    const strengthEl = document.getElementById('passwordStrength');
    if (strengthEl) {
      strengthEl.style.display = this.isRegister && document.getElementById('authPassword').value ? '' : 'none';
    }

    // Terms of service visibility
    const termsEl = document.getElementById('authTerms');
    if (termsEl) termsEl.style.display = this.isRegister ? '' : 'none';

    // Clear confirm password when switching modes
    const confirmInput = document.getElementById('authConfirmPassword');
    if (confirmInput) confirmInput.value = '';

    this.clearMessages();
  },

  /**
   * Show a specific panel (authPanel, verificationPanel, forgotPanel, resetPanel)
   */
  showPanel(panelId) {
    ['authPanel', 'verificationPanel', 'forgotPanel', 'resetPanel'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = id === panelId ? '' : 'none';
    });
  },

  clearMessages() {
    ['authError', 'authSuccess', 'forgotError', 'forgotSuccess', 'resetError', 'resetSuccess'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.display = 'none'; el.textContent = ''; }
    });
  },

  // ─────────────────────────────────────────
  // Email Sign-Up / Sign-In
  // ─────────────────────────────────────────
  async handleSubmit() {
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    const name = document.getElementById('authName').value.trim();
    const errorEl = document.getElementById('authError');
    const successEl = document.getElementById('authSuccess');
    const btn = document.getElementById('authSubmitBtn');

    this.clearMessages();

    if (!email || !password) {
      errorEl.textContent = 'Please fill in all fields';
      errorEl.style.display = 'block';
      return;
    }

    // Confirm password validation during registration
    if (this.isRegister) {
      const confirmPassword = document.getElementById('authConfirmPassword').value;
      if (!confirmPassword) {
        errorEl.textContent = 'Please confirm your password';
        errorEl.style.display = 'block';
        return;
      }
      if (password !== confirmPassword) {
        errorEl.textContent = 'Passwords do not match';
        errorEl.style.display = 'block';
        return;
      }
      if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters';
        errorEl.style.display = 'block';
        return;
      }
    }

    btn.classList.add('btn-loading');

    try {
      const endpoint = this.isRegister ? '/api/auth/register' : '/api/auth/login';
      const body = this.isRegister ? { email, password, name } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      // Check if server returned actual JSON (not Vercel SPA HTML fallback)
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        errorEl.textContent = 'Server is unavailable. Please check your connection and try again.';
        errorEl.style.display = 'block';
        return;
      }

      const data = await res.json();

      if (data.requiresVerification) {
        // Show verification panel — works for both registration and unverified login
        this.pendingEmail = data.email || email;
        document.getElementById('verificationEmail').textContent =
          this.isRegister
            ? `We've sent a verification link to ${email}`
            : `Your email is not verified yet. Check ${data.email || email} for the verification link.`;
        this.showPanel('verificationPanel');
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Login success
      localStorage.setItem('fp_token', data.token);
      localStorage.setItem('fp_user', JSON.stringify(data.user));
      App.onAuthSuccess(data.user);
    } catch (err) {
      errorEl.textContent = err.message || 'Network error. Please try again.';
      errorEl.style.display = 'block';
    } finally {
      btn.classList.remove('btn-loading');
    }
  },

  // ─────────────────────────────────────────
  // Google OAuth
  // ─────────────────────────────────────────
  _googleInitialized: false,
  _googleSDKLoaded: false,

  /**
   * Load the Google Identity Services SDK dynamically (not in <head>)
   * to prevent FedCM auto-triggering on page load
   */
  _loadGoogleSDK() {
    return new Promise((resolve, reject) => {
      if (this._googleSDKLoaded) { resolve(); return; }
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.onload = () => { this._googleSDKLoaded = true; resolve(); };
      script.onerror = () => reject(new Error('Failed to load Google SDK'));
      document.head.appendChild(script);
    });
  },

  async initGoogleSignIn() {
    // If client_id is not configured, show a message
    if (!window.GOOGLE_CLIENT_ID) {
      Toast.warning('Google Sign-In', 'Google Client ID not configured. Set GOOGLE_CLIENT_ID in your environment.');
      return;
    }

    // Load SDK dynamically on first click
    try {
      await this._loadGoogleSDK();
    } catch (err) {
      Toast.warning('Google Sign-In', 'Failed to load Google SDK. Check your network connection.');
      return;
    }

    if (typeof google === 'undefined' || !google.accounts) {
      Toast.warning('Google Sign-In', 'Google SDK failed to initialize.');
      return;
    }

    // Initialize once
    if (!this._googleInitialized) {
      google.accounts.id.initialize({
        client_id: window.GOOGLE_CLIENT_ID,
        callback: (response) => this.handleGoogleCallback(response),
        auto_select: false,
        use_fedcm_for_prompt: false,
      });
      this._googleInitialized = true;
    }

    // Show the One Tap prompt
    google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        // Fallback: render a real Google button the user can click
        const container = document.getElementById('googleBtnFallback');
        if (container) {
          container.style.cssText = 'position:relative;opacity:1;pointer-events:auto;height:auto;overflow:visible;margin-top:8px;';
          container.innerHTML = '';
          google.accounts.id.renderButton(container, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            width: 380,
          });
        }
      }
    });
  },

  async handleGoogleCallback(response) {
    if (!response.credential) return;

    const errorEl = document.getElementById('authError');
    this.clearMessages();

    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Server API not available');
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Google sign-in failed');
      }

      localStorage.setItem('fp_token', data.token);
      localStorage.setItem('fp_user', JSON.stringify(data.user));
      App.onAuthSuccess(data.user);
      Toast.success('Welcome!', `Signed in as ${data.user.name}`);
    } catch (err) {
      errorEl.textContent = err.message || 'Google sign-in failed. Please try again.';
      errorEl.style.display = 'block';
    }
  },

  // ─────────────────────────────────────────
  // Forgot Password
  // ─────────────────────────────────────────
  async handleForgotPassword() {
    const email = document.getElementById('forgotEmail').value.trim();
    const errorEl = document.getElementById('forgotError');
    const successEl = document.getElementById('forgotSuccess');
    const btn = document.getElementById('forgotSubmitBtn');

    this.clearMessages();

    if (!email) {
      errorEl.textContent = 'Please enter your email';
      errorEl.style.display = 'block';
      return;
    }

    btn.classList.add('btn-loading');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Server API not available');
      }

      const data = await res.json();
      successEl.textContent = data.message || 'If an account exists, a reset link has been sent.';
      successEl.style.display = 'block';
    } catch (err) {
      errorEl.textContent = err.message || 'Failed to send reset email. Please try again.';
      errorEl.style.display = 'block';
    } finally {
      btn.classList.remove('btn-loading');
    }
  },

  // ─────────────────────────────────────────
  // Reset Password
  // ─────────────────────────────────────────
  async handleResetPassword() {
    const password = document.getElementById('resetPassword').value;
    const confirm = document.getElementById('resetPasswordConfirm').value;
    const errorEl = document.getElementById('resetError');
    const successEl = document.getElementById('resetSuccess');
    const btn = document.getElementById('resetSubmitBtn');

    this.clearMessages();

    if (!password || !confirm) {
      errorEl.textContent = 'Please fill in both fields';
      errorEl.style.display = 'block';
      return;
    }

    if (password !== confirm) {
      errorEl.textContent = 'Passwords do not match';
      errorEl.style.display = 'block';
      return;
    }

    if (password.length < 6) {
      errorEl.textContent = 'Password must be at least 6 characters';
      errorEl.style.display = 'block';
      return;
    }

    btn.classList.add('btn-loading');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: this.resetToken, newPassword: password }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Server API not available');
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password');
      }

      successEl.textContent = data.message || 'Password reset! You can now sign in.';
      successEl.style.display = 'block';

      // Switch to login after 2 seconds
      setTimeout(() => {
        this.showPanel('authPanel');
        this.clearMessages();
        const authSuccess = document.getElementById('authSuccess');
        authSuccess.textContent = '✓ Password reset successfully. Sign in with your new password.';
        authSuccess.style.display = 'block';
      }, 2000);
    } catch (err) {
      errorEl.textContent = err.message || 'Failed to reset password. Please try again.';
      errorEl.style.display = 'block';
    } finally {
      btn.classList.remove('btn-loading');
    }
  },

  // ─────────────────────────────────────────
  // Resend Verification
  // ─────────────────────────────────────────
  async handleResendVerification() {
    const btn = document.getElementById('resendVerificationBtn');
    btn.classList.add('btn-loading');

    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: this.pendingEmail }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        Toast.success('Email Sent', data.message || 'Verification email resent!');
      }
    } catch (err) {
      Toast.error('Error', 'Failed to resend verification email');
    } finally {
      btn.classList.remove('btn-loading');
    }
  },

};
