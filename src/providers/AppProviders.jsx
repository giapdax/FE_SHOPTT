import { AuthProvider } from './AuthProvider'
import { CatalogProvider } from './CatalogProvider'
import { OrdersProvider } from './OrdersProvider'
import { WishlistProvider } from './WishlistProvider'
import { AddressProvider } from './AddressProvider'
import { CartProvider } from './CartProvider'
import { CheckoutProvider } from './CheckoutProvider'

// Provider order is a topological sort of cross-domain dependencies:
// Cart needs Auth + Catalog; Checkout needs Auth + Cart + Address + Catalog + Orders + Wishlist.
export function AppProviders({ children }) {
  return (
    <AuthProvider>
      <CatalogProvider>
        <OrdersProvider>
          <WishlistProvider>
            <AddressProvider>
              <CartProvider>
                <CheckoutProvider>{children}</CheckoutProvider>
              </CartProvider>
            </AddressProvider>
          </WishlistProvider>
        </OrdersProvider>
      </CatalogProvider>
    </AuthProvider>
  )
}
