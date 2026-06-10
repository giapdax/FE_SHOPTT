export function provinceIdOf(item) {
  return item?.ProvinceID ?? item?.provinceId ?? item?.id ?? ''
}

export function provinceNameOf(item) {
  return item?.ProvinceName ?? item?.provinceName ?? item?.name ?? ''
}

export function districtIdOf(item) {
  return item?.DistrictID ?? item?.districtId ?? item?.id ?? ''
}

export function districtNameOf(item) {
  return item?.DistrictName ?? item?.districtName ?? item?.name ?? ''
}

export function wardCodeOf(item) {
  return item?.WardCode ?? item?.wardCode ?? item?.code ?? item?.id ?? ''
}

export function wardNameOf(item) {
  return item?.WardName ?? item?.wardName ?? item?.name ?? ''
}
