import { useCatalog } from '../../hooks/useCatalog'

function CategoryChips() {
  const { categories, category, setCategory } = useCatalog()

  if (!categories.length) return null

  return (
    <section className="category-band" aria-label="Danh mục sản phẩm">
      <div className="section-head">
        <h2 className="section-title">Bạn đang tìm gì hôm nay?</h2>
        <p>Chọn nhanh danh mục trang sức yêu thích</p>
      </div>
      <div className="category-chips">
        <button
          type="button"
          className={`category-chip ${category === 'all' ? 'active' : ''}`}
          onClick={() => setCategory('all')}
        >
          Tất cả
        </button>
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`category-chip ${category === item.id ? 'active' : ''}`}
            onClick={() => setCategory(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>
    </section>
  )
}

export default CategoryChips
