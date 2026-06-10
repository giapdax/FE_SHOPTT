import { Boxes, Gem, LayoutDashboard, ShoppingBag, Ticket, Truck, UsersRound } from 'lucide-react'

const items = [
  { key: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { key: 'orders', label: 'Đơn hàng', icon: ShoppingBag },
  { key: 'catalog', label: 'Sản phẩm', icon: Gem },
  { key: 'inventory', label: 'Kho hàng', icon: Boxes },
  { key: 'vouchers', label: 'Voucher', icon: Ticket },
  { key: 'users', label: 'Người dùng', icon: UsersRound, adminOnly: true },
  { key: 'carriers', label: 'Giao vận', icon: Truck, adminOnly: true },
]

function AdminSidebar({ activeSection, setActiveSection, canManage }) {
  return (
    <aside className="admin-sidebar">
      <span className="admin-sidebar-label">Quản trị</span>
      <nav>
        {items
          .filter((item) => !item.adminOnly || canManage)
          .map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`admin-nav-item ${activeSection === key ? 'active' : ''}`}
              aria-current={activeSection === key ? 'page' : undefined}
              onClick={() => setActiveSection(key)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
      </nav>
    </aside>
  )
}

export default AdminSidebar
