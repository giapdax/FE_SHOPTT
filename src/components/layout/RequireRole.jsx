import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

// Gate a set of routes behind one of the given roles. While the auth session is
// still being restored we render nothing to avoid bouncing a legitimate user on
// first paint; once ready, an unauthorized user is redirected to the shop.
function RequireRole({ roles }) {
  const { authReady, authUser } = useAuth()
  if (!authReady) return null
  const allowed = authUser?.roles?.some((role) => roles.includes(role)) ?? false
  if (!allowed) return <Navigate to="/" replace />
  return <Outlet />
}

export default RequireRole
