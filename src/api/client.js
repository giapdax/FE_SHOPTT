export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''
const TOKEN_EXPIRED_CODE = 10004

export async function apiRequest(path, options = {}, retry = true) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
    ...options,
  })

  const text = await response.text()
  const payload = text ? JSON.parse(text) : {}
  const shouldRefresh =
    retry &&
    path !== '/api/auth/refreshToken' &&
    !response.ok &&
    (response.status === 401 || payload.code === TOKEN_EXPIRED_CODE)

  if (shouldRefresh) {
    try {
      await apiRequest('/api/auth/refreshToken', { method: 'POST' }, false)
      return apiRequest(path, options, false)
    } catch {
      // Surface the original request failure below.
    }
  }

  if (!response.ok) {
    throw new Error(payload.message || `HTTP ${response.status}`)
  }

  return payload.result ?? payload
}

export function jsonBody(data) {
  return JSON.stringify(data)
}
