const AUTH_EMAIL_KEY = 'jewelry_auth_email'

export function getStoredAuthEmail() {
  return localStorage.getItem(AUTH_EMAIL_KEY) || ''
}

export function setStoredAuthEmail(email) {
  localStorage.setItem(AUTH_EMAIL_KEY, email)
}

export function clearStoredAuthEmail() {
  localStorage.removeItem(AUTH_EMAIL_KEY)
}
