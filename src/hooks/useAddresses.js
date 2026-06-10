import { useContext } from 'react'
import { AddressContext } from '../context/AddressContext'

export function useAddresses() {
  const context = useContext(AddressContext)
  if (!context) {
    throw new Error('useAddresses must be used within a AddressProvider')
  }
  return context
}
