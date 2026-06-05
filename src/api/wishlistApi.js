import { apiRequest, jsonBody } from './client'

export const wishlistApi = {
  getWishlist: () => apiRequest('/api/wishlist'),
  addItem: (productId) => apiRequest('/api/wishlist/items', { method: 'POST', body: jsonBody({ productId }) }),
  removeItem: (productId) => apiRequest(`/api/wishlist/items/${productId}`, { method: 'DELETE' }),
}
