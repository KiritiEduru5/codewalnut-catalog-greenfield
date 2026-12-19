# Product Search API

Spring Boot 3 / MongoDB backend for the CodeWalnut catalog search task (search requirements of the
Greenfield `SPEC.md` only; login, JWT and admin/visibility features are intentionally out of scope).
A separate React search page (`product-search-ui`) calls this API through a dev proxy.

## Stack

- Java 17+ , Spring Boot 3.5.0, Spring Web, Spring Data MongoDB
- MongoDB (local instance or Atlas)
- Maven, JUnit 5, Mockito, MockMvc

## Prerequisites

- JDK 17 or newer
- Maven 3.9+ (use `mvn`; the bundled `./mvnw` wrapper pins Maven 3.10.2, which may not be downloadable)
- A MongoDB database: either a local `mongod` on `localhost:27017` or a MongoDB Atlas cluster (required: there is no in-memory fallback)

## Configuration

### 1. MongoDB connection

The connection string is read from the `MONGODB_URI` property and defaults to
`mongodb://localhost:27017/product-search`.

**The URI must end with the database name** (`/product-search`). Without it the app fails with
"Database name must not be empty", or reads and writes a different database than the one you are inspecting.

```
mongodb+srv://<user>:<password>@<cluster>.mongodb.net/product-search
                                                       └─ database name; the collection is "products"
```

Keep credentials out of git. Either export the variable:

```bash
export MONGODB_URI='mongodb+srv://<user>:<password>@<cluster>.mongodb.net/product-search'
```

or create a git-ignored `application-local.properties` in the project root (the app must be started from that folder):

```properties
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/product-search
```

If the password contains `@ : / ? #`, URL-encode them (for example `@` becomes `%40`).

### 2. MongoDB Atlas checklist

- The cluster is running (not paused).
- **Database Access:** the user has the *Read and write to any database* role.
- **Network Access:** your IP is on the access list (or `0.0.0.0/0` for testing only).
- You do **not** create the database or collection by hand: MongoDB creates `product-search` and `products`
  on the first write, and Atlas only lists a database once it contains data.

### 3. Properties

| Property | Default | Purpose |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/product-search` | MongoDB connection string |
| `app.seed.enabled` | `true` | Seed an empty `products` collection on startup |
| `spring.data.mongodb.auto-index-creation` | `true` | Create the indexes declared on `Product` (off by default in Spring Data; see below) |

## Run

```bash
mvn spring-boot:run        # or: ./mvnw spring-boot:run
```

The API listens on `http://localhost:8080`.

### What happens at startup

1. The app connects to MongoDB.
2. **Indexes:** with `auto-index-creation=true`, Spring creates the two compound indexes declared on `Product`
   (built over existing documents if the collection is already populated). Without that property the annotations are
   ignored: searches still return correct results, but only the default `_id` index exists and queries scan the collection.
3. **Seeding:** `DataSeeder` calls `estimatedCount()`. If the collection is empty it inserts **50,007 products**
   (50,000 generated `Item NNNNN` rows + the 7 spec fixtures `FIX-001`..`FIX-007`) in batches of 1,000 and logs
   `Seeded 50007 products`. If it already has data it logs `products collection not empty, skipping seed`.
   Indexes and seeding are independent: enabling indexes never touches the data, and restarts never duplicate it.

To re-seed, drop the `products` collection in Atlas and restart.

### Verify the database connection

| Where | Expect |
|---|---|
| Console | `Monitor thread successfully connected to server ...mongodb.net`, then `Seeded 50007 products` (first run) or `skipping seed` (later runs) |
| Atlas -> Browse Collections | `product-search` -> `products` with 50,007 documents |
| Atlas -> `products` -> Indexes | `_id_`, `active_nameKey_id`, `active_category_nameKey_id` |
| API | `GET /api/products/search?q=alpha&category=TOOLS&size=2` returns `FIX-001`, `FIX-002`, `total` 3 |

### Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `Database name must not be empty` | URI has no `/product-search` at the end |
| `bad auth` / `Authentication failed` | Wrong username or password, or the user lacks read/write; check URL-encoding |
| `MongoTimeoutException` / `Read timed out` | IP not on Atlas Network Access, cluster paused, or a VPN/firewall blocking port 27017 |
| `UnknownHostException` | Typo in the cluster host name |
| Search returns `items: []`, `total: 0` for everything | Collection empty or app reading another database: check the URI database name and the document count in Atlas |
| No seeder log lines | `app.seed.enabled=true` missing, `DataSeeder` outside the `com.codewalnut.product_search` package, or the app was not restarted after a rebuild |
| `Mockito cannot mock this class` / Byte Buddy errors when running tests on a very new JDK | Handled in `pom.xml` (surefire `-Dnet.bytebuddy.experimental=true`); use JDK 21 if problems persist |

## Build and test

```bash
mvn clean package          # compiles, runs all tests, builds target/product-search-0.0.1-SNAPSHOT.jar
java -jar target/product-search-0.0.1-SNAPSHOT.jar
```

| Test class | Type | Needs MongoDB |
|---|---|---|
| `SearchCriteriaTest` | Unit: trimming, lowercasing, defaults, boundaries, validation | No |
| `ProductControllerTest` | MockMvc: response shape, every 400 case, nothing hits Mongo on bad input | No |
| `ProductSearchIntegrationTest` | Real MongoDB: spec acceptance cases A3-A8 and an `explain` index check | Yes |
| `ProductSearchApplicationTests` | Spring context smoke test | No |

`ProductSearchIntegrationTest` creates a throwaway database (`product-search-it-<uuid>`), loads the 7 fixtures,
and drops the database afterwards. It reads `MONGODB_URI` from the environment or `application-local.properties`
and is **skipped** (not failed) when the variable is missing or the server is unreachable.

## API

### `GET /api/products/search`

| Param | Default | Rules |
|---|---|---|
| `q` | empty | Trimmed, lowercased (`Locale.ROOT`), literal **prefix** match on `nameKey`; max 80 chars; blank matches all. Regex characters are literal. |
| `category` | all | Exact, case-sensitive: `TOOLS`, `OFFICE`, `ELECTRONICS`. Unknown value -> 400. |
| `page` | `0` | Integer 0-1000 |
| `size` | `20` | Integer 1-100 |

Only `active=true` products are returned, sorted by `nameKey` then `_id`.

```json
{
  "items": [
    {"id": "FIX-001", "name": "Alpha Drill", "category": "TOOLS", "priceCents": 10000},
    {"id": "FIX-002", "name": "Alpha Drill", "category": "TOOLS", "priceCents": 12000}
  ],
  "page": 0, "size": 2, "total": 3, "totalPages": 2
}
```

Invalid input returns `400` with `{"status":400,"error":"Bad Request","message":"..."}`.
A valid page beyond the last returns empty `items` with the unchanged `total`; no matches gives `total=0, totalPages=0`.

### Trying it in Postman or curl

Base URL `http://localhost:8080`, method `GET`, no authentication or body.

| Request | Expect |
|---|---|
| `/api/products/search` | 200, first 20 items, `total` 50007 |
| `/api/products/search?q=alpha&category=TOOLS&page=0&size=2` | `FIX-001`, `FIX-002`, `total` 3, `totalPages` 2 |
| `/api/products/search?q=alpha&category=TOOLS&page=1&size=2` | `FIX-003` only |
| `/api/products/search?q=alpha&category=TOOLS&page=2&size=2` | empty `items`, `total` 3 |
| `/api/products/search?q=%20ALPHA%20&category=TOOLS` | trimmed and lowercased: 3 items, never `FIX-004` (hidden) |
| `/api/products/search?q=A%2BB` | only `FIX-005` |
| `/api/products/search?q=.*` | `total` 0 (regex characters are literal) |
| `/api/products/search?category=TO` | 400 |
| `/api/products/search?page=1001`, `size=0`, `size=101`, `size=abc`, 81-character `q` | 400 |

`priceCents` is in cents (`10000` = $100.00). `+` in a URL means a space, so send `A%2BB` for the text `A+B`.

## Design notes

- **Prefix search without regex.** The prefix match is a range query `nameKey >= q AND nameKey < q + U+FFFF`.
  User input is never compiled into a pattern (so `.*` matches nothing) and the range can use the index.
- **Indexes** (declared on `Product`, created when `auto-index-creation=true`), chosen from the two query shapes (equality on `active` [+ `category`],
  range and sort on `nameKey`, tie-break on `_id`):
    - `active_nameKey_id` -> `{active:1, nameKey:1, _id:1}`
    - `active_category_nameKey_id` -> `{active:1, category:1, nameKey:1, _id:1}`

  Filtering, sorting and paging all happen in MongoDB (`find` + `sort` + `skip` + `limit`); nothing is loaded and filtered in Java.
- **Exact `total`** uses a separate `count` on the same filter. It costs an extra index scan on very broad queries;
  for much larger data a capped count or keyset pagination would be the alternative. Depth is bounded by `page <= 1000`, `size <= 100`.
- **DTOs** expose only `id`, `name`, `category`, `priceCents`; `nameKey` and `active` are never returned.
- **Layers:** controller (transport) -> `SearchCriteria` (pure validation/normalisation) -> `ProductSearchService` (query).

## Project layout

```
src/main/java/com/codewalnut/product_search
  config/DataSeeder.java            50,007-row seed + fixtures
  store/                            ProductStore + MongoProductStore (queries, paging, seeding writes)
  model/{Product,Category}.java     document + indexes
  dto/                              ProductDto, SearchResponse, ApiError
  service/                          SearchCriteria, ProductSearchService, InvalidSearchException
  web/                              ProductController, ApiExceptionHandler
```

## AI usage and verification

- **Used:** Claude Code (Claude Sonnet) to read the spec, scaffold the code and tests, and fix the build.
- **Checked by:** reading the generated code against the spec rules; running `mvn clean package`
  (unit and MockMvc tests pass); encoding the spec's acceptance cases (A3-A8) as tests; and an `explain` assertion that the
  search plan uses an index scan with no in-memory sort.
- **Corrected along the way:** the generated `pom.xml` mixed Spring Boot 4 starter names with a Boot 3 parent, and
  the first draft of the integration test required a live database to even load the Spring context.
- **Not yet done / not verified:** the Mongo-backed integration tests (`ProductSearchIntegrationTest`) were skipped on
  the machine used for development because Atlas was blocked by a corporate network proxy; run `mvn test` with
  `MONGODB_URI` set and confirm they report tests run rather than skipped. No latency benchmark has been
  recorded yet; the spec's p95 target is unmeasured.

## Out of scope

Authentication/JWT, roles, product visibility updates, deployment (per the assignment email).
