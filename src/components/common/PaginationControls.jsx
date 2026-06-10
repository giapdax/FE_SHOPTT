function PaginationControls({ currentPage, label, setPage, totalPages }) {
  return (
    <div className="pagination-controls">
      <span>{label} · Page {currentPage}/{totalPages}</span>
      <div>
        <button className="secondary-button" type="button" disabled={currentPage <= 1} onClick={() => setPage((page) => Math.max(page - 1, 1))}>
          Prev
        </button>
        <button className="secondary-button" type="button" disabled={currentPage >= totalPages} onClick={() => setPage((page) => Math.min(page + 1, totalPages))}>
          Next
        </button>
      </div>
    </div>
  )
}

export default PaginationControls
