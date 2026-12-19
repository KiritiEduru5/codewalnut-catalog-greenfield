import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import App from './App.jsx';

// Test data helper
const item = (
  id,
  name,
  category = 'TOOLS',
  priceCents = 10000
) => ({
  id,
  name,
  category,
  priceCents
});

// API response helper
const page = (items, extra = {}) => ({
  items,
  page: 0,
  size: 10,
  total: items.length,
  totalPages: items.length ? 1 : 0,
  ...extra
});

// Successful API response
const ok = (body) =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve(body)
  });

let fetchMock;

// Extract API request URLs
const urls = () =>
  fetchMock.mock.calls.map(
    ([url]) => new URL(url, 'http://x')
  );

// Setup before each test
beforeEach(() => {
  fetchMock = vi.fn().mockImplementation(() =>
    ok(page([
      item('FIX-001', 'Alpha Drill')
    ]))
  );

  vi.stubGlobal('fetch', fetchMock);
});

// Cleanup after each test
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {

  // Test 1: Initial loading and product display
  it('loads results on mount and shows total and USD prices', async () => {

    render(<App />);

    expect(
      await screen.findByText('Alpha Drill')
    ).toBeInTheDocument();

    expect(
      screen.getByText('$100.00')
    ).toBeInTheDocument();

    expect(
      document.querySelector('section[aria-live]')
    ).toHaveTextContent('1 product found');

  });

  // Test 2: Search debounce
  it('debounces rapid typing into a single request', async () => {

    const user = userEvent.setup();

    render(<App />);

    await screen.findByText('Alpha Drill');

    fetchMock.mockClear();

    await user.type(
      screen.getByLabelText(/Name starts with/i),
      'alpha'
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    expect(
      urls()[0].searchParams.get('page')
    ).toBe('0');

    expect(
      urls()[0].searchParams.get('q')
    ).toBe('alpha');

  });

  // Test 3: Prevent stale API responses
  it('shows only the latest response when an older request resolves last', async () => {

    const user = userEvent.setup();

    render(<App />);

    await screen.findByText('Alpha Drill');

    let resolveSlow;

    fetchMock
      .mockImplementationOnce(
        () => new Promise((resolve) => {
          resolveSlow = resolve;
        })
      )
      .mockImplementationOnce(
        () => ok(page([
          item(
            'FIX-005',
            'A+B Adapter',
            'ELECTRONICS'
          )
        ]))
      );

    const input = screen.getByLabelText(
      /Name starts with/i
    );

    // First request: q=a
    await user.type(input, 'a');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    // Second request: q=ab
    await user.type(input, 'b');

    expect(
      await screen.findByText('A+B Adapter')
    ).toBeInTheDocument();

    // Resolve the older request after the newer one
    await act(async () => {
      resolveSlow({
        ok: true,
        status: 200,
        json: () => Promise.resolve(
          page([
            item('OLD-1', 'Stale Result')
          ])
        )
      });
    });

    expect(
      screen.queryByText('Stale Result')
    ).not.toBeInTheDocument();

    expect(
      screen.getByText('A+B Adapter')
    ).toBeInTheDocument();

    expect(
      screen.queryByText('Loading...')
    ).not.toBeInTheDocument();

  });

  // Test 4: Pagination and category filtering
  it('pages with Next/Previous and resets to page 0 when the category changes', async () => {

    const user = userEvent.setup();

    fetchMock.mockImplementation(async (url) => {

      const p = Number(
        new URL(url, 'http://x')
          .searchParams.get('page')
      );

      return ok(
        page(
          [item(`P-${p}`, `Item ${p}`)],
          {
            page: p,
            total: 25,
            totalPages: 3
          }
        )
      );
    });

    render(<App />);

    await screen.findByText('Item 0');

    // Move to next page
    await user.click(
      screen.getByRole('button', {
        name: 'Next'
      })
    );

    expect(
      await screen.findByText('Page 2 of 3')
    ).toBeInTheDocument();

    expect(
      urls().at(-1).searchParams.get('page')
    ).toBe('1');

    // Change category
    await user.selectOptions(
      screen.getByLabelText('Category'),
      'OFFICE'
    );

    await screen.findByText('Item 0');

    const last = urls().at(-1);

    expect(
      last.searchParams.get('category')
    ).toBe('OFFICE');

    expect(
      last.searchParams.get('page')
    ).toBe('0');

  });

  // Test 5: Pagination button states
  it('disables Previous on the first page and Next on the last page', async () => {

    const user = userEvent.setup();

    fetchMock.mockImplementation(async (url) => {

      const p = Number(
        new URL(url, 'http://x')
          .searchParams.get('page')
      );

      return ok(
        page(
          [item(`P-${p}`, `Item ${p}`)],
          {
            page: p,
            total: 12,
            totalPages: 2
          }
        )
      );
    });

    render(<App />);

    await screen.findByText('Item 0');

    expect(
      screen.getByRole('button', {
        name: 'Previous'
      })
    ).toBeDisabled();

    // Navigate to last page
    await user.click(
      screen.getByRole('button', {
        name: 'Next'
      })
    );

    await screen.findByText('Item 1');

    expect(
      screen.getByRole('button', {
        name: 'Next'
      })
    ).toBeDisabled();

  });

  // Test 6: Empty search results
  it('shows an empty state when nothing matches', async () => {

    fetchMock.mockImplementation(() =>
      ok(page([]))
    );

    render(<App />);

    expect(
      await screen.findByText(
        'No products match your search.'
      )
    ).toBeInTheDocument();

    expect(
      document.querySelector('section[aria-live]')
    ).toHaveTextContent('0 products found');

  });

  // Test 7: API error and retry
  it('shows the API error message and can retry', async () => {

    const user = userEvent.setup();

    fetchMock
      .mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 400,
          json: () => Promise.resolve({
            message:
              'category must be one of TOOLS, OFFICE, ELECTRONICS'
          })
        })
      )
      .mockImplementationOnce(() =>
        ok(page([
          item('FIX-001', 'Alpha Drill')
        ]))
      );

    render(<App />);

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent(
      'category must be one of'
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Retry'
      })
    );

    expect(
      await screen.findByText('Alpha Drill')
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('alert')
    ).not.toBeInTheDocument();

  });

  // Test 8: Server connection failure
  it('shows a friendly error when the server is unreachable', async () => {

    fetchMock.mockImplementation(() =>
      Promise.reject(
        new TypeError('Failed to fetch')
      )
    );

    render(<App />);

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent(
      'Could not reach the server'
    );

  });

});
