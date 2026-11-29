import api from './axios';

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export const authAPI = {
  login: (d) => api.post('/auth/login', d),
  register: (d) => api.post('/auth/register', d),
  me: () => api.get('/auth/me'),
  providers: () => api.get('/auth/providers'),
  refreshToken: (t) => api.post('/auth/refresh', { refreshToken: t }),
  forgotPassword: (e) => api.post('/auth/forgot-password', { email: e }),
  resetPassword: (d) => api.post('/auth/reset-password', d),
  verifyOtp: (d) => api.post('/auth/verify-otp', d),
  resendOtp: (e) => api.post('/auth/resend-otp', { email: e }),
};

export const usersAPI = {
  getProfile: () => api.get('/users/profile'),
  getPublicProfile: (id) => api.get(`/users/${id}/public`),
  updateProfile: (d) => api.put('/users/profile', d),
  updateAvatar: (f) => { const fd = new FormData(); fd.append('imagen', f); return api.put('/users/avatar', fd, multipart); },
  changePassword: (d) => api.put('/users/password', d),
  closeSessions: () => api.post('/users/close-sessions'),
  deactivateAccount: () => api.post('/users/deactivate'),
  deleteAccount: (contraseña) => api.delete('/users/account', { data: { contraseña, confirmacion: 'ELIMINAR' } }),
  follow: (id) => api.post(`/users/${id}/seguir`),
};

export const notificationsAPI = {
  getAll: (limit = 20) => api.get('/notificaciones', { params: { limit } }),
  unread: () => api.get('/notificaciones/no-leidas'),
  markRead: (ids) => api.patch('/notificaciones/leidas', ids ? { ids } : {}),
};

export const recipesAPI = {
  getAll: (p, config) => api.get('/recipes', { params: p, ...config }),
  getByUser: (id, p) => api.get(`/recipes/user/${id}`, { params: p }),
  getById: (id) => api.get(`/recipes/${id}`),
  getBySlug: (s) => api.get(`/recipes/${encodeURIComponent(s)}`),
  create: (fd, onUploadProgress) => api.post('/recipes', fd, { ...multipart, onUploadProgress }),
  update: (id, fd, onUploadProgress) => api.put(`/recipes/${id}`, fd, { ...multipart, onUploadProgress }),
  delete: (id) => api.delete(`/recipes/${id}`),
};

export const categoriesAPI = {
  getAll: () => api.get('/categories'),
  getById: (id) => api.get(`/categories/${id}`),
};

export const commentsAPI = {
  getByRecipe: (id, p) => api.get(`/comments/recipe/${id}`, { params: p }),
  create: (d) => api.post('/comments', d),
  update: (id, d) => api.put(`/comments/${id}`, d),
  delete: (id) => api.delete(`/comments/${id}`),
};

export const ratingsAPI = {
  rate: (d) => api.post('/ratings', d),
  getByRecipe: (id) => api.get(`/ratings/${id}`),
};

export const favoritesAPI = {
  getAll: (p) => api.get('/favorites', { params: p }),
  toggle: (id) => api.post('/favorites/toggle', { receta_id: id }),
  check: (id) => api.get(`/favorites/check/${id}`),
};

// La lista de compras: cada operación devuelve la lista completa actualizada.
export const shoppingAPI = {
  getAll: () => api.get('/lista-compras'),
  setReceta: (recetaId, porciones, items) => api.put(`/lista-compras/recetas/${recetaId}`, { porciones, items }),
  removeReceta: (recetaId) => api.delete(`/lista-compras/recetas/${recetaId}`),
  addItem: (item) => api.post('/lista-compras/items', item),
  removeItem: (id) => api.delete(`/lista-compras/items/${id}`),
  setComprado: (ids, comprado) => api.patch('/lista-compras/comprado', { ids, comprado }),
  clear: (soloComprados = false) => api.delete('/lista-compras', { params: soloComprados ? { solo: 'comprados' } : {} }),
};

export const searchAPI = { search: (p) => api.get('/search', { params: p }) };

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (p) => api.get('/admin/users', { params: p }),
  updateUserRole: (id, rol) => api.put(`/admin/users/${id}/rol`, { rol }),
  updateUserStatus: (id, is_active) => api.put(`/admin/users/${id}/estado`, { is_active }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getRecipes: (p) => api.get('/admin/recipes', { params: p }),
  deleteRecipe: (id) => api.delete(`/admin/recipes/${id}`),
  getCategories: () => api.get('/admin/categories'),
  createCategory: (d) => api.post('/admin/categories', d),
  updateCategory: (id, d) => api.put(`/admin/categories/${id}`, d),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  getAuditLog: (p) => api.get('/admin/audit', { params: p }),
  getReport: (m, a, f) => api.get(`/admin/reports/${m}/${a}`, { params: { format: f }, responseType: f !== 'json' ? 'blob' : 'json' }),
};
