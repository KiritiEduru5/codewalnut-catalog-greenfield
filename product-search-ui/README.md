
# Product Search UI

A React-based product search interface built for the CodeWalnut Greenfield Catalog assessment.

The application communicates with the Spring Boot backend through:

`GET /api/products/search`

It supports product name prefix search, category filtering, server-side pagination, and responsive result display.

Authentication, login, and admin functionality are intentionally out of scope.

## Tech Stack

- React 18
- Vite 5
- Bootstrap 5
- JavaScript (ES6+)
- Vitest
- React Testing Library
- @testing-library/user-event

## Prerequisites

- Node.js 18 or later (developed using Node.js 20).
- npm
- Spring Boot backend running at `http://localhost:8080`.
- A reachable MongoDB database configured in the backend.

See the backend project's `README.md` for setup instructions.

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start the backend

Start the Spring Boot backend before running the frontend.

The frontend expects the backend to be available at:

`http://localhost:8080`

If the backend is unavailable, the UI displays a connection error with a Retry option.

### 3. Start the frontend

```bash
npm run dev
```

Open the application:

`http://localhost:5173`

### API Proxy Configuration

The UI uses relative `/api/...` routes.

During development, Vite proxies API requests to:

`http://localhost:8080`

To use a different backend host, configure `API_URL`:

```bash
API_URL=http://host:port npm run dev
```

## Features

- **Product Search:** Search products by name prefix with a maximum input length of 80 characters.
- **Category Filtering:** Filter products by category.
- **Server-Side Pagination:** Navigate results using Previous and Next controls.
- **Total Count:** Display the total number of matching products.
- **Price Formatting:** Convert `priceCents` into USD currency format (for example, `10000` displays as `$100.00`).
- **Loading State:** Display a loading indicator while fetching results.
- **Empty State:** Show a helpful message when no products match the search.
- **Error Handling:** Display API error messages and provide a Retry option.
- **Responsive Design:** Bootstrap-based layout with a horizontally scrollable results table on smaller screens.

## UI and Accessibility

- Indigo/purple themed interface.
- Category-specific colour-coded badges.
- Green price indicators.
- Responsive Bootstrap grid layout.
- Labelled search and category controls.
- `aria-live` status announcements.
- `role="alert"` for error messages.
- Accessible pagination controls.

## Key Implementation Decisions

### 1. Debounced Search

Search input is debounced by 300 milliseconds.

The application waits until the user stops typing before updating the search filters and sending an API request.

This avoids unnecessary backend requests during rapid typing.

Implementation: `src/App.jsx`

### 2. Pagination Reset

Whenever the search query or category changes, the current page resets to page `0`.

This ensures users always start from the first page when applying new search criteria.

### 3. Stale Response Handling

The search hook uses `AbortController` and request cleanup to prevent outdated API responses from overwriting newer search results.

Even if an earlier request completes after a newer request, it cannot update the current results or loading state.

Implementation: `src/hooks/useProductSearch.js`

### 4. Server-Side Pagination

The frontend does not fetch the entire product collection.

Each API request retrieves only the requested page using pagination parameters.

- Page indexing starts at `0`.
- Page size is `10`.
- Search and category filters are handled by the backend.

This keeps data transfer efficient as the product collection grows.

## Testing

The project uses Vitest and React Testing Library.

Run the test suite:

```bash
npm test
```

The tests mock the Fetch API, so the backend is not required to execute them.

### Test Coverage

The test suite covers:

1. Initial product loading and USD price formatting.
2. Debounced search requests.
3. Prevention of stale API responses.
4. Pagination and page reset after category changes.
5. Previous and Next button states.
6. Empty search results.
7. API errors and Retry functionality.
8. Server connection failures.

Test file: `src/App.test.jsx`

## Production Build

Create the production bundle:

```bash
npm run build
```

The generated production files are available in:

`dist/`

## AI Usage and Verification

### AI Tools Used

Claude Code (Claude Sonnet) was used to assist with application scaffolding, component implementation, and test development.

### Verification Performed

- Executed the automated test suite using `npm test`.
- Verified the production build using `npm run build`.
- Used mocked Fetch API responses to test frontend behaviour.
- Tested loading, error, empty, pagination, and stale-response scenarios.

### Known Limitations

- The frontend has not yet been verified in a browser against the live Spring Boot backend.
- MongoDB connectivity was unavailable from the development environment during verification.
- Automated end-to-end browser tests using Playwright are not included.

## Scope

This implementation focuses on the product search requirements defined in the CodeWalnut Greenfield product search specification.

Login, authentication, admin functionality, and deployment are intentionally excluded.
