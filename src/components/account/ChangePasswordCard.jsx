import { useAuth } from '../../hooks/useAuth'

function ChangePasswordCard() {
  const { changePasswordForm, setChangePasswordForm, changePassword } = useAuth()

  return (
    <form className="phone-verification-card" onSubmit={changePassword}>
      <div className="panel-heading">
        <h3>Đổi mật khẩu</h3>
        <span className="status-pill is-muted">Mật khẩu hiện tại</span>
      </div>
      <input
        type="password"
        value={changePasswordForm.currentPassword}
        onChange={(event) => setChangePasswordForm((current) => ({ ...current, currentPassword: event.target.value }))}
        placeholder="Mật khẩu hiện tại"
        required
      />
      <input
        type="password"
        value={changePasswordForm.newPassword}
        onChange={(event) => setChangePasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
        placeholder="Mật khẩu mới"
        required
      />
      <input
        type="password"
        value={changePasswordForm.confirmPassword}
        onChange={(event) => setChangePasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
        placeholder="Xác nhận mật khẩu mới"
        required
      />
      <button className="secondary-button" type="submit" disabled={!changePasswordForm.currentPassword}>
        Đổi mật khẩu
      </button>
    </form>
  )
}

export default ChangePasswordCard
