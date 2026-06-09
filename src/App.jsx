import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Ban,
  ChevronDown,
  CircleDollarSign,
  Gem,
  Heart,
  Home,
  LogIn,
  LogOut,
  MapPin,
  Minus,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Store,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Truck,
  UserRound,
  UsersRound,
  Upload,
} from 'lucide-react'
import { addressApi } from './api/addressApi'
import { adminApi } from './api/adminApi'
import { authApi } from './api/authApi'
import { cartApi } from './api/cartApi'
import { carrierApi } from './api/carrierApi'
import { catalogApi } from './api/catalogApi'
import { checkoutApi } from './api/checkoutApi'
import { ghnApi } from './api/ghnApi'
import { orderApi } from './api/orderApi'
import { voucherApi } from './api/voucherApi'
import { wishlistApi } from './api/wishlistApi'
import { clearStoredAuthEmail, getStoredAuthEmail, setStoredAuthEmail } from './state/authState'
import { createEmptyCart, getCartCount } from './state/cartState'
import { getErrorMessage } from './utils/apiError'
import { formatMoney, normalizeMoney } from './utils/money'
import './App.css'

const initialAddress = {
  receiverName: '',
  receiverPhone: '',
  provinceId: 202,
  provinceName: 'Da Nang',
  districtId: 1524,
  districtName: 'Hai Chau',
  wardCode: '40101',
  wardName: 'Thach Thang',
  detailAddress: '',
  defaultAddress: true,
}
const adminPageSize = 8
const orderStatuses = [
  'PENDING_PAYMENT',
  'PAYMENT_FAILED',
  'PAID',
  'PROCESSING',
  'READY_FOR_PICKUP',
  'SHIPPING',
  'DELIVERED',
  'PICKED_UP',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
  'RETURN_REQUESTED',
  'RETURNED',
  'REFUNDED',
  'NEED_MANUAL_PROCESSING',
]
const fallbackGhnProvinces = [{ ProvinceID: 202, ProvinceName: 'Da Nang' }]
const fallbackGhnDistricts = [{ DistrictID: 1524, DistrictName: 'Hai Chau', ProvinceID: 202 }]
const fallbackGhnWards = [{ WardCode: '40101', WardName: 'Thach Thang', DistrictID: 1524 }]
const emptyVoucherForm = {
  code: '',
  name: '',
  discountType: '',
  discountValue: '',
  maxDiscountAmount: '',
  minOrderAmount: '',
  usageLimit: '',
  startsAt: '',
  endsAt: '',
  active: true,
  categoryIds: [],
}
const emptyCarrierForm = {
  userId: '',
  name: '',
  phone: '',
  provinceId: '',
  provinceName: '',
  districtId: '',
  districtName: '',
  maxActiveOrders: 10,
  active: true,
}

function carrierToForm(carrier) {
  return {
    userId: carrier?.userId ?? '',
    name: carrier?.name ?? '',
    phone: carrier?.phone ?? '',
    provinceId: carrier?.provinceId ?? '',
    provinceName: carrier?.provinceName ?? '',
    districtId: carrier?.districtId ?? '',
    districtName: carrier?.districtName ?? '',
    maxActiveOrders: carrier?.maxActiveOrders ?? 10,
    active: carrier?.active !== false,
  }
}

function provinceIdOf(item) {
  return item?.ProvinceID ?? item?.provinceId ?? item?.id ?? ''
}

function provinceNameOf(item) {
  return item?.ProvinceName ?? item?.provinceName ?? item?.name ?? ''
}

function districtIdOf(item) {
  return item?.DistrictID ?? item?.districtId ?? item?.id ?? ''
}

function districtNameOf(item) {
  return item?.DistrictName ?? item?.districtName ?? item?.name ?? ''
}

function wardCodeOf(item) {
  return item?.WardCode ?? item?.wardCode ?? item?.code ?? item?.id ?? ''
}

function wardNameOf(item) {
  return item?.WardName ?? item?.wardName ?? item?.name ?? ''
}

function formatCatalogImportMessage(result) {
  const total = result?.totalRows ?? 0
  const success = result?.successRows ?? 0
  const failed = result?.failedRows ?? 0
  const createdProducts = result?.createdProducts ?? 0
  const createdVariants = result?.createdVariants ?? 0
  return `Catalog imported: ${success}/${total} rows ok, ${failed} failed. Created ${createdProducts} products and ${createdVariants} variants.`
}

const fallbackProducts = [
  {
    id: 'demo-ring',
    name: 'Nhẫn kim cương Solenne',
    description: 'Nhẫn vàng trắng 18K, chủ đá kim cương và dải đá tấm mảnh.',
    brand: { id: 'demo-brand-1', name: 'Maison Lumi' },
    category: { id: 'demo-cat-1', name: 'Nhẫn' },
    material: 'Vàng trắng',
    goldAge: '18K',
    stoneType: 'Kim cương',
    thumbnailUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80',
    variants: [{ id: 'demo-ring-52', sku: 'SLN-R52', size: '52', price: 32900000, active: true }],
  },
  {
    id: 'demo-necklace',
    name: 'Dây chuyền Aurora Pearl',
    description: 'Dây chuyền ngọc trai phối charm vàng hồng dùng hằng ngày.',
    brand: { id: 'demo-brand-2', name: 'Aurora' },
    category: { id: 'demo-cat-2', name: 'Dây chuyền' },
    material: 'Vàng hồng',
    goldAge: '14K',
    stoneType: 'Ngọc trai',
    thumbnailUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80',
    variants: [{ id: 'demo-necklace-42', sku: 'ARP-N42', size: '42cm', price: 12800000, active: true }],
  },
]

function minVariant(product) {
  return product?.variants?.filter((variant) => variant.active !== false).sort((a, b) => normalizeMoney(a.price) - normalizeMoney(b.price))[0]
}

function itemImage(products, variantId) {
  const product = products.find((candidate) => candidate.variants?.some((variant) => variant.id === variantId))
  const variant = product?.variants?.find((candidate) => candidate.id === variantId)
  return variant?.imageUrl || product?.thumbnailUrl
}

function localItemTotal(item) {
  return normalizeMoney(item.unitPrice ?? item.price) * item.quantity
}

function statusTone(status) {
  if (['PENDING_PAYMENT', 'PAYMENT_FAILED', 'EXPIRED'].includes(status)) return 'is-pending'
  if (['PROCESSING', 'READY_FOR_PICKUP', 'SHIPPING', 'PAID'].includes(status)) return 'is-active'
  if (['DELIVERED', 'PICKED_UP', 'COMPLETED'].includes(status)) return 'is-success'
  if (['CANCELLED', 'RETURNED', 'REFUNDED'].includes(status)) return 'is-muted'
  return 'is-manual'
}

async function loadPublicCatalog() {
  const [products, categories, brands, stores] = await Promise.all([
    catalogApi.getProducts(),
    catalogApi.getCategories(),
    catalogApi.getBrands(),
    catalogApi.getStores(),
  ])

  return {
    products: products.filter((item) => item.active !== false),
    categories: categories.filter((item) => item.active !== false),
    brands: brands.filter((item) => item.active !== false),
    stores: stores.filter((item) => item.active !== false),
  }
}

async function restoreAuthSession() {
  try {
    return await authApi.me(false)
  } catch {
    await authApi.refresh()
    return authApi.me(false)
  }
}

function buildVoucherPayload(voucher) {
  const isPercent = voucher.discountType === 'PERCENT'
  return {
    code: voucher.code.trim().toUpperCase(),
    name: voucher.name.trim(),
    discountType: voucher.discountType,
    discountValue: Number(voucher.discountValue),
    maxDiscountAmount: isPercent && voucher.maxDiscountAmount !== '' ? Number(voucher.maxDiscountAmount) : null,
    minOrderAmount: Number(voucher.minOrderAmount),
    usageLimit: voucher.usageLimit === '' ? null : Number(voucher.usageLimit),
    startsAt: new Date(voucher.startsAt).toISOString(),
    endsAt: new Date(voucher.endsAt).toISOString(),
    active: voucher.active !== false,
    categoryIds: voucher.categoryIds ?? voucher.categories?.map((category) => category.id) ?? [],
  }
}

function describeVoucherDiscount(voucher) {
  if (voucher.discountType === 'PERCENT') {
    const cap = Number(voucher.maxDiscountAmount ?? 0) > 0 ? `, max ${formatMoney(voucher.maxDiscountAmount)}` : ''
    return `${voucher.discountValue}%${cap}`
  }
  return formatMoney(voucher.discountValue)
}

function matchesAdminSearch(item, query) {
  const text = query.trim().toLowerCase()
  if (!text) return true
  return [
    item?.id,
    item?.name,
    item?.email,
    item?.slug,
    item?.sku,
    item?.code,
    item?.size,
    item?.category?.name,
    item?.brand?.name,
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(text))
}

function matchesOrderSearch(order, query) {
  const text = query.trim().toLowerCase()
  if (!text) return true
  return [
    order?.id,
    order?.receiverName,
    order?.receiverPhone,
    order?.status,
    order?.deliveryMethod,
    order?.paymentMethod,
    order?.paymentStatus,
    order?.ghnOrderCode,
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(text))
}

function matchesOrderFilters(order, filters) {
  if (filters.status && order.status !== filters.status) return false
  if (filters.deliveryMethod && order.deliveryMethod !== filters.deliveryMethod) return false
  if (filters.paymentMethod && order.paymentMethod !== filters.paymentMethod) return false

  const createdAt = order.createdAt ? new Date(order.createdAt) : null
  if (filters.dateFrom && createdAt && createdAt < new Date(`${filters.dateFrom}T00:00:00`)) return false
  if (filters.dateTo && createdAt && createdAt > new Date(`${filters.dateTo}T23:59:59`)) return false

  return matchesOrderSearch(order, filters.search ?? '')
}

function uniqueOrderValues(orders, field) {
  return [...new Set(orders.map((order) => order?.[field]).filter(Boolean))]
}

function paginateItems(items, page, pageSize = adminPageSize) {
  const totalPages = Math.max(Math.ceil(items.length / pageSize), 1)
  const currentPage = Math.min(Math.max(page, 1), totalPages)
  const start = (currentPage - 1) * pageSize
  return {
    currentPage,
    pageItems: items.slice(start, start + pageSize),
    totalPages,
  }
}

function validatePasswordForm(form) {
  if (!/^(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.newPassword)) {
    return 'Password must be at least 8 characters and include an uppercase letter and a number.'
  }
  if (form.newPassword !== form.confirmPassword) {
    return 'Confirm password does not match.'
  }
  return ''
}

function App() {
  const [view, setView] = useState('shop')
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const [authEmail, setAuthEmail] = useState(getStoredAuthEmail())
  const [authUser, setAuthUser] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ email: '', password: '' })
  const [phoneOtpForm, setPhoneOtpForm] = useState({ phone: '', otp: '' })
  const [forgotPasswordForm, setForgotPasswordForm] = useState({ email: '', otp: '', newPassword: '', confirmPassword: '', otpSent: false })
  const [changePasswordForm, setChangePasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [stores, setStores] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [brand, setBrand] = useState('all')
  const [materialFilter, setMaterialFilter] = useState('all')
  const [goldAgeFilter, setGoldAgeFilter] = useState('all')
  const [stoneTypeFilter, setStoneTypeFilter] = useState('all')
  const [maxPriceFilter, setMaxPriceFilter] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortMode, setSortMode] = useState('featured')
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState({})
  const [selectedStoreByVariant, setSelectedStoreByVariant] = useState({})
  const [inventoryByVariant, setInventoryByVariant] = useState({})
  const [cart, setCart] = useState(createEmptyCart())
  const [localCart, setLocalCart] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [addresses, setAddresses] = useState([])
  const [addressForm, setAddressForm] = useState(initialAddress)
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
  const [orders, setOrders] = useState([])
  const [adminOrders, setAdminOrders] = useState([])
  const [adminStatus, setAdminStatus] = useState('')

  const authenticated = Boolean(authEmail)
  const isAdmin = authUser?.roles?.includes('ROLE_ADMIN') ?? false
  const isStaff = authUser?.roles?.includes('ROLE_STAFF') ?? false
  const canAccessAdmin = isAdmin || isStaff
  const isCarrier = authUser?.roles?.includes('ROLE_CARRIER') ?? false
  const canBypassPhoneVerification = authUser?.roles?.some((role) => ['ROLE_ADMIN', 'ROLE_STAFF'].includes(role)) ?? false

  const filteredProducts = useMemo(() => {
    const text = query.trim().toLowerCase()
    const maxPrice = maxPriceFilter ? Number(maxPriceFilter) : null
    const result = products.filter((product) => {
      const activeVariants = product.variants?.filter((variant) => variant.active !== false) ?? []
      const minPrice = minVariant(product)?.price
      const found =
        !text ||
        [product.name, product.description, product.material, product.goldAge, product.stoneType, product.brand?.name, product.category?.name]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(text))
      const categoryMatch = category === 'all' || product.category?.id === category
      const brandMatch = brand === 'all' || product.brand?.id === brand
      const materialMatch = materialFilter === 'all' || product.material === materialFilter
      const goldAgeMatch = goldAgeFilter === 'all' || product.goldAge === goldAgeFilter
      const stoneTypeMatch = stoneTypeFilter === 'all' || product.stoneType === stoneTypeFilter
      const priceMatch = maxPrice === null || normalizeMoney(minPrice) <= maxPrice
      const stockMatch = !inStockOnly || activeVariants.length > 0
      return found && categoryMatch && brandMatch && materialMatch && goldAgeMatch && stoneTypeMatch && priceMatch && stockMatch
    })
    return result.sort((a, b) => {
      if (sortMode === 'priceAsc') return normalizeMoney(minVariant(a)?.price) - normalizeMoney(minVariant(b)?.price)
      if (sortMode === 'priceDesc') return normalizeMoney(minVariant(b)?.price) - normalizeMoney(minVariant(a)?.price)
      return 0
    })
  }, [brand, category, goldAgeFilter, inStockOnly, materialFilter, maxPriceFilter, products, query, sortMode, stoneTypeFilter])

  const materialOptions = useMemo(() => [...new Set(products.map((item) => item.material).filter(Boolean))], [products])
  const goldAgeOptions = useMemo(() => [...new Set(products.map((item) => item.goldAge).filter(Boolean))], [products])
  const stoneTypeOptions = useMemo(() => [...new Set(products.map((item) => item.stoneType).filter(Boolean))], [products])

  const selectedProduct = products.find((product) => product.id === selectedProductId) ?? filteredProducts[0] ?? products[0]
  const selectedVariant =
    selectedProduct?.variants?.find((variant) => variant.id === selectedVariantByProduct[selectedProduct.id]) ?? null
  const activeCart = authenticated ? cart.items ?? [] : localCart
  const activeSubtotal = authenticated ? normalizeMoney(cart.subtotal) : localCart.reduce((sum, item) => sum + localItemTotal(item), 0)
  const cartCount = getCartCount(activeCart)
  const wishlistProductIds = new Set(wishlist.map((item) => item.product?.id ?? item.productId))


  const applyCatalog = useCallback((catalog) => {
    setProducts(catalog.products)
    setCategories(catalog.categories)
    setBrands(catalog.brands)
    setStores(catalog.stores)
    setSelectedProductId((current) => current ?? catalog.products[0]?.id ?? null)
  }, [])

  const showMessage = useCallback((text) => {
    setMessage(text)
    window.clearTimeout(window.__jewelryMessageTimer)
    window.__jewelryMessageTimer = window.setTimeout(() => setMessage(''), 4200)
  }, [])

  useEffect(() => {
    let ignore = false

    async function syncAuthSession() {
      try {
        const user = await restoreAuthSession()
        if (ignore || !user?.email) return

        setAuthUser(user)
        setPhoneOtpForm((current) => ({ ...current, phone: current.phone || user.phone || '' }))
        setStoredAuthEmail(user.email)
        setAuthEmail(user.email)
      } catch {
        if (!ignore) {
          clearStoredAuthEmail()
          setAuthEmail('')
          setAuthUser(null)
        }
      }
    }

    syncAuthSession()

    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    if (view === 'admin' && !canAccessAdmin) {
      queueMicrotask(() => setView('shop'))
    }
    if (view === 'carrier' && !isCarrier) {
      queueMicrotask(() => setView('shop'))
    }
  }, [canAccessAdmin, isCarrier, view])

  const loadCatalog = useCallback(async () => {
    setStatus('loading')
    try {
      const catalog = await loadPublicCatalog()
      applyCatalog(catalog)
      setStatus('ready')
    } catch (error) {
      applyCatalog({
        products: fallbackProducts,
        categories: [
          { id: 'demo-cat-1', name: 'Nhẫn' },
          { id: 'demo-cat-2', name: 'Dây chuyền' },
        ],
        brands: [
          { id: 'demo-brand-1', name: 'Maison Lumi' },
          { id: 'demo-brand-2', name: 'Aurora' },
        ],
        stores: [],
      })
      setStatus('demo')
      showMessage(`Backend catalog chưa sẵn sàng: ${error.message}`)
    }
  }, [applyCatalog, showMessage])

  const loadCart = useCallback(async () => {
    if (!authEmail) return
    try {
      setCart(await cartApi.getCart())
    } catch (error) {
      if (!error.message.includes('trong')) showMessage(`Không tải được giỏ hàng: ${error.message}`)
      setCart(createEmptyCart())
    }
  }, [authEmail, showMessage])

  const loadAddresses = useCallback(async () => {
    if (!authEmail) return
    try {
      const data = await addressApi.getMyAddresses()
      setAddresses(data)
      setCheckoutForm((current) => ({
        ...current,
        addressId: current.addressId || data.find((item) => item.defaultAddress)?.id || data[0]?.id || '',
      }))
    } catch (error) {
      showMessage(`Không tải được địa chỉ: ${error.message}`)
    }
  }, [authEmail, showMessage])

  const loadOrders = useCallback(async () => {
    if (!authEmail) return
    try {
      setOrders(await orderApi.getMyOrders())
    } catch (error) {
      showMessage(`Không tải được đơn hàng: ${error.message}`)
    }
  }, [authEmail, showMessage])

  const loadWishlist = useCallback(async () => {
    if (!authEmail) return
    try {
      setWishlist(await wishlistApi.getWishlist())
    } catch (error) {
      showMessage(`Wishlist: ${getErrorMessage(error)}`)
    }
  }, [authEmail, showMessage])

  const loadAdminOrders = useCallback(async () => {
    if (!authEmail) return
    try {
      setAdminOrders(await orderApi.getAdminOrders(adminStatus))
    } catch (error) {
      showMessage(`Admin orders: ${error.message}`)
      setAdminOrders([])
    }
  }, [adminStatus, authEmail, showMessage])

  useEffect(() => {
    let ignore = false
    async function initialLoad() {
      try {
        const catalog = await loadPublicCatalog()
        if (!ignore) {
          applyCatalog(catalog)
          setStatus('ready')
        }
      } catch {
        if (!ignore) {
          applyCatalog({
            products: fallbackProducts,
            categories: [
              { id: 'demo-cat-1', name: 'Nhẫn' },
              { id: 'demo-cat-2', name: 'Dây chuyền' },
            ],
            brands: [
              { id: 'demo-brand-1', name: 'Maison Lumi' },
              { id: 'demo-brand-2', name: 'Aurora' },
            ],
            stores: [],
          })
          setStatus('demo')
        }
      }
    }
    initialLoad()
    return () => {
      ignore = true
    }
  }, [applyCatalog])

  useEffect(() => {
    let ignore = false

    async function hydrateUserData() {
      if (!authEmail) return

      const [cartResult, addressResult, orderResult, wishlistResult] = await Promise.allSettled([
        cartApi.getCart(),
        addressApi.getMyAddresses(),
        orderApi.getMyOrders(),
        wishlistApi.getWishlist(),
      ])

      if (ignore) return

      if (cartResult.status === 'fulfilled') {
        setCart(cartResult.value)
      } else {
        setCart(createEmptyCart())
      }

      if (addressResult.status === 'fulfilled') {
        const data = addressResult.value
        setAddresses(data)
        setCheckoutForm((current) => ({
          ...current,
          addressId: current.addressId || data.find((item) => item.defaultAddress)?.id || data[0]?.id || '',
        }))
      }

      if (orderResult.status === 'fulfilled') {
        setOrders(orderResult.value)
      }

      if (wishlistResult.status === 'fulfilled') {
        setWishlist(wishlistResult.value)
      }
    }

    hydrateUserData()

    return () => {
      ignore = true
    }
  }, [authEmail])

  async function handleAuthSubmit(event) {
    event.preventDefault()

    if (authMode === 'forgot') return

    try {
      await (authMode === 'login' ? authApi.login(authForm) : authApi.register(authForm))

      if (authMode === 'register') {
        showMessage('Đăng ký thành công. Kiểm tra email để xác thực tài khoản trước khi đăng nhập.')
        setAuthMode('login')
        return
      }

      const user = await authApi.me()
      setAuthUser(user)
      setPhoneOtpForm((current) => ({ ...current, phone: current.phone || user.phone || '' }))
      setStoredAuthEmail(user.email || authForm.email)
      setAuthEmail(user.email || authForm.email)
      setAuthForm({ email: '', password: '' })
      showMessage('Đăng nhập thành công.')
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function sendForgotPasswordOtp() {
    try {
      const email = forgotPasswordForm.email.trim()
      await authApi.sendForgotPasswordOtp({ email })
      setForgotPasswordForm((current) => ({ ...current, email, otpSent: true }))
      showMessage('OTP da duoc gui ve email cua ban.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function resetForgotPassword(event) {
    event.preventDefault()
    const validationError = validatePasswordForm(forgotPasswordForm)
    if (validationError) {
      showMessage(validationError)
      return
    }

    try {
      await authApi.resetForgotPassword({
        email: forgotPasswordForm.email.trim(),
        otp: forgotPasswordForm.otp.trim(),
        newPassword: forgotPasswordForm.newPassword,
        confirmPassword: forgotPasswordForm.confirmPassword,
      })
      setForgotPasswordForm({ email: '', otp: '', newPassword: '', confirmPassword: '', otpSent: false })
      setAuthMode('login')
      showMessage('Dat lai mat khau thanh cong. Hay dang nhap lai.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    const validationError = validatePasswordForm(changePasswordForm)
    if (validationError) {
      showMessage(validationError)
      return
    }

    try {
      await authApi.changePassword({
        currentPassword: changePasswordForm.currentPassword,
        newPassword: changePasswordForm.newPassword,
        confirmPassword: changePasswordForm.confirmPassword,
      })
      setChangePasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      showMessage('Doi mat khau thanh cong.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  function handleGoogleLogin() {
    window.location.assign(authApi.googleLoginUrl())
  }

  async function sendPhoneOtp() {
    try {
      await authApi.sendPhoneOtp({ phone: phoneOtpForm.phone.trim() })
      showMessage('OTP da duoc gui ve email cua ban.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function verifyPhoneOtp() {
    try {
      await authApi.verifyPhoneOtp({
        phone: phoneOtpForm.phone.trim(),
        otp: phoneOtpForm.otp.trim(),
      })
      const user = await authApi.me()
      setAuthUser(user)
      setPhoneOtpForm((current) => ({ ...current, phone: user.phone || current.phone, otp: '' }))
      showMessage('Xac thuc so dien thoai thanh cong.')
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // Local state still needs to be cleared when the refresh cookie is already gone.
    }
    clearStoredAuthEmail()
    setAuthEmail('')
    setAuthUser(null)
    setPhoneOtpForm({ phone: '', otp: '' })
    setCart(createEmptyCart())
    setAddresses([])
    setOrders([])
    setAdminOrders([])
    setWishlist([])
    showMessage('Đã đăng xuất.')
  }

  async function loadInventory(product, variantId = selectedVariantByProduct[product.id]) {
    const variant = product.variants?.find((item) => item.id === variantId)
    if (!variant) return

    try {
      const data = await catalogApi.getInventoryByVariant(variant.id)
      setInventoryByVariant((current) => ({ ...current, [variant.id]: data }))
      const available = data.find((item) => item.quantityAvailable > 0)
      if (available) {
        setSelectedStoreByVariant((current) => ({ ...current, [variant.id]: current[variant.id] || available.storeId }))
      }
    } catch (error) {
      showMessage(`Không tải được tồn kho: ${error.message}`)
    }
  }

  async function addToCart(product) {
    const variant = product.variants?.find((item) => item.id === selectedVariantByProduct[product.id])
    if (!variant) {
      showMessage('Vui long chọn biến thể sản phẩm trước khi thêm vào giỏ hàng.')
      return
    }

    let storeId = selectedStoreByVariant[variant.id]
    const inventory = inventoryByVariant[variant.id]
    if (!storeId && inventory?.length) {
      storeId = inventory.find((item) => item.quantityAvailable > 0)?.storeId
    }
    if (!storeId && stores[0]) {
      storeId = stores[0].id
    }

    if (!storeId) {
      showMessage('Chưa có cửa hàng/tồn kho để thêm sản phẩm này.')
      return
    }

    if (!authenticated) {
      setLocalCart((current) => {
        const existing = current.find((item) => item.productVariantId === variant.id && item.storeId === storeId)
        if (existing) {
          return current.map((item) => (item === existing ? { ...item, quantity: item.quantity + 1 } : item))
        }
        return [
          ...current,
          {
            id: `${variant.id}-${storeId}`,
            productVariantId: variant.id,
            productName: product.name,
            variantSize: variant.size,
            storeId,
            storeCode: stores.find((item) => item.id === storeId)?.code,
            quantity: 1,
            availableForCheckout: true,
            unitPrice: variant.price,
          },
        ]
      })
      showMessage('Đã thêm vào giỏ local. Đăng nhập để đồng bộ với backend.')
      return
    }

    try {
      const updatedCart = await cartApi.addItem({ productVariantId: variant.id, storeId, quantity: 1 })
      setCart(updatedCart ?? createEmptyCart())
      setCart(await cartApi.getCart())
      showMessage('Đã thêm vào giỏ hàng.')
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function changeCartQuantity(item, quantity) {
    if (quantity <= 0) {
      return removeCartItem(item)
    }

    if (!authenticated) {
      setLocalCart((current) => current.map((candidate) => (candidate.id === item.id ? { ...candidate, quantity } : candidate)))
      return
    }

    try {
      setCart(
        await cartApi.updateItem(item.id, { quantity }),
      )
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function removeCartItem(item) {
    if (!authenticated) {
      setLocalCart((current) => current.filter((candidate) => candidate.id !== item.id))
      return
    }

    try {
      setCart(await cartApi.removeItem(item.id))
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function clearCart() {
    if (!authenticated) {
      setLocalCart([])
      return
    }

    try {
      setCart(await cartApi.clear())
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function saveAddress(event, addressPayload = addressForm) {
    event.preventDefault()
    if (!authenticated) {
      showMessage('Cần đăng nhập để lưu địa chỉ.')
      return
    }

    try {
      await addressApi.create({
          ...addressPayload,
          provinceId: Number(addressPayload.provinceId),
          districtId: Number(addressPayload.districtId),
      })
      setAddressForm(initialAddress)
      await loadAddresses()
      showMessage('Đã lưu địa chỉ.')
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function setDefaultAddress(id) {
    try {
      await addressApi.setDefault(id)
      await loadAddresses()
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function deleteAddress(id) {
    try {
      await addressApi.remove(id)
      await loadAddresses()
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function calculateShipping() {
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
  }

  async function loadShippingServices() {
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
  }

  async function checkout() {
    if (!authenticated) {
      showMessage('Cần đăng nhập để checkout.')
      setView('account')
      return
    }

    if (!canBypassPhoneVerification && !authUser?.phoneVerified) {
      showMessage('Xac thuc so dien thoai truoc khi checkout.')
      setView('account')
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
      setView('orders')
      showMessage(`Đã tạo đơn ${result.orderId}.`)
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function cancelOrder(id) {
    try {
      await orderApi.cancel(id)
      await loadOrders()
      showMessage('Đã hủy đơn hàng.')
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function updateAdminOrder(id, status) {
    try {
      await orderApi.updateAdminStatus(id, { status, note: 'Updated from Jewelry_shop_FE' })
      await loadAdminOrders()
      showMessage('Đã cập nhật trạng thái đơn.')
    } catch (error) {
      showMessage(error.message)
    }
  }

  async function toggleWishlist(productId) {
    if (!authenticated) {
      showMessage('Cáº§n Ä‘Äƒng nháº­p Ä‘á»ƒ dÃ¹ng wishlist.')
      setView('account')
      return
    }

    try {
      if (wishlistProductIds.has(productId)) {
        await wishlistApi.removeItem(productId)
      } else {
        await wishlistApi.addItem(productId)
      }
      await loadWishlist()
    } catch (error) {
      showMessage(getErrorMessage(error))
    }
  }

  async function validateVoucher() {
    if (!authenticated) {
      showMessage('Cáº§n Ä‘Äƒng nháº­p Ä‘á»ƒ Ã¡p dá»¥ng voucher.')
      return
    }
    if (!checkoutForm.voucherCode.trim()) {
      setVoucherValidation(null)
      showMessage('Nháº­p mÃ£ voucher trÆ°á»›c.')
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
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand-mark" type="button" onClick={() => setView('shop')} title="Shop">
          <Gem size={22} />
        </button>
        <nav className="main-nav" aria-label="Primary">
          <button className={view === 'shop' ? 'active' : ''} type="button" onClick={() => setView('shop')}>
            Shop
          </button>
          <button className={view === 'cart' ? 'active' : ''} type="button" onClick={() => setView('cart')}>
            Cart
          </button>
          <button className={view === 'checkout' ? 'active' : ''} type="button" onClick={() => setView('checkout')}>
            Checkout
          </button>
          <button className={view === 'orders' ? 'active' : ''} type="button" onClick={() => setView('orders')}>
            Orders
          </button>
          <button className={view === 'wishlist' ? 'active' : ''} type="button" onClick={() => setView('wishlist')}>
            Wishlist
          </button>
          {canAccessAdmin && (
            <button className={view === 'admin' ? 'active' : ''} type="button" onClick={() => setView('admin')}>
              Admin
            </button>
          )}
          {isCarrier && (
            <button className={view === 'carrier' ? 'active' : ''} type="button" onClick={() => setView('carrier')}>
              Carrier
            </button>
          )}
        </nav>
        <div className="header-actions">
          <button type="button" onClick={() => setView('account')} title={authenticated ? authEmail : 'Login'}>
            <UserRound size={18} />
          </button>
          <button className="cart-button" type="button" onClick={() => setView('cart')} title="Cart">
            <ShoppingBag size={18} />
            <span>{cartCount}</span>
          </button>
        </div>
      </header>

      <main>
        {message && (
          <div className="toast" role="status">
            <AlertCircle size={18} />
            {message}
          </div>
        )}

        <section className="hero-section">
          <div className="hero-copy">
            
            <h1>Jewelry Shop</h1>
            <p>Trang sức tinh tế, tỏa sáng phong cách của bạn.</p>
          </div>
          <div className="hero-media">
            <img
              src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80"
              alt="Trang sức"
            />
            <div className="hero-stats">
              <span>{products.length}</span>
              <small>{status === 'demo' ? 'demo products' : 'live products'}</small>
            </div>
          </div>
        </section>

        {view === 'shop' && (
          <>
            <section className="toolbar">
              <label className="search-box">
                <Search size={18} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search jewelry" />
              </label>
              <label className="select-box">
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="all">All categories</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
              <label className="select-box">
                <select value={brand} onChange={(event) => setBrand(event.target.value)}>
                  <option value="all">All brands</option>
                  {brands.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
              <label className="select-box">
                <select value={materialFilter} onChange={(event) => setMaterialFilter(event.target.value)}>
                  <option value="all">All materials</option>
                  {materialOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
              <label className="select-box">
                <select value={goldAgeFilter} onChange={(event) => setGoldAgeFilter(event.target.value)}>
                  <option value="all">All gold ages</option>
                  {goldAgeOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
              <label className="select-box">
                <select value={stoneTypeFilter} onChange={(event) => setStoneTypeFilter(event.target.value)}>
                  <option value="all">All stones</option>
                  {stoneTypeOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
              <label className="search-box">
                <input
                  min="0"
                  type="number"
                  value={maxPriceFilter}
                  onChange={(event) => setMaxPriceFilter(event.target.value)}
                  placeholder="Max price"
                />
              </label>
              <label className="choice-row toolbar-check">
                <input checked={inStockOnly} type="checkbox" onChange={(event) => setInStockOnly(event.target.checked)} />
                In stock
              </label>
              <label className="select-box">
                <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="priceAsc">Price low to high</option>
                  <option value="priceDesc">Price high to low</option>
                </select>
                <ChevronDown size={16} />
              </label>
              <button className="secondary-button" type="button" onClick={loadCatalog}>
                <RefreshCw size={16} />
                Reload
              </button>
            </section>

            <section className="workspace">
              <div className="catalog-grid">
                {status === 'loading' &&
                  Array.from({ length: 6 }).map((_, index) => <ProductSkeleton key={index} />)}
                {filteredProducts.map((product) => {
                  const minPriceVariant = minVariant(product)
                  const variant = product.variants?.find((item) => item.id === selectedVariantByProduct[product.id])
                  const inventory = variant ? inventoryByVariant[variant.id] ?? [] : []
                  return (
                    <article className={`product-card ${selectedProduct?.id === product.id ? 'selected' : ''}`} key={product.id}>
                      <button className="product-preview" type="button" onClick={() => setSelectedProductId(product.id)}>
                        <img src={variant?.imageUrl || minPriceVariant?.imageUrl || product.thumbnailUrl} alt={product.name} />
                      </button>
                      <div className="product-content">
                        <p className="product-meta">
                          {product.category?.name ?? 'Jewelry'} · {product.goldAge ?? product.material ?? 'Gold'}
                        </p>
                        <h2>{product.name}</h2>
                        <label className="mini-select">
                          <ChevronDown size={14} />
                          <select
                            value={selectedVariantByProduct[product.id] ?? ''}
                            onChange={(event) =>
                              setSelectedVariantByProduct((current) => ({ ...current, [product.id]: event.target.value }))
                            }
                          >
                            <option value="">Select size/variant</option>
                            {product.variants
                              ?.filter((item) => item.active !== false)
                              .map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.size || item.sku} · {formatMoney(item.price)}
                                </option>
                              ))}
                          </select>
                        </label>
                        <div className="product-row">
                          <strong>{variant ? formatMoney(variant.price) : minPriceVariant ? `From ${formatMoney(minPriceVariant.price)}` : 'Contact'}</strong>
                          <button type="button" onClick={() => toggleWishlist(product.id)} title="Wishlist">
                            <Heart size={17} fill={wishlistProductIds.has(product.id) ? 'currentColor' : 'none'} />
                          </button>
                          <button type="button" onClick={() => loadInventory(product)} title="Load inventory" disabled={!variant}>
                            <Store size={17} />
                          </button>
                          <button type="button" onClick={() => addToCart(product)} disabled={!variant} title="Add to cart">
                            <ShoppingBag size={17} />
                          </button>
                        </div>
                        {variant && inventory.length > 0 && (
                          <label className="mini-select">
                            <Store size={14} />
                            <select
                              value={selectedStoreByVariant[variant.id] ?? ''}
                              onChange={(event) =>
                                setSelectedStoreByVariant((current) => ({ ...current, [variant.id]: event.target.value }))
                              }
                            >
                              <option value="">Select store</option>
                              {inventory.map((item) => (
                                <option key={item.id} value={item.storeId}>
                                  {item.storeCode} · stock {item.quantityAvailable}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>

              <aside className="detail-panel">
                {selectedProduct && (
                  <>
                    <div className="detail-image">
                      <img src={selectedVariant?.imageUrl || selectedProduct.thumbnailUrl} alt={selectedProduct.name} />
                    </div>
                    <p className="product-meta">
                      {selectedProduct.brand?.name ?? 'Brand'} · {selectedProduct.category?.name ?? 'Collection'}
                    </p>
                    <h2>{selectedProduct.name}</h2>
                    <label className="mini-select">
                      <ChevronDown size={14} />
                      <select
                        value={selectedVariantByProduct[selectedProduct.id] ?? ''}
                        onChange={(event) =>
                          setSelectedVariantByProduct((current) => ({ ...current, [selectedProduct.id]: event.target.value }))
                        }
                      >
                        <option value="">Select size/variant</option>
                        {selectedProduct.variants
                          ?.filter((item) => item.active !== false)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.size || item.sku} · {formatMoney(item.price)}
                            </option>
                          ))}
                      </select>
                    </label>
                    <p>{selectedProduct.description || 'Chưa có mô tả chi tiết.'}</p>
                    <dl className="spec-list">
                      <div>
                        <dt>Material</dt>
                        <dd>{selectedProduct.material ?? 'Updating'}</dd>
                      </div>
                      <div>
                        <dt>Gold age</dt>
                        <dd>{selectedProduct.goldAge ?? 'Updating'}</dd>
                      </div>
                      <div>
                        <dt>Stone</dt>
                        <dd>{selectedProduct.stoneType ?? 'Updating'}</dd>
                      </div>
                      <div>
                        <dt>Size</dt>
                        <dd>{selectedVariant?.size ?? 'Updating'}</dd>
                      </div>
                    </dl>
                    <button className="primary-button" type="button" onClick={() => addToCart(selectedProduct)}>
                      <ShoppingBag size={18} />
                      Add to cart
                    </button>
                  </>
                )}
              </aside>
            </section>
          </>
        )}

        {view === 'account' && (
          <section className="two-column">
            <div className="panel">
              <div className="panel-heading">
                <h2>{authenticated ? 'Account' : authMode === 'login' ? 'Login' : authMode === 'register' ? 'Register' : 'Forgot password'}</h2>
                {authenticated && <span>{authEmail}</span>}
              </div>
              {!authenticated && authMode !== 'forgot' ? (
                <form className="form-grid" onSubmit={handleAuthSubmit}>
                  <input
                    type="email"
                    value={authForm.email}
                    onChange={(event) => setAuthForm((current) => ({ ...current, email: event.target.value }))}
                    placeholder="Email"
                    required
                  />
                  <input
                    type="password"
                    value={authForm.password}
                    onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                    placeholder="Password"
                    required
                  />
                  <button className="primary-button" type="submit">
                    <LogIn size={18} />
                    {authMode === 'login' ? 'Login' : 'Create account'}
                  </button>
                  <button className="google-button" type="button" onClick={handleGoogleLogin}>
                    <span className="google-mark" aria-hidden="true">G</span>
                    Continue with Google
                  </button>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => setAuthMode((current) => (current === 'login' ? 'register' : 'login'))}
                  >
                    {authMode === 'login' ? 'Need an account?' : 'Already have account?'}
                  </button>
                  {authMode === 'login' && (
                    <button className="secondary-button" type="button" onClick={() => setAuthMode('forgot')}>
                      Forgot password?
                    </button>
                  )}
                </form>
              ) : !authenticated ? (
                <form className="form-grid" onSubmit={resetForgotPassword}>
                  <input
                    type="email"
                    value={forgotPasswordForm.email}
                    onChange={(event) => setForgotPasswordForm((current) => ({ ...current, email: event.target.value }))}
                    placeholder="Email"
                    required
                  />
                  <button
                    className="secondary-button"
                    type="button"
                    disabled={!forgotPasswordForm.email.trim()}
                    onClick={sendForgotPasswordOtp}
                  >
                    Send OTP
                  </button>
                  {forgotPasswordForm.otpSent && (
                    <>
                      <input
                        inputMode="numeric"
                        maxLength={6}
                        value={forgotPasswordForm.otp}
                        onChange={(event) => setForgotPasswordForm((current) => ({ ...current, otp: event.target.value }))}
                        placeholder="OTP from email"
                        required
                      />
                      <input
                        type="password"
                        value={forgotPasswordForm.newPassword}
                        onChange={(event) => setForgotPasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
                        placeholder="New password"
                        required
                      />
                      <input
                        type="password"
                        value={forgotPasswordForm.confirmPassword}
                        onChange={(event) => setForgotPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
                        placeholder="Confirm new password"
                        required
                      />
                      <button
                        className="primary-button"
                        type="submit"
                        disabled={forgotPasswordForm.otp.trim().length !== 6}
                      >
                        Reset password
                      </button>
                    </>
                  )}
                  <button className="secondary-button" type="button" onClick={() => setAuthMode('login')}>
                    Back to login
                  </button>
                </form>
              ) : (
                <div className="form-grid">
                  <div className="phone-verification-card">
                    <div className="panel-heading">
                      <h3>Phone verification</h3>
                      <span className={authUser?.phoneVerified ? 'status-pill is-success' : 'status-pill is-pending'}>
                        {authUser?.phoneVerified ? 'Verified' : 'Required'}
                      </span>
                    </div>
                    <input
                      disabled={authUser?.phoneVerified}
                      value={phoneOtpForm.phone}
                      onChange={(event) => setPhoneOtpForm((current) => ({ ...current, phone: event.target.value }))}
                      placeholder="Phone number"
                    />
                    {!authUser?.phoneVerified && (
                      <>
                        <button
                          className="secondary-button"
                          disabled={!phoneOtpForm.phone.trim()}
                          type="button"
                          onClick={sendPhoneOtp}
                        >
                          Send OTP
                        </button>
                        <input
                          inputMode="numeric"
                          maxLength={6}
                          value={phoneOtpForm.otp}
                          onChange={(event) => setPhoneOtpForm((current) => ({ ...current, otp: event.target.value }))}
                          placeholder="OTP from email"
                        />
                        <button
                          className="secondary-button"
                          disabled={!phoneOtpForm.phone.trim() || phoneOtpForm.otp.trim().length !== 6}
                          type="button"
                          onClick={verifyPhoneOtp}
                        >
                          Verify phone
                        </button>
                      </>
                    )}
                    {canBypassPhoneVerification && (
                      <p className="success-text">Admin/staff checkout bypass is enabled.</p>
                    )}
                  </div>
                  <form className="phone-verification-card" onSubmit={changePassword}>
                    <div className="panel-heading">
                      <h3>Change password</h3>
                      <span className="status-pill is-muted">Current password</span>
                    </div>
                    <input
                      type="password"
                      value={changePasswordForm.currentPassword}
                      onChange={(event) => setChangePasswordForm((current) => ({ ...current, currentPassword: event.target.value }))}
                      placeholder="Current password"
                      required
                    />
                    <input
                      type="password"
                      value={changePasswordForm.newPassword}
                      onChange={(event) => setChangePasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
                      placeholder="New password"
                      required
                    />
                    <input
                      type="password"
                      value={changePasswordForm.confirmPassword}
                      onChange={(event) => setChangePasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
                      placeholder="Confirm new password"
                      required
                    />
                    <button
                      className="secondary-button"
                      type="submit"
                      disabled={!changePasswordForm.currentPassword}
                    >
                      Change password
                    </button>
                  </form>
                  <button className="secondary-button" type="button" onClick={() => setView('orders')}>
                    <PackageCheck size={18} />
                    My orders
                  </button>
                  <button className="secondary-button" type="button" onClick={logout}>
                    <LogOut size={18} />
                    Logout
                  </button>
                </div>
              )}
            </div>

            <AddressPanel
              addressForm={addressForm}
              addresses={addresses}
              authenticated={authenticated}
              deleteAddress={deleteAddress}
              saveAddress={saveAddress}
              setAddressForm={setAddressForm}
              setDefaultAddress={setDefaultAddress}
            />
          </section>
        )}

        {view === 'cart' && (
          <CartPanel
            activeCart={activeCart}
            activeSubtotal={activeSubtotal}
            authenticated={authenticated}
            changeCartQuantity={changeCartQuantity}
            clearCart={clearCart}
            itemImage={(variantId) => itemImage(products, variantId)}
            removeCartItem={removeCartItem}
            setView={setView}
          />
        )}

        {view === 'checkout' && (
          <CheckoutPanel
            activeCart={activeCart}
            activeSubtotal={activeSubtotal}
            addresses={addresses}
            authenticated={authenticated}
            authUser={authUser}
            calculateShipping={calculateShipping}
            canBypassPhoneVerification={canBypassPhoneVerification}
            checkout={checkout}
            checkoutForm={checkoutForm}
            loadShippingServices={loadShippingServices}
            selectedShippingService={selectedShippingService}
            setCheckoutForm={setCheckoutForm}
            setSelectedShippingService={setSelectedShippingService}
            setShippingFee={setShippingFee}
            setView={setView}
            shippingFee={shippingFee}
            shippingServices={shippingServices}
            validateVoucher={validateVoucher}
            voucherValidation={voucherValidation}
          />
        )}

        {view === 'orders' && (
          <OrdersPanel authenticated={authenticated} cancelOrder={cancelOrder} loadOrders={loadOrders} orders={orders} />
        )}

        {view === 'carrier' && isCarrier && (
          <CarrierPanel />
        )}

        {view === 'wishlist' && (
          <WishlistPanel
            addToCart={addToCart}
            authenticated={authenticated}
            toggleWishlist={toggleWishlist}
            wishlist={wishlist}
          />
        )}

        {view === 'admin' && canAccessAdmin && (
          <AdminPanel
            adminOrders={adminOrders}
            adminStatus={adminStatus}
            brands={brands}
            canManageUsersAndCarriers={isAdmin}
            categories={categories}
            products={products}
            reloadCatalog={loadCatalog}
            stores={stores}
            loadAdminOrders={loadAdminOrders}
            setAdminStatus={setAdminStatus}
            updateAdminOrder={updateAdminOrder}
          />
        )}
      </main>
    </div>
  )
}

function CartPanel({ activeCart, activeSubtotal, authenticated, changeCartQuantity, clearCart, itemImage, removeCartItem, setView }) {
  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>{authenticated ? 'Backend cart' : 'Local cart'}</h2>
        <button className="secondary-button" type="button" onClick={clearCart} disabled={activeCart.length === 0}>
          <Trash2 size={16} />
          Clear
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
                SKU {item.sku ?? 'N/A'} · Size {item.variantSize ?? 'N/A'} · Store {item.storeCode ?? item.storeId ?? 'N/A'}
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
            <button type="button" className="icon-button" onClick={() => removeCartItem(item)} title="Remove">
              <Trash2 size={16} />
            </button>
          </article>
        ))}
      </div>
      <div className="cart-total">
        <span>Subtotal</span>
        <strong>{formatMoney(activeSubtotal)}</strong>
      </div>
      <button className="primary-button" type="button" onClick={() => setView('checkout')} disabled={activeCart.length === 0}>
        Checkout
      </button>
    </section>
  )
}

function CheckoutPanel({
  activeCart,
  activeSubtotal,
  addresses,
  authenticated,
  authUser,
  calculateShipping,
  canBypassPhoneVerification,
  checkout,
  checkoutForm,
  loadShippingServices,
  selectedShippingService,
  setCheckoutForm,
  setSelectedShippingService,
  setShippingFee,
  setView,
  shippingFee,
  shippingServices,
  validateVoucher,
  voucherValidation,
}) {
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
          <h2>Checkout</h2>
          {!authenticated && <span>Login required</span>}
          {phoneVerificationRequired && <span>Phone verify required</span>}
        </div>
        <div className="checkout-steps" aria-label="Checkout steps">
          <span className="active">1. Method</span>
          <span className={checkoutForm.deliveryMethod === 'SHIP_TO_HOME' && shippingFee ? 'active' : ''}>2. Shipping</span>
          <span className={voucherValidation ? 'active' : ''}>3. Voucher</span>
          <span className={checkoutForm.paymentMethod ? 'active' : ''}>4. Payment</span>
          <span>5. Review</span>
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
            Pickup at store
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
            Ship to home
          </label>
          {checkoutForm.deliveryMethod === 'PICKUP_AT_STORE' && (
            <p className={pickupStoreReady ? 'success-text' : 'danger-text'}>
              {pickupStoreReady
                ? `Pickup store: ${pickupStoreLabel}`
                : 'Pickup requires all checkout items from one store.'}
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
                <option value="">Select address</option>
                {addresses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.receiverName} · {item.detailAddress}
                  </option>
                ))}
              </select>
              <button className="secondary-button" type="button" onClick={loadShippingServices}>
                <Truck size={16} />
                Load GHN services
              </button>
              <select
                value={selectedShippingService}
                onChange={(event) => {
                  setSelectedShippingService(event.target.value)
                  setShippingFee(null)
                }}
              >
                <option value="">Use backend default service type</option>
                {shippingServices.map((service) => (
                  <option key={service.serviceId ?? service.shortName} value={service.serviceId ?? ''}>
                    {service.shortName || service.name || `Service ${service.serviceId}`} · ID {service.serviceId} · Type{' '}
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
            placeholder="Order note"
          />
          <div className="inline-field">
            <input
              value={checkoutForm.voucherCode}
              onChange={(event) => setCheckoutForm((current) => ({ ...current, voucherCode: event.target.value.toUpperCase() }))}
              placeholder="Voucher code"
            />
            <button className="secondary-button" type="button" onClick={validateVoucher}>
              Apply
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
                ? 'Internal shipping: free same-province delivery.'
                : `Shipping provider ${shippingFee.provider || 'GHN'}: ${formatMoney(shippingFee.shippingFee)}`}
            </p>
          )}
          {phoneVerificationRequired && <p className="danger-text">Verify phone in Account before checkout.</p>}
          <button className="secondary-button" type="button" onClick={calculateShipping}>
            <Truck size={16} />
            Calculate shipping
          </button>
          <button
            className="primary-button"
            type="button"
            onClick={checkout}
            disabled={!authenticated || activeCart.length === 0 || phoneVerificationRequired || !pickupStoreReady}
          >
            Place order
          </button>
          {!authenticated && (
            <button className="secondary-button" type="button" onClick={() => setView('account')}>
              Login first
            </button>
          )}
        </div>
      </div>
      <div className="panel">
        <h2>Summary</h2>
        <div className="summary-list">
          <span>Items</span>
          <strong>{activeCart.length}</strong>
          <span>Subtotal</span>
          <strong>{formatMoney(activeSubtotal)}</strong>
          <span>Shipping</span>
          <strong>{formatMoney(shippingAmount)}</strong>
          <span>Voucher</span>
          <strong>-{formatMoney(discountAmount)}</strong>
          <span>Total</span>
          <strong>{formatMoney(activeSubtotal + shippingAmount - discountAmount)}</strong>
        </div>
      </div>
    </section>
  )
}

function AddressPanel({ addressForm, addresses, authenticated, deleteAddress, saveAddress, setAddressForm, setDefaultAddress }) {
  const [provinces, setProvinces] = useState([])
  const [districts, setDistricts] = useState([])
  const [wards, setWards] = useState([])

  function handleSaveAddress(event) {
    const province = provinces.find((item) => String(provinceIdOf(item)) === String(addressForm.provinceId))
    const district = districts.find((item) => String(districtIdOf(item)) === String(addressForm.districtId))
    const ward = wards.find((item) => String(wardCodeOf(item)) === String(addressForm.wardCode))

    saveAddress(event, {
      ...addressForm,
      provinceName: provinceNameOf(province) || addressForm.provinceName,
      districtName: districtNameOf(district) || addressForm.districtName,
      wardName: wardNameOf(ward) || addressForm.wardName,
    })
  }

  useEffect(() => {
    let ignore = false
    async function loadProvinces() {
      try {
        const data = await ghnApi.getProvinces()
        if (!ignore) setProvinces(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setProvinces(fallbackGhnProvinces)
      }
    }
    loadProvinces()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false
    async function loadDistricts() {
      if (!addressForm.provinceId) {
        setDistricts([])
        return
      }
      try {
        const data = await ghnApi.getDistricts(addressForm.provinceId)
        if (!ignore) setDistricts(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setDistricts(fallbackGhnDistricts)
      }
    }
    loadDistricts()
    return () => {
      ignore = true
    }
  }, [addressForm.provinceId])

  useEffect(() => {
    let ignore = false
    async function loadWards() {
      if (!addressForm.districtId) {
        setWards([])
        return
      }
      try {
        const data = await ghnApi.getWards(addressForm.districtId)
        if (!ignore) setWards(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setWards(fallbackGhnWards)
      }
    }
    loadWards()
    return () => {
      ignore = true
    }
  }, [addressForm.districtId])

  return (
    <div className="panel">
      <div className="panel-heading">
        <h2>Addresses</h2>
        <span>{addresses.length}</span>
      </div>
      <form className="form-grid address-grid" onSubmit={handleSaveAddress}>
        <input
          value={addressForm.receiverName}
          onChange={(event) => setAddressForm((current) => ({ ...current, receiverName: event.target.value }))}
          placeholder="Receiver name"
          required
        />
        <input
          value={addressForm.receiverPhone}
          onChange={(event) => setAddressForm((current) => ({ ...current, receiverPhone: event.target.value }))}
          placeholder="Phone, e.g. 0901234567"
          required
        />
        <select
          value={addressForm.provinceId}
          onChange={(event) => {
            const province = provinces.find((item) => String(provinceIdOf(item)) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              provinceId: provinceIdOf(province),
              provinceName: provinceNameOf(province),
              districtId: '',
              districtName: '',
              wardCode: '',
              wardName: '',
            }))
          }}
          required
        >
          <option value="">Province</option>
          {provinces.map((item) => (
            <option key={provinceIdOf(item)} value={provinceIdOf(item)}>{provinceNameOf(item)}</option>
          ))}
        </select>
        <select
          value={addressForm.districtId}
          onChange={(event) => {
            const district = districts.find((item) => String(districtIdOf(item)) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              districtId: districtIdOf(district),
              districtName: districtNameOf(district),
              wardCode: '',
              wardName: '',
            }))
          }}
          required
        >
          <option value="">District</option>
          {districts.map((item) => (
            <option key={districtIdOf(item)} value={districtIdOf(item)}>{districtNameOf(item)}</option>
          ))}
        </select>
        <select
          value={addressForm.wardCode}
          onChange={(event) => {
            const ward = wards.find((item) => String(wardCodeOf(item)) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              wardCode: wardCodeOf(ward),
              wardName: wardNameOf(ward),
            }))
          }}
          required
        >
          <option value="">Ward</option>
          {wards.map((item) => (
            <option key={wardCodeOf(item)} value={wardCodeOf(item)}>{wardNameOf(item)}</option>
          ))}
        </select>
        <input
          className="full-span"
          value={addressForm.detailAddress}
          onChange={(event) => setAddressForm((current) => ({ ...current, detailAddress: event.target.value }))}
          placeholder="Detail address"
          required
        />
        <button className="primary-button full-span" type="submit" disabled={!authenticated}>
          <MapPin size={18} />
          Save address
        </button>
      </form>
      <div className="compact-list">
        {addresses.map((item) => (
          <article className="compact-item" key={item.id}>
            <Home size={18} />
            <div>
              <h3>
                {item.receiverName} {item.defaultAddress && <span>Default</span>}
              </h3>
              <p>
                {item.receiverPhone} · {item.detailAddress}, {item.wardName}, {item.districtName}, {item.provinceName}
              </p>
            </div>
            <button type="button" className="secondary-button" onClick={() => setDefaultAddress(item.id)}>
              Default
            </button>
            <button type="button" className="icon-button" onClick={() => deleteAddress(item.id)}>
              <Trash2 size={16} />
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}

function OrdersPanel({ authenticated, cancelOrder, loadOrders, orders }) {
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
        <h2>My orders</h2>
        <div className="inline-actions">
          <input
            className="admin-search-input"
            value={orderSearch}
            onChange={(event) => {
              setOrderSearch(event.target.value)
              setOrderPage(1)
            }}
            placeholder="Search orders by id, receiver, phone"
          />
          <select
            value={orderStatusFilter}
            onChange={(event) => {
              setOrderStatusFilter(event.target.value)
              setOrderPage(1)
            }}
          >
            <option value="">All statuses</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <button className="secondary-button" type="button" onClick={loadOrders} disabled={!authenticated}>
            <RefreshCw size={16} />
            Reload
          </button>
        </div>
      </div>
      {!authenticated && <p className="empty-state">Đăng nhập để xem đơn hàng.</p>}
      <div className="order-filter-grid">
        <select value={orderDeliveryFilter} onChange={(event) => {
          setOrderDeliveryFilter(event.target.value)
          setOrderPage(1)
        }}>
          <option value="">All delivery methods</option>
          {deliveryMethods.map((method) => (
            <option key={method} value={method}>{method}</option>
          ))}
        </select>
        <select value={orderPaymentFilter} onChange={(event) => {
          setOrderPaymentFilter(event.target.value)
          setOrderPage(1)
        }}>
          <option value="">All payment methods</option>
          {paymentMethods.map((method) => (
            <option key={method} value={method}>{method}</option>
          ))}
        </select>
        <input type="date" value={orderDateFrom} onChange={(event) => {
          setOrderDateFrom(event.target.value)
          setOrderPage(1)
        }} aria-label="Order date from" />
        <input type="date" value={orderDateTo} onChange={(event) => {
          setOrderDateTo(event.target.value)
          setOrderPage(1)
        }} aria-label="Order date to" />
      </div>
      <div className="table-list">
        {filteredOrders.length === 0 && authenticated && <p className="empty-state">No orders matched this filter.</p>}
        {pagedOrders.pageItems.map((order) => (
          <article className="order-card" key={order.id}>
            <div>
              <h3>{order.id}</h3>
              <p>
                {order.deliveryMethod} · {new Date(order.createdAt).toLocaleString('vi-VN')}
              </p>
            </div>
            <span className={`status-pill ${statusTone(order.status)}`}>{order.status}</span>
            <strong>{formatMoney(order.totalAmount)}</strong>
            <button
              className="secondary-button"
              type="button"
              onClick={() => cancelOrder(order.id)}
              disabled={!['PENDING_PAYMENT', 'PAID', 'PROCESSING'].includes(order.status)}
            >
              Cancel
            </button>
          </article>
        ))}
      </div>
      <PaginationControls
        currentPage={pagedOrders.currentPage}
        label={`${filteredOrders.length} orders`}
        setPage={setOrderPage}
        totalPages={pagedOrders.totalPages}
      />
    </section>
  )
}

function WishlistPanel({ addToCart, authenticated, toggleWishlist, wishlist }) {
  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>Wishlist</h2>
        <span>{wishlist.length} products</span>
      </div>
      {!authenticated && <p className="empty-state">ÄÄƒng nháº­p Ä‘á»ƒ dÃ¹ng wishlist.</p>}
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
                <p className="product-meta">{product?.category?.name ?? 'Jewelry'}</p>
                <h2>{product?.name}</h2>
                <div className="product-row">
                  <strong>{variant ? formatMoney(variant.price) : 'Contact'}</strong>
                  <button type="button" onClick={() => toggleWishlist(product.id)} title="Remove wishlist">
                    <Heart size={17} fill="currentColor" />
                  </button>
                  <button type="button" onClick={() => addToCart(product)} title="Add to cart">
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

function CarrierPanel() {
  const [profile, setProfile] = useState(null)
  const [profileForm, setProfileForm] = useState(emptyCarrierForm)
  const [carrierProvinces, setCarrierProvinces] = useState([])
  const [carrierDistricts, setCarrierDistricts] = useState([])
  const [shipments, setShipments] = useState([])
  const [shipmentStatusFilter, setShipmentStatusFilter] = useState('')
  const [status, setStatus] = useState('')
  const filteredShipments = useMemo(
    () => shipments.filter((shipment) => !shipmentStatusFilter || shipment.shippingStatus === shipmentStatusFilter),
    [shipmentStatusFilter, shipments],
  )
  const carrierShipmentStatuses = useMemo(() => uniqueOrderValues(shipments, 'shippingStatus'), [shipments])

  const loadProfile = useCallback(async () => {
    const data = await carrierApi.getProfile()
    setProfile(data)
    setProfileForm(carrierToForm(data))
  }, [])

  const loadShipments = useCallback(async () => {
    try {
      const [profileResult, shipmentResult] = await Promise.allSettled([
        loadProfile(),
        carrierApi.getMyShipments(),
      ])
      if (shipmentResult.status === 'fulfilled') {
        setShipments(shipmentResult.value)
      } else {
        setShipments([])
      }
      if (profileResult.status === 'rejected' || shipmentResult.status === 'rejected') {
        throw profileResult.reason ?? shipmentResult.reason
      }
      setStatus('')
    } catch (error) {
      setShipments([])
      setStatus(getErrorMessage(error))
    }
  }, [loadProfile])

  async function saveProfile(event) {
    event.preventDefault()
    try {
      const updated = await carrierApi.updateProfile({
        ...profileForm,
        userId: profile?.userId ?? null,
        provinceId: profileForm.provinceId === '' ? null : Number(profileForm.provinceId),
        districtId: profileForm.districtId === '' ? null : Number(profileForm.districtId),
        maxActiveOrders: Number(profileForm.maxActiveOrders),
      })
      setProfile(updated)
      setProfileForm(carrierToForm(updated))
      setStatus('Carrier profile updated.')
    } catch (error) {
      setStatus(getErrorMessage(error))
    }
  }

  async function updateShipmentAction(action, successMessage) {
    try {
      await action()
      await loadShipments()
      setStatus(successMessage)
    } catch (error) {
      setStatus(getErrorMessage(error))
    }
  }

  useEffect(() => {
    queueMicrotask(loadShipments)
  }, [loadShipments])

  useEffect(() => {
    let ignore = false
    async function loadCarrierProvinces() {
      try {
        const data = await ghnApi.getProvinces()
        if (!ignore) setCarrierProvinces(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setCarrierProvinces(fallbackGhnProvinces)
      }
    }
    queueMicrotask(loadCarrierProvinces)
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false
    async function loadCarrierDistricts() {
      if (!profileForm.provinceId) {
        setCarrierDistricts([])
        return
      }
      try {
        const data = await ghnApi.getDistricts(profileForm.provinceId)
        if (!ignore) setCarrierDistricts(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setCarrierDistricts(fallbackGhnDistricts)
      }
    }
    queueMicrotask(loadCarrierDistricts)
    return () => {
      ignore = true
    }
  }, [profileForm.provinceId])

  return (
    <section className="two-column">
      <div className="panel">
        <div className="panel-heading">
          <h2>Carrier profile</h2>
          <span>{profile?.active === false ? 'Inactive' : 'Active'}</span>
        </div>
        {status && <p className={status.includes('updated') ? 'success-text' : 'danger-text'}>{status}</p>}
        <form className="form-grid" onSubmit={saveProfile}>
          <input value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} placeholder="Carrier display name" required />
          <input value={profileForm.phone} onChange={(event) => setProfileForm((current) => ({ ...current, phone: event.target.value }))} placeholder="Carrier phone" required />
          <select
            value={profileForm.provinceId}
            onChange={(event) => {
              const province = carrierProvinces.find((item) => String(item.ProvinceID) === event.target.value)
              setProfileForm((current) => ({
                ...current,
                provinceId: event.target.value,
                provinceName: province?.ProvinceName ?? '',
                districtId: '',
                districtName: '',
              }))
            }}
          >
            <option value="">Carrier province</option>
            {carrierProvinces.map((item) => (
              <option key={item.ProvinceID} value={item.ProvinceID}>{item.ProvinceName}</option>
            ))}
          </select>
          <select
            value={profileForm.districtId}
            onChange={(event) => {
              const district = carrierDistricts.find((item) => String(item.DistrictID) === event.target.value)
              setProfileForm((current) => ({
                ...current,
                districtId: event.target.value,
                districtName: district?.DistrictName ?? '',
              }))
            }}
          >
            <option value="">Carrier district</option>
            {carrierDistricts.map((item) => (
              <option key={item.DistrictID} value={item.DistrictID}>{item.DistrictName}</option>
            ))}
          </select>
          <input type="number" min="1" value={profileForm.maxActiveOrders} onChange={(event) => setProfileForm((current) => ({ ...current, maxActiveOrders: event.target.value }))} placeholder="Max active orders" required />
          <button className="secondary-button" type="submit">Save profile</button>
        </form>
      </div>
      <div className="panel">
        <div className="panel-heading">
          <h2>Carrier shipments</h2>
          <div className="inline-actions">
            <select value={shipmentStatusFilter} onChange={(event) => setShipmentStatusFilter(event.target.value)}>
              <option value="">All statuses</option>
              {carrierShipmentStatuses.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            <button className="secondary-button" type="button" onClick={loadShipments}>
              <RefreshCw size={16} />
              Reload
            </button>
          </div>
        </div>
        <div className="table-list">
          {filteredShipments.length === 0 && <p className="empty-state">No shipments matched this filter.</p>}
          {filteredShipments.map((shipment) => (
            <article className="order-card carrier-shipment-card" key={shipment.assignmentId}>
              <div>
                <h3>{shipment.orderId}</h3>
                <p>{shipment.receiverName || 'N/A'} - {shipment.receiverPhone || 'N/A'}</p>
                <p>{shipment.shippingAddress || 'No shipping address'}</p>
                {shipment.orderNote && <p>Note: {shipment.orderNote}</p>}
              </div>
              <div>
                <span className="status-pill is-active">{shipment.shippingStatus}</span>
                <p>{shipment.assignmentStatus} - {shipment.provider}</p>
              </div>
              <div>
                <strong>{formatMoney(shipment.totalAmount)}</strong>
                <p>{shipment.paymentMethod || 'N/A'} / {shipment.paymentStatus || 'N/A'}</p>
                <p className={shipment.codRequired ? 'danger-text' : 'success-text'}>
                  {shipment.codRequired ? `Collect ${formatMoney(shipment.collectAmount)}` : 'No cash collection'}
                </p>
              </div>
              <div>
                <p>Ship fee {formatMoney(shipment.shipmentShippingFee ?? shipment.orderShippingFee)}</p>
                <p>{new Date(shipment.orderCreatedAt).toLocaleString('vi-VN')}</p>
                {shipment.orderStatus === 'READY_FOR_PICKUP' && shipment.shippingStatus === 'READY_FOR_PICKUP' && shipment.assignmentStatus === 'ASSIGNED' && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => updateShipmentAction(() => carrierApi.markPickedUp(shipment.assignmentId), 'Shipment picked up.')}
                  >
                    Pick up
                  </button>
                )}
                {shipment.orderStatus === 'READY_FOR_PICKUP' && shipment.shippingStatus === 'READY_FOR_PICKUP' && shipment.assignmentStatus === 'ACCEPTED' && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => updateShipmentAction(() => carrierApi.markDelivered(shipment.assignmentId), 'Shipment is now shipping.')}
                  >
                    Delivery
                  </button>
                )}
                {shipment.orderStatus === 'SHIPPING' && shipment.shippingStatus === 'SHIPPING' && shipment.assignmentStatus === 'ACCEPTED' && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => updateShipmentAction(() => carrierApi.markCompleted(shipment.assignmentId), 'Shipment completed.')}
                  >
                    Completed
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function AdminPanel({
  adminOrders,
  adminStatus,
  brands,
  canManageUsersAndCarriers,
  categories,
  loadAdminOrders,
  products,
  reloadCatalog,
  setAdminStatus,
  stores,
  updateAdminOrder,
}) {
  const [adminMessage, setAdminMessage] = useState('')
  const [catalogImporting, setCatalogImporting] = useState(false)
  const [dashboard, setDashboard] = useState(null)
  const [users, setUsers] = useState([])
  const [userStatusFilter, setUserStatusFilter] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [userPage, setUserPage] = useState(1)
  const [storeProvinces, setStoreProvinces] = useState([])
  const [carrierDistricts, setCarrierDistricts] = useState([])
  const [inventoryBrandFilter, setInventoryBrandFilter] = useState('all')
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('all')
  const [inventoryProductId, setInventoryProductId] = useState('')
  const [variantInventory, setVariantInventory] = useState([])
  const [brandForm, setBrandForm] = useState({ name: '', slug: '', description: '', active: true })
  const [categoryForm, setCategoryForm] = useState({ name: '', slug: '', description: '', active: true })
  const [inventoryForm, setInventoryForm] = useState({ productVariantId: '', storeId: '', quantity: 1, note: '' })
  const [voucherForm, setVoucherForm] = useState(emptyVoucherForm)
  const [vouchers, setVouchers] = useState([])
  const [carrierForm, setCarrierForm] = useState(emptyCarrierForm)
  const [carriers, setCarriers] = useState([])
  const [selectedCarrierId, setSelectedCarrierId] = useState('')
  const [adminOrderSearch, setAdminOrderSearch] = useState('')
  const [adminOrderDeliveryFilter, setAdminOrderDeliveryFilter] = useState('')
  const [adminOrderPaymentFilter, setAdminOrderPaymentFilter] = useState('')
  const [adminOrderDateFrom, setAdminOrderDateFrom] = useState('')
  const [adminOrderDateTo, setAdminOrderDateTo] = useState('')
  const [adminOrderPage, setAdminOrderPage] = useState(1)
  const catalogImportInputRef = useRef(null)
  const userStatuses = ['ACTIVE', 'INACTIVE', 'TEMP_LOCKED', 'BANNED']
  const catalogBars = [
    { label: 'Products', total: dashboard?.totalProducts, active: dashboard?.activeProducts },
    { label: 'Variants', total: dashboard?.totalVariants, active: dashboard?.activeVariants },
    { label: 'Brands', total: dashboard?.totalBrands, active: dashboard?.activeBrands },
    { label: 'Categories', total: dashboard?.totalCategories, active: dashboard?.activeCategories },
  ]
  const userBars = userStatuses.map((status) => ({
    label: status.replace('_', ' '),
    value: dashboard?.usersByStatus?.[status] ?? 0,
  }))
  const maxUsersByStatus = Math.max(...userBars.map((item) => Number(item.value)), 1)
  const inventoryProducts = products.filter((product) => {
    const brandMatch = inventoryBrandFilter === 'all' || product.brand?.id === inventoryBrandFilter
    const categoryMatch = inventoryCategoryFilter === 'all' || product.category?.id === inventoryCategoryFilter
    return brandMatch && categoryMatch
  })
  const inventoryProduct = products.find((product) => product.id === inventoryProductId)
  const inventoryVariant = inventoryProduct?.variants?.find((variant) => variant.id === inventoryForm.productVariantId)
  const selectedStoreStock = variantInventory.find((item) => item.storeId === inventoryForm.storeId)
  const totalVariantStock = variantInventory.reduce((sum, item) => sum + Number(item.quantityAvailable ?? 0), 0)
  const filteredUsers = useMemo(() => users.filter((user) => matchesAdminSearch(user, userSearch)), [userSearch, users])
  const pagedUsers = useMemo(() => paginateItems(filteredUsers, userPage), [filteredUsers, userPage])
  const filteredAdminOrders = useMemo(
    () =>
      adminOrders.filter((order) =>
        matchesOrderFilters(order, {
          dateFrom: adminOrderDateFrom,
          dateTo: adminOrderDateTo,
          deliveryMethod: adminOrderDeliveryFilter,
          paymentMethod: adminOrderPaymentFilter,
          search: adminOrderSearch,
          status: adminStatus,
        }),
      ),
    [adminOrderDateFrom, adminOrderDateTo, adminOrderDeliveryFilter, adminOrderPaymentFilter, adminOrderSearch, adminOrders, adminStatus],
  )
  const pagedAdminOrders = useMemo(() => paginateItems(filteredAdminOrders, adminOrderPage), [adminOrderPage, filteredAdminOrders])
  const adminDeliveryMethods = useMemo(() => uniqueOrderValues(adminOrders, 'deliveryMethod'), [adminOrders])
  const adminPaymentMethods = useMemo(() => uniqueOrderValues(adminOrders, 'paymentMethod'), [adminOrders])
  const carrierUsers = useMemo(() => users.filter((user) => user.roles?.includes('ROLE_CARRIER')), [users])

  const loadDashboard = useCallback(async () => {
    try {
      setDashboard(await adminApi.getDashboard())
    } catch (error) {
      setAdminMessage(getErrorMessage(error))
    }
  }, [])

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await adminApi.getUsers(userStatusFilter))
    } catch (error) {
      setUsers([])
      setAdminMessage(getErrorMessage(error))
    }
  }, [userStatusFilter])

  const loadVouchers = useCallback(async () => {
    try {
      setVouchers(await voucherApi.getVouchers(true))
    } catch (error) {
      setVouchers([])
      setAdminMessage(getErrorMessage(error))
    }
  }, [])

  const loadCarriers = useCallback(async () => {
    try {
      setCarriers(await adminApi.getCarriers())
    } catch (error) {
      setCarriers([])
      setAdminMessage(getErrorMessage(error))
    }
  }, [])

  useEffect(() => {
    queueMicrotask(() => {
      loadDashboard()
      loadVouchers()
      loadAdminOrders()
      if (canManageUsersAndCarriers) {
        loadUsers()
        loadCarriers()
      }
    })
  }, [canManageUsersAndCarriers, loadAdminOrders, loadCarriers, loadDashboard, loadUsers, loadVouchers])

  useEffect(() => {
    let ignore = false
    async function loadStoreProvinces() {
      try {
        const data = await ghnApi.getProvinces()
        if (!ignore) setStoreProvinces(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setStoreProvinces(fallbackGhnProvinces)
      }
    }
    loadStoreProvinces()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false
    async function loadCarrierDistricts() {
      if (!carrierForm.provinceId) {
        setCarrierDistricts([])
        return
      }
      try {
        const data = await ghnApi.getDistricts(carrierForm.provinceId)
        if (!ignore) setCarrierDistricts(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setCarrierDistricts(fallbackGhnDistricts)
      }
    }
    queueMicrotask(loadCarrierDistricts)
    return () => {
      ignore = true
    }
  }, [carrierForm.provinceId])

  useEffect(() => {
    let ignore = false
    async function loadVariantStock() {
      if (!inventoryForm.productVariantId) {
        setVariantInventory([])
        return
      }
      try {
        const data = await catalogApi.getInventoryByVariant(inventoryForm.productVariantId)
        if (!ignore) setVariantInventory(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setVariantInventory([])
      }
    }
    loadVariantStock()
    return () => {
      ignore = true
    }
  }, [inventoryForm.productVariantId])

  async function runAdminAction(action, successMessage) {
    try {
      await action()
      setAdminMessage(successMessage)
      const reloads = [loadDashboard(), loadVouchers(), reloadCatalog()]
      if (canManageUsersAndCarriers) {
        reloads.push(loadCarriers(), loadUsers())
      }
      await Promise.allSettled(reloads)
    } catch (error) {
      setAdminMessage(getErrorMessage(error))
    }
  }

  function updateVoucherType(discountType) {
    setVoucherForm((current) => ({
      ...current,
      discountType,
      discountValue: '',
      maxDiscountAmount: '',
    }))
  }

  function createVoucher() {
    return voucherApi.create(buildVoucherPayload(voucherForm))
  }

  function toggleVoucherActive(voucher) {
    return voucherApi.update(voucher.id, buildVoucherPayload({
      ...voucher,
      active: voucher.active === false,
    }))
  }

  function buildCarrierPayload() {
    return {
      userId: carrierForm.userId || null,
      name: carrierForm.name.trim(),
      phone: carrierForm.phone.trim(),
      provinceId: carrierForm.provinceId === '' ? null : Number(carrierForm.provinceId),
      provinceName: carrierForm.provinceName.trim(),
      districtId: carrierForm.districtId === '' ? null : Number(carrierForm.districtId),
      districtName: carrierForm.districtName.trim(),
      maxActiveOrders: Number(carrierForm.maxActiveOrders),
      active: carrierForm.active,
    }
  }

  function selectCarrier(carrier) {
    setSelectedCarrierId(carrier?.id ?? '')
    setCarrierForm(carrier ? carrierToForm(carrier) : emptyCarrierForm)
  }

  async function handleCatalogImport(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setCatalogImporting(true)
    try {
      const result = await catalogApi.importCatalog(file)
      setAdminMessage(formatCatalogImportMessage(result))
      await Promise.allSettled([loadDashboard(), reloadCatalog()])
    } catch (error) {
      setAdminMessage(getErrorMessage(error))
    } finally {
      setCatalogImporting(false)
    }
  }

  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>ADMIN DASHBOARD</h2>
        <div className="inline-actions">
          <input
            className="admin-search-input"
            value={adminOrderSearch}
            onChange={(event) => {
              setAdminOrderSearch(event.target.value)
              setAdminOrderPage(1)
            }}
            placeholder="Search orders by id, receiver, phone"
          />
          <select
            value={adminStatus}
            onChange={(event) => {
              setAdminStatus(event.target.value)
              setAdminOrderPage(1)
            }}
          >
            <option value="">All statuses</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <button className="secondary-button" type="button" onClick={loadAdminOrders}>
            <Settings size={16} />
            Load
          </button>
        </div>
      </div>
      {adminMessage && <p className="success-text">{adminMessage}</p>}
      <div className="admin-dashboard-grid">
        <div className="metric-card revenue-card">
          <CircleDollarSign size={28} />
          <span>Total revenue</span>
          <strong>{formatMoney(dashboard?.totalRevenue ?? 0)}</strong>
          <p>Today: {formatMoney(dashboard?.todayRevenue ?? 0)}</p>
        </div>
        <MetricCard icon={PackageCheck} label="Orders" value={dashboard?.totalOrders ?? 0} detail={`${dashboard?.completedOrders ?? 0} completed`} />
        <MetricCard icon={ShoppingBag} label="Processing" value={dashboard?.processingOrders ?? 0} detail={`${dashboard?.pendingPaymentOrders ?? 0} pending payment`} />
        <MetricCard icon={UsersRound} label="Users" value={dashboard?.totalUsers ?? 0} detail={`${dashboard?.usersByStatus?.ACTIVE ?? 0} active`} />
        <div className="admin-visual wide-admin-card">
          <div className="panel-heading">
            <h3>Catalog health</h3>
            <span>Active vs total</span>
          </div>
          <div className="bar-list">
            {catalogBars.map((item) => {
              const total = Number(item.total ?? 0)
              const active = Number(item.active ?? 0)
              const width = total > 0 ? Math.round((active / total) * 100) : 0
              return (
                <div className="bar-row" key={item.label}>
                  <span>{item.label}</span>
                  <div className="bar-track"><i style={{ width: `${width}%` }} /></div>
                  <strong>{active}/{total}</strong>
                </div>
              )
            })}
          </div>
        </div>
        <div className="admin-visual">
          <div className="panel-heading">
            <h3>User status</h3>
            <span>{dashboard?.totalUsers ?? 0} total</span>
          </div>
          <div className="vertical-chart">
            {userBars.map((item) => (
              <div className="chart-column" key={item.label}>
                <div><span style={{ height: `${Math.max((Number(item.value) / maxUsersByStatus) * 100, 8)}%` }} /></div>
                <strong>{item.value}</strong>
                <small>{item.label}</small>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="admin-management-grid">
        {canManageUsersAndCarriers && (
        <section className="admin-panel-block">
          <div className="panel-heading">
            <h3>User management</h3>
            <div className="inline-actions">
              <input
                className="admin-search-input"
                value={userSearch}
                onChange={(event) => {
                  setUserSearch(event.target.value)
                  setUserPage(1)
                }}
                placeholder="Search user by name, email, or id"
              />
              <select
                value={userStatusFilter}
                onChange={(event) => {
                  setUserStatusFilter(event.target.value)
                  setUserPage(1)
                }}
              >
                <option value="">All users</option>
                {userStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
              <button className="secondary-button" type="button" onClick={loadUsers}>
                <RefreshCw size={16} />
                Load
              </button>
            </div>
          </div>
          <div className="admin-table">
            <div className="admin-table-head user-table-grid">
              <span>User</span><span>Status</span><span>Roles</span><span>Actions</span>
            </div>
            {filteredUsers.length === 0 && <p className="empty-state">No users matched this filter.</p>}
            {pagedUsers.pageItems.map((user) => {
              const roles = user.roles ?? []
              const isAdminUser = roles.includes('ROLE_ADMIN')
              const isStaffUser = roles.includes('ROLE_STAFF')
              const isCarrierUser = roles.includes('ROLE_CARRIER')
              return (
                <article className="admin-table-row user-table-grid" key={user.id}>
                  <div>
                    <strong>{user.email}</strong>
                    <p>{user.name || user.id}</p>
                  </div>
                  <span className={`status-pill ${user.status === 'ACTIVE' ? 'is-success' : user.status === 'BANNED' ? 'is-muted' : 'is-pending'}`}>
                    {user.status}
                  </span>
                <p>{roles.join(', ') || 'No roles'}</p>
                <div className="row-actions">
                    {isAdminUser ? (
                      <span className="role-lock status-lock">Status locked</span>
                    ) : (
                      <select value={user.status} onChange={(event) => runAdminAction(() => adminApi.updateUserStatus(user.id, event.target.value), 'User status updated.')}>
                        {userStatuses.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    )}
                    <button className="secondary-button" type="button" onClick={() => runAdminAction(() => adminApi.logoutUserDevices(user.id), 'User sessions revoked.')}>
                      <LogOut size={15} />
                    </button>
                    {isAdminUser ? (
                      <span className="role-lock">Admin locked</span>
                    ) : (
                      <>
                        <button
                          className={isStaffUser ? 'danger-button role-action' : 'secondary-button role-action'}
                          type="button"
                          onClick={() =>
                            runAdminAction(
                              () => adminApi.updateUserRole(user.id, 'ROLE_STAFF', !isStaffUser),
                              isStaffUser ? 'Removed STAFF role.' : 'Added STAFF role.',
                            )
                          }
                        >
                          {isStaffUser ? 'Remove STAFF' : 'Add STAFF'}
                        </button>
                        <button
                          className={isCarrierUser ? 'danger-button role-action' : 'secondary-button role-action'}
                          type="button"
                          onClick={() =>
                            runAdminAction(
                              () => adminApi.updateUserRole(user.id, 'ROLE_CARRIER', !isCarrierUser),
                              isCarrierUser ? 'Removed CARRIER role.' : 'Added CARRIER role.',
                            )
                          }
                        >
                          {isCarrierUser ? 'Remove CARRIER' : 'Add CARRIER'}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
          <PaginationControls
            currentPage={pagedUsers.currentPage}
            label={`${filteredUsers.length} users`}
            setPage={setUserPage}
            totalPages={pagedUsers.totalPages}
          />
          <button
            className="danger-button"
            type="button"
            onClick={() => {
              if (window.confirm('Logout all users from every device?')) {
                runAdminAction(() => adminApi.logoutAllUsers(), 'All user sessions revoked.')
              }
            }}
          >
            <Ban size={16} />
            Logout all users
          </button>
        </section>
        )}

        {canManageUsersAndCarriers && (
        <section className="admin-panel-block carrier-admin-panel">
          <div className="panel-heading">
            <h3>Carrier management</h3>
            <button className="secondary-button" type="button" onClick={loadCarriers}>
              <RefreshCw size={16} />
              Load
            </button>
          </div>
          <form
            className="form-grid"
            onSubmit={(event) => {
              event.preventDefault()
              runAdminAction(
                async () => {
                  if (selectedCarrierId) {
                    await adminApi.updateCarrier(selectedCarrierId, buildCarrierPayload())
                  } else {
                    await adminApi.createCarrier(buildCarrierPayload())
                  }
                  selectCarrier(null)
                },
                selectedCarrierId ? 'Carrier updated.' : 'Carrier created.',
              )
            }}
          >
            <select
              value={selectedCarrierId}
              onChange={(event) => {
                const carrier = carriers.find((item) => item.id === event.target.value)
                selectCarrier(carrier)
              }}
            >
              <option value="">New carrier profile</option>
              {carriers.map((carrier) => (
                <option key={carrier.id} value={carrier.id}>
                  {carrier.name} - {carrier.phone}
                </option>
              ))}
            </select>
            <select value={carrierForm.userId} onChange={(event) => setCarrierForm((current) => ({ ...current, userId: event.target.value }))}>
              <option value="">No linked user</option>
              {carrierUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.email} - {user.name || user.id}
                </option>
              ))}
            </select>
            <input value={carrierForm.name} onChange={(event) => setCarrierForm((current) => ({ ...current, name: event.target.value }))} placeholder="Carrier display name" required />
            <input value={carrierForm.phone} onChange={(event) => setCarrierForm((current) => ({ ...current, phone: event.target.value }))} placeholder="Carrier phone" required />
            <select
              value={carrierForm.provinceId}
              onChange={(event) => {
                const province = storeProvinces.find((item) => String(item.ProvinceID) === event.target.value)
                setCarrierForm((current) => ({
                  ...current,
                  provinceId: event.target.value,
                  provinceName: province?.ProvinceName ?? '',
                  districtId: '',
                  districtName: '',
                }))
              }}
            >
              <option value="">Carrier province</option>
              {storeProvinces.map((item) => (
                <option key={item.ProvinceID} value={item.ProvinceID}>{item.ProvinceName}</option>
              ))}
            </select>
            <select
              value={carrierForm.districtId}
              onChange={(event) => {
                const district = carrierDistricts.find((item) => String(item.DistrictID) === event.target.value)
                setCarrierForm((current) => ({
                  ...current,
                  districtId: event.target.value,
                  districtName: district?.DistrictName ?? '',
                }))
              }}
            >
              <option value="">Carrier district</option>
              {carrierDistricts.map((item) => (
                <option key={item.DistrictID} value={item.DistrictID}>{item.DistrictName}</option>
              ))}
            </select>
            <input type="number" min="1" value={carrierForm.maxActiveOrders} onChange={(event) => setCarrierForm((current) => ({ ...current, maxActiveOrders: event.target.value }))} placeholder="Max active orders" required />
            <label className="choice-row">
              <input type="checkbox" checked={carrierForm.active} onChange={(event) => setCarrierForm((current) => ({ ...current, active: event.target.checked }))} />
              <ToggleRight size={18} />
              Active carrier
            </label>
            <div className="inline-actions">
              <button className="secondary-button" type="submit">{selectedCarrierId ? 'Update carrier' : 'Create carrier'}</button>
              <button className="secondary-button" type="button" onClick={() => selectCarrier(null)}>Clear</button>
            </div>
          </form>
          <div className="voucher-list">
            {carriers.length === 0 && <p className="empty-state">No carriers loaded.</p>}
            {carriers.map((carrier) => (
              <article className="voucher-row carrier-row" key={carrier.id}>
                <div>
                  <strong>{carrier.name}</strong>
                  <p>{carrier.phone}</p>
                </div>
                <span>{carrier.userEmail || 'No linked user'}</span>
                <span>{carrier.provinceName || carrier.provinceId || 'Any province'}</span>
                <span>{carrier.currentAssignedOrders}/{carrier.maxActiveOrders} active</span>
                <div className="inline-actions">
                  <button className="secondary-button" type="button" onClick={() => selectCarrier(carrier)}>
                    Edit
                  </button>
                  <button
                    className={carrier.active ? 'toggle-button active' : 'toggle-button'}
                    type="button"
                    onClick={() => runAdminAction(() => adminApi.setCarrierActive(carrier.id, !carrier.active), 'Carrier status updated.')}
                  >
                    {carrier.active ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                    {carrier.active ? 'Active' : 'Inactive'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
        )}

        <section className="admin-panel-block">
          <div className="panel-heading">
            <h3>Catalog visibility</h3>
            <div className="inline-actions">
              <input
                ref={catalogImportInputRef}
                className="hidden-file-input"
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                onChange={handleCatalogImport}
              />
              <button
                className="secondary-button"
                type="button"
                disabled={catalogImporting}
                onClick={() => catalogImportInputRef.current?.click()}
              >
                <Upload size={16} />
                {catalogImporting ? 'Importing' : 'Import Excel'}
              </button>
              <button className="secondary-button" type="button" onClick={reloadCatalog}>
                <RefreshCw size={16} />
                Reload
              </button>
            </div>
          </div>
          <div className="catalog-admin-columns">
            <ActiveList title="Products" items={products} onToggle={(item) => runAdminAction(() => adminApi.setProductActive(item.id, item.active === false), 'Product visibility updated.')} />
            <ActiveList title="Brands" items={brands} onToggle={(item) => runAdminAction(() => adminApi.setBrandActive(item.id, item.active === false), 'Brand visibility updated.')} />
            <ActiveList title="Categories" items={categories} onToggle={(item) => runAdminAction(() => adminApi.setCategoryActive(item.id, item.active === false), 'Category visibility updated.')} />
          </div>
        </section>
      </div>

      <div className="admin-grid">
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault()
            runAdminAction(() => catalogApi.createBrand(brandForm), 'Brand created.')
          }}
        >
          <h3>Brand</h3>
          <input value={brandForm.name} onChange={(event) => setBrandForm((current) => ({ ...current, name: event.target.value }))} placeholder="Name" required />
          <input value={brandForm.slug} onChange={(event) => setBrandForm((current) => ({ ...current, slug: event.target.value }))} placeholder="Slug" required />
          <input value={brandForm.description} onChange={(event) => setBrandForm((current) => ({ ...current, description: event.target.value }))} placeholder="Description" />
          <button className="secondary-button" type="submit">Create brand</button>
        </form>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault()
            runAdminAction(() => catalogApi.createCategory(categoryForm), 'Category created.')
          }}
        >
          <h3>Category</h3>
          <input value={categoryForm.name} onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))} placeholder="Name" required />
          <input value={categoryForm.slug} onChange={(event) => setCategoryForm((current) => ({ ...current, slug: event.target.value }))} placeholder="Slug" required />
          <input value={categoryForm.description} onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))} placeholder="Description" />
          <button className="secondary-button" type="submit">Create category</button>
        </form>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault()
            runAdminAction(
              () =>
                adminApi.importStock({
                  productVariantId: inventoryForm.productVariantId,
                  storeId: inventoryForm.storeId,
                  quantity: Number(inventoryForm.quantity),
                  note: inventoryForm.note,
                }),
              'Inventory imported.',
            )
          }}
        >
          <h3>Inventory</h3>
          <select value={inventoryBrandFilter} onChange={(event) => {
            setInventoryBrandFilter(event.target.value)
            setInventoryProductId('')
            setInventoryForm((current) => ({ ...current, productVariantId: '' }))
          }}>
            <option value="all">All brands</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>
          <select value={inventoryCategoryFilter} onChange={(event) => {
            setInventoryCategoryFilter(event.target.value)
            setInventoryProductId('')
            setInventoryForm((current) => ({ ...current, productVariantId: '' }))
          }}>
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <select value={inventoryProductId} onChange={(event) => {
            setInventoryProductId(event.target.value)
            setInventoryForm((current) => ({ ...current, productVariantId: '' }))
          }} required>
            <option value="">Product</option>
            {inventoryProducts.map((product) => (
              <option key={product.id} value={product.id}>{product.name}</option>
            ))}
          </select>
          <select value={inventoryForm.productVariantId} onChange={(event) => setInventoryForm((current) => ({ ...current, productVariantId: event.target.value }))} required>
            <option value="">Variant</option>
            {inventoryProduct?.variants?.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.size || variant.sku} - {formatMoney(variant.price)}
              </option>
            ))}
          </select>
          <select value={inventoryForm.storeId} onChange={(event) => setInventoryForm((current) => ({ ...current, storeId: event.target.value }))} required>
            <option value="">Store</option>
            {stores.map((store) => (
              <option key={store.id} value={store.id}>{store.code || store.name} - {store.name}</option>
            ))}
          </select>
          <p className="inventory-stock-note">
            {inventoryVariant ? `${inventoryVariant.sku || inventoryVariant.size}: total stock ${totalVariantStock}` : 'Select variant to view stock.'}
            {selectedStoreStock ? ` Store stock: ${selectedStoreStock.quantityAvailable}` : ''}
          </p>
          <input type="number" value={inventoryForm.quantity} onChange={(event) => setInventoryForm((current) => ({ ...current, quantity: event.target.value }))} placeholder="Quantity" min="1" required />
          <input value={inventoryForm.note} onChange={(event) => setInventoryForm((current) => ({ ...current, note: event.target.value }))} placeholder="Note" />
          <button className="secondary-button" type="submit">Import stock</button>
        </form>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault()
            runAdminAction(
              async () => {
                await createVoucher()
                setVoucherForm(emptyVoucherForm)
              },
              'Voucher created.',
            )
          }}
        >
          <h3>Voucher</h3>
          <input value={voucherForm.code} onChange={(event) => setVoucherForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} placeholder="Voucher code customers enter" required />
          <input value={voucherForm.name} onChange={(event) => setVoucherForm((current) => ({ ...current, name: event.target.value }))} placeholder="Voucher display/internal name" required />
          <select value={voucherForm.discountType} onChange={(event) => updateVoucherType(event.target.value)} required>
            <option value="" disabled>Discount type</option>
            <option value="PERCENT">Percent discount</option>
            <option value="FIXED_AMOUNT">Fixed amount discount</option>
          </select>
          <input
            type="number"
            value={voucherForm.discountValue}
            onChange={(event) => setVoucherForm((current) => ({ ...current, discountValue: event.target.value }))}
            placeholder={voucherForm.discountType === 'PERCENT' ? 'Percent value, e.g. 10 means 10%' : 'Fixed amount, e.g. 100000 VND'}
            min={voucherForm.discountType === 'PERCENT' ? '0.01' : '1'}
            max={voucherForm.discountType === 'PERCENT' ? '100' : undefined}
            step={voucherForm.discountType === 'PERCENT' ? '0.01' : '1000'}
            disabled={!voucherForm.discountType}
            required
          />
          <input
            type="number"
            value={voucherForm.maxDiscountAmount}
            onChange={(event) => setVoucherForm((current) => ({ ...current, maxDiscountAmount: event.target.value }))}
            placeholder={voucherForm.discountType === 'PERCENT' ? 'Maximum amount discounted for percent type' : 'Only used for percent discount'}
            min="0"
            step="1000"
            disabled={voucherForm.discountType !== 'PERCENT'}
          />
          <input type="number" value={voucherForm.minOrderAmount} onChange={(event) => setVoucherForm((current) => ({ ...current, minOrderAmount: event.target.value }))} placeholder="Minimum order amount required" min="0" step="1000" required />
          <input type="number" value={voucherForm.usageLimit} onChange={(event) => setVoucherForm((current) => ({ ...current, usageLimit: event.target.value }))} placeholder="Maximum total uses, blank means unlimited" min="0" step="1" />
          <input type="datetime-local" value={voucherForm.startsAt} onChange={(event) => setVoucherForm((current) => ({ ...current, startsAt: event.target.value }))} required />
          <input type="datetime-local" value={voucherForm.endsAt} onChange={(event) => setVoucherForm((current) => ({ ...current, endsAt: event.target.value }))} required />
          <label className="choice-row full-span">
            <input type="checkbox" checked={voucherForm.active} onChange={(event) => setVoucherForm((current) => ({ ...current, active: event.target.checked }))} />
            <ToggleRight size={18} />
            Active voucher
          </label>
          <button className="secondary-button" type="submit">Create voucher</button>
        </form>
        <section className="admin-card voucher-list-panel">
          <div className="panel-heading">
            <h3>Existing vouchers</h3>
            <button className="secondary-button" type="button" onClick={loadVouchers}>
              <RefreshCw size={16} />
              Load
            </button>
          </div>
          <div className="voucher-list">
            {vouchers.length === 0 && <p className="empty-state">No vouchers loaded.</p>}
            {vouchers.map((voucher) => {
              const active = voucher.active !== false
              const used = Number(voucher.usedCount ?? 0)
              const limit = Number(voucher.usageLimit ?? 0)
              return (
                <article className="voucher-row" key={voucher.id}>
                  <div>
                    <strong>{voucher.code}</strong>
                    <p>{voucher.name}</p>
                  </div>
                  <span>{describeVoucherDiscount(voucher)}</span>
                  <span>Min {formatMoney(voucher.minOrderAmount ?? 0)}</span>
                  <span>{limit > 0 ? `${used}/${limit} uses` : `${used} uses`}</span>
                  <button className={active ? 'toggle-button active' : 'toggle-button'} type="button" onClick={() => runAdminAction(() => toggleVoucherActive(voucher), 'Voucher status updated.')}>
                    {active ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                    {active ? 'Active' : 'Inactive'}
                  </button>
                </article>
              )
            })}
          </div>
        </section>
      </div>
      <div className="order-filter-grid">
        <select value={adminOrderDeliveryFilter} onChange={(event) => {
          setAdminOrderDeliveryFilter(event.target.value)
          setAdminOrderPage(1)
        }}>
          <option value="">All delivery methods</option>
          {adminDeliveryMethods.map((method) => (
            <option key={method} value={method}>{method}</option>
          ))}
        </select>
        <select value={adminOrderPaymentFilter} onChange={(event) => {
          setAdminOrderPaymentFilter(event.target.value)
          setAdminOrderPage(1)
        }}>
          <option value="">All payment methods</option>
          {adminPaymentMethods.map((method) => (
            <option key={method} value={method}>{method}</option>
          ))}
        </select>
        <input type="date" value={adminOrderDateFrom} onChange={(event) => {
          setAdminOrderDateFrom(event.target.value)
          setAdminOrderPage(1)
        }} aria-label="Admin order date from" />
        <input type="date" value={adminOrderDateTo} onChange={(event) => {
          setAdminOrderDateTo(event.target.value)
          setAdminOrderPage(1)
        }} aria-label="Admin order date to" />
      </div>
      <div className="table-list">
        {filteredAdminOrders.length === 0 && <p className="empty-state">No admin orders matched this filter.</p>}
        {pagedAdminOrders.pageItems.map((order) => (
          <article className="order-card" key={order.id}>
            <div>
              <h3>{order.id}</h3>
              <p>{order.receiverName ?? 'No receiver'} · {order.receiverPhone ?? 'No phone'}</p>
            </div>
            <span className={`status-pill ${statusTone(order.status)}`}>{order.status}</span>
            <strong>{formatMoney(order.totalAmount)}</strong>
            <select value={order.status} onChange={(event) => updateAdminOrder(order.id, event.target.value)}>
              {orderStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </article>
        ))}
      </div>
      <PaginationControls
        currentPage={pagedAdminOrders.currentPage}
        label={`${filteredAdminOrders.length} orders`}
        setPage={setAdminOrderPage}
        totalPages={pagedAdminOrders.totalPages}
      />
    </section>
  )
}

function MetricCard({ detail, icon: Icon, label, value }) {
  return (
    <div className="metric-card">
      <Icon size={26} />
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </div>
  )
}

function ActiveList({ items, onToggle, title }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const filteredItems = useMemo(() => items.filter((item) => matchesAdminSearch(item, search)), [items, search])
  const pagedItems = useMemo(() => paginateItems(filteredItems, page), [filteredItems, page])

  return (
    <div className="active-list">
      <div className="active-list-heading">
        <h4>{title}</h4>
        <input
          className="admin-search-input"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder={`Search ${title.toLowerCase()} by name or id`}
        />
      </div>
      {pagedItems.pageItems.map((item) => {
        const active = item.active !== false
        return (
          <article className="toggle-row" key={item.id}>
            <div>
              <strong>{item.name || item.sku || item.id}</strong>
              <p>{item.slug || item.size || item.id}</p>
            </div>
            <button className={active ? 'toggle-button active' : 'toggle-button'} type="button" onClick={() => onToggle(item)}>
              {active ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
              {active ? 'Active' : 'Inactive'}
            </button>
          </article>
        )
      })}
      {filteredItems.length === 0 && <p className="empty-state">No records matched this search.</p>}
      <PaginationControls
        currentPage={pagedItems.currentPage}
        label={`${filteredItems.length} records`}
        setPage={setPage}
        totalPages={pagedItems.totalPages}
      />
    </div>
  )
}

function PaginationControls({ currentPage, label, setPage, totalPages }) {
  return (
    <div className="pagination-controls">
      <span>{label} · Page {currentPage}/{totalPages}</span>
      <div>
        <button className="secondary-button" type="button" disabled={currentPage <= 1} onClick={() => setPage((page) => Math.max(page - 1, 1))}>
          Prev
        </button>
        <button className="secondary-button" type="button" disabled={currentPage >= totalPages} onClick={() => setPage((page) => Math.min(page + 1, totalPages))}>
          Next
        </button>
      </div>
    </div>
  )
}

export default App

function ProductSkeleton() {
  return (
    <article className="product-card skeleton-card" aria-label="Loading product">
      <div className="skeleton skeleton-media" />
      <div className="product-content">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line medium" />
      </div>
    </article>
  )
}
