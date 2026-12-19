export default function Pager({ page, totalPages, disabled, onChange }) {
  const lastPage = Math.max(totalPages - 1, 0);
  return (
    <nav aria-label="Search results pages" className="d-flex align-items-center justify-content-between">
      <button
        type="button"
        className="btn btn-outline-primary"
        disabled={disabled || page <= 0}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</span>
      <button
        type="button"
        className="btn btn-outline-primary"
        disabled={disabled || page >= lastPage}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}