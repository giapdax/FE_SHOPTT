import { normalizeMoney } from './money'

export function minVariant(product) {
  return product?.variants?.filter((variant) => variant.active !== false).sort((a, b) => normalizeMoney(a.price) - normalizeMoney(b.price))[0]
}

export function itemImage(products, variantId) {
  const product = products.find((candidate) => candidate.variants?.some((variant) => variant.id === variantId))
  const variant = product?.variants?.find((candidate) => candidate.id === variantId)
  return variant?.imageUrl || product?.thumbnailUrl
}

export function localItemTotal(item) {
  return normalizeMoney(item.unitPrice ?? item.price) * item.quantity
}
