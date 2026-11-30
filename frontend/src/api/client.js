import axios from 'axios';

export const TOKEN_KEY = 'peminjaman_alat_token';
export const USER_KEY = 'peminjaman_alat_user';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_KEY));
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);

      const publicPaths = ['/login'];
      if (hadToken && !publicPaths.includes(window.location.pathname)) {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'Waktu permintaan habis. Silakan coba lagi.';
  if (!error.response) return 'Tidak dapat menghubungi server. Pastikan backend sudah berjalan.';
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

export default api;
