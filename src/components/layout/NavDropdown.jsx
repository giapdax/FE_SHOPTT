import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

// Nav dropdown dùng chung cho Danh mục / Thương hiệu / Chính sách.
// - Desktop (thiết bị có hover): tự sổ xuống khi di chuột vào, tự ẩn khi di ra (có delay chống giật).
// - Mobile/touch: mở-đóng bằng click/tap.
// - Đóng khi click ra ngoài hoặc nhấn Escape.
function NavDropdown({ label, children, align = 'left' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const closeTimer = useRef(null)

  // Thiết bị có hover thật (chuột) mới dùng cơ chế hover; touch giữ click.
  const canHover = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }

  const openNow = () => {
    clearCloseTimer()
    setOpen(true)
  }

  const scheduleClose = () => {
    clearCloseTimer()
    closeTimer.current = setTimeout(() => setOpen(false), 140)
  }

  useEffect(() => {
    function onPointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  // Dọn timer khi unmount.
  useEffect(() => clearCloseTimer, [])

  const handleMouseEnter = () => {
    if (canHover()) openNow()
  }

  const handleMouseLeave = () => {
    if (canHover()) scheduleClose()
  }

  const handleTriggerClick = () => {
    // Trên touch (không hover) dùng click để bật/tắt; trên desktop hover đã mở sẵn.
    setOpen((value) => !value)
  }

  return (
    <div
      className={`nav-dropdown ${open ? 'open' : ''}`}
      ref={rootRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className={`nav-dropdown-trigger ${open ? 'open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={handleTriggerClick}
        onFocus={() => canHover() && openNow()}
      >
        {label}
        <ChevronDown size={15} />
      </button>
      <div
        className={`nav-dropdown-panel ${align === 'right' ? 'align-right' : ''} ${open ? 'is-open' : ''}`}
        role="menu"
        aria-hidden={!open}
        onClick={() => setOpen(false)}
      >
        {children}
      </div>
    </div>
  )
}

export default NavDropdown
