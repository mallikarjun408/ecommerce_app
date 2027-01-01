# EcommerceApp mobile (React Native CLI)

## Browser UI preview

No Android setup is needed. First configure Firebase and the backend as described
below. Start the backend, then:

```bash
npm install
npm run web
```

Open http://localhost:3000. A desktop window shows the app in an Android-style frame.

The preview renders through `react-native-web`, so native look and behavior can differ. Pull-to-refresh does not work in the browser; reload the page instead.

## Customer authentication

1. In Firebase, create or select a project and register a **web app**. Copy its
   web configuration values into an ignored `mobile/.env.local`, using
   [`.env.example`](./.env.example). These values identify the Firebase project
   and are included in the web build; do not put service-account keys or other
   secrets in `VITE_` variables.
2. In Firebase Authentication, enable Google and Phone sign-in. Follow Firebase's
   setup for a Google support email, SMS regions/limits, and reCAPTCHA. Phone
   sign-in may require billing and has quotas; use Firebase's configured fictional
   phone numbers for development.
3. Add `localhost` and the deployed customer site's hostname to Firebase
   Authentication's authorized domains (without a protocol or port). Complete any Google OAuth
   origin/redirect settings required by the Firebase console. Do not remove the
   existing admin application's OAuth settings.
4. Set `FIREBASE_PROJECT_ID` in the backend environment to the same Firebase project
   ID, then restart the backend. Its token verification uses Google's public
   signing keys and does not require a Firebase service-account key.
5. Restart the Vite server after editing `.env.local`; rebuild and redeploy after
   changing hosted variables. Google and phone sign-ins create separate Firebase
   accounts unless linked separately; account linking is not implemented.

Firebase does not allow localhost as a hosted domain for real phone authentication.
For local development, configure fictional phone numbers and codes in the Firebase
console and set `VITE_FIREBASE_USE_TEST_NUMBERS=true` in `mobile/.env.local`.
This disables app verification only in Vite development mode and only fictional
numbers can sign in. Use an authorized HTTPS domain to test real SMS.

The browser sends a Firebase ID token when submitting an order. Firebase manages the
browser sign-in session. Backend verification checks the token signature, expiry,
project and sign-in provider, but does not check Firebase token revocation on every
request. Select a country calling code and enter a national or international phone
number; the app sends it to Firebase in international format. Sign-out clears the
local session.

After sign-in the Home screen shows active orders, frequently ordered items and a button
to browse and shop. The menu provides order history, an editable profile, a settings
placeholder and sign-out. A mobile-number account is first asked for a name and an
optional picture.

Mobile screens render UI while the hooks in `src/hooks/` manage sign-in, session,
catalog, profile and checkout state. `src/checkout.ts` validates and coordinates order submission;
its storage and network operations are supplied by the checkout hook. `src/catalog.ts`
loads catalog data, `src/api.ts` handles customer address and order requests,
`src/account.ts` loads the profile and order history, and `src/types.ts` contains the
shared data types. Picking a picture is in `src/photo.web.ts`; native apps do not
support it yet.

## Android / iOS (later)

The `android/` and `ios/` native projects have not been generated yet. Firebase
authentication and pending-order storage currently work **only in the browser**;
native Firebase setup, native sign-in and durable order retry storage still need to
be implemented and tested before Android or iOS release.

## Deployment

The catalog comes from the public, read-only `/api/v1/catalog` endpoints. For a hosted web build, set `VITE_API_URL` to the backend address (for example `https://your-backend.vercel.app`) and redeploy.

Products show price per selected unit. The cart starts with the product minimum and
changes quantity by its configured increment; the cart tab counts distinct product
lines. Legacy products default to one piece.

Checkout loads the signed-in account's default delivery address, when available.
Customers can edit it or enter a new one, choose whether to save it to their account,
and review the address before confirming the order. The selected address is saved
when the customer confirms, before order submission; unchecking the save option
leaves the previous default unchanged. Saved addresses follow the Firebase account
across devices. A failure to load or save an address is shown with a retry option.
The Shop and Cart tabs appear only on those screens; account pages have a Back button.

The backend verifies the Firebase token,
rechecks product status, prices, quantity rules and stock, then atomically reserves
tracked stock and saves the order. The server requires MongoDB Atlas or a replica
set; a standalone MongoDB server cannot place orders. Orders currently have no
payment method, tax or delivery charge; no payment is collected. Save the displayed
order number so an admin can look it up.

A pending submission is retained in browser session storage for safe retry if the
response is lost. Retry it in the same browser tab and Firebase account; closing the
tab or clearing its storage loses that recovery record. An order explicitly rejected
as invalid or out of stock can be edited. The cart itself remains in memory.

Native builds use the local addresses in `src/config.ts`; change them before release.
