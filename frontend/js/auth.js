/**
 * MediCore Authentication Module
 */
const Auth = {
  currentUser: null,

  async login(e) {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    const err = document.getElementById('login-error');
    err.classList.add('hidden');
    btn.querySelector('.btn-text').textContent = 'Signing in...';
    btn.querySelector('.btn-loader').classList.remove('hidden');
    btn.disabled = true;

    const res = await Api.post('/login', {
      email: document.getElementById('login-email').value.trim(),
      password: document.getElementById('login-password').value
    });

    btn.querySelector('.btn-text').textContent = 'Sign In';
    btn.querySelector('.btn-loader').classList.add('hidden');
    btn.disabled = false;

    if (res.ok) {
      Api.setToken(res.data.access_token);
      localStorage.setItem('hms_refresh', res.data.refresh_token);
      this.currentUser = res.data.user;
      localStorage.setItem('hms_user', JSON.stringify(res.data.user));
      App.init();
    } else {
      err.textContent = res.data.error || 'Login failed';
      err.classList.remove('hidden');
    }
  },

  async register(e) {
    e.preventDefault();
    const err = document.getElementById('reg-error');
    err.classList.add('hidden');

    const role = document.getElementById('reg-role').value;
    const payload = {
      name: document.getElementById('reg-name').value.trim(),
      email: document.getElementById('reg-email').value.trim(),
      password: document.getElementById('reg-password').value,
      phone: document.getElementById('reg-phone').value,
      role
    };

    if (payload.password.length < 8) {
      err.textContent = 'Password must be at least 8 characters';
      err.classList.remove('hidden');
      return;
    }

    if (role === 'patient') {
      payload.age = document.getElementById('reg-age').value;
      payload.gender = document.getElementById('reg-gender').value;
      payload.blood_group = document.getElementById('reg-blood').value;
    } else if (role === 'doctor') {
      payload.specialization = document.getElementById('reg-spec').value;
      payload.consultation_fee = document.getElementById('reg-fee').value || 500;
    }

    const res = await Api.post('/register', payload);
    if (res.ok) {
      Api.setToken(res.data.access_token);
      localStorage.setItem('hms_refresh', res.data.refresh_token);
      this.currentUser = res.data.user;
      localStorage.setItem('hms_user', JSON.stringify(res.data.user));
      toast('Welcome to MediCore! Account created successfully.', 'success');
      App.init();
    } else {
      err.textContent = res.data.error || 'Registration failed';
      err.classList.remove('hidden');
    }
  },

  logout() {
    Api.setToken(null);
    localStorage.removeItem('hms_refresh');
    localStorage.removeItem('hms_user');
    this.currentUser = null;
    document.getElementById('auth-container').classList.remove('hidden');
    document.getElementById('app-container').classList.add('hidden');
    document.getElementById('login-email').value = '';
    document.getElementById('login-password').value = '';
    showForm('login-form');
  },

  async loadUser() {
    const cached = localStorage.getItem('hms_user');
    if (cached) this.currentUser = JSON.parse(cached);
    const res = await Api.get('/me');
    if (res.ok) {
      this.currentUser = res.data;
      localStorage.setItem('hms_user', JSON.stringify(res.data));
    }
    return this.currentUser;
  },

  isAdmin() { return this.currentUser?.role === 'admin'; },
  isDoctor() { return this.currentUser?.role === 'doctor'; },
  isPatient() { return this.currentUser?.role === 'patient'; },
};

// Utility functions for auth page
function showForm(id) {
  document.querySelectorAll('.auth-card').forEach(c => c.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function fillCreds(email, pass) {
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = pass;
}

function togglePassword(id) {
  const el = document.getElementById(id);
  el.type = el.type === 'password' ? 'text' : 'password';
}

function toggleRegFields() {
  const role = document.getElementById('reg-role').value;
  document.getElementById('patient-fields').classList.toggle('hidden', role !== 'patient');
  document.getElementById('doctor-fields').classList.toggle('hidden', role !== 'doctor');
}
