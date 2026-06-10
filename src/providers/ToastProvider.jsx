import { useCallback, useMemo, useRef, useState } from 'react'
import { ToastContext } from '../context/ToastContext'

export function ToastProvider({ children }) {
  const [message, setMessage] = useState('')
  const timerRef = useRef(null)

  const showMessage = useCallback((text) => {
    setMessage(text)
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => setMessage(''), 4200)
  }, [])

  const value = useMemo(() => ({ message, showMessage }), [message, showMessage])

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}
