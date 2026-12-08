# Google Play — Store-Eintrag für `at.suhba.app`

Begleitdokument zu `../../STORE-LISTING.md`, das App Store Connect abdeckt. Play
verlangt andere Felder und andere Bildgrößen, deshalb hier getrennt. Die
Beschreibungstexte sind dieselben wie bei Apple und liegen in
`../description-de.txt` und `../description-en.txt`.

---

## Reihenfolge

Ohne Entwicklerkonto geht nichts davon. Googles Identitätsprüfung dauert in der
Regel ein bis mehrere Tage, bei Privatpersonen inzwischen oft länger, weil ein
Ausweis und eine Adressverifizierung dazugehören. Zuerst registrieren, dann der
Rest.

1. Entwicklerkonto anlegen (einmalig 25 USD), Identität verifizieren
2. App in der Console anlegen: Name, Sprache, kostenlos, Deklarationen
3. Service-Account für `eas submit` einrichten
4. `eas build -p android --profile production --auto-submit` → Internal Testing
5. Store-Eintrag, Data Safety, Altersfreigabe ausfüllen
6. Von Internal Testing auf Produktion hochstufen

Schritt 4 funktioniert, sobald 1–3 stehen; der Store-Eintrag wird erst für die
Hochstufung auf Produktion verlangt, nicht für Internal Testing.

---

## Textfelder

### App-Name (max. 30)

```
Suhba – Muslimisch in Wien
```
26 Zeichen.

Im App Store heißt die App **Suhba Companion**, weil dort ein eigenes
Untertitel-Feld existiert, das den Rest trägt. Play hat keinen Untertitel, der
Name ist das einzige stark gewichtete Suchfeld — deshalb hier die längere
Variante. Wenn dir ein identischer Name über beide Stores wichtiger ist, nimm
`Suhba Companion` und verschiebe „Muslimisch in Wien" in die Kurzbeschreibung.

### Kurzbeschreibung (max. 80)

```
Gebetszeiten, Moscheen, Events und Azkar für Wien – ohne Konto, ohne Tracking.
```
77 Zeichen. Dieser Text steht unter dem Icon in der Suchliste und ist das, was
die meisten Nutzer überhaupt lesen.

### Vollständige Beschreibung (max. 4000)

Unverändert aus `../description-de.txt` (1.860 Zeichen) übernehmen. Englisch:
`../description-en.txt`.

### Was ist neu (max. 500 — kürzer als bei Apple!)

```
Die erste Version von Suhba.

Gebetszeiten für Wien, über 50 Gebetsorte auf Karte und Liste, Veranstaltungen aus der Wiener Community und die Morgen- und Abend-Azkar mit Quellenangabe.
```
185 Zeichen. Apples Feld fasst 4000, Play nur 500 — der Apple-Text passt hier
zufällig, längere Release Notes später aber nicht ungeprüft kopieren.

---

## Grafiken

| Asset | Anforderung | Status |
|---|---|---|
| App-Icon | 512 × 512 PNG, max. 1 MB | ✅ `icon-512.png` |
| Feature-Grafik | 1024 × 500 PNG/JPG | ✅ `feature-graphic-1024x500.png` |
| Telefon-Screenshots | 2–8 Stück, 16:9 oder 9:16, Kante 320–3840 px | ❌ fehlen |
| Tablet-Screenshots | nur nötig, wenn Tablets beliefert werden | entfällt, `supportsTablet: false` |

Die Feature-Grafik ist aus dem Adaptive-Icon-Foreground und den Markenfarben
(`#051F20` → `#235347`) erzeugt — brauchbar, aber bewusst schlicht. Ersetzen,
wenn eine gestaltete Version existiert.

**Die iOS-Screenshots unter `../screenshots/` sind für Play nicht verwendbar.**
Sie zeigen iOS-Statusleisten und iOS-Seitenverhältnisse. Play lehnt sie nicht
technisch ab, aber ein iPhone-Notch in einem Android-Eintrag ist der Klassiker,
den Rezensenten und Nutzer sofort sehen. Dieselben vier Motive neu aufnehmen:

1. Start — Gebetszeiten-Widget mit Countdown und Dhikr-Karte
2. Gebetsorte, Karte — Pins über Wien
3. Events — Liste mit Filterzeile
4. Azkar — Karte mit Arabisch, Umschrift, Deutsch und Quellzeile

Auf diesem Rechner ist weder `adb` noch ein Android-Emulator installiert. Zwei
Wege: Android Studio lokal installieren, oder `eas simulator` benutzen, das
einen Android-Simulator in der Cloud startet und Screenshots zurückgibt.

> **Motiv 2 wartet auf den Maps-Key.** Ohne `GOOGLE_MAPS_API_KEY` ist die Karte
> auf Android ein graues Rechteck. Den Screenshot also erst nach dem Key
> aufnehmen.

---

## Deklarationen in der Console

### Data Safety

Play fragt das selbst ab, getrennt von der Datenschutz-URL. Für Suhba:

- **Werden Daten erhoben oder geteilt?** Nein. Kein Konto, kein Tracking, keine
  Analytics, keine Werbe-SDKs.
- **Standort:** wird *verwendet*, aber nicht erhoben oder übertragen — die
  Koordinaten verlassen das Gerät nicht, sie gehen nur in eine lokale
  Entfernungsrechnung. In Play heißt das: Standort **nicht** als „collected"
  ankreuzen, weil „collected" dort „vom Gerät abgetransportiert" bedeutet.
- **Verschlüsselung bei der Übertragung:** ja, der Backend-Verkehr läuft über
  HTTPS.
- **Löschanfrage:** entfällt mangels Konto.

### Weitere Pflichtangaben

| Feld | Wert |
|---|---|
| Datenschutz-URL | `https://suhba-companion.com/datenschutz` |
| Support-E-Mail | `suhba.companion@gmail.com` (mit Punkt) |
| Kategorie | Lifestyle (Play hat keine Kategorie „Referenz") |
| Enthält Werbung | Nein |
| In-App-Käufe | Nein |
| Altersfreigabe | Fragebogen; bei diesem Inhalt kommt überall die niedrigste Stufe heraus |
| Zielgruppe | 13+ (keine Kinder-App, damit greift Families Policy nicht) |
| Verfügbarkeit | Nur Österreich, wie im App Store |
| Regierungs-App | Nein |

---

## Service-Account für `eas submit`

`eas.json` erwartet den Schlüssel unter
`suhba-rn/google-play-service-account.json`. Die Datei steht in `.gitignore` —
sie ist ein Vollzugriff auf den Play-Eintrag und darf nie committet werden.

1. Play Console → Setup → **API access** → Google-Cloud-Projekt verknüpfen
2. In der Cloud Console einen Service-Account anlegen, JSON-Key erzeugen,
   herunterladen, nach `suhba-rn/google-play-service-account.json` legen
3. Zurück in der Play Console → **Manage Play Console permissions** für diesen
   Account → Rechte *Releases verwalten* und *App-Infos bearbeiten*
4. Prüfen mit: `npx eas-cli@latest submit -p android --latest`

Die Rechtevergabe braucht bis zu 24 Stunden, bis sie durchschlägt — ein
Berechtigungsfehler direkt nach Schritt 3 heißt nicht zwingend, dass etwas falsch
konfiguriert ist.

---

## Signierung

Nicht selbst um einen Keystore kümmern. EAS erzeugt beim ersten Android-Build
einen Upload-Key und verwahrt ihn; Play signiert die Auslieferung mit einem
eigenen Schlüssel (Play App Signing). Der SHA-1-Fingerabdruck, auf den der
Google-Maps-Key eingeschränkt werden muss, ist deshalb **der von Play**, nicht
der von EAS:

```
npx eas-cli@latest credentials -p android      # Upload-Key, für Debug-Builds
```
Play Console → Release → Setup → **App signing** → dort steht der Fingerabdruck
des Auslieferungsschlüssels. Beide SHA-1 in die Key-Restriction eintragen, sonst
funktioniert die Karte entweder im Test oder in der Produktion, aber nicht in
beiden.
