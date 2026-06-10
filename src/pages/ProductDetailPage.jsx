import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown, Heart, ShoppingBag, Store } from 'lucide-react'
import { catalogApi } from '../api/catalogApi'
import { getErrorMessage } from '../utils/apiError'
import { minVariant } from '../utils/catalog'
import { formatMoney } from '../utils/money'
import { useCatalog } from '../hooks/useCatalog'
import { useCart } from '../hooks/useCart'
import { useWishlist } from '../hooks/useWishlist'

function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    products,
    selectedVariantByProduct,
    setSelectedVariantByProduct,
    selectedStoreByVariant,
    setSelectedStoreByVariant,
    inventoryByVariant,
    loadInventory,
  } = useCatalog()
  const { addToCart } = useCart()
  const { toggleWishlist, wishlistProductIds } = useWishlist()

  const cachedProduct = useMemo(() => products.find((item) => item.id === id), [products, id])
  const [fetchedProduct, setFetchedProduct] = useState(null)
  const [error, setError] = useState('')
  const product = cachedProduct ?? fetchedProduct

  // Khi mở trực tiếp / refresh mà catalog chưa có sản phẩm này thì gọi API lấy chi tiết.
  useEffect(() => {
    if (cachedProduct) return
    let ignore = false
    async function loadProduct() {
      try {
        const data = await catalogApi.getProduct(id)
        if (!ignore) setFetchedProduct(data)
      } catch (loadError) {
        if (!ignore) setError(getErrorMessage(loadError))
      }
    }
    loadProduct()
    return () => {
      ignore = true
    }
  }, [cachedProduct, id])

  const activeVariants = useMemo(
    () => product?.variants?.filter((item) => item.active !== false) ?? [],
    [product],
  )
  const selectedVariantId = selectedVariantByProduct[id] ?? ''
  const variant = activeVariants.find((item) => item.id === selectedVariantId)
  const minPriceVariant = product ? minVariant(product) : null
  const inventory = variant ? inventoryByVariant[variant.id] ?? [] : []

  // Tải tồn kho khi đã chọn phiên bản.
  useEffect(() => {
    if (product && variant && !inventoryByVariant[variant.id]) {
      loadInventory(product, variant.id)
    }
  }, [product, variant, inventoryByVariant, loadInventory])

  if (error) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <h2>Chi tiết sản phẩm</h2>
          <Link className="secondary-button" to="/">Về cửa hàng</Link>
        </div>
        <p className="danger-text">{error}</p>
      </section>
    )
  }

  if (!product) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <h2>Chi tiết sản phẩm</h2>
        </div>
        <p className="empty-state">Đang tải sản phẩm...</p>
      </section>
    )
  }

  const inWishlist = wishlistProductIds.has(product.id)
  const heroImage = variant?.imageUrl || minPriceVariant?.imageUrl || product.thumbnailUrl
  const displayPrice = variant
    ? formatMoney(variant.price)
    : minPriceVariant
      ? `Từ ${formatMoney(minPriceVariant.price)}`
      : 'Liên hệ'

  return (
    <div className="pdp">
      <button className="pdp-back" type="button" onClick={() => navigate(-1)}>
        <ArrowLeft size={16} />
        Quay lại
      </button>

      <div className="pdp-grid">
        <div className="pdp-media">
          <img src={heroImage} alt={product.name} />
        </div>

        <div className="pdp-info">
          <p className="product-meta">
            {product.brand?.name ?? 'Thương hiệu'} · {product.category?.name ?? 'Bộ sưu tập'}
          </p>
          <h1>{product.name}</h1>
          <strong className="pdp-price">{displayPrice}</strong>

          <label className="mini-select pdp-select">
            <ChevronDown size={15} />
            <select
              value={selectedVariantId}
              onChange={(event) =>
                setSelectedVariantByProduct((current) => ({ ...current, [id]: event.target.value }))
              }
            >
              <option value="">Chọn kích cỡ / phiên bản</option>
              {activeVariants.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.size || item.sku} · {formatMoney(item.price)}
                </option>
              ))}
            </select>
          </label>

          {variant && inventory.length > 0 && (
            <label className="mini-select pdp-select">
              <Store size={15} />
              <select
                value={selectedStoreByVariant[variant.id] ?? ''}
                onChange={(event) =>
                  setSelectedStoreByVariant((current) => ({ ...current, [variant.id]: event.target.value }))
                }
              >
                <option value="">Chọn cửa hàng</option>
                {inventory.map((item) => (
                  <option key={item.id} value={item.storeId}>
                    {item.storeCode} · tồn {item.quantityAvailable}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="pdp-actions">
            <button className="primary-button" type="button" onClick={() => addToCart(product)} disabled={!variant}>
              <ShoppingBag size={18} />
              Thêm vào giỏ
            </button>
            <button
              className={`secondary-button ${inWishlist ? 'is-wished' : ''}`}
              type="button"
              onClick={() => toggleWishlist(product.id)}
            >
              <Heart size={18} fill={inWishlist ? 'currentColor' : 'none'} />
              {inWishlist ? 'Đã thích' : 'Yêu thích'}
            </button>
          </div>

          {!variant && <p className="inventory-stock-note">Chọn phiên bản để xem tồn kho và thêm vào giỏ.</p>}

          <p className="pdp-description">{product.description || 'Chưa có mô tả chi tiết cho sản phẩm này.'}</p>

          <dl className="spec-list">
            <div>
              <dt>Chất liệu</dt>
              <dd>{product.material ?? 'Đang cập nhật'}</dd>
            </div>
            <div>
              <dt>Tuổi vàng</dt>
              <dd>{product.goldAge ?? 'Đang cập nhật'}</dd>
            </div>
            <div>
              <dt>Đá quý</dt>
              <dd>{product.stoneType ?? 'Đang cập nhật'}</dd>
            </div>
            <div>
              <dt>Kích cỡ</dt>
              <dd>{variant?.size ?? 'Đang cập nhật'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

export default ProductDetailPage
