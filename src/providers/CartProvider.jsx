import { useCallback, useEffect, useMemo, useState } from 'react'
import { cartApi } from '../api/cartApi'
import { createEmptyCart, getCartCount } from '../state/cartState'
import { localItemTotal } from '../utils/catalog'
import { normalizeMoney } from '../utils/money'
import { CartContext } from '../context/CartContext'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'
import { useCatalog } from '../hooks/useCatalog'

export function CartProvider({ children }) {
  const { showMessage } = useToast()
  const { authEmail, authenticated } = useAuth()
  const { stores, selectedVariantByProduct, selectedStoreByVariant, inventoryByVariant } = useCatalog()

  const [cart, setCart] = useState(createEmptyCart())
  const [localCart, setLocalCart] = useState([])

  const activeCart = useMemo(
    () => (authenticated ? cart.items ?? [] : localCart),
    [authenticated, cart.items, localCart],
  )
  const activeSubtotal = useMemo(
    () =>
      authenticated
        ? normalizeMoney(cart.subtotal)
        : localCart.reduce((sum, item) => sum + localItemTotal(item), 0),
    [authenticated, cart.subtotal, localCart],
  )
  const cartCount = useMemo(() => getCartCount(activeCart), [activeCart])

  const loadCart = useCallback(async () => {
    if (!authEmail) return
    try {
      setCart(await cartApi.getCart())
    } catch (error) {
      if (!error.message.includes('trong')) showMessage(`Không tải được giỏ hàng: ${error.message}`)
      setCart(createEmptyCart())
    }
  }, [authEmail, showMessage])

  const removeCartItem = useCallback(
    async (item) => {
      if (!authenticated) {
        setLocalCart((current) => current.filter((candidate) => candidate.id !== item.id))
        return
      }

      try {
        setCart(await cartApi.removeItem(item.id))
      } catch (error) {
        showMessage(error.message)
      }
    },
    [authenticated, showMessage],
  )

  const changeCartQuantity = useCallback(
    async (item, quantity) => {
      if (quantity <= 0) {
        return removeCartItem(item)
      }

      if (!authenticated) {
        setLocalCart((current) => current.map((candidate) => (candidate.id === item.id ? { ...candidate, quantity } : candidate)))
        return
      }

      try {
        setCart(await cartApi.updateItem(item.id, { quantity }))
      } catch (error) {
        showMessage(error.message)
      }
    },
    [authenticated, removeCartItem, showMessage],
  )

  const clearCart = useCallback(async () => {
    if (!authenticated) {
      setLocalCart([])
      return
    }

    try {
      setCart(await cartApi.clear())
    } catch (error) {
      showMessage(error.message)
    }
  }, [authenticated, showMessage])

  const addToCart = useCallback(
    async (product) => {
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
        await cartApi.addItem({ productVariantId: variant.id, storeId, quantity: 1 })
        setCart(await cartApi.getCart())
        showMessage('Đã thêm vào giỏ hàng.')
      } catch (error) {
        showMessage(error.message)
      }
    },
    [authenticated, inventoryByVariant, selectedStoreByVariant, selectedVariantByProduct, showMessage, stores],
  )

  useEffect(() => {
    queueMicrotask(() => {
      if (authEmail) loadCart()
      else setCart(createEmptyCart())
    })
  }, [authEmail, loadCart])

  const value = useMemo(
    () => ({
      cart,
      localCart,
      activeCart,
      activeSubtotal,
      cartCount,
      loadCart,
      addToCart,
      changeCartQuantity,
      removeCartItem,
      clearCart,
    }),
    [cart, localCart, activeCart, activeSubtotal, cartCount, loadCart, addToCart, changeCartQuantity, removeCartItem, clearCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
