import { resetUser } from '../posthog';
import { loginPath } from '../../navigation';
import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1'),
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true // Extremely important for sending httpOnly cookies
});

// Interceptor for attaching auth tokens
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

let isRefreshing = false;
let accessChanged = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  
  failedQueue = [];
};

// Response interceptor for auto-refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Concurrent workspace polls must not start a second redirect or restore a stale token.
    if (accessChanged) return Promise.reject(error);
    if (error.response?.data?.code === 'SESSION_CHANGED') {
      accessChanged = true;
      localStorage.removeItem('token');
      resetUser();
      localStorage.removeItem('user');
      sessionStorage.removeItem('companyJob');
      window.location.replace('/login?access=changed');
      return Promise.reject(error);
    }
    if (['/auth/login', '/auth/register', '/auth/logout'].includes(originalRequest.url)) return Promise.reject(error);

    // 1. Skip refresh logic if the request is ALREADY to the refresh endpoint
    if (originalRequest.url.includes('/auth/refresh')) {
      if (error.response?.status === 401) {
        apiClient.post('/auth/logout').catch(() => {});
        sessionStorage.removeItem('companyJob');
        localStorage.removeItem('token');
        resetUser();
        localStorage.removeItem('user');
        window.location.replace(loginPath(window.location.pathname));
      }
      return Promise.reject(error);
    }

    // 2. Handle 401 errors
    if (error.response?.status === 401 && !localStorage.getItem('token')) return Promise.reject(error);
    if (error.response?.status === 401 && !originalRequest._retry) {
      
      if (isRefreshing) {
        // Queue this request and wait for the ongoing refresh
        return new Promise(function(resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            originalRequest.headers['Authorization'] = 'Bearer ' + token;
            return apiClient(originalRequest);
          })
          .catch(err => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      return new Promise(function(resolve, reject) {
        apiClient.post('/auth/refresh', {}, { withCredentials: true })
          .then(({ data }) => {
            if (accessChanged) throw error;
            const newAccessToken = data.data.accessToken;
            localStorage.setItem('token', newAccessToken);
            originalRequest.headers['Authorization'] = 'Bearer ' + newAccessToken;
            
            processQueue(null, newAccessToken);
            resolve(apiClient(originalRequest));
          })
          .catch((err) => {
            processQueue(err, null);
            if (accessChanged) return reject(err);
            apiClient.post('/auth/logout').catch(() => {}); // Fire and forget
            sessionStorage.removeItem('companyJob');
            localStorage.removeItem('token');
            resetUser();
            localStorage.removeItem('user');
            window.location.replace(loginPath(window.location.pathname));
            reject(err);
          })
          .finally(() => {
            isRefreshing = false;
          });
      });
    }

    return Promise.reject(error);
  }
);

export default apiClient;
