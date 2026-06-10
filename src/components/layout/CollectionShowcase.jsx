import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

const collections = [
  {
    name: 'Nhẫn Cưới',
    desc: 'Vĩnh cửu & tinh khôi',
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80',
    to: '/',
  },
  {
    name: 'Dây Chuyền',
    desc: 'Điểm nhấn quyến rũ',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80',
    to: '/',
  },
  {
    name: 'Bông Tai',
    desc: 'Lấp lánh mọi khoảnh khắc',
    image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=80',
    to: '/',
  },
]

function CollectionShowcase() {
  return (
    <section className="collections" aria-label="Bộ sưu tập">
      <div className="section-head">
        <h2 className="section-title">Bộ sưu tập tuyển chọn</h2>
        <p>Mỗi thiết kế là một câu chuyện riêng</p>
      </div>
      <div className="collection-grid">
        {collections.map((item) => (
          <Link className="collection-card" to={item.to} key={item.name}>
            <img className="collection-img" src={item.image} alt={item.name} loading="lazy" />
            <div className="collection-overlay" />
            <div className="collection-body">
              <h3>{item.name}</h3>
              <p>{item.desc}</p>
              <span className="collection-link">
                Khám phá <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default CollectionShowcase
