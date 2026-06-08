import { apiRequest, jsonBody } from './client'

export const adminApi = {
  getDashboard: () => apiRequest('/api/admin/dashboard'),
  getUsers: (status) => apiRequest(`/api/admin/users${status ? `?status=${status}` : ''}`),
  updateUserStatus: (id, status) => apiRequest(`/api/admin/users/${id}/status`, { method: 'PATCH', body: jsonBody({ status }) }),
  updateUserRole: (id, roleCode, enabled) =>
    apiRequest(`/api/admin/users/${id}/roles`, { method: 'PATCH', body: jsonBody({ roleCode, enabled }) }),
  getCarriers: () => apiRequest('/api/admin/carriers'),
  createCarrier: (payload) => apiRequest('/api/admin/carriers', { method: 'POST', body: jsonBody(payload) }),
  updateCarrier: (id, payload) => apiRequest(`/api/admin/carriers/${id}`, { method: 'PUT', body: jsonBody(payload) }),
  setCarrierActive: (id, active) => apiRequest(`/api/admin/carriers/${id}/active?active=${active}`, { method: 'PATCH' }),
  logoutUserDevices: (id) => apiRequest(`/api/admin/users/${id}/logout-all`, { method: 'POST' }),
  logoutAllUsers: () => apiRequest('/api/admin/users/logout-all', { method: 'POST' }),
  setBrandActive: (id, active) => apiRequest(`/api/brands/${id}/active?active=${active}`, { method: 'PATCH' }),
  setCategoryActive: (id, active) => apiRequest(`/api/categories/${id}/active?active=${active}`, { method: 'PATCH' }),
  setProductActive: (id, active) => apiRequest(`/api/products/${id}/active?active=${active}`, { method: 'PATCH' }),
  setVariantActive: (id, active) => apiRequest(`/api/product-variants/${id}/active?active=${active}`, { method: 'PATCH' }),
  createStore: (payload) => apiRequest('/api/stores', { method: 'POST', body: jsonBody(payload) }),
  updateStore: (id, payload) => apiRequest(`/api/stores/${id}`, { method: 'PUT', body: jsonBody(payload) }),
  importStock: (payload) => apiRequest('/api/inventory/import', { method: 'POST', body: jsonBody(payload) }),
  adjustStock: (payload) => apiRequest('/api/inventory/adjust', { method: 'POST', body: jsonBody(payload) }),
  lockStock: (payload) => apiRequest('/api/inventory/lock', { method: 'POST', body: jsonBody(payload) }),
  releaseStock: (payload) => apiRequest('/api/inventory/release', { method: 'POST', body: jsonBody(payload) }),
  deductStock: (payload) => apiRequest('/api/inventory/deduct', { method: 'POST', body: jsonBody(payload) }),
}
