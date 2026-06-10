import { NavLink, Link, useNavigate } from 'react-router-dom'
import { Gem, Heart, ShoppingBag } from 'lucide-react'
import { useCart } from '../../hooks/useCart'
import { useWishlist } from '../../hooks/useWishlist'
import { useCatalog } from '../../hooks/useCatalog'
import AccountMenu from './AccountMenu'
import NavDropdown from './NavDropdown'

const navClass = ({ isActive }) => (isActive ? 'active' : '')

const policyLinks = [
  { label: 'Bảo hành trọn đời', to: '/policy#bao-hanh' },
  { label: 'Đổi trả & thu đổi', to: '/policy#doi-tra' },
  { label: 'Giao hàng & trả góp', to: '/policy#giao-hang' },
  { label: 'Bảo mật thông tin', to: '/policy#bao-mat' },
]

function Topbar() {
  const navigate = useNavigate()
  const { cartCount } = useCart()
  const { wishlist } = useWishlist()
  const { categories, brands, setCategory, setBrand } = useCatalog()

  // Lọc theo danh mục/thương hiệu rồi đưa về trang shop, cuộn tới lưới sản phẩm.
  function applyFilter(type, value) {
    if (type === 'category') {
      setCategory(value)
      setBrand('all')
    } else {
      setBrand(value)
      setCategory('all')
    }
    navigate('/')
    requestAnimationFrame(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <header className="topbar">
      <Link className="brand-mark" to="/" title="Maison">
        <span className="brand-badge">
          <Gem size={19} />
        </span>
        Maison
      </Link>
      <nav className="main-nav" aria-label="Điều hướng chính">
        <NavLink className={navClass} to="/" end>
          Trang chủ
        </NavLink>

        {categories.length > 0 && (
          <NavDropdown label="Danh mục">
            <button type="button" className="nav-dropdown-item" onClick={() => applyFilter('category', 'all')}>
              Tất cả danh mục
            </button>
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                className="nav-dropdown-item"
                onClick={() => applyFilter('category', item.id)}
              >
                {item.name}
              </button>
            ))}
          </NavDropdown>
        )}

        {brands.length > 0 && (
          <NavDropdown label="Thương hiệu">
            <button type="button" className="nav-dropdown-item" onClick={() => applyFilter('brand', 'all')}>
              Tất cả thương hiệu
            </button>
            {brands.map((item) => (
              <button
                key={item.id}
                type="button"
                className="nav-dropdown-item"
                onClick={() => applyFilter('brand', item.id)}
              >
                {item.name}
              </button>
            ))}
          </NavDropdown>
        )}

        <NavDropdown label="Chính sách">
          {policyLinks.map((link) => (
            <Link key={link.to} className="nav-dropdown-item" to={link.to}>
              {link.label}
            </Link>
          ))}
        </NavDropdown>

        <NavLink className={navClass} to="/about">
          Giới thiệu
        </NavLink>
      </nav>
      <div className="header-actions">
        <Link className="icon-action" to="/wishlist" title="Yêu thích">
          <Heart size={18} />
          {wishlist.length > 0 && <span className="action-badge">{wishlist.length}</span>}
        </Link>
        <AccountMenu />
        <Link className="icon-action cart-button" to="/cart" title="Giỏ hàng">
          <ShoppingBag size={18} />
          <span>{cartCount}</span>
        </Link>
      </div>
    </header>
  )
}

export default Topbar
