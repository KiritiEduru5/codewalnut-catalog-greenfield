# Product Search Application

A full-stack product catalog search application built with **Spring Boot, MongoDB, React, and Bootstrap**. It provides prefix-based product search, category filtering, and server-side pagination.

This project implements the search requirements from the CodeWalnut Greenfield product search specification. Authentication, JWT, admin features, product visibility management, and deployment are outside the scope of this assessment.

## Technology Stack

### Backend
- Java 17+
- Spring Boot 3.5.0
- Spring Web
- Spring Data MongoDB
- MongoDB Atlas or local MongoDB
- Maven
- JUnit 5, Mockito, and MockMvc

### Frontend
- React 18
- Vite 5
- JavaScript (ES6+)
- Bootstrap 5
- Vitest
- React Testing Library
- `@testing-library/user-event`

## Project Structure

The repository is organized into two applications:

```text
.
├── product-search/                 # Spring Boot REST API
│   ├── pom.xml
│   └── src/
├── product-search-ui/       # React + Vite frontend
│   ├── package.json
│   └── src/
└── README.md
```

If your local folder names are different, keep your existing names or update the commands in this README to match them.

## Features

- Search products by name prefix.
- Search is case-insensitive and trims leading/trailing whitespace.
- Filter by product category.
- Server-side pagination and deterministic sorting.
- Return the total number of matching products and total pages.
- Return only active products.
- Frontend search debounce to avoid sending a request for every keystroke.
- Loading, empty-results, and error states with a retry action.
- Prevent an older search response from replacing newer results.
- Responsive search page.

## Backend: Spring Boot API

### Requirements

- JDK 17 or newer
- Maven 3.9+ (the Maven wrapper may also be used)
- MongoDB local instance or MongoDB Atlas

There is no in-memory database fallback. The backend requires a reachable MongoDB instance.

### MongoDB configuration

The connection string is read from `MONGODB_URI`. The default is:

```text
mongodb://localhost:27017/product-search
```

The URI must include the database name at the end. For MongoDB Atlas, use this format:

```text
mongodb+srv://<username>:<password>@<cluster-host>/product-search
```

Keep database credentials out of source control. Set the environment variable before starting the backend:

```bash
export MONGODB_URI='mongodb+srv://<username>:<password>@<cluster-host>/product-search'
```

On Windows PowerShell:

```powershell
$env:MONGODB_URI='mongodb+srv://<username>:<password>@<cluster-host>/product-search'
```

If the password contains special characters such as `@`, `:`, `/`, `?`, or `#`, URL-encode those characters.

For local development, you can also create an `application-local.properties` file and ensure it is excluded by `.gitignore`:

```properties
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/product-search
```

### MongoDB Atlas checklist

- Confirm the Atlas cluster is running and not paused.
- Confirm the database user has read/write permissions.
- Add your current IP address under Atlas Network Access.
- The application creates the `product-search` database and `products` collection on the first write; you do not need to create them manually.

### Backend properties

| Property | Default | Purpose |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/product-search` | MongoDB connection string |
| `app.seed.enabled` | `true` | Seeds an empty products collection at startup |
| `spring.data.mongodb.auto-index-creation` | `true` | Creates indexes declared on the Product document |

### Run the backend

Open a terminal in the backend project directory:

```bash
cd backend
mvn spring-boot:run
```

Or use the Maven wrapper if available:

```bash
./mvnw spring-boot:run
```

The API runs at:

```text
http://localhost:8080
```

### Data seeding

When seeding is enabled, `DataSeeder` checks whether the products collection already contains documents. If it is empty, it inserts the generated catalog data and the specification fixtures in batches. The implementation described in the backend setup seeds **50,007 products**: 50,000 generated products and 7 fixtures (`FIX-001` through `FIX-007`).

On later starts, if the collection already contains data, the seeder skips insertion to avoid duplicates. Check the actual startup log and MongoDB document count to confirm seeding completed successfully.

To seed again, remove the `products` collection from the development database and restart the backend. Only do this when you are sure the collection contains no data you need.

### Verify MongoDB data

In MongoDB Atlas, open **Browse Collections** and look for:

```text
product-search
└── products
```

The database and collection appear after the first successful write. If they are missing, check:
- The backend startup logs for a successful MongoDB connection and seeding message.
- That `MONGODB_URI` ends with `/product-search`.
- Atlas database-user permissions and Network Access settings.
- That the backend is using the same Atlas cluster and database you are viewing.

### Search API

**Endpoint**

```http
GET /api/products/search
```

**Query parameters**

| Parameter | Default | Rules |
|---|---:|---|
| `q` | empty | Trimmed, lowercased literal prefix search; maximum 80 characters |
| `category` | all | Exact, case-sensitive category: `TOOLS`, `OFFICE`, or `ELECTRONICS` |
| `page` | `0` | Integer from 0 to 1000 |
| `size` | `20` | Integer from 1 to 100 |

Only products with `active=true` are returned. Results are sorted by `nameKey`, then by `_id`.

**Example request**

```http
GET http://localhost:8080/api/products/search?q=alpha&category=TOOLS&page=0&size=2
```

**Example response**

```json
{
  "items": [
    {
      "id": "FIX-001",
      "name": "Alpha Drill",
      "category": "TOOLS",
      "priceCents": 10000
    },
    {
      "id": "FIX-002",
      "name": "Alpha Drill",
      "category": "TOOLS",
      "priceCents": 12000
    }
  ],
  "page": 0,
  "size": 2,
  "total": 3,
  "totalPages": 2
}
```

Invalid input returns HTTP `400` with an error response. A valid page beyond the last page returns an empty `items` array while retaining the matching `total`. When there are no matches, `total` and `totalPages` are `0`.

`priceCents` is represented in cents (`10000` means `$100.00`). When sending a plus sign as part of the search text, URL-encode it as `%2B`.

### API examples

| Request | Expected behavior |
|---|---|
| `/api/products/search` | First page of products |
| `/api/products/search?q=alpha&category=TOOLS&page=0&size=2` | First two Alpha Drill fixtures; total 3 |
| `/api/products/search?q=alpha&category=TOOLS&page=1&size=2` | Remaining matching fixture |
| `/api/products/search?q=alpha&category=TOOLS&page=2&size=2` | Empty page; total remains 3 |
| `/api/products/search?q=%20ALPHA%20&category=TOOLS` | Trims whitespace and matches case-insensitively |
| `/api/products/search?q=A%2BB` | Searches for the literal text `A+B` |
| `/api/products/search?q=.*` | Treats `.*` literally; it is not a regular expression |
| `/api/products/search?category=TO` | HTTP 400 |
| `/api/products/search?page=1001` | HTTP 400 |

### Backend design notes

- Prefix search uses a range condition on `nameKey`, rather than compiling user input as a regular expression.
- MongoDB performs filtering, sorting, and pagination; the application does not load the entire collection into memory to search it.
- The total result count is obtained using the same filter as the page query.
- Response DTOs expose only the required product fields. Internal fields such as `nameKey` and `active` are not returned.
- The main flow is Controller → Search Criteria validation/normalization → Search Service → Product Store.

### Backend build and tests

From the backend directory:

```bash
mvn clean package
```

To run the generated JAR:

```bash
java -jar target/product-search-0.0.1-SNAPSHOT.jar
```

Backend tests include:
- `SearchCriteriaTest`: search normalization, defaults, boundaries, and validation.
- `ProductControllerTest`: API response shape and invalid-input handling using MockMvc.
- `ProductSearchIntegrationTest`: MongoDB-backed acceptance and index checks.
- `ProductSearchApplicationTests`: Spring application context smoke test.

The MongoDB integration test uses a temporary database and drops it after execution. It requires a reachable MongoDB instance and a valid `MONGODB_URI`; if the database is unavailable, the integration test may be skipped. Check the test output rather than assuming it ran.

## Frontend: React Search UI

### Requirements

- Node.js 18 or newer
- npm
- Backend running at `http://localhost:8080`

### Install dependencies

Open another terminal:

```bash
cd product-search-ui
npm install
```

### Run the frontend

```bash
npm run dev
```

Vite serves the application at:

```text
http://localhost:5173
```

The development server should proxy `/api` requests to the backend at `http://localhost:8080`. Start the backend before testing searches from the UI.

### Frontend behavior

- The search input is debounced (300 ms) before sending a request.
- Changing the search text or category resets pagination to the first page.
- Pagination requests only the selected page from the backend.
- The UI displays the total number of matching products.
- Prices are formatted from `priceCents` into USD.
- Loading, empty, API error, and server-unreachable states are handled.
- The user can retry after an API failure.
- Stale search responses are prevented from replacing the latest search results.

### Frontend tests and build

Run the frontend tests:

```bash
npm test
```

Run the production build:

```bash
npm run build
```

The frontend tests cover initial loading, debounced search, stale responses, category and page changes, pagination boundaries, empty results, API errors, and retry/server-unreachable behavior.

Use the actual test output as the source of truth for the number of tests that pass.

## Running the full application

1. Configure `MONGODB_URI` for the backend.
2. Start MongoDB or confirm that your Atlas cluster is reachable.
3. Start the backend on port `8080`.
4. Start the React frontend on port `5173`.
5. Open `http://localhost:5173` and search the catalog.

## AI usage and verification

AI assistance was used during development for understanding the requirements, scaffolding/refining implementation, and reviewing test scenarios. The final repository should accurately identify the AI tool(s) used by the developer.

Before submission, run the following checks and report only results that you personally verified:

```bash
# Backend
cd backend
mvn clean package

# Frontend (from the repository root)
cd product-search-ui
npm test
npm run build
```

Also verify at least one search request against the running backend and confirm that MongoDB contains the seeded product documents. If the Atlas integration test cannot run because of network restrictions, state that clearly rather than claiming it passed.

## Out of scope

- Authentication and JWT
- User roles and admin functionality
- Product visibility management
- Deployment
