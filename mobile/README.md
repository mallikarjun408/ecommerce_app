# CountryDelight mobile (React Native CLI)

## Browser UI preview

No Android setup is needed. Start the backend, then:

```bash
npm install
npm run web
```

Open http://127.0.0.1:3000. A desktop window shows the app in an Android-style frame.

The preview renders through `react-native-web`, so native look and behavior can differ. Pull-to-refresh does not work in the browser; reload the page instead.

## Android / iOS (later)

The `android/` and `ios/` native projects have not been generated yet. Once the Android SDK is installed, copy them from a `@react-native-community/cli init` project of the same React Native version and name (`ECommerceMobile`), then run `npm start` and `npm run android`.

## Before release

The catalog is read from the unauthenticated admin API, which is acceptable only for local UI testing. Add public read-only endpoints first. Checkout is not implemented.
