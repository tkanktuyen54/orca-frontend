# frontend

Angular 22.3.0 starter with standalone components, routing, HttpClient, and Spartan UI.
Use a Node.js version supported by Angular 22. [Angular version compatibility](https://angular.dev/reference/versions)

## Local development

Run these commands inside this directory:

```sh
npm ci
npm start
```

Open http://localhost:4202. npm scripts use the project's local Angular CLI.

The development server loads `proxy.conf.json` via `angular.json` and forwards
`/api` requests to http://localhost:8080 without the `/api` prefix, which the backend
no longer serves. The proxy is for local development; production hosting needs its
own routing for `/api`.

## Formatting

Run `npm run format` to apply Prettier to the frontend source, configuration, and
README. Run `npm run format:check` to check formatting without writing files.

## Structure and UI

Orca borrows the Transport ERP frontend's convention of grouping business features
by domain and keeping reusable UI outside those features. The app shell and router
live in `src/app`. The health request, response type, and UI live together in
`src/app/features/backend-health`. Reusable Spartan Button and Card directives
live in `src/app/components`.

The manual Spartan UI setup uses Brain 1.11.1 and Angular CDK 22 for primitives,
with Tailwind CSS 4 and the Spartan preset loaded from `src/styles.css`. The local
Helm directives use the Nova style from the 1.11.1 release. Component styles can
use SCSS. [Installation](https://spartan.ng/documentation/installation),
[release](https://github.com/spartan-ng/spartan/tree/v1.11.1),
[Button](https://spartan.ng/components/button), [Card](https://spartan.ng/components/card)

The workspace uses an Emerald palette adapted from shadcn/vue. The system
preference selects light or dark colors. Spartan components read the shared
tokens in `src/styles.css`. Geist and Geist Mono are bundled with the app.
[shadcn/vue Emerald theme](https://github.com/unovue/shadcn-vue/blob/dev/apps/v4/public/r/styles/new-york-v4/theme-emerald.json)

## Backend health

The workspace checks `GET /api/health` on startup. **Check again** retries it.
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

## Cây dầu nội bộ

Open `/internal-fuel-station` in the frontend. The list uses the local fuel
management API through the same development proxy as the health check. Add
`?actor=creator`, `?actor=approver` or `?actor=viewer` to exercise the local
permission fixtures. The default actor can create and approve.

The list reads permission and action availability from the backend. It exports
the current filters to Excel and sends bulk selections for server validation.
Grouping applies to the current page.

Under `src/app/features/internal-fuel-stations`, the page coordinates the tabs,
queries, and bulk actions. The official and request tables each have their own
component and template, following Transport ERP FE. Both use the same toolbar.
Create/edit and detail each have a drawer folder, with history alongside detail.
The page provides `FuelStationApi` to its children, and a successful drawer
action refreshes the list and pending count.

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

## Mua dầu (purchase plans)

`src/app/features/purchase-plans` implements Feature 12.1 Mua dầu: the list at
`/purchase-plans` (tabs Đơn mua and Kế hoạch mua › Chính thức / Chờ duyệt), the request
editor at `/purchase-plans/requests/new` and `/purchase-plans/requests/:id/edit`, the
request detail with approval at `/purchase-plans/requests/:id?mode=approve`, and the plan
and order details at `/purchase-plans/plans/:id` and `/purchase-plans/orders/:id`.
`?actor=admin|creator|approver|viewer` picks the demo actor sent as `X-Purchase-Actor`.
`purchase-money.ts` mirrors the backend amount formula so line totals match what the
backend stores.
