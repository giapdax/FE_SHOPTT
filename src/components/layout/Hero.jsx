import { Link } from 'react-router-dom'
import { ArrowRight, Star } from 'lucide-react'
import { useCatalog } from '../../hooks/useCatalog'

function Hero() {
  const { products, status } = useCatalog()
  return (
    <section className="hero-section">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-copy">
        <span className="eyebrow hero-rise">Bộ sưu tập mới · 2026</span>
        <h1 className="hero-rise" style={{ animationDelay: '80ms' }}>
          Trang sức tinh tế cho khoảnh khắc của bạn
        </h1>
        <p className="hero-rise" style={{ animationDelay: '160ms' }}>
          Chế tác thủ công từ vàng, kim cương và đá quý tuyển chọn — tôn vinh vẻ đẹp riêng
          của bạn trong từng chi tiết.
        </p>
        <div className="hero-actions hero-rise" style={{ animationDelay: '240ms' }}>
          <Link className="accent-button" to="/cart">
            Khám phá bộ sưu tập
            <ArrowRight size={18} />
          </Link>
          <Link className="ghost-button" to="/wishlist">
            Danh sách yêu thích
          </Link>
        </div>
        <div className="hero-proof hero-rise" style={{ animationDelay: '320ms' }}>
          <span className="hero-stars" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} size={15} fill="currentColor" strokeWidth={0} />
            ))}
          </span>
          <span>
            <strong>4.9/5</strong> · hơn 12.000 khách hàng hài lòng
          </span>
        </div>
      </div>
      <div className="hero-media hero-zoom">
        <span className="hero-sparkle s1" aria-hidden="true" />
        <span className="hero-sparkle s2" aria-hidden="true" />
        <span className="hero-sparkle s3" aria-hidden="true" />
        <img
          src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80"
          alt="Trang sức"
        />
        <div className="hero-stats">
          <span>{products.length}</span>
          <small>{status === 'demo' ? 'mẫu demo' : 'mẫu đang bán'}</small>
        </div>
      </div>
    </section>
  )
}

export default Hero
