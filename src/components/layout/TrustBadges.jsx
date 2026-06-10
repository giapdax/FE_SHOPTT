import { CreditCard, RefreshCcw, ShieldCheck, Truck } from 'lucide-react'

const badges = [
  { icon: Truck, title: 'Miễn phí giao hàng', detail: 'Đơn từ 2 triệu, toàn quốc' },
  { icon: ShieldCheck, title: 'Bảo hành trọn đời', detail: 'Vệ sinh & đánh bóng miễn phí' },
  { icon: RefreshCcw, title: 'Đổi trả 7 ngày', detail: 'Thu đổi vàng minh bạch' },
  { icon: CreditCard, title: 'Trả góp 0%', detail: 'Qua thẻ tín dụng' },
]

function TrustBadges() {
  return (
    <section className="trust-row" aria-label="Cam kết dịch vụ">
      {badges.map(({ icon: Icon, title, detail }) => (
        <article className="trust-badge" key={title}>
          <span className="trust-icon">
            <Icon size={20} />
          </span>
          <div>
            <strong>{title}</strong>
            <p>{detail}</p>
          </div>
        </article>
      ))}
    </section>
  )
}

export default TrustBadges
