const auth = {
  async login(email, password) {
    try {
      const res = await api.request('/auth/login', 'POST', { email, password }, false);
      if (res.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        return true;
      }
    } catch (error) {
      alert(error.message);
      return false;
    }
  },

  async register(name, email, password) {
    try {
      const res = await api.request('/auth/register', 'POST', { name, email, password }, false);
      if (res.success) {
        alert('Registration successful! Please login.');
        return true;
      }
    } catch (error) {
      alert(error.message);
      return false;
    }
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  },

  isAuthenticated() {
    return !!localStorage.getItem('token');
  },

  getUser() {
    return JSON.parse(localStorage.getItem('user') || 'null');
  },

  setToken(token) {
    localStorage.setItem('token', token);
  },

  setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  },

  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'login.html';
    }
  }
};
