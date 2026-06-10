function ProductSkeleton() {
  return (
    <article className="product-card skeleton-card" aria-label="Đang tải sản phẩm">
      <div className="skeleton skeleton-media" />
      <div className="product-content">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line medium" />
      </div>
    </article>
  )
}

export default ProductSkeleton
