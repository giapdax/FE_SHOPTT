import { Navigate, Outlet, useLocation } from 'react-router-dom'
import AnnouncementBar from './AnnouncementBar'
import Topbar from './Topbar'
import Toast from './Toast'
import SiteFooter from './SiteFooter'

function AppLayout() {
  const location = useLocation()

  // The backend VNPAY callback redirects the browser to the site root with a
  // ?paymentStatus=... query. Forward that landing to the dedicated result page.
  const params = new URLSearchParams(location.search)
  if (location.pathname === '/' && params.has('paymentStatus')) {
    return <Navigate to={{ pathname: '/payment/result', search: location.search }} replace />
  }

  return (
    <div className="app-shell">
      <AnnouncementBar />
      <Topbar />
      <main>
        <Toast />
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}

export default AppLayout
