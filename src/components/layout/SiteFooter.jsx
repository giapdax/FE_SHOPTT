import { Link } from 'react-router-dom'
import { Gem } from 'lucide-react'

const columns = [
  {
    title: 'Mua sắm',
    links: [
      { label: 'Tất cả sản phẩm', to: '/' },
      { label: 'Giỏ hàng', to: '/cart' },
      { label: 'Yêu thích', to: '/wishlist' },
      { label: 'Đơn hàng', to: '/orders' },
    ],
  },
  {
    title: 'Chính sách',
    links: [
      { label: 'Bảo hành trọn đời', to: '/policy#bao-hanh' },
      { label: 'Đổi trả & thu đổi', to: '/policy#doi-tra' },
      { label: 'Giao hàng & trả góp', to: '/policy#giao-hang' },
      { label: 'Bảo mật thông tin', to: '/policy#bao-mat' },
    ],
  },
  {
    title: 'Hỗ trợ',
    links: [
      { label: 'Giới thiệu Maison', to: '/about' },
      { label: 'Câu hỏi thường gặp', to: '/policy' },
      { label: 'Tài khoản của tôi', to: '/account' },
      { label: 'Liên hệ', to: '/about' },
    ],
  },
]

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="footer-logo">
            <Gem size={20} />
            Maison
          </span>
          <p>Trang sức tinh tế — chế tác thủ công, tôn vinh vẻ đẹp riêng của bạn mỗi ngày.</p>
          <p className="footer-contact">Hotline 1800 0000 · cham­soc@maison.vn</p>
        </div>
        {columns.map((column) => (
          <nav className="footer-col" key={column.title} aria-label={column.title}>
            <h4>{column.title}</h4>
            {column.links.map((link) => (
              <Link key={link.label} to={link.to}>
                {link.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="footer-base">
        <span>© {new Date().getFullYear()} Maison Jewelry. Demo thương mại điện tử.</span>
        <span>Thiết kế lấy cảm hứng phong cách trang sức Việt.</span>
      </div>
    </footer>
  )
}

export default SiteFooter
