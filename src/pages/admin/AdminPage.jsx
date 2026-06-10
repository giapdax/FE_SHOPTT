import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  CircleDollarSign,
  Gem,
  LogOut,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  ToggleLeft,
  ToggleRight,
  Upload,
  UsersRound,
} from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { catalogApi } from '../../api/catalogApi'
import { ghnApi } from '../../api/ghnApi'
import { voucherApi } from '../../api/voucherApi'
import { orderStatuses } from '../../constants/orders'
import { emptyCarrierForm, emptyVoucherForm } from '../../constants/forms'
import { fallbackGhnDistricts, fallbackGhnProvinces } from '../../constants/ghn'
import { formatCatalogImportMessage, matchesAdminSearch } from '../../utils/admin'
import { matchesOrderFilters, paginateItems, statusTone, uniqueOrderValues, orderStatusLabel, userStatusLabel, methodLabel } from '../../utils/orders'
import { buildVoucherPayload, describeVoucherDiscount } from '../../utils/voucher'
import { carrierToForm } from '../../utils/carrier'
import { getErrorMessage } from '../../utils/apiError'
import { formatMoney } from '../../utils/money'
import MetricCard from '../../components/common/MetricCard'
import ActiveList from '../../components/common/ActiveList'
import PaginationControls from '../../components/common/PaginationControls'
import AdminSidebar from '../../components/admin/AdminSidebar'
import { useCatalog } from '../../hooks/useCatalog'
import { useOrders } from '../../hooks/useOrders'
import { useAuth } from '../../hooks/useAuth'

const sectionMeta = {
  dashboard: { title: 'Tổng quan', subtitle: 'Chỉ số kinh doanh và tình trạng hệ thống' },
  orders: { title: 'Đơn hàng', subtitle: 'Theo dõi và cập nhật trạng thái đơn' },
  catalog: { title: 'Sản phẩm', subtitle: 'Hiển thị catalog, thương hiệu và danh mục' },
  inventory: { title: 'Kho hàng', subtitle: 'Nhập kho và theo dõi tồn theo cửa hàng' },
  vouchers: { title: 'Voucher', subtitle: 'Tạo và quản lý mã giảm giá' },
  users: { title: 'Người dùng', subtitle: 'Phân quyền và quản lý tài khoản' },
  carriers: { title: 'Giao vận', subtitle: 'Quản lý đối tác giao hàng' },
}

function AdminPage() {
  const { loadCatalog: reloadCatalog } = useCatalog()
  const { adminOrders, adminStatus, setAdminStatus, loadAdminOrders, updateAdminOrder } = useOrders()
  const { isAdmin: canManageUsersAndCarriers, authEmail, logout } = useAuth()

  const [activeSection, setActiveSection] = useState('dashboard')

  // Admin views need inactive records too (to reactivate them), so they use a
  // dedicated catalog load with includeInactive instead of the public shop view.
  const [products, setProducts] = useState([])
  const [brands, setBrands] = useState([])
  const [categories, setCategories] = useState([])
  const [stores, setStores] = useState([])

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
    { label: 'Sản phẩm', total: dashboard?.totalProducts, active: dashboard?.activeProducts },
    { label: 'Phiên bản', total: dashboard?.totalVariants, active: dashboard?.activeVariants },
    { label: 'Thương hiệu', total: dashboard?.totalBrands, active: dashboard?.activeBrands },
    { label: 'Danh mục', total: dashboard?.totalCategories, active: dashboard?.activeCategories },
  ]
  const userBars = userStatuses.map((status) => ({
    label: userStatusLabel(status),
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

  const loadAdminCatalog = useCallback(async () => {
    try {
      const [productList, brandList, categoryList, storeList] = await Promise.all([
        catalogApi.getProducts(true),
        catalogApi.getBrands(true),
        catalogApi.getCategories(true),
        catalogApi.getStores(true),
      ])
      setProducts(Array.isArray(productList) ? productList : [])
      setBrands(Array.isArray(brandList) ? brandList : [])
      setCategories(Array.isArray(categoryList) ? categoryList : [])
      setStores(Array.isArray(storeList) ? storeList : [])
    } catch (error) {
      setAdminMessage(getErrorMessage(error))
    }
  }, [])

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
      loadAdminCatalog()
      loadDashboard()
      loadVouchers()
      loadAdminOrders()
      if (canManageUsersAndCarriers) {
        loadUsers()
        loadCarriers()
      }
    })
  }, [canManageUsersAndCarriers, loadAdminCatalog, loadAdminOrders, loadCarriers, loadDashboard, loadUsers, loadVouchers])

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
      const reloads = [loadDashboard(), loadVouchers(), loadAdminCatalog(), reloadCatalog()]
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
      await Promise.allSettled([loadDashboard(), loadAdminCatalog(), reloadCatalog()])
    } catch (error) {
      setAdminMessage(getErrorMessage(error))
    } finally {
      setCatalogImporting(false)
    }
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <Link to="/" className="admin-brand">
          <span className="brand-badge"><Gem size={16} /></span>
          Maison <em>Quản trị</em>
        </Link>
        <div className="admin-topbar-actions">
          <Link to="/" className="ghost-button admin-back">
            <ArrowLeft size={16} /> Về cửa hàng
          </Link>
          <span className="admin-user" title={authEmail}>{authEmail}</span>
          <button className="secondary-button" type="button" onClick={logout}>
            <LogOut size={15} /> Đăng xuất
          </button>
        </div>
      </header>

      <div className="admin-body">
        <AdminSidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          canManage={canManageUsersAndCarriers}
        />

        <div className="admin-content">
          <div className="admin-section-head">
            <h1>{sectionMeta[activeSection].title}</h1>
            <p>{sectionMeta[activeSection].subtitle}</p>
          </div>
          {adminMessage && <div className="admin-banner">{adminMessage}</div>}

          {activeSection === 'dashboard' && (
            <div className="admin-dashboard-grid">
              <div className="metric-card revenue-card">
                <CircleDollarSign size={28} />
                <span>Tổng doanh thu</span>
                <strong>{formatMoney(dashboard?.totalRevenue ?? 0)}</strong>
                <p>Hôm nay: {formatMoney(dashboard?.todayRevenue ?? 0)}</p>
              </div>
              <MetricCard icon={PackageCheck} label="Đơn hàng" value={dashboard?.totalOrders ?? 0} detail={`${dashboard?.completedOrders ?? 0} hoàn tất`} />
              <MetricCard icon={ShoppingBag} label="Đang xử lý" value={dashboard?.processingOrders ?? 0} detail={`${dashboard?.pendingPaymentOrders ?? 0} chờ thanh toán`} />
              <MetricCard icon={UsersRound} label="Người dùng" value={dashboard?.totalUsers ?? 0} detail={`${dashboard?.usersByStatus?.ACTIVE ?? 0} đang hoạt động`} />
              <div className="admin-visual wide-admin-card">
                <div className="panel-heading">
                  <h3>Tình trạng danh mục</h3>
                  <span>Đang hoạt động / tổng</span>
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
                  <h3>Trạng thái người dùng</h3>
                  <span>{dashboard?.totalUsers ?? 0} tổng</span>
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
          )}

          {activeSection === 'orders' && (
            <>
              <div className="admin-toolbar">
                <input
                  className="admin-search-input"
                  value={adminOrderSearch}
                  onChange={(event) => {
                    setAdminOrderSearch(event.target.value)
                    setAdminOrderPage(1)
                  }}
                  placeholder="Tìm theo mã, người nhận, SĐT"
                />
                <select
                  value={adminStatus}
                  onChange={(event) => {
                    setAdminStatus(event.target.value)
                    setAdminOrderPage(1)
                  }}
                >
                  <option value="">Tất cả trạng thái</option>
                  {orderStatuses.map((status) => (
                    <option key={status} value={status}>{orderStatusLabel(status)}</option>
                  ))}
                </select>
                <button className="secondary-button" type="button" onClick={loadAdminOrders}>
                  <RefreshCw size={16} />
                  Tải lại
                </button>
              </div>
              <div className="order-filter-grid">
                <select value={adminOrderDeliveryFilter} onChange={(event) => {
                  setAdminOrderDeliveryFilter(event.target.value)
                  setAdminOrderPage(1)
                }}>
                  <option value="">Tất cả phương thức giao</option>
                  {adminDeliveryMethods.map((method) => (
                    <option key={method} value={method}>{methodLabel(method)}</option>
                  ))}
                </select>
                <select value={adminOrderPaymentFilter} onChange={(event) => {
                  setAdminOrderPaymentFilter(event.target.value)
                  setAdminOrderPage(1)
                }}>
                  <option value="">Tất cả phương thức thanh toán</option>
                  {adminPaymentMethods.map((method) => (
                    <option key={method} value={method}>{methodLabel(method)}</option>
                  ))}
                </select>
                <input type="date" value={adminOrderDateFrom} onChange={(event) => {
                  setAdminOrderDateFrom(event.target.value)
                  setAdminOrderPage(1)
                }} aria-label="Từ ngày" />
                <input type="date" value={adminOrderDateTo} onChange={(event) => {
                  setAdminOrderDateTo(event.target.value)
                  setAdminOrderPage(1)
                }} aria-label="Đến ngày" />
              </div>
              <div className="table-list">
                {filteredAdminOrders.length === 0 && <p className="empty-state">Không có đơn hàng nào khớp bộ lọc này.</p>}
                {pagedAdminOrders.pageItems.map((order) => (
                  <article className="order-card" key={order.id}>
                    <div>
                      <h3>{order.id}</h3>
                      <p>{order.receiverName ?? 'Chưa có người nhận'} · {order.receiverPhone ?? 'Chưa có SĐT'}</p>
                    </div>
                    <span className={`status-pill ${statusTone(order.status)}`}>{orderStatusLabel(order.status)}</span>
                    <strong>{formatMoney(order.totalAmount)}</strong>
                    <select value={order.status} onChange={(event) => updateAdminOrder(order.id, event.target.value)}>
                      {orderStatuses.map((status) => (
                        <option key={status} value={status}>{orderStatusLabel(status)}</option>
                      ))}
                    </select>
                  </article>
                ))}
              </div>
              <PaginationControls
                currentPage={pagedAdminOrders.currentPage}
                label={`${filteredAdminOrders.length} đơn hàng`}
                setPage={setAdminOrderPage}
                totalPages={pagedAdminOrders.totalPages}
              />
            </>
          )}

          {activeSection === 'catalog' && (
            <div className="admin-stack">
              <section className="admin-panel-block">
                <div className="panel-heading">
                  <h3>Hiển thị danh mục</h3>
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
                      {catalogImporting ? 'Đang nhập' : 'Nhập Excel'}
                    </button>
                    <button className="secondary-button" type="button" onClick={() => { loadAdminCatalog(); reloadCatalog() }}>
                      <RefreshCw size={16} />
                      Tải lại
                    </button>
                  </div>
                </div>
                <div className="catalog-admin-columns">
                  <ActiveList title="Sản phẩm" items={products} onToggle={(item) => runAdminAction(() => adminApi.setProductActive(item.id, item.active === false), 'Đã cập nhật hiển thị sản phẩm.')} />
                  <ActiveList title="Thương hiệu" items={brands} onToggle={(item) => runAdminAction(() => adminApi.setBrandActive(item.id, item.active === false), 'Đã cập nhật hiển thị thương hiệu.')} />
                  <ActiveList title="Danh mục" items={categories} onToggle={(item) => runAdminAction(() => adminApi.setCategoryActive(item.id, item.active === false), 'Đã cập nhật hiển thị danh mục.')} />
                </div>
              </section>
              <div className="admin-grid">
                <form
                  className="form-grid"
                  onSubmit={(event) => {
                    event.preventDefault()
                    runAdminAction(() => catalogApi.createBrand(brandForm), 'Đã tạo thương hiệu.')
                  }}
                >
                  <h3>Thương hiệu</h3>
                  <input value={brandForm.name} onChange={(event) => setBrandForm((current) => ({ ...current, name: event.target.value }))} placeholder="Tên" required />
                  <input value={brandForm.slug} onChange={(event) => setBrandForm((current) => ({ ...current, slug: event.target.value }))} placeholder="Slug" required />
                  <input value={brandForm.description} onChange={(event) => setBrandForm((current) => ({ ...current, description: event.target.value }))} placeholder="Mô tả" />
                  <button className="secondary-button" type="submit">Tạo thương hiệu</button>
                </form>
                <form
                  className="form-grid"
                  onSubmit={(event) => {
                    event.preventDefault()
                    runAdminAction(() => catalogApi.createCategory(categoryForm), 'Đã tạo danh mục.')
                  }}
                >
                  <h3>Danh mục</h3>
                  <input value={categoryForm.name} onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))} placeholder="Tên" required />
                  <input value={categoryForm.slug} onChange={(event) => setCategoryForm((current) => ({ ...current, slug: event.target.value }))} placeholder="Slug" required />
                  <input value={categoryForm.description} onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))} placeholder="Mô tả" />
                  <button className="secondary-button" type="submit">Tạo danh mục</button>
                </form>
              </div>
            </div>
          )}

          {activeSection === 'inventory' && (
            <div className="admin-narrow">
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
                    'Đã nhập kho.',
                  )
                }}
              >
                <h3>Kho hàng</h3>
                <select value={inventoryBrandFilter} onChange={(event) => {
                  setInventoryBrandFilter(event.target.value)
                  setInventoryProductId('')
                  setInventoryForm((current) => ({ ...current, productVariantId: '' }))
                }}>
                  <option value="all">Tất cả thương hiệu</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>{brand.name}</option>
                  ))}
                </select>
                <select value={inventoryCategoryFilter} onChange={(event) => {
                  setInventoryCategoryFilter(event.target.value)
                  setInventoryProductId('')
                  setInventoryForm((current) => ({ ...current, productVariantId: '' }))
                }}>
                  <option value="all">Tất cả danh mục</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <select value={inventoryProductId} onChange={(event) => {
                  setInventoryProductId(event.target.value)
                  setInventoryForm((current) => ({ ...current, productVariantId: '' }))
                }} required>
                  <option value="">Sản phẩm</option>
                  {inventoryProducts.map((product) => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
                <select value={inventoryForm.productVariantId} onChange={(event) => setInventoryForm((current) => ({ ...current, productVariantId: event.target.value }))} required>
                  <option value="">Phiên bản</option>
                  {inventoryProduct?.variants?.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.size || variant.sku} - {formatMoney(variant.price)}
                    </option>
                  ))}
                </select>
                <select value={inventoryForm.storeId} onChange={(event) => setInventoryForm((current) => ({ ...current, storeId: event.target.value }))} required>
                  <option value="">Cửa hàng</option>
                  {stores.map((store) => (
                    <option key={store.id} value={store.id}>{store.code || store.name} - {store.name}</option>
                  ))}
                </select>
                <p className="inventory-stock-note">
                  {inventoryVariant ? `${inventoryVariant.sku || inventoryVariant.size}: tồn tổng ${totalVariantStock}` : 'Chọn phiên bản để xem tồn kho.'}
                  {selectedStoreStock ? ` Tồn tại cửa hàng: ${selectedStoreStock.quantityAvailable}` : ''}
                </p>
                <input type="number" value={inventoryForm.quantity} onChange={(event) => setInventoryForm((current) => ({ ...current, quantity: event.target.value }))} placeholder="Số lượng" min="1" required />
                <input value={inventoryForm.note} onChange={(event) => setInventoryForm((current) => ({ ...current, note: event.target.value }))} placeholder="Ghi chú" />
                <button className="secondary-button" type="submit">Nhập kho</button>
              </form>
            </div>
          )}

          {activeSection === 'vouchers' && (
            <div className="admin-management-grid">
              <form
                className="form-grid"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAdminAction(
                    async () => {
                      await createVoucher()
                      setVoucherForm(emptyVoucherForm)
                    },
                    'Đã tạo voucher.',
                  )
                }}
              >
                <h3>Tạo mã giảm giá</h3>
                <input value={voucherForm.code} onChange={(event) => setVoucherForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} placeholder="Mã khách hàng nhập" required />
                <input value={voucherForm.name} onChange={(event) => setVoucherForm((current) => ({ ...current, name: event.target.value }))} placeholder="Tên hiển thị/nội bộ" required />
                <select value={voucherForm.discountType} onChange={(event) => updateVoucherType(event.target.value)} required>
                  <option value="" disabled>Loại giảm giá</option>
                  <option value="PERCENT">Giảm theo phần trăm</option>
                  <option value="FIXED_AMOUNT">Giảm số tiền cố định</option>
                </select>
                <input
                  type="number"
                  value={voucherForm.discountValue}
                  onChange={(event) => setVoucherForm((current) => ({ ...current, discountValue: event.target.value }))}
                  placeholder={voucherForm.discountType === 'PERCENT' ? 'Phần trăm giảm, ví dụ 10 nghĩa là 10%' : 'Số tiền cố định, ví dụ 100000 VND'}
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
                  placeholder={voucherForm.discountType === 'PERCENT' ? 'Số tiền giảm tối đa cho loại phần trăm' : 'Chỉ dùng cho giảm theo phần trăm'}
                  min="0"
                  step="1000"
                  disabled={voucherForm.discountType !== 'PERCENT'}
                />
                <input type="number" value={voucherForm.minOrderAmount} onChange={(event) => setVoucherForm((current) => ({ ...current, minOrderAmount: event.target.value }))} placeholder="Giá trị đơn tối thiểu" min="0" step="1000" required />
                <input type="number" value={voucherForm.usageLimit} onChange={(event) => setVoucherForm((current) => ({ ...current, usageLimit: event.target.value }))} placeholder="Số lượt dùng tối đa (để trống = không giới hạn)" min="0" step="1" />
                <input type="datetime-local" value={voucherForm.startsAt} onChange={(event) => setVoucherForm((current) => ({ ...current, startsAt: event.target.value }))} required />
                <input type="datetime-local" value={voucherForm.endsAt} onChange={(event) => setVoucherForm((current) => ({ ...current, endsAt: event.target.value }))} required />
                <label className="choice-row full-span">
                  <input type="checkbox" checked={voucherForm.active} onChange={(event) => setVoucherForm((current) => ({ ...current, active: event.target.checked }))} />
                  <ToggleRight size={18} />
                  Voucher đang kích hoạt
                </label>
                <button className="secondary-button" type="submit">Tạo voucher</button>
              </form>
              <section className="admin-card voucher-list-panel">
                <div className="panel-heading">
                  <h3>Voucher hiện có</h3>
                  <button className="secondary-button" type="button" onClick={loadVouchers}>
                    <RefreshCw size={16} />
                    Tải
                  </button>
                </div>
                <div className="voucher-list">
                  {vouchers.length === 0 && <p className="empty-state">Chưa tải voucher nào.</p>}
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
                        <span>Tối thiểu {formatMoney(voucher.minOrderAmount ?? 0)}</span>
                        <span>{limit > 0 ? `${used}/${limit} lượt` : `${used} lượt`}</span>
                        <button className={active ? 'toggle-button active' : 'toggle-button'} type="button" onClick={() => runAdminAction(() => toggleVoucherActive(voucher), 'Đã cập nhật trạng thái voucher.')}>
                          {active ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                          {active ? 'Đang hoạt động' : 'Ngưng hoạt động'}
                        </button>
                      </article>
                    )
                  })}
                </div>
              </section>
            </div>
          )}

          {activeSection === 'users' && canManageUsersAndCarriers && (
            <section className="admin-panel-block">
              <div className="panel-heading">
                <h3>Quản lý người dùng</h3>
                <div className="inline-actions">
                  <input
                    className="admin-search-input"
                    value={userSearch}
                    onChange={(event) => {
                      setUserSearch(event.target.value)
                      setUserPage(1)
                    }}
                    placeholder="Tìm người dùng theo tên, email hoặc mã"
                  />
                  <select
                    value={userStatusFilter}
                    onChange={(event) => {
                      setUserStatusFilter(event.target.value)
                      setUserPage(1)
                    }}
                  >
                    <option value="">Tất cả người dùng</option>
                    {userStatuses.map((status) => (
                      <option key={status} value={status}>{userStatusLabel(status)}</option>
                    ))}
                  </select>
                  <button className="secondary-button" type="button" onClick={loadUsers}>
                    <RefreshCw size={16} />
                    Tải
                  </button>
                </div>
              </div>
              <div className="admin-table">
                <div className="admin-table-head user-table-grid">
                  <span>Người dùng</span><span>Trạng thái</span><span>Vai trò</span><span>Thao tác</span>
                </div>
                {filteredUsers.length === 0 && <p className="empty-state">Không có người dùng nào khớp bộ lọc này.</p>}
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
                        {userStatusLabel(user.status)}
                      </span>
                      <p>{roles.join(', ') || 'Chưa có vai trò'}</p>
                      <div className="row-actions">
                        {isAdminUser ? (
                          <span className="role-lock status-lock">Khoá trạng thái</span>
                        ) : (
                          <select value={user.status} onChange={(event) => runAdminAction(() => adminApi.updateUserStatus(user.id, event.target.value), 'Đã cập nhật trạng thái người dùng.')}>
                            {userStatuses.map((status) => (
                              <option key={status} value={status}>{userStatusLabel(status)}</option>
                            ))}
                          </select>
                        )}
                        <button className="secondary-button" type="button" onClick={() => runAdminAction(() => adminApi.logoutUserDevices(user.id), 'Đã thu hồi phiên đăng nhập của người dùng.')}>
                          <LogOut size={15} />
                        </button>
                        {isAdminUser ? (
                          <span className="role-lock">Khoá quản trị</span>
                        ) : (
                          <>
                            <button
                              className={isStaffUser ? 'danger-button role-action' : 'secondary-button role-action'}
                              type="button"
                              onClick={() =>
                                runAdminAction(
                                  () => adminApi.updateUserRole(user.id, 'ROLE_STAFF', !isStaffUser),
                                  isStaffUser ? 'Đã gỡ vai trò STAFF.' : 'Đã thêm vai trò STAFF.',
                                )
                              }
                            >
                              {isStaffUser ? 'Gỡ STAFF' : 'Thêm STAFF'}
                            </button>
                            <button
                              className={isCarrierUser ? 'danger-button role-action' : 'secondary-button role-action'}
                              type="button"
                              onClick={() =>
                                runAdminAction(
                                  () => adminApi.updateUserRole(user.id, 'ROLE_CARRIER', !isCarrierUser),
                                  isCarrierUser ? 'Đã gỡ vai trò CARRIER.' : 'Đã thêm vai trò CARRIER.',
                                )
                              }
                            >
                              {isCarrierUser ? 'Gỡ CARRIER' : 'Thêm CARRIER'}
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
                label={`${filteredUsers.length} người dùng`}
                setPage={setUserPage}
                totalPages={pagedUsers.totalPages}
              />
              <button
                className="danger-button"
                type="button"
                onClick={() => {
                  if (window.confirm('Đăng xuất tất cả người dùng khỏi mọi thiết bị?')) {
                    runAdminAction(() => adminApi.logoutAllUsers(), 'Đã thu hồi phiên đăng nhập của tất cả người dùng.')
                  }
                }}
              >
                <Ban size={16} />
                Đăng xuất tất cả người dùng
              </button>
            </section>
          )}

          {activeSection === 'carriers' && canManageUsersAndCarriers && (
            <section className="admin-panel-block carrier-admin-panel">
              <div className="panel-heading">
                <h3>Quản lý đơn vị vận chuyển</h3>
                <button className="secondary-button" type="button" onClick={loadCarriers}>
                  <RefreshCw size={16} />
                  Tải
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
                    selectedCarrierId ? 'Đã cập nhật đơn vị vận chuyển.' : 'Đã tạo đơn vị vận chuyển.',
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
                  <option value="">Hồ sơ vận chuyển mới</option>
                  {carriers.map((carrier) => (
                    <option key={carrier.id} value={carrier.id}>
                      {carrier.name} - {carrier.phone}
                    </option>
                  ))}
                </select>
                <select value={carrierForm.userId} onChange={(event) => setCarrierForm((current) => ({ ...current, userId: event.target.value }))}>
                  <option value="">Chưa liên kết người dùng</option>
                  {carrierUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.email} - {user.name || user.id}
                    </option>
                  ))}
                </select>
                <input value={carrierForm.name} onChange={(event) => setCarrierForm((current) => ({ ...current, name: event.target.value }))} placeholder="Tên hiển thị đơn vị vận chuyển" required />
                <input value={carrierForm.phone} onChange={(event) => setCarrierForm((current) => ({ ...current, phone: event.target.value }))} placeholder="SĐT đơn vị vận chuyển" required />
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
                  <option value="">Tỉnh/Thành</option>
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
                  <option value="">Quận/Huyện</option>
                  {carrierDistricts.map((item) => (
                    <option key={item.DistrictID} value={item.DistrictID}>{item.DistrictName}</option>
                  ))}
                </select>
                <input type="number" min="1" value={carrierForm.maxActiveOrders} onChange={(event) => setCarrierForm((current) => ({ ...current, maxActiveOrders: event.target.value }))} placeholder="Số đơn xử lý tối đa" required />
                <label className="choice-row">
                  <input type="checkbox" checked={carrierForm.active} onChange={(event) => setCarrierForm((current) => ({ ...current, active: event.target.checked }))} />
                  <ToggleRight size={18} />
                  Đơn vị vận chuyển đang hoạt động
                </label>
                <div className="inline-actions">
                  <button className="secondary-button" type="submit">{selectedCarrierId ? 'Cập nhật' : 'Tạo'}</button>
                  <button className="secondary-button" type="button" onClick={() => selectCarrier(null)}>Xoá form</button>
                </div>
              </form>
              <div className="voucher-list">
                {carriers.length === 0 && <p className="empty-state">Chưa tải đơn vị vận chuyển nào.</p>}
                {carriers.map((carrier) => (
                  <article className="voucher-row carrier-row" key={carrier.id}>
                    <div>
                      <strong>{carrier.name}</strong>
                      <p>{carrier.phone}</p>
                    </div>
                    <span>{carrier.userEmail || 'Chưa liên kết người dùng'}</span>
                    <span>{carrier.provinceName || carrier.provinceId || 'Mọi tỉnh/thành'}</span>
                    <span>{carrier.currentAssignedOrders}/{carrier.maxActiveOrders} đang xử lý</span>
                    <div className="inline-actions">
                      <button className="secondary-button" type="button" onClick={() => selectCarrier(carrier)}>
                        Sửa
                      </button>
                      <button
                        className={carrier.active ? 'toggle-button active' : 'toggle-button'}
                        type="button"
                        onClick={() => runAdminAction(() => adminApi.setCarrierActive(carrier.id, !carrier.active), 'Đã cập nhật trạng thái đơn vị vận chuyển.')}
                      >
                        {carrier.active ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                        {carrier.active ? 'Đang hoạt động' : 'Ngưng hoạt động'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminPage
