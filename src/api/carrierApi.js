import { apiRequest, jsonBody } from './client'

export const carrierApi = {
  getProfile: () => apiRequest('/api/carrier/profile'),
  updateProfile: (payload) => apiRequest('/api/carrier/profile', { method: 'PUT', body: jsonBody(payload) }),
  getMyShipments: () => apiRequest('/api/carrier/shipments'),
  markPickedUp: (assignmentId) => apiRequest(`/api/carrier/shipments/${assignmentId}/pickup`, { method: 'PATCH' }),
  markDelivered: (assignmentId) => apiRequest(`/api/carrier/shipments/${assignmentId}/delivered`, { method: 'PATCH' }),
  markCompleted: (assignmentId) => apiRequest(`/api/carrier/shipments/${assignmentId}/completed`, { method: 'PATCH' }),
}
