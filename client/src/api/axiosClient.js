import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const saved = localStorage.getItem('nexushr_user') || sessionStorage.getItem('nexushr_user');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed?.name) config.headers['x-actor-name'] = parsed.name;
      if (parsed?.role) config.headers['x-actor-role'] = parsed.role;
    } catch {
      // ignore invalid JSON
    }
  }
  const token = localStorage.getItem('nexushr_token') || sessionStorage.getItem('nexushr_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosClient;
