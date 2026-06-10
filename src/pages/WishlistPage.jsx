import { Heart, ShoppingBag } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useWishlist } from '../hooks/useWishlist'
import { minVariant } from '../utils/catalog'
import { formatMoney } from '../utils/money'

function WishlistPage() {
  const { authenticated } = useAuth()
  const { wishlist, toggleWishlist } = useWishlist()
  const { addToCart } = useCart()

  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>Yêu thích</h2>
        <span>{wishlist.length} sản phẩm</span>
      </div>
      {!authenticated && <p className="empty-state">Đăng nhập để dùng danh sách yêu thích.</p>}
      <div className="catalog-grid compact-grid">
        {wishlist.map((item) => {
          const product = item.product
          const variant = minVariant(product)
          return (
            <article className="product-card" key={item.id}>
              <div className="product-preview">
                <img src={variant?.imageUrl || product?.thumbnailUrl} alt={product?.name} />
              </div>
              <div className="product-content">
                <p className="product-meta">{product?.category?.name ?? 'Trang sức'}</p>
                <h2>{product?.name}</h2>
                <div className="product-row">
                  <strong>{variant ? formatMoney(variant.price) : 'Liên hệ'}</strong>
                  <button type="button" onClick={() => toggleWishlist(product.id)} title="Bỏ khỏi yêu thích">
                    <Heart size={17} fill="currentColor" />
                  </button>
                  <button type="button" onClick={() => addToCart(product)} title="Thêm vào giỏ">
                    <ShoppingBag size={17} />
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default WishlistPage
