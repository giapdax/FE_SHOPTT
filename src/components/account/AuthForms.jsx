import { LogIn } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

function AuthForms() {
  const {
    authMode,
    setAuthMode,
    authForm,
    setAuthForm,
    forgotPasswordForm,
    setForgotPasswordForm,
    handleAuthSubmit,
    handleGoogleLogin,
    sendForgotPasswordOtp,
    resetForgotPassword,
  } = useAuth()

  if (authMode !== 'forgot') {
    return (
      <form className="form-grid" onSubmit={handleAuthSubmit}>
        <input
          type="email"
          value={authForm.email}
          onChange={(event) => setAuthForm((current) => ({ ...current, email: event.target.value }))}
          placeholder="Email"
          required
        />
        <input
          type="password"
          value={authForm.password}
          onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
          placeholder="Mật khẩu"
          required
        />
        <button className="primary-button" type="submit">
          <LogIn size={18} />
          {authMode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </button>
        <button className="google-button" type="button" onClick={handleGoogleLogin}>
          <span className="google-mark" aria-hidden="true">G</span>
          Tiếp tục với Google
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => setAuthMode((current) => (current === 'login' ? 'register' : 'login'))}
        >
          {authMode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}
        </button>
        {authMode === 'login' && (
          <button className="secondary-button" type="button" onClick={() => setAuthMode('forgot')}>
            Quên mật khẩu?
          </button>
        )}
      </form>
    )
  }

  return (
    <form className="form-grid" onSubmit={resetForgotPassword}>
      <input
        type="email"
        value={forgotPasswordForm.email}
        onChange={(event) => setForgotPasswordForm((current) => ({ ...current, email: event.target.value }))}
        placeholder="Email"
        required
      />
      <button
        className="secondary-button"
        type="button"
        disabled={!forgotPasswordForm.email.trim()}
        onClick={sendForgotPasswordOtp}
      >
        Gửi mã OTP
      </button>
      {forgotPasswordForm.otpSent && (
        <>
          <input
            inputMode="numeric"
            maxLength={6}
            value={forgotPasswordForm.otp}
            onChange={(event) => setForgotPasswordForm((current) => ({ ...current, otp: event.target.value }))}
            placeholder="Mã OTP trong email"
            required
          />
          <input
            type="password"
            value={forgotPasswordForm.newPassword}
            onChange={(event) => setForgotPasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
            placeholder="Mật khẩu mới"
            required
          />
          <input
            type="password"
            value={forgotPasswordForm.confirmPassword}
            onChange={(event) => setForgotPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
            placeholder="Xác nhận mật khẩu mới"
            required
          />
          <button className="primary-button" type="submit" disabled={forgotPasswordForm.otp.trim().length !== 6}>
            Đặt lại mật khẩu
          </button>
        </>
      )}
      <button className="secondary-button" type="button" onClick={() => setAuthMode('login')}>
        Quay lại đăng nhập
      </button>
    </form>
  )
}

export default AuthForms
