import { adminPageSize } from '../constants/admin'

const ORDER_STATUS_LABELS = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PAYMENT_FAILED: 'Thanh toán thất bại',
  PAID: 'Đã thanh toán',
  PROCESSING: 'Đang xử lý',
  READY_FOR_PICKUP: 'Sẵn sàng lấy hàng',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  PICKED_UP: 'Đã nhận hàng',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã huỷ',
  EXPIRED: 'Hết hạn',
  RETURN_REQUESTED: 'Yêu cầu trả hàng',
  RETURNED: 'Đã trả hàng',
  REFUNDED: 'Đã hoàn tiền',
  NEED_MANUAL_PROCESSING: 'Cần xử lý thủ công',
}

const USER_STATUS_LABELS = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Ngưng hoạt động',
  TEMP_LOCKED: 'Tạm khoá',
  BANNED: 'Bị cấm',
}

const METHOD_LABELS = {
  COD: 'Thanh toán khi nhận (COD)',
  VNPAY: 'VNPAY',
  GHN: 'Giao Hàng Nhanh (GHN)',
  PICKUP: 'Nhận tại cửa hàng',
  MANUAL: 'Giao thủ công',
}

export function orderStatusLabel(status) {
  return ORDER_STATUS_LABELS[status] ?? status ?? '—'
}

export function userStatusLabel(status) {
  return USER_STATUS_LABELS[status] ?? status ?? '—'
}

export function methodLabel(method) {
  return METHOD_LABELS[method] ?? method ?? '—'
}

export function statusTone(status) {
  if (['PENDING_PAYMENT', 'PAYMENT_FAILED', 'EXPIRED'].includes(status)) return 'is-pending'
  if (['PROCESSING', 'READY_FOR_PICKUP', 'SHIPPING', 'PAID'].includes(status)) return 'is-active'
  if (['DELIVERED', 'PICKED_UP', 'COMPLETED'].includes(status)) return 'is-success'
  if (['CANCELLED', 'RETURNED', 'REFUNDED'].includes(status)) return 'is-muted'
  return 'is-manual'
}

export function matchesOrderSearch(order, query) {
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

export function matchesOrderFilters(order, filters) {
  if (filters.status && order.status !== filters.status) return false
  if (filters.deliveryMethod && order.deliveryMethod !== filters.deliveryMethod) return false
  if (filters.paymentMethod && order.paymentMethod !== filters.paymentMethod) return false

  const createdAt = order.createdAt ? new Date(order.createdAt) : null
  if (filters.dateFrom && createdAt && createdAt < new Date(`${filters.dateFrom}T00:00:00`)) return false
  if (filters.dateTo && createdAt && createdAt > new Date(`${filters.dateTo}T23:59:59`)) return false

  return matchesOrderSearch(order, filters.search ?? '')
}

export function uniqueOrderValues(orders, field) {
  return [...new Set(orders.map((order) => order?.[field]).filter(Boolean))]
}

export function paginateItems(items, page, pageSize = adminPageSize) {
  const totalPages = Math.max(Math.ceil(items.length / pageSize), 1)
  const currentPage = Math.min(Math.max(page, 1), totalPages)
  const start = (currentPage - 1) * pageSize
  return {
    currentPage,
    pageItems: items.slice(start, start + pageSize),
    totalPages,
  }
}
