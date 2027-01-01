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

Reads go through `apiGet` in `src/services/apiFetch.ts`, which gives each request an 8 s
deadline and retries it once — about 17 s at worst — before showing an error state with a
retry button. It used to climb to roughly 70 s, sized for a free-tier cold start that no
longer happens; see §5. The service runs on a paid Render tier and does not sleep — `backend/Suhba/render.yaml` deliberately omits `plan:` so a blueprint sync
cannot downgrade it. Check it answers before you submit:

```bash
curl -s -o /dev/null -w '%{time_starttransfer}s %{http_code}\n' \
  https://suhba-backend.onrender.com/api/v1/prayer-times/$(date +%F)
```

Under a second is normal. If that ever creeps up, the retry ladder hides it from the
user as an error but not as a wait, and App Review reads a wait as a defect — see §5.

---

## 5. Guideline 4 — the 19 December 2026 rejection

Build 1.0 (3) was rejected under Guideline 4 (Design) on two counts. Both were real and
both are fixed in code; neither can be answered in the review notes alone.

### "Permission requests not written in the same language as the app's localization"

The app is German only — `src/i18n.ts` hardcodes `lng: 'de'` and `src/locales/` holds
nothing else. The *bundle*, though, declared itself English: Expo left
`CFBundleDevelopmentRegion` at `$(DEVELOPMENT_LANGUAGE)`, which Xcode resolves to `en`,
and nothing declared German at all. iOS therefore ran the app as an English app, drew
the location alert's chrome — title, *Allow Once*, *While Using App* — in English, and
set a hardcoded German sentence underneath it. One dialog, two languages.

`app.json` → `ios.infoPlist` now declares the truth:

```json
"CFBundleDevelopmentRegion": "de",
"CFBundleLocalizations": ["de"]
```

`CFBundleLocalizations` is the documented key for localizations an app handles itself,
which is exactly what i18next does here, so no `.lproj` bundle is needed. With German
the only declared localization, iOS resolves the app to German on every device and the
whole alert — chrome and purpose string — is German. Verify after a prebuild:

```bash
plutil -p ios/Suhba/Info.plist | grep -i 'DevelopmentRegion\|Localizations'
```

**If English is ever added to the app**, this has to be revisited in the same commit:
declaring `["de", "en"]` without an English `NSLocationWhenInUseUsageDescription` puts
the mismatch straight back.

### "Loads, refreshes, runs or responds very slowly"

Five separate causes:

1. **No splash screen.** `assets/splash-icon.png` existed but nothing referenced it, so
   launch was a blank white window until the first JS frame. `expo-splash-screen` is now
   configured in `app.json` and hands straight over to the app's own white background.
2. **Fonts were loaded twice.** The `expo-font` config plugin already embeds Amiri
   natively — `UIAppFonts` on iOS, `assets/fonts/` on Android — so both faces are
   registered before any JS runs. `App.tsx` nevertheless called `useFonts` and held a
   full-screen spinner over the app while it re-read the same files from the JS bundle.
   That gate is gone. `Amiri-Italic` went with it: 437 kB that no screen ever referenced
   (transliteration uses Georgia / serif — see `src/theme/fonts.ts`).
3. **Every screen refetched everything.** `useSpots`, `useEvents` and `useNearbyFeed`
   each fetched on mount *and* again when `useGeolocation` settled from Vienna-Mitte onto
   a real fix, each behind a full-screen spinner. A first launch therefore spun, answered
   the location dialog, and spun again — and every tab switch after that spun once more.
   They now share two `ResourceCache` instances (`src/services/resourceCache.ts`) through
   `useCachedResource`, which shows what it already has and refreshes behind it. A
   spinner now appears only when there is genuinely nothing to show.
4. **The retry ladder made a blip look like an outage.** Four attempts over 15 s
   deadlines with 1 + 3 + 6 s backoffs meant one dropped request on a slow connection
   bought seventy seconds of spinner with nothing on screen. Now two attempts over 8 s,
   one 1 s backoff.
5. **The map re-rasterised all 59 pins every frame.** `react-native-maps` defaults
   `tracksViewChanges` to `true`, which re-renders a marker's child view into a fresh
   bitmap on every frame for as long as the marker lives. With 59 prayer spots, each
   hosting a react-native-svg teardrop, opening Karte froze for seconds and panning
   stuttered throughout. Markers now live in `src/features/spots/SpotMarker.tsx`, which
   tracks each pin only until it has painted once (500 ms) and then stops for good. It is
   memoised, so typing in the search field above the map no longer rebuilds every pin and
   restarts every grace period. `SpotsMap` and `MapPin` are memoised for the same reason.

   Do not "simplify" this to a plain `tracksViewChanges={false}`: MapKit then snapshots
   the pin before react-native-svg has painted it, and every marker is invisible.

The iPad paragraph in that rejection is boilerplate Apple attaches to every Guideline 4
message; `ios.supportsTablet` is `false` on purpose — see §3.

---

## 6. Build

```bash
npm run check:release
npx expo prebuild --platform ios --clean
# then archive from Xcode, or use EAS
```

Node 22.13+ is required; Expo 58 refuses to run on Node 18. If `xcodebuild` complains
about the developer directory, either `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`
or set `DEVELOPER_DIR` for the build.

---

## 7. Android / Google Play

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
