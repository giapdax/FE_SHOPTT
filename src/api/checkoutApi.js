import { apiRequest, jsonBody } from './client'

export const checkoutApi = {
  getShippingServicesFromCart: (payload) =>
    apiRequest('/api/checkout/shipping-services/from-cart', { method: 'POST', body: jsonBody(payload) }),
  calculateShippingFee: (payload) => apiRequest('/api/checkout/shipping-fee', { method: 'POST', body: jsonBody(payload) }),
  calculateShippingFeeFromCart: (payload) =>
    apiRequest('/api/checkout/shipping-fee/from-cart', { method: 'POST', body: jsonBody(payload) }),
  checkout: (payload) => apiRequest('/api/checkout', { method: 'POST', body: jsonBody(payload) }),
  buyNow: (payload) => apiRequest('/api/checkout/buy-now', { method: 'POST', body: jsonBody(payload) }),
  checkoutFromCart: (payload) => apiRequest('/api/checkout/from-cart', { method: 'POST', body: jsonBody(payload) }),
}
