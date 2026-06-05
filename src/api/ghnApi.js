import { apiRequest } from './client'

export const ghnApi = {
  getProvinces: () => apiRequest('/api/ghn/provinces'),
  getDistricts: (provinceId) => apiRequest(`/api/ghn/districts?provinceId=${encodeURIComponent(provinceId)}`),
  getWards: (districtId) => apiRequest(`/api/ghn/wards?districtId=${encodeURIComponent(districtId)}`),
}
