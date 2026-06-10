import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useOrders } from '../hooks/useOrders'
import { orderStatuses } from '../constants/orders'
import { matchesOrderFilters, methodLabel, orderStatusLabel, paginateItems, statusTone, uniqueOrderValues } from '../utils/orders'
import { formatMoney } from '../utils/money'
import PaginationControls from '../components/common/PaginationControls'

function OrdersPage() {
  const { authenticated } = useAuth()
  const { orders, cancelOrder, loadOrders } = useOrders()

  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('')
  const [orderDeliveryFilter, setOrderDeliveryFilter] = useState('')
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('')
  const [orderDateFrom, setOrderDateFrom] = useState('')
  const [orderDateTo, setOrderDateTo] = useState('')
  const [orderPage, setOrderPage] = useState(1)
  const filteredOrders = useMemo(
    () =>
      orders.filter((order) =>
        matchesOrderFilters(order, {
          dateFrom: orderDateFrom,
          dateTo: orderDateTo,
          deliveryMethod: orderDeliveryFilter,
          paymentMethod: orderPaymentFilter,
          search: orderSearch,
          status: orderStatusFilter,
        }),
      ),
    [orderDateFrom, orderDateTo, orderDeliveryFilter, orderPaymentFilter, orderSearch, orderStatusFilter, orders],
  )
  const pagedOrders = useMemo(() => paginateItems(filteredOrders, orderPage), [filteredOrders, orderPage])
  const deliveryMethods = useMemo(() => uniqueOrderValues(orders, 'deliveryMethod'), [orders])
  const paymentMethods = useMemo(() => uniqueOrderValues(orders, 'paymentMethod'), [orders])

  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>Đơn hàng của tôi</h2>
        <div className="inline-actions">
          <input
            className="admin-search-input"
            value={orderSearch}
            onChange={(event) => {
              setOrderSearch(event.target.value)
              setOrderPage(1)
            }}
            placeholder="Tìm đơn theo mã, người nhận, SĐT"
          />
          <select
            value={orderStatusFilter}
            onChange={(event) => {
              setOrderStatusFilter(event.target.value)
              setOrderPage(1)
            }}
          >
            <option value="">Tất cả trạng thái</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>{orderStatusLabel(status)}</option>
            ))}
          </select>
          <button className="secondary-button" type="button" onClick={loadOrders} disabled={!authenticated}>
            <RefreshCw size={16} />
            Tải lại
          </button>
        </div>
      </div>
      {!authenticated && <p className="empty-state">Đăng nhập để xem đơn hàng.</p>}
      <div className="order-filter-grid">
        <select value={orderDeliveryFilter} onChange={(event) => {
          setOrderDeliveryFilter(event.target.value)
          setOrderPage(1)
        }}>
          <option value="">Tất cả phương thức giao</option>
          {deliveryMethods.map((method) => (
            <option key={method} value={method}>{methodLabel(method)}</option>
          ))}
        </select>
        <select value={orderPaymentFilter} onChange={(event) => {
          setOrderPaymentFilter(event.target.value)
          setOrderPage(1)
        }}>
          <option value="">Tất cả phương thức thanh toán</option>
          {paymentMethods.map((method) => (
            <option key={method} value={method}>{methodLabel(method)}</option>
          ))}
        </select>
        <input type="date" value={orderDateFrom} onChange={(event) => {
          setOrderDateFrom(event.target.value)
          setOrderPage(1)
        }} aria-label="Từ ngày" />
        <input type="date" value={orderDateTo} onChange={(event) => {
          setOrderDateTo(event.target.value)
          setOrderPage(1)
        }} aria-label="Đến ngày" />
      </div>
      <div className="table-list">
        {filteredOrders.length === 0 && authenticated && <p className="empty-state">Không có đơn hàng phù hợp.</p>}
        {pagedOrders.pageItems.map((order) => (
          <article className="order-card" key={order.id}>
            <div>
              <h3>
                <Link to={`/orders/${order.id}`}>{order.id}</Link>
              </h3>
              <p>
                {methodLabel(order.deliveryMethod)} · {new Date(order.createdAt).toLocaleString('vi-VN')}
              </p>
            </div>
            <span className={`status-pill ${statusTone(order.status)}`}>{orderStatusLabel(order.status)}</span>
            <strong>{formatMoney(order.totalAmount)}</strong>
            <button
              className="secondary-button"
              type="button"
              onClick={() => cancelOrder(order.id)}
              disabled={!['PENDING_PAYMENT', 'PAID', 'PROCESSING'].includes(order.status)}
            >
              Huỷ đơn
            </button>
          </article>
        ))}
      </div>
      <PaginationControls
        currentPage={pagedOrders.currentPage}
        label={`${filteredOrders.length} đơn hàng`}
        setPage={setOrderPage}
        totalPages={pagedOrders.totalPages}
      />
    </section>
  )
}

export default OrdersPage
