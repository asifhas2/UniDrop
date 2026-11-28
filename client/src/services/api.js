import axios from 'axios';

// Resolve backend API URL:
// In production on Vercel: VITE_API_URL should be set (e.g. 'https://unidrop-backend.onrender.com')
// In local development or unified host: defaults to relative '/api'
const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim();
const backendBaseUrl = rawApiUrl.replace(/\/+$/, '');
const baseURL = backendBaseUrl ? `${backendBaseUrl}/api` : '/api';

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getBackendBaseUrl = () => backendBaseUrl;

export const resolveBackendUrl = (path = '') => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return backendBaseUrl ? `${backendBaseUrl}${cleanPath}` : cleanPath;
};

// Interceptor to inject admin JWT if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('unidrop_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to format errors consistently
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 405 && !import.meta.env.VITE_API_URL && typeof window !== 'undefined' && window.location.hostname.endsWith('vercel.app')) {
      const errorData = {
        code: 'MISSING_BACKEND_URL',
        message: 'Backend URL not configured on Vercel. In Vercel Project Settings -> Environment Variables, add VITE_API_URL pointing to your Render backend URL and redeploy.',
      };
      return Promise.reject(errorData);
    }
    const errorData = error.response?.data?.error || {
      code: 'NETWORK_ERROR',
      message: error.message || 'Unable to connect to UniDrop server.',
    };
    return Promise.reject(errorData);
  }
);
