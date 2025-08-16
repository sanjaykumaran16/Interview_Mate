import api from './api.js';

export const authService = {
  // User registration
  async signup(name, email, password) {
    const response = await api.post('/auth/signup', {
      name,
      email,
      password
    });
    return response.data;
  },

  // User login
  async login(email, password) {
    const response = await api.post('/auth/login', {
      email,
      password
    });
    return response.data;
  },

  // Get current user profile
  async getProfile() {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  // Update user profile
  async updateProfile(updates) {
    const response = await api.put('/auth/profile', updates);
    return response.data;
  },

  // Change password
  async changePassword(currentPassword, newPassword) {
    const response = await api.put('/auth/change-password', {
      currentPassword,
      newPassword
    });
    return response.data;
  },

  // Logout (client-side only, server doesn't need to know)
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Check if user is authenticated
  isAuthenticated() {
    return !!localStorage.getItem('token');
  },

  // Get stored user data
  getStoredUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  // Get stored token
  getStoredToken() {
    return localStorage.getItem('token');
  }
}; 