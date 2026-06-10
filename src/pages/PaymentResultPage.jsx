import { useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useOrders } from '../hooks/useOrders'

// After VNPAY, the backend's vnpay-callback redirects the browser to the frontend
// with ?paymentStatus=success|failed&orderId=..&paymentError=.. (see PaymentController).
// We read those first, with a defensive fallback to raw VNPAY fields.
function PaymentResultPage() {
  const [searchParams] = useSearchParams()
  const { loadCart } = useCart()
  const { loadOrders } = useOrders()

  const paymentStatus = searchParams.get('paymentStatus')
  const paymentError = searchParams.get('paymentError')
  const responseCode = searchParams.get('vnp_ResponseCode') ?? searchParams.get('code')
  const status = searchParams.get('status')
  const orderId = searchParams.get('orderId') ?? searchParams.get('vnp_TxnRef')

  const success = useMemo(() => {
    if (paymentStatus) return paymentStatus.toLowerCase() === 'success'
    if (responseCode != null) return responseCode === '00'
    if (status) return ['success', 'paid', 'ok'].includes(status.toLowerCase())
    return null
  }, [paymentStatus, responseCode, status])

  useEffect(() => {
    loadCart()
    loadOrders()
  }, [loadCart, loadOrders])

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Kết quả thanh toán</h2>
      </div>
      {success === true && (
        <p className="success-text">
          <CheckCircle2 size={18} /> Thanh toán thành công{orderId ? ` cho đơn ${orderId}` : ''}.
        </p>
      )}
      {success === false && (
        <p className="danger-text">
          <XCircle size={18} /> Thanh toán chưa hoàn tất{orderId ? ` cho đơn ${orderId}` : ''}
          {paymentError ? ` (mã lỗi: ${paymentError})` : ''}. Bạn có thể thử lại từ chi tiết đơn hàng.
        </p>
      )}
      {success === null && <p className="empty-state">Đang xác nhận kết quả thanh toán...</p>}
      <div className="inline-actions">
        {orderId && (
          <Link className="secondary-button" to={`/orders/${orderId}`}>
            Xem đơn hàng
          </Link>
        )}
        <Link className="secondary-button" to="/orders">
          Đơn hàng của tôi
        </Link>
        <Link className="primary-button" to="/">
          Tiếp tục mua sắm
        </Link>
      </div>
    </section>
  )
}

export default PaymentResultPage
