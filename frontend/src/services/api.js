import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management — kept in memory, NOT localStorage
let accessToken = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

export const clearAccessToken = () => {
  accessToken = null;
};

// Request interceptor — attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 redirects
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAccessToken();
      // Only redirect if not already on auth pages
      const currentPath = window.location.pathname;
      if (!['/login', '/register'].includes(currentPath)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth Endpoints ───────────────────────────────────────────

export const authAPI = {
  register: (data) => api.post('/auth/register', data),

  login: async (credentials) => {
    const formData = new URLSearchParams();
    formData.append('username', credentials.email);
    formData.append('password', credentials.password);
    return api.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },

  logout: () => api.post('/auth/logout'),

  getProfile: () => api.get('/auth/me'),

  updateProfile: (data) => api.put('/auth/me', data),
};

// ─── Scan Endpoints ───────────────────────────────────────────

export const scanAPI = {
  predict: (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/predict', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
  },

  getScans: (params = {}) => api.get('/scans', { params }),

  getScan: (id) => api.get(`/scans/${id}`),

  deleteScan: (id) => api.delete(`/scans/${id}`),
};

// ─── Admin Endpoints ──────────────────────────────────────────

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),

  getUsers: (params = {}) => api.get('/admin/users', { params }),

  getAllScans: (params = {}) => api.get('/admin/scans', { params }),
};

// Helper to build image URLs from backend
export const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_URL}/${path.replace(/^\//, '')}`;
};

export default api;
