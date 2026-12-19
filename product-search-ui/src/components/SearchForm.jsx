import { MAX_QUERY_LENGTH } from '../api.js';

const CATEGORIES = [
  { value: '', label: 'All categories' },
  { value: 'TOOLS', label: 'Tools' },
  { value: 'OFFICE', label: 'Office' },
  { value: 'ELECTRONICS', label: 'Electronics' },
];

export default function SearchForm({ text, onTextChange, category, onCategoryChange }) {
  return (
    <form className="row g-3 mb-4" role="search" onSubmit={(e) => e.preventDefault()}>
      <div className="col-12 col-md-8">
        <label htmlFor="q" className="form-label">Product name starts with</label>
        <input
          id="q"
          type="search"
          className="form-control"
          placeholder="e.g. Alpha"
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
        />
      </div>
      <div className="col-12 col-md-4">
        <label htmlFor="category" className="form-label">Category</label>
        <select
          id="category"
          className="form-select"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>
    </form>
  );
}