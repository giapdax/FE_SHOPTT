import { Link } from 'react-router-dom'
import { Award, Gem, HandHeart, MapPin, Phone, Mail, ShieldCheck, Sparkles } from 'lucide-react'

const values = [
  {
    icon: Gem,
    title: 'Chế tác thủ công',
    text: 'Mỗi sản phẩm được hoàn thiện bởi nghệ nhân lành nghề, tỉ mỉ trong từng chi tiết.',
  },
  {
    icon: ShieldCheck,
    title: 'Chất lượng đảm bảo',
    text: 'Vàng, kim cương và đá quý tuyển chọn, kiểm định minh bạch và rõ nguồn gốc.',
  },
  {
    icon: HandHeart,
    title: 'Tận tâm phục vụ',
    text: 'Đồng hành cùng bạn từ lúc chọn mẫu đến bảo hành trọn đời sau khi mua.',
  },
  {
    icon: Award,
    title: 'Uy tín lâu dài',
    text: 'Được hàng nghìn khách hàng tin tưởng nhờ giá trị thật và dịch vụ chuẩn mực.',
  },
]

const stats = [
  { value: '12.000+', label: 'Khách hàng hài lòng' },
  { value: '4.9/5', label: 'Đánh giá trung bình' },
  { value: '100%', label: 'Sản phẩm kiểm định' },
]

function AboutPage() {
  return (
    <div className="static-page">
      <section className="static-hero">
        <span className="eyebrow"><Sparkles size={15} /> Về chúng tôi</span>
        <h1>Maison — Vẻ đẹp tinh tế trong từng khoảnh khắc</h1>
        <p>
          Maison là thương hiệu trang sức hướng đến sự sang trọng, tối giản và bền vững. Chúng tôi
          tin rằng mỗi món trang sức không chỉ là phụ kiện, mà còn là câu chuyện và dấu ấn riêng của
          người sở hữu.
        </p>
      </section>

      <section className="static-stats">
        {stats.map((item) => (
          <div className="static-stat" key={item.label}>
            <strong>{item.value}</strong>
            <span>{item.label}</span>
          </div>
        ))}
      </section>

      <section className="static-values">
        {values.map(({ icon: Icon, title, text }) => (
          <article className="static-value-card" key={title}>
            <span className="static-value-icon"><Icon size={20} /></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <section className="panel static-contact">
        <div className="panel-heading">
          <h2>Liên hệ với Maison</h2>
          <span>Chúng tôi luôn sẵn sàng hỗ trợ</span>
        </div>
        <div className="static-contact-grid">
          <div className="static-contact-item">
            <Phone size={18} />
            <div>
              <strong>Hotline</strong>
              <p>1800 0000 (miễn phí)</p>
            </div>
          </div>
          <div className="static-contact-item">
            <Mail size={18} />
            <div>
              <strong>Email</strong>
              <p>chamsoc@maison.vn</p>
            </div>
          </div>
          <div className="static-contact-item">
            <MapPin size={18} />
            <div>
              <strong>Showroom</strong>
              <p>123 Lê Lợi, Quận 1, TP. Hồ Chí Minh</p>
            </div>
          </div>
        </div>
        <div className="inline-actions">
          <Link className="primary-button static-cta" to="/">Khám phá bộ sưu tập</Link>
          <Link className="secondary-button" to="/policy">Xem chính sách</Link>
        </div>
      </section>
    </div>
  )
}

export default AboutPage
