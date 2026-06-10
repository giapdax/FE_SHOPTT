import { authApi } from '../api/authApi'

export function validatePasswordForm(form) {
  if (!/^(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.newPassword)) {
    return 'Password must be at least 8 characters and include an uppercase letter and a number.'
  }
  if (form.newPassword !== form.confirmPassword) {
    return 'Confirm password does not match.'
  }
  return ''
}

export async function restoreAuthSession() {
  try {
    return await authApi.me(false)
  } catch {
    await authApi.refresh()
    return authApi.me(false)
  }
}
