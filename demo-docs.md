# Skybase Demo Runbook

## Global setup

Required packages/tools installed during this setup:

- `npm install ioredis`
- `npm install mockjs`
- `npm install socket.io`
- `npm install j2sql`
- `npm i -g nodemon`

Required infrastructure:

- Redis: `localhost:6379`
- RabbitMQ: `localhost:5672`
- MySQL container: host port `3306` -> container port `3306`
- Kafka (for demo6 `/dir/dir/dir/four`): `127.0.0.1:9092`

Important: most demos use port `13000`, and demo4/demo5 use `8888`. Run one demo at a time.

### Environment credentials (.env)

MySQL credentials are loaded from `.env` for demos using MySQL.

```bash
cp .env.example .env
```

Required keys:

- `MYSQL_USER`
- `MYSQL_PASSWORD`
- `MYSQL_DATABASE`
- `MYSQL_SHOW_SQL`

Extra keys used by demo6 (`mysqlMain`):

- `MYSQL_MAIN_USER`
- `MYSQL_MAIN_PASSWORD`
- `MYSQL_MAIN_DATABASE`

### Docker run instructions (current config + keep current MySQL data)

Use these commands from project root (`skybase`):

```bash
# 1) Start all services with current docker-compose.yml
docker compose up -d

# 2) Check container status
docker compose ps

# 3) Check logs if needed
docker compose logs -f mysql
docker compose logs -f kafka
```

Current services in compose:

- MySQL: `3306`
- Redis: `6379`
- RabbitMQ: `5672` (UI: `15672`)
- Zookeeper: `2181`
- Kafka: `9092`

Keep current MySQL data (recommended):

```bash
# Stop services but KEEP volumes/data
docker compose down

# Start again with same persisted data
docker compose up -d
```

Important MySQL init behavior:

- `docker/mysql/init/01-init.sql` runs only when MySQL data volume is empty (first initialization).
- `docker/mysql/init/02-chart-seed.sql` also runs on first initialization and seeds chart demo databases/tables.
- If you already have data, init SQL will not run again automatically.

If you want to force re-init from SQL (this deletes old volume data):

```bash
# DANGER: removes volumes and all persisted container data
docker compose down -v

# Recreate services; MySQL init SQL will run again
docker compose up -d
```

Manual re-seed chart data without deleting volume:

```bash
docker exec skybase-mysql mysql -uroot -p175239Qq! -e "DROP DATABASE IF EXISTS chart_demo_a; DROP DATABASE IF EXISTS chart_demo_b; DROP DATABASE IF EXISTS chart_demo_c;" && \
docker exec -i skybase-mysql mysql -uroot -p175239Qq! < docker/mysql/init/02-chart-seed.sql
```

Optional safety backup before any `down -v`:

```bash
mkdir -p docker-backup/$(date +%Y%m%d%H%M%S)
```

One-shot health check (all core services):

```bash
docker compose ps && \
docker exec skybase-mysql mysql -uroot -p175239Qq! -e "SHOW DATABASES;" && \
docker exec skybase-redis redis-cli ping && \
docker exec skybase-rabbitmq rabbitmq-diagnostics -q ping && \
(nc -z 127.0.0.1 9092 && echo "kafka port 9092 reachable")
```

Expected quick results:

- MySQL prints database list (including `test`, `new_super_ip`).
- Redis returns `PONG`.
- RabbitMQ returns `Ping succeeded`.
- Kafka check prints `kafka port 9092 reachable`.

---

## Koa API Structure: Model / Router / Service

This project follows a layered API structure on top of Koa middleware.

### 1) Model layer (`model/api/**/*.js`)

Role:

- Defines API contract (path, method, params, token requirement, controller target).
- This is metadata, not business logic.

What it typically contains:

- `method`: `get`, `post`, or `all`
- `controller`: e.g. `demo.api1` means `router/demo.js` -> `api1()`
- `param`: required/optional parameter schema and types
- `token`: whether token middleware must validate request

Example pattern:

```js
'/demo/api1': {
  method: 'get',
  controller: 'demo.api1',
  param: {
    name: { req: 1, type: 'string' }
  },
  token: false
}
```

### 2) Router layer (`router/**/*.js`)

Role:

- Implements controller handlers bound by `controller` in model definitions.
- Reads validated input from `ctx.checkedData.data`.
- Calls service functions when business logic/data access is needed.
- Returns unified response shape via `ctx.ok(...)` / `ctx.throwCode(...)`.

Example pattern:

```js
async api1 (ctx) {
  const { name } = ctx.checkedData.data
  ctx.throwCode(200, '成功', { name })
}
```

### 3) Service layer (`service/**/*.js`)

Role:

- Encapsulates business logic and integration logic.
- Talks to DB/Redis/MQ/Kafka using globals prepared in `beforeMount`.
- Returns plain objects (usually `{ code, data, msg }`) for router to map into HTTP response.

Typical globals used:

- `global.db`, `global.dbMain` (MySQL via j2sql)
- `global.redis`, `global.redisMain`
- `global.MQ` (RabbitMQ)
- `global.Kafka`

### End-to-end request flow

1. Request enters Koa middleware chain.
2. `sky-api-register` maps URL + method to a model-defined API.
3. `sky-check-param` validates params and fills `ctx.checkedData`.
4. `sky-check-token` validates token when `token: true`.
5. Router controller executes.
6. Controller optionally calls service.
7. Response returns in normalized format.

### How path is generated

- If model key starts with `/`, it is treated as absolute route.
- Otherwise route is composed from directory + file + key.

This is why both absolute routes (e.g. `/demo/api1`) and composed routes (e.g. `/use-redis/api1`) appear across demos.

---

## Demo 1

Run:

```bash
npm run demo1
```

What it demonstrates:

- Minimal API registration + one simple controller.

Test endpoint:

```bash
curl "http://127.0.0.1:13000/demo/api1?name=carson"
```

Code changes made:

- startup compatibility fix:
  - `lib/middleware/sky-api-register.js`: skip `frontApiFiles` directory when scanning server API models.
  - reason: `frontApiFiles` contains browser-side ESM examples and should not be `require()`-loaded by backend startup.

---

## Demo 2

Run:

```bash
npm run demo2
```

What it demonstrates:

- API register + redirect + request limiting + websocket page.

Test endpoints:

```bash
curl "http://127.0.0.1:13000/demo/api1?name=carson"
curl "http://127.0.0.1:13000/redirect/original"
curl "http://127.0.0.1:13000/redirect/to"
curl "http://127.0.0.1:13000/use-limit/lock"
curl "http://127.0.0.1:13000/use-limit/feqLimit"
curl "http://127.0.0.1:13000/websocket/html"
```

Code changes made:

- None.

---

## Demo 3

Run:

```bash
npm run demo3
```

What it demonstrates:

- MySQL + Redis + RabbitMQ integration.

Test endpoints:

```bash
curl "http://127.0.0.1:13000/demo/api1?name=carson"
curl "http://127.0.0.1:13000/use-redis/api1?key=k1&val=v1"
curl "http://127.0.0.1:13000/use-rabbitmq/api1?msg=hello"
curl "http://127.0.0.1:13000/dir/demo/api1?name=carson"
```

Code/config changes made:

- `demo/3-full-module/config/config.default.js`
  - MySQL port: `3307` -> `3306`
  - MySQL password: `123456` -> `175239Qq!`
- MySQL schema preparation for startup:
  - created DB `test`
  - created at least one table (`skybase_bootstrap`) so j2sql can initialize
- reliability/behavior optimization:
  - `demo/3-full-module/index.js`: added timeout in startup dependency wait helper (avoid infinite wait)
  - `demo/3-full-module/router/use-rabbitmq.js`: switched to confirm channel + close in `finally` (prevents channel leak)
  - `demo/3-full-module/router/use-redis.js`: failure code aligned to `500` (replaces ambiguous code `0`)

---

## Demo 4

Run:

```bash
npm run demo4
```

What it demonstrates:

- API-to-file tool: read/update/write API definitions.

Test endpoints:

```bash
curl "http://127.0.0.1:8888/api/list"
curl "http://127.0.0.1:8888/api/info?fileName=api.js"
curl -X POST "http://127.0.0.1:8888/api/update" \
  -H "Content-Type: application/json" \
  --data-raw '{"fileName":"test.js","jsonStr":"{\"/hello\":{\"name\":\"hello\",\"desc\":\"hello api\",\"method\":\"get\",\"controller\":\"api.list\",\"param\":{},\"token\":false,\"needSign\":false,\"err_code\":{},\"test\":{},\"front\":true}}"}'
curl "http://127.0.0.1:8888/api/output?fileName=test.js"
```

Notes:

- `/api/update` only stores in memory.
- `/api/output` persists to file.
- persisted API definitions must reference existing router methods (example: `api.list` in demo4).

Code changes made:

- reliability/behavior optimization:
  - `demo/4-api-to-file/service/api.js`: migrated sync fs calls to async `fs.promises`
  - `demo/4-api-to-file/service/api.js`: removed runtime `require(file)` fallback to avoid stale module cache
  - `demo/4-api-to-file/service/api.js`: added safe parser for `module.exports = {...}` API files
  - `demo/4-api-to-file/service/api.js`: strengthened path validation helper
- startup fix:
  - removed invalid persisted API file mapping that referenced non-existent controller `mock.haveController`.
  - runbook `/api/update` example now uses valid controller `api.list`.

---

## Demo 5

Run:

```bash
npm run demo5
```

What it demonstrates:

- Mock APIs (with and without controller).

Test endpoints:

```bash
curl "http://127.0.0.1:8888/mock/first"
curl "http://127.0.0.1:8888/mock/noController"
curl "http://127.0.0.1:8888/mock/haveController"
curl "http://127.0.0.1:8888/mock/image?width=300&heigth=200&count=3&type=png"
```

Code changes made:

- None.

---

## Demo 6 (needs Kafka + Zookeeper)

Run:

```bash
npm run demo6
```

What it demonstrates:

- Combined MySQL + Redis + RabbitMQ + Kafka service operations.

Test endpoints:

```bash
curl "http://127.0.0.1:13000/one"
curl -X POST "http://127.0.0.1:13000/dir/two" \
  -H "Content-Type: application/json" \
  --data-raw '{"name":"carson"}'
curl -X POST "http://127.0.0.1:13000/dir/dir/three" \
  -H "Content-Type: application/json" \
  --data-raw '{}'
curl "http://127.0.0.1:13000/dir/dir/dir/four"
```

Code/config changes made:

- `demo/6-sql-test/config/config.default.js`
  - mysql port: `3307` -> `3306`
  - mysql password: `123456` -> `175239Qq!`
  - mysqlMain port: `3307` -> `3306`
  - mysqlMain password: `123456` -> `175239Qq!`
  - kafka host: set to `127.0.0.1:9092`
- MySQL schema/data for demo6:
  - DB `test` + table `admin_user`
  - DB `new_super_ip` + table `admin_user`
- reliability/behavior optimization:
  - `demo/6-sql-test/index.js`: fixed redisMain wait bug (`await redisMain.waitForConnected()`)
  - `demo/6-sql-test/index.js`: added timeout in startup dependency wait helper (avoid infinite wait)

---

## Demo 7 (Redis token flow)

Run:

```bash
npm run demo7
```

What it demonstrates:

- Login + token-protected API (`/demo/home`).

Test endpoints:

```bash
curl "http://127.0.0.1:13000/demo/login?account=carson&password=123"
curl "http://127.0.0.1:13000/demo/home" -H "token: <PUT_TOKEN_FROM_LOGIN_HERE>"
```

Code changes made:

- `demo/7-token/router/demo.js`
  - fixed config import to: `require('../../../skyconfig.js')`
  - this resolved `/demo/login base:Control not exist`.
- reliability/behavior optimization:
  - `demo/7-token/index.js`: moved `Config.tokenName = '7-token'` before `sky.start` to avoid timing/race risk

---

## Demo 8 (test playground)

Run:

```bash
npm run demo8
```

What it demonstrates:

- Token route + DB/Redis route + mock routes + error-handling test routes.

Core pass endpoints:

```bash
curl "http://127.0.0.1:13000/demo/login?account=carson&password=123"
curl "http://127.0.0.1:13000/demo/home" -H "token: <PUT_TOKEN_FROM_LOGIN_HERE>"
curl "http://127.0.0.1:13000/one"
curl -X POST "http://127.0.0.1:13000/dir/two" \
  -H "Content-Type: application/json" \
  --data-raw '{"name":"carson"}'
curl "http://127.0.0.1:13000/mock/noControllerNoMock"
curl "http://127.0.0.1:13000/mock/noController"
curl "http://127.0.0.1:13000/mock/haveController"
curl "http://127.0.0.1:13000/mock/image?width=300&heigth=200&count=3&type=png"
curl "http://127.0.0.1:13000/noFile"
curl "http://127.0.0.1:13000/testReturn"
```

Known behavior:

- Startup API validation should now be clean (no missing router/method or duplicate route errors).
- Some dedicated test endpoints still intentionally exercise error responses and may return 4xx/5xx.

Code changes made:

- `demo/8-test/router/demo.js`
  - fixed config import to: `require('../../../skyconfig.js')`
  - this resolved `/demo/login base:Control not exist`.
- startup validation fixes:
  - `demo/8-test/model/api/mock.js`: added `mock` payload for `/mock/noControllerNoMock`.
  - `demo/8-test/model/api/one.js`: added missing `name/desc`, renamed `/testErr_Code_Obj` to `/testErrCodeObjAlias`, fixed `/noFile` controller to `test.noFile`, renamed duplicate `/mock/image` to `/mock/image-test`.
  - `demo/8-test/router/test.js`: added handlers `noController`, `noFile`, and `testReturn`.
- reliability/behavior optimization:
  - `demo/8-test/index.js`: added timeout in startup dependency wait helper (avoid infinite wait)

Cross-demo config hardening (demo2/demo3/demo6/demo7/demo8):

- MySQL password now supports env override via `process.env.MYSQL_PASSWORD`.
- Demo6 `mysqlMain` password supports `process.env.MYSQL_MAIN_PASSWORD`.
- SQL log output now controlled by `process.env.MYSQL_SHOW_SQL === 'true'`.

---

## Demo 9 (MySQL probe charts)

Run:

```bash
npm run demo9
```

What it demonstrates:

- Chart pages generated from MySQL metadata (`information_schema`).

Test endpoints:

```bash
curl "http://127.0.0.1:13000/skyapi/probe/mysql"
curl "http://127.0.0.1:13000/skyapi/probe/mysql?outputType=json"
curl "http://127.0.0.1:13000/skyapi/probe/mysqlTree"
curl "http://127.0.0.1:13000/skyapi/probe/mysqlTree?outputType=json"
curl "http://127.0.0.1:13000/skyapi/probe/mysqlGrid"
curl "http://127.0.0.1:13000/skyapi/probe/mysqlGrid?outputType=json"

# new scoped/paginated examples
curl "http://127.0.0.1:13000/skyapi/probe/mysql?outputType=json&dbInclude=chart_demo_a&maxTables=5"
curl "http://127.0.0.1:13000/skyapi/probe/mysqlTree?outputType=json&dbExclude=test,new_super_ip&maxTables=5"
curl "http://127.0.0.1:13000/skyapi/probe/mysqlGrid?outputType=json&dbInclude=chart_demo_c&page=1&size=5&maxTables=3"
```

Important note:

- `curl` cannot render charts. Open HTML endpoints in browser.

Code/config/data changes made:

- `demo/9-mysql-chart/config/config.default.js`
  - MySQL set to local container: `127.0.0.1:3306`, password `175239Qq!`, database `test`
- `demo/9-mysql-chart/template/treemap-mysql.html`
  - replaced broken Baidu ECharts script URLs with jsDelivr CDN
- `demo/9-mysql-chart/template/tree-mysql.html`
  - replaced broken Baidu ECharts script URLs with jsDelivr CDN
- MySQL dummy chart datasets created and refreshed:
  - DBs: `chart_demo_a`, `chart_demo_b`, `chart_demo_c`
  - readable table comments/content for chart labels
- `demo/9-mysql-chart/service/mysqlProbe.js` optimization:
  - removed unused package import
  - fixed DB grouping logic bug (`obj[item.dbName]` index-0 falsey issue)
  - removed `arr.shift()` workaround by using explicit map existence checks
  - removed module-load side effect query (`getDbTableColumn()` call)
  - added lightweight in-memory cache (60s TTL) for `mysql`, `mysqlTree`, `mysqlGrid`
  - added null-safe table comment handling for grid/table labels
  - added optional data-scope filters: `dbInclude`, `dbExclude`, `maxTables`
  - fixed filter order so `maxTables` is applied after DB include/exclude filtering
  - parallelized grid metadata reads (`TABLES` + `COLUMNS`) with `Promise.all`
  - added JSON pagination for `mysqlGrid`: `page`, `size` + `pagination` response object
  - reduced HTML grid payload by limiting HTML mode row size (default 500)
  - added robust error reporting payload (`msg`, `queryType`, `error`) for query failures

- `demo/9-mysql-chart/router/mysqlProbe.js` optimization:
  - normalized `outputType` handling (`html`/`json` only)
  - cached template file reads in memory to avoid repeated disk IO
  - passes scope/pagination options to service layer consistently
  - returns richer error context when probe queries fail

- `demo/9-mysql-chart/model/api/skyapi/probe.js` optimization:
  - added API params for `dbInclude`, `dbExclude`, `maxTables`
  - added `page`, `size` params for `mysqlGrid` JSON pagination

- test coverage added:
  - `tests/demo9.mysqlProbe.shape.test.js`
  - covers treemap grouping, db tree shaping, grid shaping, null-safe labels, and pagination logic

---

## Runtime Architecture (Koa + MySQL/Redis/Kafka/Zookeeper/RabbitMQ)

This repo uses Koa as the HTTP entry layer, and each external component has a clear role in request processing.

### Component roles

- Koa:
  - Handles incoming HTTP requests and runs middleware chain.
  - Dispatches request to router/controller after route + param + token checks.
- MySQL:
  - Persistent relational storage (tables, rows, long-term data).
  - Used by services through `global.db`/`global.dbMain` (j2sql wrapper).
- Redis:
  - Fast key-value cache/state store.
  - Used for token/session-like data and short-lived values.
- RabbitMQ:
  - Message queue for async task/event delivery.
  - Used when controller/service wants to publish work without blocking request path.
- Kafka:
  - Streaming/event log for high-throughput pub/sub style events.
  - Used in demo6 to send messages to topic-based consumers.
- Zookeeper:
  - Coordination service used by Kafka (broker metadata/leader coordination in classic setup).
  - Your app usually does not call Zookeeper directly; Kafka depends on it.

### Typical request flow

1. Client calls API endpoint.
2. Koa middleware resolves API definition and validates params/token.
3. Router controller executes and chooses required service operations.
4. Service may:
   - query/update MySQL for durable data,
   - read/write Redis for fast state,
   - publish to RabbitMQ for queued async processing,
   - produce Kafka events for stream consumers.
5. Controller returns HTTP response to client (usually JSON shape).

### Mental model

- Koa = traffic controller.
- Router = request orchestrator.
- Service = integration/business executor.
- MySQL = source of truth.
- Redis = speed layer.
- RabbitMQ = queued work pipeline.
- Kafka (+ Zookeeper) = event streaming backbone.

---

## Per-demo Structure Mapping (Model / Router / Service + Components)

### Demo 1 (`1-simple`)

- Structure usage:
  - Model: declares a basic API contract.
  - Router: returns simple response directly.
  - Service: not required for core path.
- Components involved:
  - Koa only.

### Demo 2 (`2-api-register`)

- Structure usage:
  - Model: declares demo/redirect/limit/websocket routes.
  - Router: handles redirects, limiter route behavior, websocket HTML endpoint.
  - Service: minimal or none in main paths.
- Components involved:
  - Koa (plus websocket support from app stack).

### Demo 3 (`3-full-module`)

- Structure usage:
  - Model: declares APIs for demo, redis, rabbitmq, nested dir routes.
  - Router: validates/collects request data and dispatches to services.
  - Service: performs MySQL/Redis/RabbitMQ operations.
- Components involved:
  - Koa, MySQL, Redis, RabbitMQ.

### Demo 4 (`4-api-to-file`)

- Structure usage:
  - Model: defines API-to-file endpoints (`list`, `info`, `update`, `output`).
  - Router: orchestrates file read/write workflow.
  - Service: handles persistence-style logic for API definition content.
- Components involved:
  - Koa, filesystem (no DB/cache/queue required by core flow).

### Demo 5 (`5-mock-api`)

- Structure usage:
  - Model: defines mock routes and behavior flags.
  - Router: serves mock output and optional controller-backed mock handlers.
  - Service: optional/minimal for mock generation paths.
- Components involved:
  - Koa, mock data generator stack.

### Demo 6 (`6-sql-test`)

- Structure usage:
  - Model: defines layered endpoints (`/one`, `/dir/two`, `/dir/dir/three`, `/dir/dir/dir/four`).
  - Router: request orchestration and response shaping.
  - Service: integrates DB/cache/queue/stream operations.
- Components involved:
  - Koa, MySQL, Redis, RabbitMQ, Kafka, Zookeeper (Kafka dependency).

### Demo 7 (`7-token`)

- Structure usage:
  - Model: marks login/open route and token-protected route.
  - Router: issues token on login and validates protected access path contract.
  - Service: token storage/retrieval logic via Redis-backed flow.
- Components involved:
  - Koa, Redis.

### Demo 8 (`8-test`)

- Structure usage:
  - Model: combines token routes, mock routes, and integration test routes.
  - Router: executes success + intentional error-path handlers.
  - Service: mixed logic (mock/integration helpers, optional backend calls).
- Components involved:
  - Koa, Redis, plus optional integration components depending on endpoint.

### Demo 9 (`9-mysql-chart`)

- Structure usage:
  - Model: defines probe endpoints (`mysql`, `mysqlTree`, `mysqlGrid`) and output mode param.
  - Router: chooses HTML template render or JSON response.
  - Service: queries `information_schema` and transforms result for charts/grids.
- Components involved:
  - Koa, MySQL (and browser ECharts rendering on frontend HTML pages).

### KILL PROCESS
```bash
kill -9 $(lsof -t -i tcp:13000)
```

### Auto Port Cleanup in npm demo scripts

Demo scripts now auto-free the target port before starting `nodemon`.

- `npm run demo1|demo2|demo3|demo6|demo7|demo8|demo9` auto-cleans port `13000`
- `npm run demo4|demo5` auto-cleans port `8888`

Implementation entry:

- `tool/run-demo.js`

So you usually do not need to manually run kill commands before starting a demo.