import { useCallback, useEffect, useState } from 'react'
import { orderApi } from '../api/orderApi'
import { OrdersContext } from '../context/OrdersContext'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'

export function OrdersProvider({ children }) {
  const { showMessage } = useToast()
  const { authEmail } = useAuth()

  const [orders, setOrders] = useState([])
  const [adminOrders, setAdminOrders] = useState([])
  const [adminStatus, setAdminStatus] = useState('')

  const loadOrders = useCallback(async () => {
    if (!authEmail) return
    try {
      setOrders(await orderApi.getMyOrders())
    } catch (error) {
      showMessage(`Không tải được đơn hàng: ${error.message}`)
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

  const cancelOrder = useCallback(
    async (id) => {
      try {
        await orderApi.cancel(id)
        await loadOrders()
        showMessage('Đã hủy đơn hàng.')
      } catch (error) {
        showMessage(error.message)
      }
    },
    [loadOrders, showMessage],
  )

  const updateAdminOrder = useCallback(
    async (id, status) => {
      try {
        await orderApi.updateAdminStatus(id, { status, note: 'Updated from Jewelry_shop_FE' })
        await loadAdminOrders()
        showMessage('Đã cập nhật trạng thái đơn.')
      } catch (error) {
        showMessage(error.message)
      }
    },
    [loadAdminOrders, showMessage],
  )

  useEffect(() => {
    queueMicrotask(() => {
      if (authEmail) {
        loadOrders()
      } else {
        setOrders([])
        setAdminOrders([])
      }
    })
  }, [authEmail, loadOrders])

  const value = {
    orders,
    adminOrders,
    adminStatus,
    setAdminStatus,
    loadOrders,
    loadAdminOrders,
    cancelOrder,
    updateAdminOrder,
  }

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
}
