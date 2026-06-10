import { AlertCircle } from 'lucide-react'
import { useToast } from '../../hooks/useToast'

function Toast() {
  const { message } = useToast()
  if (!message) return null
  return (
    <div className="toast" role="status">
      <AlertCircle size={18} />
      {message}
    </div>
  )
}

export default Toast
