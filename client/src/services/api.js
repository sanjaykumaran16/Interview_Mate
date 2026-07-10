import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5034/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000
});

// ─── REQUEST INTERCEPTOR ──────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── RESPONSE INTERCEPTOR ─────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
          const { accessToken } = res.data;
          localStorage.setItem('accessToken', accessToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── AUTH ─────────────────────────────────────────────────────────
export const authApi = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken })
};

// ─── INTERVIEWS ───────────────────────────────────────────────────
export const interviewApi = {
  create: (data) => api.post('/interviews', data),
  list: (params) => api.get('/interviews', { params }),
  get: (id) => api.get(`/interviews/${id}`),
  start: (id) => api.put(`/interviews/${id}/start`),
  submitAnswer: (id, data) => api.post(`/interviews/${id}/answer`, data),
  complete: (id) => api.put(`/interviews/${id}/complete`),
  getTranscript: (id) => api.get(`/interviews/${id}/transcript`),
  delete: (id) => api.delete(`/interviews/${id}`)
};

// ─── RESUME ───────────────────────────────────────────────────────
export const resumeApi = {
  upload: (formData) => api.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000
  }),
  get: () => api.get('/resume'),
  getAll: () => api.get('/resume/all'),
  getRoadmap: () => api.get('/resume/roadmap'),
  regenerateRoadmap: (data) => api.post('/resume/roadmap/regenerate', data)
};

// ─── ANALYTICS ────────────────────────────────────────────────────
export const analyticsApi = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getSkills: () => api.get('/analytics/skills'),
  getLearningPath: () => api.get('/analytics/learning-path'),
  getAchievements: () => api.get('/analytics/achievements')
};

export default api;