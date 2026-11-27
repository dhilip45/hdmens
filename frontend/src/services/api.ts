import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hd_customer_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const adminApi = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('hd_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const apiMessage =
      err.response?.data?.error?.message ||
      err.response?.data?.message;
    if (apiMessage) return apiMessage;

    if (err.response && err.response.status >= 500 && !err.response?.data?.error) {
      return 'Backend API server is not reachable (HTTP ' + err.response.status + '). Ensure MySQL and the backend server (port 5000) are running.';
    }
    return err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
