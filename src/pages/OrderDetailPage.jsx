import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { orderApi } from '../api/orderApi'
import { getErrorMessage } from '../utils/apiError'
import { methodLabel, orderStatusLabel, statusTone } from '../utils/orders'
import { formatMoney } from '../utils/money'
import { useAuth } from '../hooks/useAuth'
import { useOrders } from '../hooks/useOrders'

function OrderDetailPage() {
  const { id } = useParams()
  const { authenticated } = useAuth()
  const { orders } = useOrders()
  const cachedOrder = useMemo(() => orders.find((item) => item.id === id), [orders, id])

  const [fetchedOrder, setFetchedOrder] = useState(null)
  const [error, setError] = useState('')
  const order = cachedOrder ?? fetchedOrder

  useEffect(() => {
    if (cachedOrder || !authenticated) return

    let ignore = false
    async function loadOrder() {
      try {
        const data = await orderApi.getOrder(id)
        if (!ignore) setFetchedOrder(data)
      } catch (loadError) {
        if (!ignore) setError(getErrorMessage(loadError))
      }
    }
    loadOrder()
    return () => {
      ignore = true
    }
  }, [authenticated, cachedOrder, id])

  if (!authenticated) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <h2>Chi tiết đơn hàng</h2>
        </div>
        <p className="empty-state">Đăng nhập để xem chi tiết đơn hàng.</p>
        <Link className="secondary-button" to="/account">Đăng nhập</Link>
      </section>
    )
  }

  if (!order) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <h2>Chi tiết đơn hàng</h2>
          <Link className="secondary-button" to="/orders">Quay lại danh sách đơn</Link>
        </div>
        <p className={error ? 'danger-text' : 'empty-state'}>{error || 'Đang tải đơn hàng...'}</p>
      </section>
    )
  }

  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>Đơn hàng {order.id}</h2>
        <span className={`status-pill ${statusTone(order.status)}`}>{orderStatusLabel(order.status)}</span>
      </div>
      <div className="summary-list">
        <span>Phương thức giao</span>
        <strong>{order.deliveryMethod ? methodLabel(order.deliveryMethod) : 'Không có'}</strong>
        <span>Người nhận</span>
        <strong>{order.receiverName ?? 'Không có'} · {order.receiverPhone ?? 'Không có'}</strong>
        <span>Địa chỉ</span>
        <strong>{order.shippingAddress ?? 'Nhận tại cửa hàng'}</strong>
        <span>Tạm tính</span>
        <strong>{formatMoney(order.subtotal)}</strong>
        <span>Phí giao hàng</span>
        <strong>{formatMoney(order.shippingFee)}</strong>
        <span>Mã giảm giá</span>
        <strong>{order.voucherCode ? `${order.voucherCode} (-${formatMoney(order.discountAmount)})` : '—'}</strong>
        <span>Tổng cộng</span>
        <strong>{formatMoney(order.totalAmount)}</strong>
      </div>
      <div className="table-list">
        {(order.items ?? []).map((item, index) => (
          <article className="line-item" key={item.id ?? index}>
            <div>
              <h3>{item.productName ?? item.sku ?? 'Sản phẩm'}</h3>
              <p>
                SKU {item.sku ?? 'Không có'} · Kích cỡ {item.variantSize ?? 'Không có'} · x{item.quantity ?? 1}
              </p>
            </div>
            <strong>{formatMoney(item.unitPrice)}</strong>
            <strong>{formatMoney(item.lineTotal ?? (item.unitPrice ?? 0) * (item.quantity ?? 1))}</strong>
          </article>
        ))}
      </div>
      <Link className="secondary-button" to="/orders">Quay lại danh sách đơn</Link>
    </section>
  )
}

export default OrderDetailPage
