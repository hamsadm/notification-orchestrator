import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  res => res,
  err => {
    console.error('API Error:', err.response?.data || err.message);
    return Promise.reject(err);
  }
);

// ─── Notifications ───────────────────────────────────────────────
export const notificationApi = {
  create: (data) => api.post('/notifications', data),
  getAll: (params) => api.get('/notifications', { params }),
  getById: (id) => api.get(`/notifications/${id}`),
  cancel: (id) => api.put(`/notifications/${id}/cancel`),
  retry: (id) => api.post(`/notifications/${id}/retry`),
  getLogs: (id) => api.get(`/notifications/${id}/logs`),
  getRetries: (id) => api.get(`/notifications/${id}/retries`),
  getStats: () => api.get('/notifications/dashboard/stats'),
  getQueueStatus: () => api.get('/notifications/queue/status'),
  getRecentLogs: () => api.get('/notifications/logs/recent'),
};

// ─── Templates ───────────────────────────────────────────────────
export const templateApi = {
  create: (data) => api.post('/templates', data),
  getAll: (activeOnly) => {
    if (activeOnly === undefined) return api.get('/templates');
    return api.get('/templates', { params: { activeOnly } });
  },
  getById: (id) => api.get(`/templates/${id}`),
  update: (id, data) => api.put(`/templates/${id}`, data),
  delete: (id) => api.delete(`/templates/${id}`),
  preview: (data) => api.post('/templates/preview', data),
};

export default api;
