import { useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag } from 'lucide-react'
import { useWishlist } from '../../hooks/useWishlist'
import { minVariant } from '../../utils/catalog'
import { formatMoney } from '../../utils/money'

function ProductCard({ product }) {
  const navigate = useNavigate()
  const { toggleWishlist, wishlistProductIds } = useWishlist()

  const minPriceVariant = minVariant(product)
  const goToDetail = () => navigate(`/products/${product.id}`)

  return (
    <article className="product-card">
      <button className="product-preview" type="button" onClick={goToDetail} title={product.name}>
        <img src={minPriceVariant?.imageUrl || product.thumbnailUrl} alt={product.name} />
      </button>
      <div className="product-content">
        <p className="product-meta">
          {product.category?.name ?? 'Trang sức'} · {product.goldAge ?? product.material ?? 'Vàng'}
        </p>
        <h2 className="product-title" onClick={goToDetail}>{product.name}</h2>
        <div className="product-row">
          <strong>{minPriceVariant ? `Từ ${formatMoney(minPriceVariant.price)}` : 'Liên hệ'}</strong>
          <button type="button" onClick={() => toggleWishlist(product.id)} title="Yêu thích">
            <Heart size={17} fill={wishlistProductIds.has(product.id) ? 'currentColor' : 'none'} />
          </button>
          <button type="button" onClick={goToDetail} title="Xem chi tiết">
            <ShoppingBag size={17} />
          </button>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
