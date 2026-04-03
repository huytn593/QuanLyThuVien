const API_BASE_URL = 'http://localhost:3000/api';

const api = {
  async request(endpoint, method = 'GET', data = null, needsAuth = true) {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (needsAuth) {
      const token = localStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const config = {
      method,
      headers,
    };

    if (data) {
      config.body = JSON.stringify(data);
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Something went wrong');
      }
      return result;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }
};
