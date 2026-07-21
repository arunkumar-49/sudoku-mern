import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  withCredentials: true,
});

// Attach token from localStorage to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
API.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const { data } = await axios.post(
          `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        localStorage.setItem('token', data.token);
        original.headers.Authorization = `Bearer ${data.token}`;
        return API(original);
      } catch {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => API.post('/api/auth/register', data),
  verifyEmail: (data) => API.post('/api/auth/verify-email', data),
  resendVerify: (data) => API.post('/api/auth/resend-verify', data),
  login: (data) => API.post('/api/auth/login', data),
  logout: () => API.post('/api/auth/logout'),
  getMe: () => API.get('/api/auth/me'),
  refresh: () => API.post('/api/auth/refresh'),
};

// ─── Game ─────────────────────────────────────────────────────────────────────
export const gameAPI = {
  newGame: (difficulty) => API.post('/api/game/new', { difficulty }),
  getGame: (id) => API.get(`/api/game/${id}`),
  saveGame: (id, data) => API.put(`/api/game/${id}/save`, data),
  submitGame: (id, data) => API.post(`/api/game/${id}/submit`, data),
  revealSolution: (id) => API.get(`/api/game/${id}/solution`),
  getHint: (id, currentState) => API.post(`/api/game/${id}/hint`, { currentState }),
};

// ─── Daily ────────────────────────────────────────────────────────────────────
export const dailyAPI = {
  getToday: () => API.get('/api/daily/today'),
  startGame: () => API.post('/api/daily/start'),
  submit: (data) => API.post('/api/daily/submit', data),
  getLeaderboard: (date) => API.get('/api/daily/leaderboard', { params: { date } }),
};

// ─── Scores ───────────────────────────────────────────────────────────────────
export const scoreAPI = {
  getLeaderboard: (params) => API.get('/api/scores/leaderboard', { params }),
  getMyScores: () => API.get('/api/scores/me'),
  getMyStats: () => API.get('/api/scores/me/stats'),
  getMyRank: (difficulty) => API.get('/api/scores/me/rank', { params: { difficulty } }),
};

export default API;
