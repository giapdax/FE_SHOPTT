import { apiRequest, jsonBody } from './client'

export const addressApi = {
  getMyAddresses: () => apiRequest('/api/addresses'),
  create: (payload) => apiRequest('/api/addresses', { method: 'POST', body: jsonBody(payload) }),
  update: (id, payload) => apiRequest(`/api/addresses/${id}`, { method: 'PUT', body: jsonBody(payload) }),
  remove: (id) => apiRequest(`/api/addresses/${id}`, { method: 'DELETE' }),
  setDefault: (id) => apiRequest(`/api/addresses/${id}/default`, { method: 'PATCH' }),
}
