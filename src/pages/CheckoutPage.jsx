import { useNavigate } from 'react-router-dom'
import { Store, Truck } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useAddresses } from '../hooks/useAddresses'
import { useCheckout } from '../hooks/useCheckout'
import { formatMoney, normalizeMoney } from '../utils/money'

function CheckoutPage() {
  const navigate = useNavigate()
  const { authenticated, authUser, canBypassPhoneVerification } = useAuth()
  const { activeCart, activeSubtotal } = useCart()
  const { addresses } = useAddresses()
  const {
    checkoutForm,
    setCheckoutForm,
    shippingFee,
    setShippingFee,
    shippingServices,
    selectedShippingService,
    setSelectedShippingService,
    voucherValidation,
    calculateShipping,
    loadShippingServices,
    checkout,
    validateVoucher,
  } = useCheckout()

  const shippingAmount = checkoutForm.deliveryMethod === 'SHIP_TO_HOME' ? normalizeMoney(shippingFee?.shippingFee) : 0
  const discountAmount = normalizeMoney(voucherValidation?.discountAmount)
  const phoneVerificationRequired = authenticated && !canBypassPhoneVerification && !authUser?.phoneVerified
  const pickupStoreIds = [...new Set(activeCart.map((item) => item.storeId).filter(Boolean))]
  const pickupStoreReady = checkoutForm.deliveryMethod !== 'PICKUP_AT_STORE' || pickupStoreIds.length === 1
  const pickupStoreItem = activeCart.find((item) => item.storeId === pickupStoreIds[0])
  const pickupStoreLabel = pickupStoreItem?.storeCode ?? pickupStoreIds[0] ?? 'N/A'

  return (
    <section className="two-column">
      <div className="panel">
        <div className="panel-heading">
          <h2>Thanh toán</h2>
          {!authenticated && <span>Cần đăng nhập</span>}
          {phoneVerificationRequired && <span>Cần xác thực số điện thoại</span>}
        </div>
        <div className="checkout-steps" aria-label="Các bước thanh toán">
          <span className="active">1. Phương thức</span>
          <span className={checkoutForm.deliveryMethod === 'SHIP_TO_HOME' && shippingFee ? 'active' : ''}>2. Giao hàng</span>
          <span className={voucherValidation ? 'active' : ''}>3. Mã giảm giá</span>
          <span className={checkoutForm.paymentMethod ? 'active' : ''}>4. Thanh toán</span>
          <span>5. Xem lại</span>
        </div>
        <div className="form-grid delivery-options">
          <label className="choice-row">
            <input
              checked={checkoutForm.deliveryMethod === 'PICKUP_AT_STORE'}
              name="deliveryMethod"
              type="radio"
              onChange={() => {
                setCheckoutForm((current) => ({ ...current, deliveryMethod: 'PICKUP_AT_STORE', addressId: '' }))
                setSelectedShippingService('')
                setShippingFee(null)
              }}
            />
            <Store size={18} />
            Nhận tại cửa hàng
          </label>
          <label className="choice-row">
            <input
              checked={checkoutForm.deliveryMethod === 'SHIP_TO_HOME'}
              name="deliveryMethod"
              type="radio"
              onChange={() => {
                setCheckoutForm((current) => ({ ...current, deliveryMethod: 'SHIP_TO_HOME' }))
                setShippingFee(null)
              }}
            />
            <Truck size={18} />
            Giao tận nhà
          </label>
          {checkoutForm.deliveryMethod === 'PICKUP_AT_STORE' && (
            <p className={pickupStoreReady ? 'success-text' : 'danger-text'}>
              {pickupStoreReady ? `Cửa hàng nhận: ${pickupStoreLabel}` : 'Nhận tại cửa hàng yêu cầu tất cả sản phẩm thanh toán thuộc cùng một cửa hàng.'}
            </p>
          )}
          {checkoutForm.deliveryMethod === 'SHIP_TO_HOME' && (
            <>
              <select
                value={checkoutForm.addressId}
                onChange={(event) => {
                  setCheckoutForm((current) => ({ ...current, addressId: event.target.value }))
                  setSelectedShippingService('')
                  setShippingFee(null)
                }}
              >
                <option value="">Chọn địa chỉ</option>
                {addresses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.receiverName} · {item.detailAddress}
                  </option>
                ))}
              </select>
              <button className="secondary-button" type="button" onClick={loadShippingServices}>
                <Truck size={16} />
                Tải dịch vụ GHN
              </button>
              <select
                value={selectedShippingService}
                onChange={(event) => {
                  setSelectedShippingService(event.target.value)
                  setShippingFee(null)
                }}
              >
                <option value="">Dùng loại dịch vụ mặc định</option>
                {shippingServices.map((service) => (
                  <option key={service.serviceId ?? service.shortName} value={service.serviceId ?? ''}>
                    {service.shortName || service.name || `Dịch vụ ${service.serviceId}`} · ID {service.serviceId} · Loại{' '}
                    {service.serviceTypeId}
                  </option>
                ))}
              </select>
            </>
          )}
          <select
            value={checkoutForm.paymentMethod}
            onChange={(event) => setCheckoutForm((current) => ({ ...current, paymentMethod: event.target.value }))}
          >
            <option value="COD">COD</option>
            <option value="VNPAY">VNPAY</option>
          </select>
          <textarea
            value={checkoutForm.note}
            onChange={(event) => setCheckoutForm((current) => ({ ...current, note: event.target.value }))}
            placeholder="Ghi chú đơn hàng"
          />
          <div className="inline-field">
            <input
              value={checkoutForm.voucherCode}
              onChange={(event) => setCheckoutForm((current) => ({ ...current, voucherCode: event.target.value.toUpperCase() }))}
              placeholder="Mã giảm giá"
            />
            <button className="secondary-button" type="button" onClick={validateVoucher}>
              Áp dụng
            </button>
          </div>
          {voucherValidation && (
            <p className="success-text">
              {voucherValidation.message}: -{formatMoney(voucherValidation.discountAmount)}
            </p>
          )}
          {shippingFee && (
            <p className="success-text">
              {shippingFee.provider === 'INTERNAL'
                ? 'Giao hàng nội bộ: miễn phí trong cùng tỉnh/thành.'
                : `Đơn vị vận chuyển ${shippingFee.provider || 'GHN'}: ${formatMoney(shippingFee.shippingFee)}`}
            </p>
          )}
          {phoneVerificationRequired && <p className="danger-text">Vui lòng xác thực số điện thoại trong Tài khoản trước khi thanh toán.</p>}
          <button className="secondary-button" type="button" onClick={calculateShipping}>
            <Truck size={16} />
            Tính phí giao hàng
          </button>
          <button
            className="primary-button"
            type="button"
            onClick={checkout}
            disabled={!authenticated || activeCart.length === 0 || phoneVerificationRequired || !pickupStoreReady}
          >
            Đặt hàng
          </button>
          {!authenticated && (
            <button className="secondary-button" type="button" onClick={() => navigate('/account')}>
              Đăng nhập trước
            </button>
          )}
        </div>
      </div>
      <div className="panel">
        <h2>Tóm tắt đơn hàng</h2>
        <div className="summary-list">
          <span>Sản phẩm</span>
          <strong>{activeCart.length}</strong>
          <span>Tạm tính</span>
          <strong>{formatMoney(activeSubtotal)}</strong>
          <span>Phí giao hàng</span>
          <strong>{formatMoney(shippingAmount)}</strong>
          <span>Mã giảm giá</span>
          <strong>-{formatMoney(discountAmount)}</strong>
          <span>Tổng</span>
          <strong>{formatMoney(activeSubtotal + shippingAmount - discountAmount)}</strong>
        </div>
      </div>
    </section>
  )
}

export default CheckoutPage
