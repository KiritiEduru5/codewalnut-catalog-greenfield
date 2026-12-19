import { useEffect, useState } from 'react';
import { searchProducts } from '../api.js';

/**
 * Fetches results whenever the committed filters change.
 * Each effect run owns an AbortController and an 'ignore' flag, so an older (slower) response can
 * never overwrite the state of a newer request, and a superseded request never clears 'loading'.
 */
export function useProductSearch({ q, category, page, reloadKey }) {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  useEffect(() => {
    const controller = new AbortController();
    let ignore = false;

    setState((value) => ({ ...value, loading: true, error: null }));

    searchProducts({ q, category, page, size: 10 }, controller.signal)
      .then((data) => {
        if (!ignore) setState({ loading: false, error: null, data });
      })
      .catch((e) => {
        if (ignore || e.name === 'AbortError') return;
        setState((value) => ({ ...value, loading: false, error: e.message }));
      });

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [q, category, page, reloadKey]);

  return state;
}