# frontend

Angular 22.3.0 starter with standalone components, routing, SCSS, and HttpClient.
Requires a Node.js version supported by Angular 22; verified with Node 26.13.0.

## Local development

Run these commands inside this directory:

```sh
npm ci
npm start
```

Open http://localhost:4200. npm scripts use the project's local Angular CLI.

The development server loads `proxy.conf.json` via `angular.json` and forwards
`/api` requests to http://localhost:8080. The proxy is for local development;
production hosting needs its own routing for `/api`.

## Backend health

The root component checks `GET /api/health` on startup. **Check again** retries it.
A successful response displays `status`, `service`, `javaVersion`, and `timestamp`:

```json
{
  "status": "UP",
  "service": "orca-backend",
  "javaVersion": "25.0.1",
  "timestamp": "2026-12-01T08:30:00Z"
}
```

The values above are examples; the page displays the actual API response.
Network errors, HTTP errors, and requests that exceed five seconds show a waiting
message and let you retry. A running backend is optional for frontend development.

## Verification

```sh
npm run build
npm test -- --watch=false
```

The production build writes to `dist/frontend/browser`. The six Vitest tests use
Angular's HTTP testing backend, so they run without a real backend. They cover
workspace details, initialization and pending checks, successful responses,
offline recovery, HTTP failures, timeouts, and cleanup on component destruction.

To generate a component using the local CLI:

```sh
npm run ng -- generate component component-name
```
