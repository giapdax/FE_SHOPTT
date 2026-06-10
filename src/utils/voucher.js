import { formatMoney } from './money'

export function buildVoucherPayload(voucher) {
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

export function describeVoucherDiscount(voucher) {
  if (voucher.discountType === 'PERCENT') {
    const cap = Number(voucher.maxDiscountAmount ?? 0) > 0 ? `, max ${formatMoney(voucher.maxDiscountAmount)}` : ''
    return `${voucher.discountValue}%${cap}`
  }
  return formatMoney(voucher.discountValue)
}
