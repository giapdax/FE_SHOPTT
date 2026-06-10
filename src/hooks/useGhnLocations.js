import { useEffect, useState } from 'react'
import { ghnApi } from '../api/ghnApi'
import { fallbackGhnDistricts, fallbackGhnProvinces, fallbackGhnWards } from '../constants/ghn'

// Loads GHN province/district/ward option lists, cascading on the selected ids.
// Falls back to a minimal seed list when the backend GHN proxy is unavailable.
export function useGhnLocations(provinceId, districtId) {
  const [provinces, setProvinces] = useState([])
  const [districts, setDistricts] = useState([])
  const [wards, setWards] = useState([])

  useEffect(() => {
    let ignore = false
    async function loadProvinces() {
      try {
        const data = await ghnApi.getProvinces()
        if (!ignore) setProvinces(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setProvinces(fallbackGhnProvinces)
      }
    }
    loadProvinces()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false
    async function loadDistricts() {
      if (!provinceId) {
        setDistricts([])
        return
      }
      try {
        const data = await ghnApi.getDistricts(provinceId)
        if (!ignore) setDistricts(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setDistricts(fallbackGhnDistricts)
      }
    }
    loadDistricts()
    return () => {
      ignore = true
    }
  }, [provinceId])

  useEffect(() => {
    let ignore = false
    async function loadWards() {
      if (!districtId) {
        setWards([])
        return
      }
      try {
        const data = await ghnApi.getWards(districtId)
        if (!ignore) setWards(Array.isArray(data) ? data : [])
      } catch {
        if (!ignore) setWards(fallbackGhnWards)
      }
    }
    loadWards()
    return () => {
      ignore = true
    }
  }, [districtId])

  return { provinces, districts, wards }
}
