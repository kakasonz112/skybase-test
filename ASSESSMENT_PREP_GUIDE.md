# Skybase Assessment Prep Guide

This guide is for interview/assessment prep: how Skybase works, what each demo proves, and how to explain your implementation choices clearly.

## 1) 60-second project explanation

Skybase is a Koa-based API framework with convention-driven API registration.

- API contracts live in model files (`model/api/**/*.js`).
- Controller implementations live in router files (`router/**/*.js`).
- Business/integration logic lives in service files (`service/**/*.js`).
- Middleware handles request parsing, param validation, token checks, output logs, and dynamic API route registration.

In short: model defines "what", router defines "how", service defines "work".

## 2) Runtime flow you should be able to explain

1. Node starts and loads config (`skyconfig.js` + demo-level config).
2. `beforeMount` initializes dependencies (MySQL, Redis, MQ, Kafka as needed).
3. Middleware chain is mounted (CORS, body parse, static, param check, token check, output, API register).
4. API register scans model definitions and binds routes to controllers.
5. Request arrives:
   - params validated into `ctx.checkedData.data`
   - token validated if required
   - controller runs
   - controller may call service
   - response normalized (`ctx.throwCode` / `ctx.ok`)

## 3) Demo-by-demo understanding

## Demo1 (1-simple)
Purpose:
- Minimal API registration and one endpoint.

What to say:
- This demo proves baseline route registration and parameter flow through middleware to router.

Important fix made:
- API scanner now skips `frontApiFiles` so browser-only ESM examples are not server-required.

## Demo2 (2-api-register)
Purpose:
- Redirect logic, rate limit behavior, websocket-related route examples.

What to say:
- This demo emphasizes middleware-driven behavior and route policy enforcement.

## Demo3 (3-full-module)
Purpose:
- MySQL + Redis + RabbitMQ integration.

What to say:
- Router remains thin; service handles integration side effects.
- Startup waits for dependencies before serving requests.

Important improvements:
- safer startup wait (timeout)
- RabbitMQ publish path uses confirm channel pattern and proper close in `finally`

## Demo4 (4-api-to-file)
Purpose:
- Edit and persist API definitions through HTTP endpoints.

What to say:
- `/api/update` updates in-memory structure
- `/api/output` writes to file
- this simulates an API authoring workflow

Important fixes:
- stronger file parsing and safer path checks
- stale runtime `require` fallback removed
- invalid persisted controller mapping issue was corrected (controllers must map to real router methods)

## Demo5 (5-mock-api)
Purpose:
- Mock-only and controller-backed mock endpoints.

What to say:
- If `mock` exists, endpoint can work without controller.
- If both `controller` and `mock` are missing, framework warns/fails definition.

## Demo6 (6-sql-test)
Purpose:
- Combined MySQL + Redis + RabbitMQ + Kafka flow.

What to say:
- This demo validates cross-component integration in one request path set.

Important fixes:
- redisMain connection wait bug fixed
- startup wait helper made timeout-safe
- schema-sensitive SQL (`d_flag`) changed to schema-agnostic query for portability

## Demo7 (7-token)
Purpose:
- Login and token-protected route.

What to say:
- Login mints token and stores login state.
- Protected endpoint checks token middleware before reaching business handler.

Important fix:
- token namespace configured before startup to avoid timing/race behavior.

## Demo8 (8-test)
Purpose:
- Validation and behavior playground (good + error path coverage).

What to say:
- Used to test edge cases in err code handling, method mismatch, oversized request body, cache behavior, and token checks.

Important fixes:
- removed broken route/controller references
- eliminated duplicate API path conflict
- added missing router handlers
- fixed SQL query portability (`admin_user` query no longer assumes `d_flag` column)

## Demo9 (9-mysql-chart)
Purpose:
- MySQL metadata probing and chart rendering (tree/treemap/grid).

What to say:
- Service queries `information_schema`, transforms data to chart-friendly shapes, and supports both JSON and HTML output.

Important optimizations:
- better filter and pagination behavior
- in-memory cache for probe endpoints
- safer null handling for comments/labels
- reduced I/O and query overhead
- richer error context for troubleshooting

## 4) Key architecture strengths to mention

- Separation of concerns: model/router/service layering.
- Convention over configuration for route binding.
- Middleware-centric cross-cutting concerns (validation, token, output).
- Easy incremental demo progression from simple API to full infra integration.

## 5) Common assessment questions and suggested answers

Q: Why use model files for API definitions?
A:
- Keeps contracts declarative and centralized.
- Enables uniform parameter validation and automatic route registration.
- Improves consistency and discoverability.

Q: Why keep router thin?
A:
- Router should orchestrate request/response only.
- Business logic in service is easier to test, reuse, and evolve.

Q: How do you handle startup reliability?
A:
- Wait for dependencies in `beforeMount`.
- Use timeout-safe waits to avoid infinite hangs.
- Fail fast with clear logs when mandatory dependencies are unavailable.

Q: How do you avoid environment drift problems?
A:
- Credentials moved to `.env`.
- Docker compose provides standard local infra baseline.
- Schema-agnostic query fallback avoids coupling to optional DB columns.

Q: How did you debug Kafka startup failure?
A:
- Observed container log error requiring `KAFKA_ZOOKEEPER_CONNECT`.
- Mapped error to image-specific env naming mismatch.
- Fixed compose env var for Confluent image and validated container startup.

## 6) High-value troubleshooting stories (good interview material)

Story A: Demo4 startup break
- Symptom: startup failed due to missing `router/mock`.
- Root cause: persisted API file referenced non-existent controller.
- Fix: corrected/remediated persisted mapping and ensured docs use valid controller example.
- Learning: generated API configs need strict controller path validation.

Story B: Demo1 import crash
- Symptom: module-not-found from front-end API sample file.
- Root cause: backend scanner loaded browser-only ESM sample under API model path.
- Fix: scanner excludes `frontApiFiles` folder from backend registration.
- Learning: partition server-loadable definitions from client SDK examples.

Story C: Demo8 SQL mismatch
- Symptom: unknown column `d_flag` during query.
- Root cause: schema variance across environments.
- Fix: removed hard dependency on optional column in demo query path.
- Learning: demo/test data paths should be schema-tolerant.

Story D: Test pipeline instability
- Symptom: tests passed assertions but process ended with killed/port conflict behavior.
- Root cause: extra server lifecycle/open handle behavior in tests.
- Fix: update tests for new mock response and stabilize lifecycle/teardown behavior.
- Learning: passing assertions is not enough; process lifecycle cleanup matters.

## 7) Practical runbook snippets (quick recall)

Start infra:

```bash
docker compose up -d
```

Run one demo (example):

```bash
npm run demo8
```

Run tests:

```bash
npm run test
```

Stop process using port 13000:

```bash
kill -9 $(lsof -t -i tcp:13000)
```

## 8) If asked "what would you improve next?"

- Add healthchecks for Kafka/Zookeeper in compose.
- Add contract tests for API model -> controller mapping validity.
- Add CI checks that fail on duplicate route definitions.
- Introduce structured logger format for easier observability.
- Add demo-specific smoke scripts to validate startup + key endpoint in one command.

## 9) One-line summary you can use

I treated Skybase as a layered Koa framework, fixed startup/runtime reliability issues across demos, hardened configuration via env and Docker consistency, and left tests + docs aligned with actual runtime behavior.
