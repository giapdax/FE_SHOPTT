import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Không tìm thấy trang</h2>
      </div>
      <p className="empty-state">Trang bạn tìm không tồn tại.</p>
      <Link className="primary-button" to="/">
        Tiếp tục mua sắm
      </Link>
    </section>
  )
}

export default NotFoundPage
