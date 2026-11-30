import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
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

// Response interceptor with automatic retry for transient low-network GET failures
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const isGet = (config?.method || 'get').toLowerCase() === 'get';
    const status = error.response?.status;
    const isTransient = !error.response || error.code === 'ECONNABORTED' || [502, 503, 504].includes(status);

    if (config && isGet && isTransient) {
      config.__retryCount = config.__retryCount || 0;
      if (config.__retryCount < 2) {
        config.__retryCount += 1;
        const delayMs = config.__retryCount * 800;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return api(config);
      }
    }

    if (error.response) {
      if (status === 401 && !window.location.pathname.includes('/login')) {
        console.warn('Unauthorized token, please login.');
      } else if (status === 404) {
        if (!error.response.data || typeof error.response.data !== 'object' || !error.response.data.message) {
          const ep = config?.url || 'endpoint';
          error.message = `Server route not found (${ep}). Please verify API service connectivity.`;
        }
      }
    } else if (error.code === 'ECONNABORTED') {
      error.message = 'Request timed out due to slow network. Please retry.';
    } else if (!navigator.onLine) {
      error.message = 'No internet connection detected. Please check your network and retry.';
    }

    return Promise.reject(error);
  }
);

export default api;
