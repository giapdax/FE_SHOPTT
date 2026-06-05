export function createEmptyCart() {
  return { items: [], subtotal: 0 }
}

export function getCartCount(items) {
  return items.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0)
}
