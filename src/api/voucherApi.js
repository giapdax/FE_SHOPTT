import { apiRequest, jsonBody } from './client'

export const voucherApi = {
  validate: (payload) => apiRequest('/api/vouchers/validate', { method: 'POST', body: jsonBody(payload) }),
  getVouchers: (includeInactive = true) => apiRequest(`/api/vouchers?includeInactive=${includeInactive}`),
  create: (payload) => apiRequest('/api/vouchers', { method: 'POST', body: jsonBody(payload) }),
  update: (id, payload) => apiRequest(`/api/vouchers/${id}`, { method: 'PUT', body: jsonBody(payload) }),
}
