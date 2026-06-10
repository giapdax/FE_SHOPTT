import { Check, ChevronDown, RefreshCw, Search } from 'lucide-react'
import { useCatalog } from '../../hooks/useCatalog'

function FilterField({ label, value, onChange, children }) {
  return (
    <label className="filter-field">
      <span className="filter-field-label">{label}</span>
      <span className="filter-select">
        <select value={value} onChange={(event) => onChange(event.target.value)}>
          {children}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  )
}

function CatalogToolbar() {
  const {
    query,
    setQuery,
    category,
    setCategory,
    categories,
    brand,
    setBrand,
    brands,
    materialFilter,
    setMaterialFilter,
    materialOptions,
    goldAgeFilter,
    setGoldAgeFilter,
    goldAgeOptions,
    stoneTypeFilter,
    setStoneTypeFilter,
    stoneTypeOptions,
    maxPriceFilter,
    setMaxPriceFilter,
    inStockOnly,
    setInStockOnly,
    sortMode,
    setSortMode,
    loadCatalog,
  } = useCatalog()

  return (
    <section className="filter-bar" aria-label="Bộ lọc sản phẩm">
      <div className="filter-top">
        <label className="filter-search">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm kiếm trang sức theo tên, mẫu mã…"
          />
        </label>
        <button className="filter-reload" type="button" onClick={loadCatalog} title="Tải lại danh sách">
          <RefreshCw size={16} />
          <span>Tải lại</span>
        </button>
      </div>

      <div className="filter-fields">
        <FilterField label="Danh mục" value={category} onChange={setCategory}>
          <option value="all">Tất cả danh mục</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </FilterField>

        <FilterField label="Thương hiệu" value={brand} onChange={setBrand}>
          <option value="all">Tất cả thương hiệu</option>
          {brands.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </FilterField>

        <FilterField label="Chất liệu" value={materialFilter} onChange={setMaterialFilter}>
          <option value="all">Tất cả chất liệu</option>
          {materialOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </FilterField>

        <FilterField label="Tuổi vàng" value={goldAgeFilter} onChange={setGoldAgeFilter}>
          <option value="all">Tất cả tuổi vàng</option>
          {goldAgeOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </FilterField>

        <FilterField label="Loại đá" value={stoneTypeFilter} onChange={setStoneTypeFilter}>
          <option value="all">Tất cả loại đá</option>
          {stoneTypeOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </FilterField>

        <label className="filter-field">
          <span className="filter-field-label">Giá tối đa</span>
          <span className="filter-input">
            <input
              min="0"
              type="number"
              value={maxPriceFilter}
              onChange={(event) => setMaxPriceFilter(event.target.value)}
              placeholder="Không giới hạn"
            />
            <em>₫</em>
          </span>
        </label>

        <FilterField label="Sắp xếp" value={sortMode} onChange={setSortMode}>
          <option value="featured">Nổi bật</option>
          <option value="priceAsc">Giá: thấp → cao</option>
          <option value="priceDesc">Giá: cao → thấp</option>
        </FilterField>

        <button
          type="button"
          className={`filter-toggle ${inStockOnly ? 'active' : ''}`}
          aria-pressed={inStockOnly}
          onClick={() => setInStockOnly(!inStockOnly)}
        >
          <span className="filter-toggle-box">{inStockOnly && <Check size={13} />}</span>
          Chỉ còn hàng
        </button>
      </div>
    </section>
  )
}

export default CatalogToolbar
