import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'

function PromoBanner() {
  return (
    <section className="promo-banner" aria-label="Ưu đãi nổi bật">
      <img
        className="promo-bg"
        src="https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1400&q=80"
        alt=""
        aria-hidden="true"
      />
      <div className="promo-overlay" />
      <div className="promo-content">
        <span className="eyebrow promo-eyebrow">
          <Sparkles size={14} />
          Ưu đãi mùa cưới 2026
        </span>
        <h2>Bộ sưu tập Cưới — rạng rỡ khoảnh khắc trăm năm</h2>
        <p>
          Ưu đãi đến 15% cho nhẫn cưới và quà tặng đôi, kèm dịch vụ khắc tên miễn phí
          và bảo hành trọn đời cho mỗi thiết kế.
        </p>
        <div className="promo-actions">
          <Link className="accent-button" to="/cart">
            Khám phá ngay
            <ArrowRight size={18} />
          </Link>
          <Link className="promo-ghost" to="/wishlist">
            Lưu vào yêu thích
          </Link>
        </div>
      </div>
    </section>
  )
}

export default PromoBanner
