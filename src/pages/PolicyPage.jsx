import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { CreditCard, RefreshCcw, ShieldCheck, Truck } from 'lucide-react'

const policies = [
  {
    id: 'bao-hanh',
    icon: ShieldCheck,
    title: 'Bảo hành trọn đời',
    points: [
      'Làm sạch và đánh bóng miễn phí trọn đời cho mọi sản phẩm Maison.',
      'Kiểm tra ổ chấu, xi mạ và tân trang định kỳ tại showroom.',
      'Hỗ trợ đánh giá, kiểm định lại khi khách hàng có nhu cầu.',
    ],
  },
  {
    id: 'doi-tra',
    icon: RefreshCcw,
    title: 'Đổi trả & thu đổi',
    points: [
      'Đổi trả trong vòng 7 ngày nếu sản phẩm còn nguyên tem, hộp và phiếu kiểm định.',
      'Thu đổi vàng theo giá niêm yết tại thời điểm giao dịch.',
      'Miễn phí đổi size lần đầu cho nhẫn và lắc tay.',
    ],
  },
  {
    id: 'giao-hang',
    icon: Truck,
    title: 'Giao hàng & trả góp',
    points: [
      'Giao hàng toàn quốc, đóng gói an toàn và có bảo hiểm cho đơn giá trị cao.',
      'Miễn phí giao hàng nội thành cho đơn đạt giá trị tối thiểu.',
      'Hỗ trợ trả góp 0% qua thẻ tín dụng của các ngân hàng liên kết.',
    ],
  },
  {
    id: 'bao-mat',
    icon: CreditCard,
    title: 'Bảo mật thông tin',
    points: [
      'Thông tin cá nhân được mã hóa và chỉ dùng cho mục đích xử lý đơn hàng.',
      'Thanh toán qua cổng VNPAY đạt chuẩn bảo mật quốc tế.',
      'Không chia sẻ dữ liệu khách hàng cho bên thứ ba khi chưa được đồng ý.',
    ],
  },
]

function PolicyPage() {
  const location = useLocation()

  // Cuộn tới đúng mục chính sách khi truy cập bằng anchor (#bao-hanh, ...).
  useEffect(() => {
    if (!location.hash) return
    const target = document.getElementById(location.hash.slice(1))
    if (target) {
      requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    }
  }, [location.hash])

  return (
    <div className="static-page">
      <section className="static-hero">
        <span className="eyebrow"><ShieldCheck size={15} /> Chính sách khách hàng</span>
        <h1>Chính sách & cam kết của Maison</h1>
        <p>
          Sự an tâm của bạn là ưu tiên hàng đầu. Dưới đây là các chính sách bảo hành, đổi trả, giao
          hàng và bảo mật mà Maison cam kết thực hiện minh bạch.
        </p>
      </section>

      <div className="policy-list">
        {policies.map(({ id, icon: Icon, title, points }) => (
          <section className="panel policy-card" id={id} key={id}>
            <div className="policy-card-head">
              <span className="static-value-icon"><Icon size={20} /></span>
              <h2>{title}</h2>
            </div>
            <ul className="policy-points">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

export default PolicyPage
