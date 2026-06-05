import { apiRequest, jsonBody } from './client'

export const orderApi = {
  getMyOrders: () => apiRequest('/api/orders/my-orders'),
  getOrder: (id) => apiRequest(`/api/orders/${id}`),
  cancel: (id) => apiRequest(`/api/orders/${id}/cancel`, { method: 'PATCH' }),
  getGhnInfo: (id) => apiRequest(`/api/orders/${id}/ghn-info`),
  getAdminOrders: (status) => apiRequest(`/api/orders/admin${status ? `?status=${status}` : ''}`),
  getAdminOrder: (id) => apiRequest(`/api/orders/admin/${id}`),
  getAdminStatusHistory: (id) => apiRequest(`/api/orders/admin/${id}/status-history`),
  updateAdminStatus: (id, payload) =>
    apiRequest(`/api/orders/admin/${id}/status`, { method: 'PATCH', body: jsonBody(payload) }),
}
