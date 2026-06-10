import { Link } from 'react-router-dom'
import { LogOut, PackageCheck } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import AuthForms from '../components/account/AuthForms'
import PhoneVerificationCard from '../components/account/PhoneVerificationCard'
import ChangePasswordCard from '../components/account/ChangePasswordCard'
import AddressBook from '../components/account/AddressBook'

function AccountPage() {
  const { authenticated, authEmail, authMode, logout } = useAuth()

  const heading = authenticated
    ? 'Tài khoản'
    : authMode === 'login'
      ? 'Đăng nhập'
      : authMode === 'register'
        ? 'Đăng ký'
        : 'Quên mật khẩu'

  return (
    <section className="two-column">
      <div className="panel">
        <div className="panel-heading">
          <h2>{heading}</h2>
          {authenticated && <span>{authEmail}</span>}
        </div>
        {!authenticated ? (
          <AuthForms />
        ) : (
          <div className="form-grid">
            <PhoneVerificationCard />
            <ChangePasswordCard />
            <Link className="secondary-button" to="/orders">
              <PackageCheck size={18} />
              Đơn hàng của tôi
            </Link>
            <button className="secondary-button" type="button" onClick={logout}>
              <LogOut size={18} />
              Đăng xuất
            </button>
          </div>
        )}
      </div>

      <AddressBook />
    </section>
  )
}

export default AccountPage
