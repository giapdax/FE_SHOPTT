import { useMemo, useState } from 'react'
import { ToggleLeft, ToggleRight } from 'lucide-react'
import { matchesAdminSearch } from '../../utils/admin'
import { paginateItems } from '../../utils/orders'
import PaginationControls from './PaginationControls'

function ActiveList({ items, onToggle, title }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const filteredItems = useMemo(() => items.filter((item) => matchesAdminSearch(item, search)), [items, search])
  const pagedItems = useMemo(() => paginateItems(filteredItems, page), [filteredItems, page])

  return (
    <div className="active-list">
      <div className="active-list-heading">
        <h4>{title}</h4>
        <input
          className="admin-search-input"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder={`Tìm ${title.toLowerCase()} theo tên hoặc mã`}
        />
      </div>
      {pagedItems.pageItems.map((item) => {
        const active = item.active !== false
        return (
          <article className="toggle-row" key={item.id}>
            <div>
              <strong>{item.name || item.sku || item.id}</strong>
              <p>{item.slug || item.size || item.id}</p>
            </div>
            <button className={active ? 'toggle-button active' : 'toggle-button'} type="button" onClick={() => onToggle(item)}>
              {active ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
              {active ? 'Đang hoạt động' : 'Ngưng hoạt động'}
            </button>
          </article>
        )
      })}
      {filteredItems.length === 0 && <p className="empty-state">Không có bản ghi nào phù hợp.</p>}
      <PaginationControls
        currentPage={pagedItems.currentPage}
        label={`${filteredItems.length} bản ghi`}
        setPage={setPage}
        totalPages={pagedItems.totalPages}
      />
    </div>
  )
}

export default ActiveList
