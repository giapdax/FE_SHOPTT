import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  Ban,
  Boxes,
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
  ShieldCheck,
  ShoppingBag,
  Store,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Truck,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { addressApi } from './api/addressApi'
import { adminApi } from './api/adminApi'
import { authApi } from './api/authApi'
import { cartApi } from './api/cartApi'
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
const defaultVoucherStartsAt = new Date().toISOString().slice(0, 16)
const defaultVoucherEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
const fallbackGhnProvinces = [{ ProvinceID: 202, ProvinceName: 'Da Nang' }]
const fallbackGhnDistricts = [{ DistrictID: 1524, DistrictName: 'Hai Chau', ProvinceID: 202 }]
const fallbackGhnWards = [{ WardCode: '40101', WardName: 'Thach Thang', DistrictID: 1524 }]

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

function App() {
  const [view, setView] = useState('shop')
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const [authEmail, setAuthEmail] = useState(getStoredAuthEmail())
  const [authUser, setAuthUser] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ email: '', password: '' })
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
        const user = await authApi.me()
        if (ignore || !user?.email) return

        setAuthUser(user)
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
    if (view === 'admin' && !isAdmin) {
      setView('shop')
    }
  }, [isAdmin, view])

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

    try {
      await (authMode === 'login' ? authApi.login(authForm) : authApi.register(authForm))

      if (authMode === 'register') {
        showMessage('Đăng ký thành công. Kiểm tra email để xác thực tài khoản trước khi đăng nhập.')
        setAuthMode('login')
        return
      }

      const user = await authApi.me()
      setAuthUser(user)
      setStoredAuthEmail(user.email || authForm.email)
      setAuthEmail(user.email || authForm.email)
      setAuthForm({ email: '', password: '' })
      showMessage('Đăng nhập thành công.')
    } catch (error) {
      showMessage(error.message)
    }
  }

  function handleGoogleLogin() {
    window.location.assign(authApi.googleLoginUrl())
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
      showMessage('Chá»n size/variant trÆ°á»›c khi thÃªm vÃ o giá».')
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
      setCart(
        await cartApi.addItem({ productVariantId: variant.id, storeId, quantity: 1 }),
      )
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

  async function saveAddress(event) {
    event.preventDefault()
    if (!authenticated) {
      showMessage('Cần đăng nhập để lưu địa chỉ.')
      return
    }

    try {
      await addressApi.create({
          ...addressForm,
          provinceId: Number(addressForm.provinceId),
          districtId: Number(addressForm.districtId),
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

    const checkoutItems = cart.items?.filter((item) => item.availableForCheckout) ?? []
    if (!checkoutItems.length) {
      showMessage('Không có sản phẩm hợp lệ để checkout.')
      return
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
          {isAdmin && (
            <button className={view === 'admin' ? 'active' : ''} type="button" onClick={() => setView('admin')}>
              Admin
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
            <span className="eyebrow">
              <Gem size={16} />
              Spring backend connected
            </span>
            <h1>Jewelry Shop</h1>
            <p>React frontend cho catalog, giỏ hàng, địa chỉ, checkout, đơn hàng và màn hình vận hành cơ bản.</p>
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
                <h2>{authenticated ? 'Account' : authMode === 'login' ? 'Login' : 'Register'}</h2>
                {authenticated && <span>{authEmail}</span>}
              </div>
              {!authenticated ? (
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
                </form>
              ) : (
                <div className="form-grid">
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
            calculateShipping={calculateShipping}
            checkout={checkout}
            checkoutForm={checkoutForm}
            loadShippingServices={loadShippingServices}
            selectedShippingService={selectedShippingService}
            setCheckoutForm={setCheckoutForm}
            setSelectedShippingService={setSelectedShippingService}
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

        {view === 'wishlist' && (
          <WishlistPanel
            addToCart={addToCart}
            authenticated={authenticated}
            toggleWishlist={toggleWishlist}
            wishlist={wishlist}
          />
        )}

        {view === 'admin' && isAdmin && (
          <AdminPanel
            adminOrders={adminOrders}
            adminStatus={adminStatus}
            brands={brands}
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
  calculateShipping,
  checkout,
  checkoutForm,
  loadShippingServices,
  selectedShippingService,
  setCheckoutForm,
  setSelectedShippingService,
  setView,
  shippingFee,
  shippingServices,
  validateVoucher,
  voucherValidation,
}) {
  const shippingAmount = checkoutForm.deliveryMethod === 'SHIP_TO_HOME' ? normalizeMoney(shippingFee?.shippingFee) : 0
  const discountAmount = normalizeMoney(voucherValidation?.discountAmount)

  return (
    <section className="two-column">
      <div className="panel">
        <div className="panel-heading">
          <h2>Checkout</h2>
          {!authenticated && <span>Login required</span>}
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
              onChange={() => setCheckoutForm((current) => ({ ...current, deliveryMethod: 'PICKUP_AT_STORE' }))}
            />
            <Store size={18} />
            Pickup at store
          </label>
          <label className="choice-row">
            <input
              checked={checkoutForm.deliveryMethod === 'SHIP_TO_HOME'}
              name="deliveryMethod"
              type="radio"
              onChange={() => setCheckoutForm((current) => ({ ...current, deliveryMethod: 'SHIP_TO_HOME' }))}
            />
            <Truck size={18} />
            Ship to home
          </label>
          {checkoutForm.deliveryMethod === 'SHIP_TO_HOME' && (
            <>
              <select
                value={checkoutForm.addressId}
                onChange={(event) => {
                  setCheckoutForm((current) => ({ ...current, addressId: event.target.value }))
                  setSelectedShippingService('')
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
              <select value={selectedShippingService} onChange={(event) => setSelectedShippingService(event.target.value)}>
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
          <button className="secondary-button" type="button" onClick={calculateShipping}>
            <Truck size={16} />
            Calculate shipping
          </button>
          <button className="primary-button" type="button" onClick={checkout} disabled={!authenticated || activeCart.length === 0}>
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
      <form className="form-grid address-grid" onSubmit={saveAddress}>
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
            const province = provinces.find((item) => String(item.ProvinceID) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              provinceId: province?.ProvinceID ?? '',
              provinceName: province?.ProvinceName ?? '',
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
            <option key={item.ProvinceID} value={item.ProvinceID}>{item.ProvinceName}</option>
          ))}
        </select>
        <select
          value={addressForm.districtId}
          onChange={(event) => {
            const district = districts.find((item) => String(item.DistrictID) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              districtId: district?.DistrictID ?? '',
              districtName: district?.DistrictName ?? '',
              wardCode: '',
              wardName: '',
            }))
          }}
          required
        >
          <option value="">District</option>
          {districts.map((item) => (
            <option key={item.DistrictID} value={item.DistrictID}>{item.DistrictName}</option>
          ))}
        </select>
        <select
          value={addressForm.wardCode}
          onChange={(event) => {
            const ward = wards.find((item) => item.WardCode === event.target.value)
            setAddressForm((current) => ({
              ...current,
              wardCode: ward?.WardCode ?? '',
              wardName: ward?.WardName ?? '',
            }))
          }}
          required
        >
          <option value="">Ward</option>
          {wards.map((item) => (
            <option key={item.WardCode} value={item.WardCode}>{item.WardName}</option>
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
  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>My orders</h2>
        <button className="secondary-button" type="button" onClick={loadOrders} disabled={!authenticated}>
          <RefreshCw size={16} />
          Reload
        </button>
      </div>
      {!authenticated && <p className="empty-state">Đăng nhập để xem đơn hàng.</p>}
      <div className="table-list">
        {orders.map((order) => (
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

function AdminPanel({
  adminOrders,
  adminStatus,
  brands,
  categories,
  loadAdminOrders,
  products,
  reloadCatalog,
  setAdminStatus,
  stores,
  updateAdminOrder,
}) {
  const [adminMessage, setAdminMessage] = useState('')
  const [dashboard, setDashboard] = useState(null)
  const [users, setUsers] = useState([])
  const [userStatusFilter, setUserStatusFilter] = useState('')
  const [storeProvinces, setStoreProvinces] = useState([])
  const [storeDistricts, setStoreDistricts] = useState([])
  const [storeWards, setStoreWards] = useState([])
  const [inventoryBrandFilter, setInventoryBrandFilter] = useState('all')
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('all')
  const [inventoryProductId, setInventoryProductId] = useState('')
  const [variantInventory, setVariantInventory] = useState([])
  const [brandForm, setBrandForm] = useState({ name: '', slug: '', description: '', active: true })
  const [categoryForm, setCategoryForm] = useState({ name: '', slug: '', description: '', active: true })
  const [storeForm, setStoreForm] = useState({
    code: '',
    name: '',
    phone: '',
    provinceId: 202,
    provinceName: '',
    districtId: 0,
    districtName: '',
    wardCode: '',
    wardName: '',
    detailAddress: '',
    active: true,
  })
  const [inventoryForm, setInventoryForm] = useState({ productVariantId: '', storeId: '', quantity: 1, note: '' })
  const [voucherForm, setVoucherForm] = useState({
    code: '',
    name: '',
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscountAmount: 100000,
    minOrderAmount: 0,
    usageLimit: 100,
    startsAt: defaultVoucherStartsAt,
    endsAt: defaultVoucherEndsAt,
    active: true,
    categoryIds: [],
  })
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

  useEffect(() => {
    loadDashboard()
    loadUsers()
    loadAdminOrders()
  }, [loadAdminOrders, loadDashboard, loadUsers])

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
    async function loadStoreDistricts() {
      if (!storeForm.provinceId) {
        setStoreDistricts([])
        return
      }
      try {
        const data = await ghnApi.getDistricts(storeForm.provinceId)
        if (!ignore) setStoreDistricts(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setStoreDistricts(fallbackGhnDistricts)
      }
    }
    loadStoreDistricts()
    return () => {
      ignore = true
    }
  }, [storeForm.provinceId])

  useEffect(() => {
    let ignore = false
    async function loadStoreWards() {
      if (!storeForm.districtId) {
        setStoreWards([])
        return
      }
      try {
        const data = await ghnApi.getWards(storeForm.districtId)
        if (!ignore) setStoreWards(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setStoreWards(fallbackGhnWards)
      }
    }
    loadStoreWards()
    return () => {
      ignore = true
    }
  }, [storeForm.districtId])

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
      await Promise.allSettled([loadDashboard(), loadUsers(), reloadCatalog()])
    } catch (error) {
      setAdminMessage(getErrorMessage(error))
    }
  }

  return (
    <section className="panel wide-panel">
      <div className="panel-heading">
        <h2>Admin orders</h2>
        <div className="inline-actions">
          <select value={adminStatus} onChange={(event) => setAdminStatus(event.target.value)}>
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
        <section className="admin-panel-block">
          <div className="panel-heading">
            <h3>User management</h3>
            <div className="inline-actions">
              <select value={userStatusFilter} onChange={(event) => setUserStatusFilter(event.target.value)}>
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
            {users.length === 0 && <p className="empty-state">No users returned for this filter.</p>}
            {users.map((user) => {
              const roles = user.roles ?? []
              const isAdminUser = roles.includes('ROLE_ADMIN')
              const isStaffUser = roles.includes('ROLE_STAFF')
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
                    )}
                  </div>
                </article>
              )
            })}
          </div>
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

        <section className="admin-panel-block">
          <div className="panel-heading">
            <h3>Catalog visibility</h3>
            <button className="secondary-button" type="button" onClick={reloadCatalog}>
              <RefreshCw size={16} />
              Reload
            </button>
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
                adminApi.createStore({
                  code: storeForm.code,
                  name: storeForm.name,
                  phone: storeForm.phone,
                  active: storeForm.active,
                  address: {
                    provinceId: Number(storeForm.provinceId),
                    provinceName: storeForm.provinceName,
                    districtId: Number(storeForm.districtId),
                    districtName: storeForm.districtName,
                    wardCode: storeForm.wardCode,
                    wardName: storeForm.wardName,
                    detailAddress: storeForm.detailAddress,
                  },
                }),
              'Store created.',
            )
          }}
        >
          <h3>Store</h3>
          <input value={storeForm.code} onChange={(event) => setStoreForm((current) => ({ ...current, code: event.target.value }))} placeholder="Code" required />
          <input value={storeForm.name} onChange={(event) => setStoreForm((current) => ({ ...current, name: event.target.value }))} placeholder="Name" required />
          <input value={storeForm.phone} onChange={(event) => setStoreForm((current) => ({ ...current, phone: event.target.value }))} placeholder="Phone" required />
          <select
            value={storeForm.provinceId}
            onChange={(event) => {
              const province = storeProvinces.find((item) => String(item.ProvinceID) === event.target.value)
              setStoreForm((current) => ({
                ...current,
                provinceId: province?.ProvinceID ?? '',
                provinceName: province?.ProvinceName ?? '',
                districtId: '',
                districtName: '',
                wardCode: '',
                wardName: '',
              }))
            }}
            required
          >
            <option value="">Province</option>
            {storeProvinces.map((item) => (
              <option key={item.ProvinceID} value={item.ProvinceID}>{item.ProvinceName}</option>
            ))}
          </select>
          <select
            value={storeForm.districtId}
            onChange={(event) => {
              const district = storeDistricts.find((item) => String(item.DistrictID) === event.target.value)
              setStoreForm((current) => ({
                ...current,
                districtId: district?.DistrictID ?? '',
                districtName: district?.DistrictName ?? '',
                wardCode: '',
                wardName: '',
              }))
            }}
            required
          >
            <option value="">District</option>
            {storeDistricts.map((item) => (
              <option key={item.DistrictID} value={item.DistrictID}>{item.DistrictName}</option>
            ))}
          </select>
          <select
            value={storeForm.wardCode}
            onChange={(event) => {
              const ward = storeWards.find((item) => item.WardCode === event.target.value)
              setStoreForm((current) => ({
                ...current,
                wardCode: ward?.WardCode ?? '',
                wardName: ward?.WardName ?? '',
              }))
            }}
            required
          >
            <option value="">Ward</option>
            {storeWards.map((item) => (
              <option key={item.WardCode} value={item.WardCode}>{item.WardName}</option>
            ))}
          </select>
          <input value={storeForm.detailAddress} onChange={(event) => setStoreForm((current) => ({ ...current, detailAddress: event.target.value }))} placeholder="Detail address" required />
          <button className="secondary-button" type="submit">Create store</button>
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
              () =>
                voucherApi.create({
                  ...voucherForm,
                  discountValue: Number(voucherForm.discountValue),
                  maxDiscountAmount: Number(voucherForm.maxDiscountAmount),
                  minOrderAmount: Number(voucherForm.minOrderAmount),
                  usageLimit: Number(voucherForm.usageLimit),
                  startsAt: new Date(voucherForm.startsAt).toISOString(),
                  endsAt: new Date(voucherForm.endsAt).toISOString(),
                }),
              'Voucher created.',
            )
          }}
        >
          <h3>Voucher</h3>
          <input value={voucherForm.code} onChange={(event) => setVoucherForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} placeholder="Code" required />
          <input value={voucherForm.name} onChange={(event) => setVoucherForm((current) => ({ ...current, name: event.target.value }))} placeholder="Name" required />
          <select value={voucherForm.discountType} onChange={(event) => setVoucherForm((current) => ({ ...current, discountType: event.target.value }))}>
            <option value="PERCENT">PERCENT</option>
            <option value="FIXED_AMOUNT">FIXED_AMOUNT</option>
          </select>
          <input type="number" value={voucherForm.discountValue} onChange={(event) => setVoucherForm((current) => ({ ...current, discountValue: event.target.value }))} placeholder="Discount value" required />
          <input type="number" value={voucherForm.maxDiscountAmount} onChange={(event) => setVoucherForm((current) => ({ ...current, maxDiscountAmount: event.target.value }))} placeholder="Max discount" />
          <input type="number" value={voucherForm.minOrderAmount} onChange={(event) => setVoucherForm((current) => ({ ...current, minOrderAmount: event.target.value }))} placeholder="Min order" required />
          <input type="datetime-local" value={voucherForm.startsAt} onChange={(event) => setVoucherForm((current) => ({ ...current, startsAt: event.target.value }))} required />
          <input type="datetime-local" value={voucherForm.endsAt} onChange={(event) => setVoucherForm((current) => ({ ...current, endsAt: event.target.value }))} required />
          <button className="secondary-button" type="submit">Create voucher</button>
        </form>
      </div>
      <div className="table-list">
        {adminOrders.length === 0 && <p className="empty-state">Tài khoản ROLE_USER sẽ bị backend trả 403 ở màn này.</p>}
        {adminOrders.map((order) => (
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
  return (
    <div className="active-list">
      <h4>{title}</h4>
      {items.slice(0, 8).map((item) => {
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
      {items.length === 0 && <p className="empty-state">No records loaded.</p>}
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
