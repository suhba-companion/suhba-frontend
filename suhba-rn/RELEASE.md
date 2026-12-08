# Shipping Suhba to the App Store and Google Play

Everything here is a step that code cannot take by itself. What code *can* enforce lives
in `npm run check:release`.

---

## 1. Fill in `.env`

One variable:

| Variable | Why it blocks release |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Otherwise the build talks to `http://localhost:8080` and every screen is empty. Must be `https`, or ATS blocks it on device. |

```bash
npm run check:release
```

On iOS nothing else needs a key. The basemap is **MapKit** (Apple Maps) through
`react-native-maps`, and addresses are geocoded by **CLGeocoder** through
`expo-location`. Neither takes an account, a key, or a monthly fee, which is why the
OpenStreetMap tile and Nominatim dependencies were removed rather than paid for.

Android is the exception and needs `GOOGLE_MAPS_API_KEY` — see §6.

---

## 2. App Store Connect privacy label — by hand

**`ios/Suhba/PrivacyInfo.xcprivacy` does not do this.** The manifest describes the
bundle; the nutrition label shown on the product page is a separate form Apple will not
let you submit without. Under *App Privacy → Data Types*, declare exactly one:

- **Location → Precise Location**
  - Used for: **App Functionality**
  - Linked to the user's identity: **No**
  - Used for tracking: **No**

Nothing else. The app collects no account, contact, or usage data, and this must agree
with `app.json` → `ios.privacyManifests`, which already declares precisely this.

---

## 3. iPad

`app.json` sets `ios.supportsTablet: false`, so the app runs on iPad in iPhone
compatibility mode and Apple reviews no iPad layout. If that is ever flipped back to
`true`, every screen needs a pass above 402 dp first — none has had one.

---

## 4. Backend must be awake-ish

Reads go through `apiGet` in `src/services/apiFetch.ts`, which retries a sleeping Render
instance four times with a backoff (up to roughly 70 s) before showing an error, and the
error state offers a retry button. That covers a cold start, but a reviewer on a slow
connection still waits. Consider warming the backend, or leaving the free tier, on the
day you submit.

---

## 5. Build

```bash
npm run check:release
npx expo prebuild --platform ios --clean
# then archive from Xcode, or use EAS
```

Node 22.13+ is required; Expo 58 refuses to run on Node 18. If `xcodebuild` complains
about the developer directory, either `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`
or set `DEVELOPER_DIR` for the build.

---

## 6. Android / Google Play

Der vollständige Play-Eintrag — Textfelder, Grafiken, Data Safety, Service-Account —
steht in `store/play/LISTING.md`. Hier nur, was sich vom iOS-Weg unterscheidet.

### Der Maps-Key ist der eine echte Unterschied

`react-native-maps` zeichnet auf iOS über Apple Maps und braucht keinen Key. **Auf
Android zeichnet es über Google Maps, das einen Key braucht**, sonst ist die Karte ein
graues Rechteck. Mobile Map-Loads der Maps SDK for Android sind mit 0,00 $ bepreist und
von Google als unbegrenzt dokumentiert; das Cloud-Billing-Konto existiert also nur, um
den Key zu halten.

```bash
npx eas-cli@latest env:create --name GOOGLE_MAPS_API_KEY --value <key> --environment production
```

`app.config.js` liest ihn aus der Build-Umgebung und schreibt ihn nach
`android.config.googleMaps.apiKey`. Er landet damit im APK, wie es sein muss — deshalb
in der Google Cloud Console auf Package `at.suhba.app` **plus beide SHA-1** einschränken:
den Upload-Key von EAS *und* den Auslieferungsschlüssel von Play App Signing. Nur einer
von beiden heißt, dass die Karte entweder im Test oder in der Produktion tot ist.

Ohne gesetzten Key warnt `app.config.js` beim Build, bricht aber nicht ab: ein
Android-Build ohne Karte ist für Internal Testing brauchbar, für Produktion nicht.

### Bauen und einreichen

```bash
npm run check:release
npx eas-cli@latest build -p android --profile preview      # APK zum Sideloaden
npx eas-cli@latest build -p android --profile production --auto-submit
```

`preview` liefert eine installierbare APK, `production` ein AAB — Play nimmt für neue
Apps nur AAB. `submit.production.android` in `eas.json` zielt auf den Track `internal`;
für den öffentlichen Release in der Play Console hochstufen oder `track` auf
`production` ändern.

### Keinen Keystore selbst anlegen

EAS erzeugt beim ersten Android-Build einen Upload-Key und verwahrt ihn. Play signiert
die Auslieferung mit einem eigenen Schlüssel. Ein selbst verwalteter Keystore, der
verloren geht, kostet den App-Eintrag.

### Data Safety ist nicht die Datenschutz-URL

Play fragt die Datenerhebung in einem eigenen Formular ab, zusätzlich zur
Datenschutz-URL. Standort wird *verwendet*, aber nicht erhoben: die Koordinaten
verlassen das Gerät nicht. In Play bedeutet „collected" genau das Abtransportieren,
also dort **nicht** ankreuzen. Die Begründung gehört in dasselbe Formular.

### Screenshots neu aufnehmen

Die Sets unter `store/screenshots/` sind iOS-Aufnahmen mit iOS-Statusleiste. Play lehnt
sie technisch nicht ab, aber ein iPhone-Notch in einem Android-Eintrag fällt sofort auf.
