import { apiRequest, jsonBody } from './client'

export const cartApi = {
  getCart: () => apiRequest('/api/cart'),
  addItem: (payload) => apiRequest('/api/cart/items', { method: 'POST', body: jsonBody(payload) }),
  updateItem: (id, payload) => apiRequest(`/api/cart/items/${id}`, { method: 'PUT', body: jsonBody(payload) }),
  removeItem: (id) => apiRequest(`/api/cart/items/${id}`, { method: 'DELETE' }),
  clear: () => apiRequest('/api/cart', { method: 'DELETE' }),
}
