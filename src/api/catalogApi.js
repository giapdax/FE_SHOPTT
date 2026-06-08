import { apiRequest, jsonBody } from './client'

export const catalogApi = {
  getBrands: () => apiRequest('/api/brands'),
  getCategories: () => apiRequest('/api/categories'),
  getProducts: () => apiRequest('/api/products'),
  getProduct: (id) => apiRequest(`/api/products/${id}`),
  getStores: () => apiRequest('/api/stores'),
  getPickupCandidates: (params) => apiRequest(`/api/stores/pickup-candidates?${new URLSearchParams(params)}`),
  getInventoryByVariant: (variantId) => apiRequest(`/api/inventory/variants/${variantId}`),
  importCatalog: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiRequest('/api/catalog/import', { method: 'POST', body: formData })
  },
  createBrand: (payload) => apiRequest('/api/brands', { method: 'POST', body: jsonBody(payload) }),
  updateBrand: (id, payload) => apiRequest(`/api/brands/${id}`, { method: 'PUT', body: jsonBody(payload) }),
  createCategory: (payload) => apiRequest('/api/categories', { method: 'POST', body: jsonBody(payload) }),
  updateCategory: (id, payload) => apiRequest(`/api/categories/${id}`, { method: 'PUT', body: jsonBody(payload) }),
  createProduct: (payload) => apiRequest('/api/products', { method: 'POST', body: jsonBody(payload) }),
  updateProduct: (id, payload) => apiRequest(`/api/products/${id}`, { method: 'PUT', body: jsonBody(payload) }),
  createVariant: (productId, payload) =>
    apiRequest(`/api/products/${productId}/variants`, { method: 'POST', body: jsonBody(payload) }),
  updateVariant: (id, payload) => apiRequest(`/api/product-variants/${id}`, { method: 'PUT', body: jsonBody(payload) }),
}
