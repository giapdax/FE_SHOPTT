export function carrierToForm(carrier) {
  return {
    userId: carrier?.userId ?? '',
    name: carrier?.name ?? '',
    phone: carrier?.phone ?? '',
    provinceId: carrier?.provinceId ?? '',
    provinceName: carrier?.provinceName ?? '',
    districtId: carrier?.districtId ?? '',
    districtName: carrier?.districtName ?? '',
    maxActiveOrders: carrier?.maxActiveOrders ?? 10,
    active: carrier?.active !== false,
  }
}
