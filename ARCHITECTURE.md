# EcommerceApp architecture

This document describes the current implementation in this repository. Deployment and
future enhancements are described separately from functionality that already exists.

## System overview

```text
Admin browser (React + Vite)           Customer app (React Native / React Native Web)
       |                                         |
       | Google sign-in; bearer token            | Firebase sign-in; ID token for orders
       v                                         v
                 Backend (Express + TypeScript)
                         |
                    Mongoose ODM
                         |
                      MongoDB
```

Google Identity Services provides admin identity. The backend verifies the Google ID
token and issues its own short-lived admin token; Google is not the database. The
customer app does not use admin endpoints. Firebase Authentication verifies customer
Google and phone identities separately from admin sign-in.

| Module | Directory | Responsibility |
| --- | --- | --- |
| Web admin | [`admin/`](./admin/) | Admin sign-in, catalog maintenance, inventory and sales overview |
| Customer app | [`mobile/`](./mobile/) | Customer sign-in, catalog, cart and order submission |
| Backend | [`backend/`](./backend/) | Authentication, REST APIs, validation, reporting, MongoDB access |

## Web admin

The admin is a React/TypeScript single-page application built with Vite and
`react-router-dom`. Its sidebar links to:

- **Dashboard:** current inventory, stock alerts, delivered-order sales and history.
- **Products:** paginated listing, creation and editing of catalog and stock fields.
- **Categories:** paginated listing, creation and editing of allowed units and image URLs.
- **Customers:** read-only list in the current UI.
- **Orders:** search by order number or city, view details, and update order and
  payment status.

The admin source in [`admin/src`](./admin/src) is layered so that each part has one job:

| Location | Responsibility |
| --- | --- |
| [`routes.tsx`](./admin/src/routes.tsx), [`App.tsx`](./admin/src/App.tsx) | Page list and the shell that renders it; add a page in `routes.tsx` |
| [`pages/`](./admin/src/pages/) | Compose hooks and components for one screen |
| [`components/`](./admin/src/components/) | Markup and local input state |
| [`hooks/`](./admin/src/hooks/) | Loading, saving and sign-in state |
| [`forms/`](./admin/src/forms/) | Convert between form values and API input |
| [`services/`](./admin/src/services/) | One service per API resource, depending on the `HttpClient` interface |
| [`api.ts`](./admin/src/api.ts) | Creates and connects the service instances |

[`AuthGate.tsx`](./admin/src/AuthGate.tsx) shows the app or the login page. UI state
and fetch results are held in React component state. The Google button loads Google's
hosted Identity Services script; it does not collect Google passwords in this app.

For local development, the Vite server proxies `/api` to `http://localhost:5000`.
For a hosted build, `VITE_API_BASE_URL` must be the **full admin API prefix**, such as
`https://your-backend.example/api/v1/admin`. The
[`admin/vercel.json`](./admin/vercel.json) rewrite supports refreshing client-side routes.

## Customer app

[`mobile/`](./mobile/) is a React Native CLI application with a React Native Web/Vite
preview. The app uses component state and a simple Home/Shop/Cart tab switch, not a
navigation or global-state library. The cart is in memory and is lost on reload.

- **Home:** the screen after sign-in. Shows active orders with their status, frequently
  ordered items that can be added to the cart again, and a button to browse and shop.
- **Shop:** loads the public catalog, searches products, filters by category, and
  displays product images, prices per unit, and quantity controls.
- **Sign-in:** Firebase Google or phone OTP with an international calling-code
  picker in the web preview.
- **Name and picture:** a mobile-number account without a name is asked for one, with
  an optional picture, before using the app.
- **Account:** a side menu offers order history, an editable profile, a settings
  placeholder, and sign-out.
- **Cart:** displays quantities and totals; the cart tab counts distinct product lines.
- **Checkout:** loads the account's saved delivery address, allows changes and
  optional saving, and asks for confirmation before submitting the order. It then
  displays the confirmation number. Payment integration is not implemented.
- **Availability:** customer controls respect the product minimum, increment and
  tracked stock available in the catalog response.

[`mobile/src/catalog.ts`](./mobile/src/catalog.ts) loads the catalog,
[`api.ts`](./mobile/src/api.ts) handles customer address and order requests, and
[`account.ts`](./mobile/src/account.ts) loads the profile and order history.
[`checkout.ts`](./mobile/src/checkout.ts) contains checkout validation and submission
orchestration; the hooks in [`hooks/`](./mobile/src/hooks/) manage customer session,
catalog, and checkout state. [`cart.ts`](./mobile/src/cart.ts) implements cart quantity rules, and
[`screens/`](./mobile/src/screens/) and [`components/`](./mobile/src/components/)
contain the UI. Prices are currently displayed in USD.

The browser preview uses `react-native-web` and an Android-style frame. It is not a
substitute for testing on a device: native `android/` and `ios/` projects have not yet
been generated. Customer authentication and retry storage also require native-specific
implementation. See [`mobile/README.md`](./mobile/README.md).

Web development proxies `/api` to the local backend. Hosted web builds use
`VITE_API_URL` as the **backend origin**, for example `https://your-backend.example`.
Native configuration in [`mobile/src/config.ts`](./mobile/src/config.ts) uses
`10.0.2.2:5000` for an Android emulator and `localhost:5000` otherwise; it must be
changed appropriately for devices and production. Web-specific configuration is in
[`config.web.ts`](./mobile/src/config.web.ts).

## Backend and data

The backend is an Express application written in TypeScript with Mongoose models.
[`backend/src/index.ts`](./backend/src/index.ts) mounts middleware and routes,
listens on port `5000` by default locally, and exports the Express app for Vercel.
Database-backed routes connect on demand. A cached connection promise is reused
within a warm serverless instance and cleared on connection failure.

Dependencies point inward: controllers call services, services depend on the
interfaces in [`services/ports.ts`](./backend/src/services/ports.ts), and MongoDB,
Google and Firebase code implements those interfaces.
[`container.ts`](./backend/src/container.ts) is the only place that connects them.

| Area | Main source |
| --- | --- |
| Business rules without database or HTTP code | [`backend/src/domain/`](./backend/src/domain/) |
| Use cases and the interfaces they need | [`backend/src/services/`](./backend/src/services/) |
| Database queries and transactions | [`backend/src/repositories/`](./backend/src/repositories/) |
| Models and validation | [`backend/src/models/`](./backend/src/models/) |
| HTTP handlers and routes | [`controllers/`](./backend/src/controllers/), [`routes/`](./backend/src/routes/) |
| Authentication, database connection and error handling | [`backend/src/middleware/`](./backend/src/middleware/) |
| Google and Firebase token verification | [`backend/src/integrations/`](./backend/src/integrations/) |
| Environment and MongoDB connection | [`backend/src/config/`](./backend/src/config/) |

To add a simple admin resource, implement the `CrudService` interface and register it
in `container.ts` and [`admin.routes.ts`](./backend/src/routes/admin.routes.ts).

Mongoose models cover categories, products, users, orders, customer addresses and
profiles, reviews, wishlists and notifications. A profile picture is stored with the
profile as a small image that the app has already resized; there is no file storage.
Product details and order items are embedded where appropriate;
products reference categories and orders reference users/products. Having a model
does not imply that a customer-facing feature or endpoint is implemented.

### Measurements, inventory and images

- Categories have an `allowedUnits` list: `kg`, `g`, `l`, `ml`, or `piece`. A
  categorized product must use one of its category's allowed units. A category
  cannot remove a unit still used by its products.
- Each product has a unit, minimum order quantity and separate increment. Price
  and stock are expressed in the selected unit; there is no automatic conversion
  between units. Quantities allow up to three decimal places, while `piece`
  quantities must be whole numbers.
- Existing records without these fields default to `piece`, minimum `1`, and
  increment `1`. The cart starts at the minimum and then adds/subtracts the
  increment; it does not exceed tracked stock.
- Admins can enter a low-stock threshold, maintain stock, and save direct HTTP(S)
  image URLs for categories and products. Product images use the existing `images`
  array; the current form edits the first image URL. Use images that you have
  permission to use. Search-result page URLs are not direct image URLs.
- Images are **not uploaded or stored by the application**. S3 integration is
  future work. Customer order submission reserves available tracked stock in a
  transaction. Backorders reserve only available stock. Cancelling an unshipped
  customer order restores its reserved quantity once; cancelled orders cannot be
  reopened, and customer order statuses cannot move backward. Returns and legacy
  orders need manual inventory adjustments.

### Customer orders

Each Firebase account can have one default delivery address in MongoDB. Authenticated
customers can load or replace only their own address. Checkout offers to save the
confirmed address before submitting the order; opting out preserves the old default.
An address-load or address-save failure is shown instead of silently proceeding.

The server validates the Firebase token, delivery fields, product status, quantity
rules, current stock and prices. It stores a price and identity snapshot and uses
MongoDB transactions to reserve stock and create the order together. This requires
Atlas or another replica set. An account-scoped submission identifier makes retries
idempotent; the web client retains the pending request in session storage until it
receives confirmation. Closing the tab loses that recovery record.

New orders start pending, with payment method `none`, payment status pending, and
zero tax and delivery charges. No payment is collected. The customer gets an order
number; admins can search it and view the order details. Customer-facing order
history, Firebase account linking and native authentication are not implemented.

### Dashboard semantics

`GET /api/v1/admin/dashboard` aggregates all products and orders, rather than only
the current catalog page. The inventory summary is current and independent of the
sales filter. An active product is available when stock is untracked, backorders
are allowed, or tracked stock meets its minimum order quantity. Low-stock counts
include active tracked products at or below their threshold and can overlap the
unavailable count. The dashboard shows up to 10 stock alerts and provides a
20-product-per-page stock overview.

Sales figures sum **delivered order totals**, regardless of payment status. Optional
`startDate` and `endDate` filters use inclusive UTC **order creation dates**, not
delivery dates. History is grouped by order date; the chart shows the latest 14
dates with delivered orders and the table contains the returned history.

## Authentication and security boundaries

1. The admin requests the public Google client ID from `/api/v1/admin/auth/config`
   and obtains a Google ID token through the Google sign-in button.
2. The browser sends the credential to `/api/v1/admin/login`. The backend verifies
   it with Google's library, checks the verified email against
   `ADMIN_GOOGLE_EMAILS`, and accepts Gmail or matching Google Workspace
   hosted-domain identities.
3. The backend issues a signed bearer token with an eight-hour expiry. The browser
   stores it in `sessionStorage` and sends it to protected admin endpoints. The
   backend checks the allowlist on every protected admin request.
4. Sign-out removes the local token. It does **not** revoke an already copied token;
   changing the session secret or client ID invalidates existing tokens.

Login has a shared MongoDB-backed limit of 10 attempts per fixed 15-minute window across
all admins, including successful attempts. It requires the
`admin_login_attempts` collection and its TTL index. Database failure prevents
sign-in. Removing an email from the allowlist invalidates its active sessions.
Protect admin Google accounts with MFA and use HTTPS in hosted environments.

The API currently permits CORS requests from any origin. Public catalog and health
endpoints do not require a token; other admin routes do. Treat the bearer token and
backend environment variables as secrets. The existing admin user-creation API
stores the supplied password without hashing and returns the created document:
**do not use it for real credentials** until account handling is secured.

Customer web sign-in uses Firebase Authentication (Google or verified phone).
The backend verifies Firebase ID tokens against `FIREBASE_PROJECT_ID` and only
accepts those providers; customer tokens do not grant admin access. It does not check
revocation on each request. Firebase manages the browser session. Order identity
snapshots are stored on orders rather than creating legacy password-based User records.

## API reference

All paths start with `/api/v1`. Successful responses generally contain `success`
and `data`; list endpoints may also return `pagination`. Errors contain `success:
false` and a message, with details for some validation errors.

| Access | Method and path | Purpose |
| --- | --- | --- |
| Public | `GET /health` | API and MongoDB connectivity check |
| Public | `GET /catalog/products` | Active products, selected public fields, at most 100 |
| Public | `GET /catalog/categories` | Active categories, at most 100 |
| Public | `GET /admin/auth/config` | Google web client ID |
| Public | `POST /admin/login` | Exchange a Google credential for an admin token |
| Customer | `POST /customer/orders` | Submit an idempotent order with a Firebase bearer token |
| Customer | `GET /customer/orders` | The signed-in customer's order history; accepts `page`, `limit` (at most 50) |
| Customer | `GET /customer/summary` | Their active orders and frequently ordered items |
| Customer | `GET /customer/profile`, `PUT /customer/profile` | Read or replace their name and optional picture |
| Customer | `GET /customer/address`, `PUT /customer/address` | Read or replace the signed-in customer's default delivery address |
| Admin | `GET /admin/dashboard` | Inventory and sales; accepts `startDate`, `endDate`, `stockPage` |
| Admin | `GET /admin/categories`, `GET /admin/categories/:id`, `POST /admin/categories`, `PUT /admin/categories/:id`, `DELETE /admin/categories/:id` | Category operations |
| Admin | `GET /admin/products`, `GET /admin/products/:id`, `POST /admin/products`, `PUT /admin/products/:id`, `DELETE /admin/products/:id` | Product operations |
| Admin | `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users`, `PUT /admin/users/:id`, `DELETE /admin/users/:id`, `PATCH /admin/users/:id/toggle-status` | User operations; see security warning above |
| Admin | `GET /admin/orders`, `GET /admin/orders/:id`, `GET /admin/orders/stats`, `PATCH /admin/orders/:id/status`, `PATCH /admin/orders/:id/payment-status` | Order operations and existing order statistics |

The customer order API independently validates minimum quantities, increments,
prices and stock; client-side cart checks alone are not sufficient.

## Local development

Use Node.js and npm compatible with the module dependencies. The optional
`node --env-file` example below requires a Node.js version that supports that flag.

1. If needed, create the ignored `backend/.env` using
   [`backend/.env.example`](./backend/.env.example) as a template. Configure:
   - `MONGODB_URI`: MongoDB connection string. Outside Vercel, if omitted, the
     backend defaults to `mongodb://localhost:27017/ecommerce`.
   - `GOOGLE_CLIENT_ID`: Google OAuth **Web application** client ID.
   - `ADMIN_GOOGLE_EMAILS`: comma-separated allowed Google account emails.
   - `ADMIN_SESSION_SECRET`: 64 hexadecimal characters, generated for example
     with `openssl rand -hex 32`.
   - `FIREBASE_PROJECT_ID`: Firebase project ID for customer token verification.
   - `PORT`: optional local backend port; defaults to `5000`.
2. In Google Cloud, configure the OAuth consent screen and add both
   `http://localhost:5173` and `http://127.0.0.1:5173` as authorized JavaScript
   origins for the web client. If the audience requires test users, add the
   intended admins. This button uses a JavaScript callback, so it does not need
   a Google client secret or redirect URI.
3. Configure the customer Firebase web app, enabled providers and authorized domains
   as described in [`mobile/README.md`](./mobile/README.md).
4. Install dependencies and start each module in a separate terminal:

   ```bash
   npm --prefix backend ci
   npm --prefix backend run dev
   ```

   ```bash
   npm --prefix admin ci
   npm --prefix admin run dev -- --host 127.0.0.1 --port 5173 --strictPort
   ```

   ```bash
   npm --prefix mobile ci
   npm --prefix mobile run web
   ```

   Open `http://127.0.0.1:5173` for admin and `http://127.0.0.1:3000` for the
   customer preview. The backend health check is
   `http://localhost:5000/api/v1/health`.

The backend loads `backend/.env.local` and then `backend/.env`
([`load-env.ts`](./backend/src/load-env.ts)); restart it after changing either.
Values already set in the process environment take precedence, followed by
`.env.local`.
Keep `.env` and `.env.local` out of Git; never put the session secret or MongoDB
credentials in a `VITE_` variable.

## Vercel deployment

Import the repository as three separate projects:

| Project | Root directory | Build/output | Required configuration |
| --- | --- | --- | --- |
| Backend | `backend` | Express preset; exported app | `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `ADMIN_GOOGLE_EMAILS`, `ADMIN_SESSION_SECRET`, `FIREBASE_PROJECT_ID` |
| Admin | `admin` | `npm run build` → `dist` | `VITE_API_BASE_URL=https://your-backend.example/api/v1/admin` |
| Customer web | `mobile` | `npm run web:build` → `dist` | `VITE_API_URL` and the Firebase web settings in [`mobile/.env.example`](./mobile/.env.example) |

Add the deployed admin HTTPS origin to the Google client's authorized JavaScript
origins. Configure Atlas networking and a database user with access to the intended
database, including creation of the login-attempt collection and TTL index. Do not
assume Vercel outbound IP addresses are fixed; use an appropriate networking setup
and least-privilege database credentials. Missing `MONGODB_URI` on Vercel leaves
database-backed routes unavailable. Redeploy after changing environment variables.
Use separate preview credentials and data where practical, and verify the backend
health check, admin sign-in and customer catalog before sending traffic.

## Checks and remaining work

Run the relevant checks from the repository root:

```bash
npm --prefix backend test
npm --prefix admin run typecheck
npm --prefix admin run build
npm --prefix mobile test
npm --prefix mobile run typecheck
npm --prefix mobile run web:build
```

Backend tests cover authentication, catalog validation/routes and dashboard date
handling; mobile tests cover cart quantity rules. Authentication tests mock Google,
and dashboard tests use mocked aggregates, so a real Google sign-in and MongoDB
integration check are still needed when configuring or deploying environments.
The customer-order integration test runs when `TEST_MONGO_URI` points to a
dedicated disposable replica set; Firebase identities are mocked in this test.
The admin Vite build does not type-check; run the separate `typecheck` script.

Major unfinished areas include native authentication and device testing, customer
customer order tracking beyond status, payments, image upload storage, and production hardening. Review
dependency advisories before deployment.
