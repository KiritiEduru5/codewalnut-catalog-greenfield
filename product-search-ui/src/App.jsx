
import { useState } from 'react';

import SearchForm from './components/SearchForm.jsx';
import ResultsTable from './components/ResultsTable.jsx';
import Pager from './components/Pager.jsx';

import { useDebouncedEffect } from './hooks/useDebouncedCallback.js';
import { useProductSearch } from './hooks/useProductSearch.js';

export const DEBOUNCE_MS = 300;

export default function App() {

  // Text entered by the user
  const [text, setText] = useState('');

  // Filters sent to backend API
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    page: 0
  });

  // Used to retry failed API requests
  const [reloadKey, setReloadKey] = useState(0);

  // Debounce search input by 300 milliseconds
  useDebouncedEffect(
    () => {
      setFilters((value) => ({
        ...value,
        q: text.trim(),
        page: 0
      }));
    },
    DEBOUNCE_MS,
    text
  );

  // Fetch products from backend
  const {
    loading,
    error,
    data
  } = useProductSearch({
    ...filters,
    reloadKey
  });

  // Handle category selection
  const changeCategory = (category) => {
    setFilters((value) => ({
      ...value,
      category,
      page: 0
    }));
  };

  // Handle pagination
  const changePage = (page) => {
    setFilters((value) => ({
      ...value,
      page
    }));
  };

  // Search result states
  const hasResults = Boolean(data?.items?.length);

  const empty = data && data.items?.length === 0;

  return (
    <>
      {/* Application Header */}
      <header className="app-header">
        <div
          className="container"
          style={{ maxWidth: 960 }}
        >
          <h1 className="h2 fw-bold mb-1">
            Product search
          </h1>

          <p className="mb-0">
            Find products by name and by category
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main
        className="container pb-5"
        style={{ maxWidth: 960 }}
      >
        <div className="app-card app-card-overlap p-3 p-md-4">

          {/* Search Input and Category Filter */}
          <SearchForm
            text={text}
            onTextChange={setText}
            category={filters.category}
            onCategoryChange={changeCategory}
          />

          {/* Search Status */}
          <div
            aria-live="polite"
            className="mb-2 text-body-secondary"
            style={{ minHeight: '1.5rem' }}
          >
            {loading && (
              <span>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                />
                Loading...
              </span>
            )}

            {!loading && data && !error && (
              <span>
                <span className="total-pill">
                  {data.total}
                </span>{' '}
                {data.total === 1
                  ? 'product'
                  : 'products'} found
              </span>
            )}
          </div>

          {/* Error Handling */}
          {error && (
            <div
              className="alert alert-danger d-flex justify-content-between align-items-center"
              role="alert"
            >
              <span>{error}</span>

              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() =>
                  setReloadKey((value) => value + 1)
                }
              >
                Retry
              </button>
            </div>
          )}

          {/* Product Results */}
          {hasResults && (
            <div
              aria-busy={loading}
              style={{
                opacity: loading ? 0.5 : 1
              }}
            >
              <ResultsTable items={data.items} />
            </div>
          )}

          {/* Empty State */}
          {empty && !error && !loading && (
            <p className="text-center text-body-secondary py-4">
              No products match your search.
            </p>
          )}

          {/* Pagination */}
          {data && data.total > 0 && (
            <Pager
              page={data.page}
              totalPages={data.totalPages}
              disabled={loading}
              onChange={changePage}
            />
          )}

        </div>
      </main>
    </>
  );
}
