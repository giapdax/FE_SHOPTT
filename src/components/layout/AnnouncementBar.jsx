import { Sparkles } from 'lucide-react'

const messages = [
  'Miễn phí giao hàng toàn quốc cho đơn từ 2 triệu',
  'Trả góp 0% — Bảo hành trọn đời sản phẩm',
  'Đổi trả trong 7 ngày · Thu đổi vàng minh bạch',
]

function AnnouncementBar() {
  return (
    <div className="announcement-bar">
      <div className="announcement-track">
        {messages.map((text) => (
          <span className="announcement-item" key={text}>
            <Sparkles size={13} />
            {text}
          </span>
        ))}
      </div>
    </div>
  )
}

export default AnnouncementBar
