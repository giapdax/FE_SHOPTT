import { useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useCatalog } from '../hooks/useCatalog'
import { itemImage as itemImageOf, localItemTotal } from '../utils/catalog'
import { formatMoney } from '../utils/money'

function CartPage() {
  const navigate = useNavigate()
  const { authenticated } = useAuth()
  const { activeCart, activeSubtotal, changeCartQuantity, clearCart, removeCartItem } = useCart()
  const { products } = useCatalog()
  const itemImage = (variantId) => itemImageOf(products, variantId)

  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>{authenticated ? 'Giỏ hàng trên hệ thống' : 'Giỏ hàng cục bộ'}</h2>
        <button className="secondary-button" type="button" onClick={clearCart} disabled={activeCart.length === 0}>
          <Trash2 size={16} />
          Xoá hết
        </button>
      </div>
      <div className="table-list">
        {activeCart.length === 0 && <p className="empty-state">Giỏ hàng đang trống.</p>}
        {activeCart.map((item) => (
          <article className="line-item" key={item.id}>
            <img src={itemImage(item.productVariantId)} alt={item.productName} />
            <div>
              <h3>{item.productName}</h3>
              <p>
                SKU {item.sku ?? 'N/A'} · Kích cỡ {item.variantSize ?? 'N/A'} · Cửa hàng {item.storeCode ?? item.storeId ?? 'N/A'}
              </p>
              {!item.availableForCheckout && <span className="danger-text">Không đủ tồn kho để checkout</span>}
            </div>
            <strong>{formatMoney(item.unitPrice)}</strong>
            <div className="quantity-actions">
              <button type="button" onClick={() => changeCartQuantity(item, item.quantity - 1)}>
                {item.quantity === 1 ? <Trash2 size={15} /> : <Minus size={15} />}
              </button>
              <span>{item.quantity}</span>
              <button type="button" onClick={() => changeCartQuantity(item, item.quantity + 1)}>
                <Plus size={15} />
              </button>
            </div>
            <strong>{formatMoney(item.lineTotal ?? localItemTotal(item))}</strong>
            <button type="button" className="icon-button" onClick={() => removeCartItem(item)} title="Xoá">
              <Trash2 size={16} />
            </button>
          </article>
        ))}
      </div>
      <div className="cart-total">
        <span>Tạm tính</span>
        <strong>{formatMoney(activeSubtotal)}</strong>
      </div>
      <button className="primary-button" type="button" onClick={() => navigate('/checkout')} disabled={activeCart.length === 0}>
        Thanh toán
      </button>
    </section>
  )
}

export default CartPage
