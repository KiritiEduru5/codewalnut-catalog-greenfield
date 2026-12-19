export const PAGE_SIZE = 10;
export const MAX_QUERY_LENGTH = 80;

export class ApiError extends Error {}

/**
 * Calls GET /api/products/search. Pagination, filtering and sorting are all done by the server.
 * Pass an AbortSignal so superseded requests can be cancelled.
 */
export async function searchProducts({ q, category, page, size = PAGE_SIZE }, signal) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (q) params.set('q', q);
  if (category) params.set('category', category);

  let response;
  try {
    response = await fetch(`/api/products/search?${params}`, { signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Could not reach the server. Check that the API is running.');
  }

  if (!response.ok) {
    let message = `Search failed (HTTP ${response.status})`;
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      // non-JSON error body: keep the generic message
    }
    throw new ApiError(message);
  }

  return response.json();
}