import { useCallback, useEffect, useState } from 'react'
import { addressApi } from '../api/addressApi'
import { initialAddress } from '../constants/catalog'
import { AddressContext } from '../context/AddressContext'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'

export function AddressProvider({ children }) {
  const { showMessage } = useToast()
  const { authEmail, authenticated } = useAuth()

  const [addresses, setAddresses] = useState([])
  const [addressForm, setAddressForm] = useState(initialAddress)

  const loadAddresses = useCallback(async () => {
    if (!authEmail) return
    try {
      setAddresses(await addressApi.getMyAddresses())
    } catch (error) {
      showMessage(`Không tải được địa chỉ: ${error.message}`)
    }
  }, [authEmail, showMessage])

  const saveAddress = useCallback(
    async (event, addressPayload) => {
      event.preventDefault()
      if (!authenticated) {
        showMessage('Cần đăng nhập để lưu địa chỉ.')
        return
      }

      const payload = addressPayload ?? addressForm
      try {
        await addressApi.create({
          ...payload,
          provinceId: Number(payload.provinceId),
          districtId: Number(payload.districtId),
        })
        setAddressForm(initialAddress)
        await loadAddresses()
        showMessage('Đã lưu địa chỉ.')
      } catch (error) {
        showMessage(error.message)
      }
    },
    [addressForm, authenticated, loadAddresses, showMessage],
  )

  const setDefaultAddress = useCallback(
    async (id) => {
      try {
        await addressApi.setDefault(id)
        await loadAddresses()
      } catch (error) {
        showMessage(error.message)
      }
    },
    [loadAddresses, showMessage],
  )

  const deleteAddress = useCallback(
    async (id) => {
      try {
        await addressApi.remove(id)
        await loadAddresses()
      } catch (error) {
        showMessage(error.message)
      }
    },
    [loadAddresses, showMessage],
  )

  useEffect(() => {
    queueMicrotask(() => {
      if (authEmail) loadAddresses()
      else setAddresses([])
    })
  }, [authEmail, loadAddresses])

  const value = {
    addresses,
    addressForm,
    setAddressForm,
    loadAddresses,
    saveAddress,
    setDefaultAddress,
    deleteAddress,
  }

  return <AddressContext.Provider value={value}>{children}</AddressContext.Provider>
}
