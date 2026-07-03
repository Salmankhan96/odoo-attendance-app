# Site Punch — React Native Attendance App

A complete Expo/React Native project: login, check-in/check-out with camera +
GPS capture, offline-safe local history, and sync to Odoo's `hr.attendance`
model via JSON-RPC. Compiles to real iOS and Android apps.

## Project structure

```
site-punch/
  App.js                        entry point, shows Login or main app
  app.json                      Expo config (permissions, icons, bundle IDs)
  babel.config.js
  package.json
  src/
    context/AppContext.js       auth state, punch flow, offline retry
    navigation/index.js         bottom tab navigator (Punch / History / Settings)
    screens/
      LoginScreen.js            Odoo connection form
      HomeScreen.js             the punch button, camera + GPS capture
      HistoryScreen.js          punch ledger with sync status
      SettingsScreen.js         custom field mapping, retry sync, logout
    services/
      odooClient.js             JSON-RPC client (auth, employee lookup, create/write)
      location.js                expo-location wrapper
      storage.js                 SecureStore (credentials) + AsyncStorage (history/config)
    theme/colors.js              shared design tokens
```

## Running it on your phone (fastest path)

1. Install Node.js (18+) on your computer.
2. In the project folder:
   ```
   npm install
   npx expo start
   ```
3. Install the **Expo Go** app on your iPhone/Android phone, then scan the
   QR code shown in the terminal. The app opens live on your device —
   no build step needed for development.

## Building a real installable app

Development in Expo Go is enough to test everything, but Expo Go can't use
every native permission dialog exactly as a standalone app will. To build an
actual `.ipa` (iOS) or `.apk`/`.aab` (Android) you can install directly or
submit to the App Store / Play Store:

```
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android   # or ios, or all
```

This uses Expo's free build service (EAS Build) and doesn't require a Mac,
even for iOS builds. Full docs: https://docs.expo.dev/build/introduction/

## Odoo-side setup

### 1. CORS
Mobile apps still make plain HTTPS requests to Odoo's `/jsonrpc` endpoint,
so the same CORS rules apply as any web client. Most self-hosted/Odoo.sh
setups need a proxy rule adding `Access-Control-Allow-Origin` in front of
Odoo, since Odoo doesn't expose CORS settings in its UI.

### 2. Login credentials
Use a real Odoo user's email + password, or (Odoo 17+) an **API key**
(Settings → Users → your user → Account Security → New API Key) instead of
the password. The app stores whichever you enter in the device's secure
Keychain/Keystore — never in a plain file.

### 3. Employee lookup
The app auto-detects the `hr.employee` record linked to the logged-in user.
If employees don't have individual Odoo logins, enter their **Employee ID**
manually in Settings (visible in the URL when viewing them in Odoo:
`/odoo/employees/<ID>`).

### 4. Photo + GPS custom fields (optional but recommended)
`hr.attendance` has no built-in photo/location fields. Add these via
**Settings → Technical → Database Structure → Models → hr.attendance**
(enable developer mode) or Odoo Studio:

| Purpose               | Suggested field name  | Type            |
|------------------------|------------------------|-----------------|
| Check-in photo          | `x_checkin_photo`       | Binary (Image)  |
| Check-in latitude       | `x_checkin_lat`         | Float           |
| Check-in longitude      | `x_checkin_lng`         | Float           |
| Check-out photo         | `x_checkout_photo`      | Binary (Image)  |
| Check-out latitude      | `x_checkout_lat`        | Float           |
| Check-out longitude     | `x_checkout_lng`        | Float           |

Enter these exact names in the app's **Settings** tab. Leave any blank to
skip syncing that piece — `check_in`/`check_out` timestamps and the
employee link always sync.

## How offline handling works

- Every punch is saved to local history immediately, tagged `synced`,
  `pending`, `failed`, or `offline`.
- If Odoo is unreachable, the punch still records locally with photo + GPS
  intact.
- **Settings → Retry Failed Syncs** re-attempts any `failed`/`offline`
  entries once connectivity is back.

## Permissions

`app.json` is pre-configured with the iOS/Android permission strings
(camera + location) required for App Store / Play Store review. Update the
`bundleIdentifier` (iOS) and `package` (Android) in `app.json` to your own
reverse-domain identifier before building for release.
