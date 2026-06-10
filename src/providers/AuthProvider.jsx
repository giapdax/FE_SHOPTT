import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '../api/authApi'
import { clearStoredAuthEmail, getStoredAuthEmail, setStoredAuthEmail } from '../state/authState'
import { restoreAuthSession, validatePasswordForm } from '../utils/auth'
import { getErrorMessage } from '../utils/apiError'
import { AuthContext } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'

export function AuthProvider({ children }) {
  const { showMessage } = useToast()
  const navigate = useNavigate()

  const [authEmail, setAuthEmail] = useState(getStoredAuthEmail())
  const [authUser, setAuthUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ email: '', password: '' })
  const [phoneOtpForm, setPhoneOtpForm] = useState({ phone: '', otp: '' })
  const [forgotPasswordForm, setForgotPasswordForm] = useState({ email: '', otp: '', newPassword: '', confirmPassword: '', otpSent: false })
  const [changePasswordForm, setChangePasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })

  const authenticated = Boolean(authEmail)
  const isAdmin = authUser?.roles?.includes('ROLE_ADMIN') ?? false
  const isStaff = authUser?.roles?.includes('ROLE_STAFF') ?? false
  const canAccessAdmin = isAdmin || isStaff
  const isCarrier = authUser?.roles?.includes('ROLE_CARRIER') ?? false
  const canBypassPhoneVerification = authUser?.roles?.some((role) => ['ROLE_ADMIN', 'ROLE_STAFF'].includes(role)) ?? false

  useEffect(() => {
    let ignore = false

    async function syncAuthSession() {
      try {
        const user = await restoreAuthSession()
        if (ignore || !user?.email) return

        setAuthUser(user)
        setPhoneOtpForm((current) => ({ ...current, phone: current.phone || user.phone || '' }))
        setStoredAuthEmail(user.email)
        setAuthEmail(user.email)
      } catch {
        if (!ignore) {
          clearStoredAuthEmail()
          setAuthEmail('')
          setAuthUser(null)
        }
      } finally {
        if (!ignore) setAuthReady(true)
      }
    }

    syncAuthSession()

    return () => {
      ignore = true
    }
  }, [])

  async function handleAuthSubmit(event) {
    event.preventDefault()

    if (authMode === 'forgot') return

    try {
      await (authMode === 'login' ? authApi.login(authForm) : authApi.register(authForm))

      if (authMode === 'register') {
        showMessage('Đăng ký thành công. Kiểm tra email để xác thực tài khoản trước khi đăng nhập.')
        setAuthMode('login')
        return
      }

      const user = await authApi.me()
      setAuthUser(user)
      setPhoneOtpForm((current) => ({ ...current, phone: current.phone || user.phone || '' }))
      setStoredAuthEmail(user.email || authForm.email)
      setAuthEmail(user.email || authForm.email)
      setAuthForm({ email: '', password: '' })
      showMessage('Đăng nhập thành công.')
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function sendForgotPasswordOtp() {
    try {
      const email = forgotPasswordForm.email.trim()
      await authApi.sendForgotPasswordOtp({ email })
      setForgotPasswordForm((current) => ({ ...current, email, otpSent: true }))
      showMessage('OTP da duoc gui ve email cua ban.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function resetForgotPassword(event) {
    event.preventDefault()
    const validationError = validatePasswordForm(forgotPasswordForm)
    if (validationError) {
      showMessage(validationError)
      return
    }

    try {
      await authApi.resetForgotPassword({
        email: forgotPasswordForm.email.trim(),
        otp: forgotPasswordForm.otp.trim(),
        newPassword: forgotPasswordForm.newPassword,
        confirmPassword: forgotPasswordForm.confirmPassword,
      })
      setForgotPasswordForm({ email: '', otp: '', newPassword: '', confirmPassword: '', otpSent: false })
      setAuthMode('login')
      showMessage('Dat lai mat khau thanh cong. Hay dang nhap lai.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    const validationError = validatePasswordForm(changePasswordForm)
    if (validationError) {
      showMessage(validationError)
      return
    }

    try {
      await authApi.changePassword({
        currentPassword: changePasswordForm.currentPassword,
        newPassword: changePasswordForm.newPassword,
        confirmPassword: changePasswordForm.confirmPassword,
      })
      setChangePasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      showMessage('Doi mat khau thanh cong.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  function handleGoogleLogin() {
    window.location.assign(authApi.googleLoginUrl())
  }

  async function sendPhoneOtp() {
    try {
      await authApi.sendPhoneOtp({ phone: phoneOtpForm.phone.trim() })
      showMessage('OTP da duoc gui ve email cua ban.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function verifyPhoneOtp() {
    try {
      await authApi.verifyPhoneOtp({
        phone: phoneOtpForm.phone.trim(),
        otp: phoneOtpForm.otp.trim(),
      })
      const user = await authApi.me()
      setAuthUser(user)
      setPhoneOtpForm((current) => ({ ...current, phone: user.phone || current.phone, otp: '' }))
      showMessage('Xac thuc so dien thoai thanh cong.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Local state still needs to be cleared when the refresh cookie is already gone.
    }
    clearStoredAuthEmail()
    setAuthEmail('')
    setAuthUser(null)
    setPhoneOtpForm({ phone: '', otp: '' })
    showMessage('Đã đăng xuất.')
    navigate('/')
  }, [navigate, showMessage])

  const value = useMemo(
    () => ({
      authEmail,
      authUser,
      authReady,
      authenticated,
      isAdmin,
      isStaff,
      canAccessAdmin,
      isCarrier,
      canBypassPhoneVerification,
      authMode,
      setAuthMode,
      authForm,
      setAuthForm,
      phoneOtpForm,
      setPhoneOtpForm,
      forgotPasswordForm,
      setForgotPasswordForm,
      changePasswordForm,
      setChangePasswordForm,
      handleAuthSubmit,
      sendForgotPasswordOtp,
      resetForgotPassword,
      changePassword,
      handleGoogleLogin,
      sendPhoneOtp,
      verifyPhoneOtp,
      logout,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      authEmail, authUser, authReady, authenticated, isAdmin, isStaff, canAccessAdmin, isCarrier,
      canBypassPhoneVerification, authMode, authForm, phoneOtpForm, forgotPasswordForm, changePasswordForm, logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
