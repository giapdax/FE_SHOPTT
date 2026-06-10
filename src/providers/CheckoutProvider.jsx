import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { checkoutApi } from '../api/checkoutApi'
import { voucherApi } from '../api/voucherApi'
import { getErrorMessage } from '../utils/apiError'
import { CheckoutContext } from '../context/CheckoutContext'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useAddresses } from '../hooks/useAddresses'
import { useCatalog } from '../hooks/useCatalog'
import { useOrders } from '../hooks/useOrders'
import { useWishlist } from '../hooks/useWishlist'

export function CheckoutProvider({ children }) {
  const { showMessage } = useToast()
  const navigate = useNavigate()
  const { authenticated, authUser, canBypassPhoneVerification } = useAuth()
  const { cart, activeSubtotal, loadCart } = useCart()
  const { addresses } = useAddresses()
  const { products } = useCatalog()
  const { loadOrders } = useOrders()
  const { loadWishlist } = useWishlist()

  const [checkoutForm, setCheckoutForm] = useState({
    deliveryMethod: 'PICKUP_AT_STORE',
    paymentMethod: 'COD',
    addressId: '',
    voucherCode: '',
    note: '',
  })
  const [shippingFee, setShippingFee] = useState(null)
  const [shippingServices, setShippingServices] = useState([])
  const [selectedShippingService, setSelectedShippingService] = useState('')
  const [voucherValidation, setVoucherValidation] = useState(null)

  // Keep a sensible default delivery address selected once addresses load.
  useEffect(() => {
    queueMicrotask(() => {
      setCheckoutForm((current) => ({
        ...current,
        addressId: current.addressId || addresses.find((item) => item.defaultAddress)?.id || addresses[0]?.id || '',
      }))
    })
  }, [addresses])

  const calculateShipping = useCallback(async () => {
    if (!authenticated) {
      showMessage('Cần đăng nhập để tính phí ship.')
      return
    }
    if (checkoutForm.deliveryMethod !== 'SHIP_TO_HOME') {
      setShippingFee(null)
      showMessage('Nhận tại cửa hàng không cần phí ship.')
      return
    }
    if (!checkoutForm.addressId) {
      showMessage('Chọn địa chỉ giao hàng trước.')
      return
    }

    try {
      const service = shippingServices.find((item) => String(item.serviceId) === selectedShippingService)
      const fee = await checkoutApi.calculateShippingFeeFromCart({
        deliveryMethod: checkoutForm.deliveryMethod,
        addressId: checkoutForm.addressId,
        serviceId: service?.serviceId ?? null,
        serviceTypeId: service?.serviceTypeId ?? null,
        weight: 500,
        length: 20,
        width: 15,
        height: 8,
        cartItemIds: cart.items?.filter((item) => item.availableForCheckout).map((item) => item.id) ?? [],
      })
      setShippingFee(fee)
      showMessage('Đã tính phí ship.')
    } catch (error) {
      showMessage(error.message)
    }
  }, [authenticated, cart.items, checkoutForm.addressId, checkoutForm.deliveryMethod, selectedShippingService, shippingServices, showMessage])

  const loadShippingServices = useCallback(async () => {
    if (!authenticated) {
      showMessage('Cần đăng nhập để lấy dịch vụ ship.')
      return
    }
    if (checkoutForm.deliveryMethod !== 'SHIP_TO_HOME') {
      setShippingServices([])
      setSelectedShippingService('')
      showMessage('Nhận tại cửa hàng không cần dịch vụ ship.')
      return
    }
    if (!checkoutForm.addressId) {
      showMessage('Chọn địa chỉ giao hàng trước.')
      return
    }

    try {
      const services = await checkoutApi.getShippingServicesFromCart({
        deliveryMethod: checkoutForm.deliveryMethod,
        addressId: checkoutForm.addressId,
        cartItemIds: cart.items?.filter((item) => item.availableForCheckout).map((item) => item.id) ?? [],
      })
      setShippingServices(services)
      setSelectedShippingService(services[0]?.serviceId ? String(services[0].serviceId) : '')
      showMessage(services.length ? 'Đã tải dịch vụ ship GHN.' : 'GHN không trả dịch vụ phù hợp.')
    } catch (error) {
      setShippingServices([])
      setSelectedShippingService('')
      showMessage(error.message)
    }
  }, [authenticated, cart.items, checkoutForm.addressId, checkoutForm.deliveryMethod, showMessage])

  const checkout = useCallback(async () => {
    if (!authenticated) {
      showMessage('Cần đăng nhập để checkout.')
      navigate('/account')
      return
    }

    if (!canBypassPhoneVerification && !authUser?.phoneVerified) {
      showMessage('Xac thuc so dien thoai truoc khi checkout.')
      navigate('/account')
      return
    }

    const checkoutItems = cart.items?.filter((item) => item.availableForCheckout) ?? []
    if (!checkoutItems.length) {
      showMessage('Không có sản phẩm hợp lệ để checkout.')
      return
    }

    if (checkoutForm.deliveryMethod === 'PICKUP_AT_STORE') {
      const pickupStoreIds = new Set(checkoutItems.map((item) => item.storeId).filter(Boolean))
      if (pickupStoreIds.size !== 1) {
        showMessage('Don pickup phai gom san pham trong cung mot cua hang.')
        return
      }
    }

    if (checkoutForm.deliveryMethod === 'SHIP_TO_HOME' && !shippingFee?.snapshotId) {
      showMessage('Tính phí ship trước khi checkout giao hàng.')
      return
    }

    try {
      const result = await checkoutApi.checkoutFromCart({
        deliveryMethod: checkoutForm.deliveryMethod,
        paymentMethod: checkoutForm.paymentMethod,
        addressId: checkoutForm.deliveryMethod === 'SHIP_TO_HOME' ? checkoutForm.addressId : null,
        shippingFeeSnapshotId: shippingFee?.snapshotId ?? null,
        voucherCode: checkoutForm.voucherCode || null,
        note: checkoutForm.note,
        cartItemIds: checkoutItems.map((item) => item.id),
        removeUnavailableItems: true,
      })

      if (result.paymentUrl) {
        window.location.href = result.paymentUrl
        return
      }

      await loadCart()
      await loadOrders()
      await loadWishlist()
      navigate('/orders')
      showMessage(`Đã tạo đơn ${result.orderId}.`)
    } catch (error) {
      showMessage(error.message)
    }
  }, [authUser, authenticated, canBypassPhoneVerification, cart.items, checkoutForm, loadCart, loadOrders, loadWishlist, navigate, shippingFee, showMessage])

  const validateVoucher = useCallback(async () => {
    if (!authenticated) {
      showMessage('Cần đăng nhập để áp dụng voucher.')
      return
    }
    if (!checkoutForm.voucherCode.trim()) {
      setVoucherValidation(null)
      showMessage('Nhập mã voucher trước.')
      return
    }

    try {
      const productIds = (cart.items ?? [])
        .map((item) => products.find((product) => product.variants?.some((variant) => variant.id === item.productVariantId))?.id)
        .filter(Boolean)
      const validation = await voucherApi.validate({
        code: checkoutForm.voucherCode.trim(),
        subtotal: activeSubtotal,
        productIds,
      })
      setVoucherValidation(validation)
      showMessage(validation.message || 'Voucher validated.')
    } catch (error) {
      setVoucherValidation(null)
      showMessage(getErrorMessage(error))
    }
  }, [activeSubtotal, authenticated, cart.items, checkoutForm.voucherCode, products, showMessage])

  const value = useMemo(
    () => ({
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
    }),
    [checkoutForm, shippingFee, shippingServices, selectedShippingService, voucherValidation, calculateShipping, loadShippingServices, checkout, validateVoucher],
  )

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>
}
