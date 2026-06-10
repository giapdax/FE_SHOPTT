import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, LayoutDashboard, LogIn, LogOut, PackageCheck, Truck, UserRound } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

function AccountMenu() {
  const { authenticated, authEmail, canAccessAdmin, isCarrier, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    function onPointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        className="account-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        title={authenticated ? authEmail : 'Tài khoản'}
        onClick={() => setOpen((value) => !value)}
      >
        <UserRound size={18} />
      </button>

      {open && (
        <div className="account-panel" role="menu">
          {authenticated ? (
            <>
              <div className="account-head">
                <span className="account-hello">Xin chào</span>
                <strong>{authEmail}</strong>
              </div>
              <Link role="menuitem" to="/account" onClick={close}>
                <UserRound size={16} /> Tài khoản
              </Link>
              <Link role="menuitem" to="/orders" onClick={close}>
                <PackageCheck size={16} /> Đơn hàng của tôi
              </Link>
              <Link role="menuitem" to="/wishlist" onClick={close}>
                <Heart size={16} /> Yêu thích
              </Link>
              {canAccessAdmin && (
                <Link role="menuitem" to="/admin" onClick={close}>
                  <LayoutDashboard size={16} /> Trang quản trị
                </Link>
              )}
              {isCarrier && (
                <Link role="menuitem" to="/carrier" onClick={close}>
                  <Truck size={16} /> Giao vận
                </Link>
              )}
              <div className="account-divider" />
              <button
                type="button"
                role="menuitem"
                className="account-logout"
                onClick={() => {
                  close()
                  logout()
                }}
              >
                <LogOut size={16} /> Đăng xuất
              </button>
            </>
          ) : (
            <>
              <div className="account-head">
                <strong>Chào mừng bạn</strong>
                <span className="account-hello">Đăng nhập để mua sắm & theo dõi đơn</span>
              </div>
              <Link role="menuitem" className="account-cta" to="/account" onClick={close}>
                <LogIn size={16} /> Đăng nhập / Đăng ký
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default AccountMenu
