# EcommerceApp mobile (React Native CLI)

## Browser UI preview

No Android setup is needed. Start the backend, then:

```bash
npm install
npm run web
```

Open http://127.0.0.1:3000. A desktop window shows the app in an Android-style frame.

The preview renders through `react-native-web`, so native look and behavior can differ. Pull-to-refresh does not work in the browser; reload the page instead.

## Android / iOS (later)

The `android/` and `ios/` native projects have not been generated yet. Once the Android SDK is installed, copy them from a `@react-native-community/cli init` project of the same React Native version and name (`EcommerceApp`), then run `npm start` and `npm run android`.

## Deployment

The catalog comes from the public, read-only `/api/v1/catalog` endpoints. For a hosted web build, set `VITE_API_URL` to the backend address (for example `https://your-backend.vercel.app`) and redeploy.

Products show price per selected unit. The cart starts with the product minimum and changes quantity by its configured increment; the cart tab counts distinct product lines. Legacy products default to one piece. Checkout is not implemented, so these cart rules must also be enforced by the server when checkout is built.

Native builds use the local addresses in `src/config.ts`; change them before release.
