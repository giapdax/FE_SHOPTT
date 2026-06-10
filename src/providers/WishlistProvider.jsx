import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { wishlistApi } from '../api/wishlistApi'
import { getErrorMessage } from '../utils/apiError'
import { WishlistContext } from '../context/WishlistContext'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'

export function WishlistProvider({ children }) {
  const { showMessage } = useToast()
  const { authEmail, authenticated } = useAuth()
  const navigate = useNavigate()

  const [wishlist, setWishlist] = useState([])

  const wishlistProductIds = useMemo(
    () => new Set(wishlist.map((item) => item.product?.id ?? item.productId)),
    [wishlist],
  )

  const loadWishlist = useCallback(async () => {
    if (!authEmail) return
    try {
      setWishlist(await wishlistApi.getWishlist())
    } catch (error) {
      showMessage(`Wishlist: ${getErrorMessage(error)}`)
    }
  }, [authEmail, showMessage])

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!authenticated) {
        showMessage('Cần đăng nhập để dùng wishlist.')
        navigate('/account')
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
    },
    [authenticated, loadWishlist, navigate, showMessage, wishlistProductIds],
  )

  useEffect(() => {
    queueMicrotask(() => {
      if (authEmail) loadWishlist()
      else setWishlist([])
    })
  }, [authEmail, loadWishlist])

  const value = {
    wishlist,
    wishlistProductIds,
    loadWishlist,
    toggleWishlist,
  }

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
