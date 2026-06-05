import { API_BASE_URL, apiRequest, jsonBody } from './client'

const DEFAULT_BACKEND_URL = 'http://localhost:8080'

function backendUrl(path) {
  const baseUrl = API_BASE_URL || DEFAULT_BACKEND_URL
  return `${baseUrl.replace(/\/$/, '')}${path}`
}

export const authApi = {
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: jsonBody(payload) }),
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: jsonBody(payload) }),
  googleLoginUrl: () => backendUrl('/oauth2/authorization/google'),
  me: () => apiRequest('/api/auth/me'),
  refresh: () => apiRequest('/api/auth/refreshToken', { method: 'POST' }),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
  logoutAll: () => apiRequest('/api/auth/logout-all', { method: 'POST' }),
  resendVerify: () => apiRequest('/api/auth/resend-verify-user'),
  verifyUser: (token) => apiRequest(`/api/auth/verify-user?token=${encodeURIComponent(token)}`),
}
