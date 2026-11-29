import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lifelink_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        // Don't auto-redirect on login checks
        if (!window.location.pathname.includes('/login')) {
          console.warn('Unauthorized token, please login.');
        }
      } else if (error.response.status === 404) {
        if (!error.response.data || typeof error.response.data !== 'object' || !error.response.data.message) {
          const ep = error.config?.url || 'endpoint';
          error.message = `Server route not found (${ep}). Please verify API service connectivity.`;
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

