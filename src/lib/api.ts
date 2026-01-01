import axios from 'axios';

// Use relative URL for api if serving from same origin, or hardcoded for dev
// Since we run frontend on 5173 and backend on 3001, we need full URL or proxy.
// For now, let's assume we might need full URL in dev.
export const API_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
