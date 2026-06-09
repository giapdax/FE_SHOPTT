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
  me: (retry = true) => apiRequest('/api/auth/me', {}, retry),
  refresh: () => apiRequest('/api/auth/refreshToken', { method: 'POST' }),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
  logoutAll: () => apiRequest('/api/auth/logout-all', { method: 'POST' }),
  sendPhoneOtp: (payload) => apiRequest('/api/auth/phone-otp/send', { method: 'POST', body: jsonBody(payload) }),
  verifyPhoneOtp: (payload) => apiRequest('/api/auth/phone-otp/verify', { method: 'POST', body: jsonBody(payload) }),
  sendForgotPasswordOtp: (payload) => apiRequest('/api/auth/forgot-password/send-otp', { method: 'POST', body: jsonBody(payload) }),
  resetForgotPassword: (payload) => apiRequest('/api/auth/forgot-password/reset', { method: 'POST', body: jsonBody(payload) }),
  changePassword: (payload) => apiRequest('/api/auth/password/change', { method: 'POST', body: jsonBody(payload) }),
  resendVerify: () => apiRequest('/api/auth/resend-verify-user'),
  verifyUser: (token) => apiRequest(`/api/auth/verify-user?token=${encodeURIComponent(token)}`),
}
