# Suhba React Native Rebuild Spec

How to rebuild the Suhba PWA as a React Native app so that it builds, runs on both
platforms, and looks like the web app rather than "a React Native app with our colours
in it".

**Source of truth is the web code, not this file.** Every number, hex value, file path
and package name below was read out of `frontend/suhba/` or verified against the npm
registry on **2026-11-01**. Where this file and the web code disagree, the web code wins
and this file is wrong and should be corrected.

**Companion document:** `docs/ios/SUHBA_IOS_SPEC.md` describes the same rebuild in
SwiftUI. The two were written from the same source, so sections 1, 2, 5 and 7 describe
the same measurements. Section 11 of this file lists the ten defects the iOS port
actually shipped with, so this port does not repeat them.

**Target:** React Native, iOS 15+ and Android 8+. The reference viewport is
390 x 664 dp (iPhone 13 Safari), because that is what the web layout is tuned for.
CSS px, dp and pt are 1:1 here. No conversion, no "roughly".

---

## 0. Read this first: why the UI breaks

A React Native port of a Tailwind layout does not break on colours. It breaks because
RN's layout engine shares CSS's vocabulary but not all of its defaults, and because
every browser API the web code leans on has to be replaced by a package. These are the
failure modes in the order they actually bite:

1. **Different flexbox defaults.** RN is not CSS. `flexDirection` defaults to `column`
   (CSS: `row`), `flexShrink` defaults to `0` (CSS: `1`), `alignContent` defaults to
   `flex-start` (CSS: `stretch`). Every `className="flex items-center"` in the web code
   is a **row**, and every `div` that relied on shrinking will now overflow instead.
   Symptom: rows stack vertically, or one child pushes its sibling off screen.
2. **Text pushes its siblings out of the view.** A `<Text>` in a row does not shrink
   unless you say so. Every card title, address line and chip label that the web marks
   `truncate` needs `numberOfLines={1}` **and** `style={{ flexShrink: 1 }}` on the Text
   or `{ flex: 1, minWidth: 0 }` on its wrapper. Without it the route button on
   `EventCard` and `SpotCard` gets pushed past the right edge. This is the single most
   common visible break.
3. **No `position: fixed`.** `App.tsx` pins the top bar and the nav bar with flex, not
   with `fixed`, so that part ports directly: a root `View` with `flex: 1`, a fixed-height
   header, a `flex: 1` scroll area and a fixed-height footer. Do not try to absolutely
   position the bars over the content.
4. **Android clips nothing by default.** `borderRadius` on a parent does not clip its
   children on Android unless the parent also has `overflow: 'hidden'`. The Azkar cards,
   the sheet header and the Dhikr card's decorative rings all depend on clipping.
5. **Android adds invisible padding to every line of text.** Set
   `includeFontPadding: false` on text styles, otherwise every `lineHeight` you copied
   from Tailwind comes out a few dp taller on Android than on iOS and the 10 dp section
   labels in particular look misaligned.
6. **Shadows are two different APIs.** iOS wants `shadowColor/shadowOffset/
   shadowOpacity/shadowRadius`, Android only has `elevation`, which cannot express a
   1 dp downward offset at 5 % opacity. Use the helper in 1.3 and accept that
   `shadow-sm` on Android is an approximation. For the nav bar's upward shadow, a 1 dp
   top border carries more of the look than `elevation` does.
7. **Gradients do not exist in core RN and the angle is not free.** CSS
   `linear-gradient(140deg, …)` is not "top-left to bottom-right". Its start and end
   points depend on the view's width and height. Use the helper in 2.2, measured with
   `onLayout`, not hardcoded corners.
8. **Arabic: never call `I18nManager.forceRTL`.** It mirrors the entire app, including
   every icon, chevron and padding, and needs a full app restart to take effect. The web
   sets direction on the Arabic text only. In RN, right-align the Arabic `<Text>` and let
   the platform's bidi engine do the rest.
9. **`Intl` with a time zone is not guaranteed.** The app formats every date in
   `Europe/Vienna` through `Intl.DateTimeFormat`. Hermes ships only partial Intl and has
   had real time zone bugs on Android. Run the smoke test in 8.4 on day one, before
   building any screen.
10. **Safe areas and the Android back button.** `env(safe-area-inset-*)` becomes
    `react-native-safe-area-context`. The web's back arrow becomes both a button and a
    hardware back handler on Android; a screen with no `onRequestClose` or `BackHandler`
    traps the user in a modal.

A build that runs is not a passing result. Section 10 is the acceptance test.

---

## 1. Measurement translation

### 1.1 Spacing scale (Tailwind to dp)

| class | dp | | class | dp |
|---|---|---|---|---|
| `0.5` | 2 | | `4` | 16 |
| `1` | 4 | | `5` | 20 |
| `1.5` | 6 | | `6` | 24 |
| `2` | 8 | | `8` | 32 |
| `2.5` | 10 | | `10` | 40 |
| `3` | 12 | | `16` | 64 |

`p-4` becomes `padding: 16`. `px-4 py-2.5` becomes
`paddingHorizontal: 16, paddingVertical: 10`. `space-y-3` and `gap-3` both become
`gap: 12` on the parent (RN supports `gap`, `rowGap` and `columnGap` since 0.71), which
is closer to the web than adding margins to children.

### 1.2 Type scale

Tailwind's `lineHeight` and RN's `lineHeight` mean the same thing, the whole line box,
so this table is a straight copy. No helper needed, unlike the SwiftUI port.

| class | `fontSize` | `lineHeight` |
|---|---|---|
| `text-[10px]` | 10 | **15** |
| `text-[11px]` | 11 | **16.5** |
| `text-xs` | 12 | 16 |
| `text-[13px]` | 13 | **19.5** |
| `text-sm` | 14 | 20 |
| `text-base` | 16 | 24 |
| `text-lg` | 18 | 28 |
| `text-xl` | 20 | 28 |
| `text-2xl` | 24 | 32 |
| `text-3xl` | 30 | 36 |
| `text-[1.65rem]` | 26.4 | with `leading-loose`: 52.8 |

**Correction, 2026-11-01:** the three arbitrary sizes above previously read "leave
unset". That is wrong. Tailwind's preflight sets `line-height: 1.5` on `html`, and
`text-[10px]` and friends set *only* `font-size`, so they inherit it — a 10 px label
computes to a 15 px line box, measured in the browser with
`getComputedStyle`. Leaving `lineHeight` unset in RN gives roughly 11.7 dp instead, and
the error accumulates down a screen: it put the quick grid 3.3 dp off on the home screen.
Only override this where the web adds an explicit `leading-*` class — `text-[10px]
leading-none` really is 10, and `text-[13px] leading-relaxed` is 21.125.

Multipliers when a `leading-*` class overrides the default: `none` 1.0, `tight` 1.25,
`snug` 1.375, `normal` 1.5, `relaxed` 1.625, `loose` 2.0. So `text-sm leading-relaxed`
is `{ fontSize: 14, lineHeight: 22.75 }`.

Other mappings:
- `font-medium` / `font-semibold` / `font-bold` become `fontWeight: '500' | '600' | '700'`.
- `uppercase` becomes `textTransform: 'uppercase'`.
- `tracking-[0.1em]` is **em** in CSS and **dp** in RN: multiply by the font size.
  At 10 dp that is `letterSpacing: 1`. `tracking-[0.08em]` at 12 dp is `0.96`.
- `tabular-nums` becomes `fontVariant: ['tabular-nums']`. Reliable on iOS; if the
  countdown still jitters on Android, give it a fixed `minWidth` instead.
- `truncate` becomes `numberOfLines={1}` plus the `flexShrink: 1` from failure mode 2.
  It is deliberately one line, in both apps.

### 1.3 Borders, radii, shadows

Radii, resolved from the config: `rounded-card` 11, `rounded-pill` 20, `rounded-md` 6,
`rounded-xl` 12, `rounded-2xl` 16, `rounded-full` is half the height.

Borders are `1px` in CSS, so `borderWidth: 1`. Do **not** use
`StyleSheet.hairlineWidth`, it is thinner than the web on most devices.

Tailwind's shadow definitions, read from the resolved theme:

| class | CSS |
|---|---|
| `shadow-sm` | `0 1px 2px 0 rgb(0 0 0 / 0.05)` |
| `shadow-md` | `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)` |
| `shadow-xl` | `0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)` |
| nav bar (custom) | `0 -1px 4px rgba(0,0,0,0.06)` |

One helper, used everywhere:

```ts
import { Platform, type ViewStyle } from 'react-native'

export function shadow(y: number, radius: number, opacity: number, elevation: number): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: y },
      shadowRadius: radius,
      shadowOpacity: opacity,
    },
    android: { elevation },
    default: {},
  })!
}

export const shadowSm = shadow(1, 2, 0.05, 1)
export const shadowMd = shadow(4, 6, 0.1, 4)
export const shadowXl = shadow(20, 25, 0.1, 12)
```

Android cannot render the second, tighter shadow of `shadow-md` or a negative spread, so
`elevation` is the closest single value. Newer React Native versions also accept a CSS
`boxShadow` style prop on the New Architecture; if the version you pin supports it,
prefer it on both platforms and delete the helper, but check the docs for that exact
version first rather than assuming.

### 1.4 Opacity suffixes

`text-cream-card/80` is the **colour** at 80 %, not the view. Write
`color: 'rgba(255,255,255,0.8)'`, never `opacity: 0.8` on the `<View>`, which fades the
whole subtree including children you did not mean to touch.

---

## 2. Colour tokens

### 2.1 Brand palette

From `frontend/suhba/tailwind.config.js`. The palette is **green on white**.

> `frontend/CLAUDE.md` section 6 still lists a cream and sand palette
> (`#485530`, `#EBE0CC`, `#D4C9B0`, …). That document is stale. Anything cream coloured
> is an outdated design. The same warning is in the iOS spec because the cream values
> had already been copied into one port.

| Token | Hex | Used for |
|---|---|---|
| `primary` | `#051F20` | buttons, active nav, badges |
| `badge` | `#092625` | active badge background |
| `sand` | `#163832` | dark accent, gradient start |
| `moss` | `#235347` | filled buttons, active pills, filter toggle |
| `selected` | `#4A7C6E` | pressed overlay, open dot |
| `sage` | `#8EB69B` | secondary icons |
| `sage-light` | `#b5d4bc` | focus and hover borders |
| `sage-tint` | `#DAF1DE` | chip and info-panel background |
| `cream-bg` | `#FFFFFF` | screen background |
| `cream-card` | `#FFFFFF` | card surface |
| `divider` | `#E2E8F0` | every border and separator |
| `text-dark` | `#0F172A` | primary text |
| `text-muted` | `#64748B` | labels, secondary text |

Cards are white on white. The only thing separating a card from the page is the
`divider` border plus `shadow-sm`. Drop either and every list looks flat and wrong.

**Trap: the web config overrides Tailwind's own `green` scale.** `extend.colors.green`
replaces keys 100 and 300 to 900, so a class like `text-green-500` in the web code is
**not** Tailwind's `#22c55e`. Resolved values:

| class | resolves to | note |
|---|---|---|
| `text-green-500` | `#4A7C6E` | open dot on `SpotCard` |
| `text-green-600` | `#235347` | open dot on `SpotDetailHero` |
| `text-red-500` | `#ef4444` | closed dot, Tailwind default, not overridden |

### 2.2 Gradients

Two gradients, both `linear-gradient(140deg, …)`:
- hero (prayer widget, Dhikr card, daily tip): `#051F20` to `#235347`
- tip (quick tiles, Azkar nav cards, full-width buttons): `#163832` to `#235347`
- the Masa nav card reverses the tip colours: `#235347` to `#051F20`

`expo-linear-gradient` takes `start` and `end` as fractions of the view, which means the
conversion depends on the measured size. CSS measures the angle clockwise from "to top"
and extends the gradient line until its perpendiculars touch the corners:

```ts
export function cssGradientPoints(angleDeg: number, w: number, h: number) {
  const a = (angleDeg * Math.PI) / 180
  const dx = Math.sin(a)
  const dy = -Math.cos(a)                       // screen coords, y grows downward
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2
  return {
    start: { x: 0.5 - (half * dx) / w, y: 0.5 - (half * dy) / h },
    end:   { x: 0.5 + (half * dx) / w, y: 0.5 + (half * dy) / h },
  }
}
```

Measure with `onLayout` and keep the size in state. For a 358 x 180 card at 140deg this
returns `start ≈ { x: 0.17, y: -0.28 }`, `end ≈ { x: 0.83, y: 1.28 }`. **The points fall
outside 0 to 1 on purpose**, that is what CSS does. Check the top and bottom edges of the
Dhikr card against the browser: if the native view clamps them, the gradient will look
too dark at the top. The fallback is `react-native-svg`'s own `LinearGradient` with
`gradientUnits="objectBoundingBox"`, which takes the same fractions and does not clamp,
and which is already installed because the icon package depends on it.

### 2.3 Tailwind default colours still in use

These are not brand tokens and must be copied literally, not approximated. Full
inventory of non-brand palette classes in the shipped (non-admin) UI:

Event category chips in the detail sheet, from `EventDetailModal.tsx` `CATEGORY_COLORS`:

| Category | background | text |
|---|---|---|
| Gebet | `#d1fae5` | `#065f46` |
| Vortrag | `#dbeafe` | `#1e40af` |
| Kurs | `#f3e8ff` | `#6b21a8` |
| Workshop | `#e0e7ff` | `#3730a3` |
| Community | `#ffedd5` | `#9a3412` |
| Jugend | `#fef9c3` | `#854d0e` |
| Sport | `#fee2e2` | `#991b1b` |
| Spende | `#fce7f3` | `#9d174d` |
| Neue Muslime | `#ccfbf1` | `#115e59` |
| Sonstige | `#f3f4f6` | `#1f2937` |

Elsewhere: form and error text `text-red-600` = `#dc2626`, error panels `bg-red-50`
`#fef2f2` with `border-red-200` `#fecaca`, and in `PrayerTimesWidget` the next prayer's
icon is `text-amber-200` = `#fde68a` while the other columns use
`rgba(209,250,229,0.6)` (`emerald-100/60`), `rgba(236,253,245,0.6)` (`emerald-50/60`)
and the same two at 0.4 for the Shorouk column.

---

## 3. Iconography

The web uses **Phosphor Icons** (`@phosphor-icons/react` 2.1.x). Do not substitute
`react-native-vector-icons`, Ionicons or Material icons: the stroke weight and optical
size differ and it is the most visible "this is not the same app" tell.

**Use `phosphor-react-native` (3.0.6) plus `react-native-svg`.** Verified on 2026-11-01:
all **45** icons the web imports exist in that package. The full list, in case one is
ever dropped upstream:

`ArrowCounterClockwise, ArrowRight, ArrowSquareOut, BookOpen, Calendar, CalendarCheck,
CaretRight, Check, CheckCircle, Circle, Clock, Coffee, Copy, Drop, ForkKnife, Garage,
Globe, HandHeart, HandsPraying, House, InstagramLogo, Knife, MapPin, Microphone, Moon,
Mosque, NotePencil, PencilRuler, PencilSimple, Person, Phone, Question, Repeat,
SealCheck, ShoppingBag, SoccerBall, Star, Sun, SunHorizon, TShirt, TiktokLogo, Trash,
UserPlus, Users, X`

API differences from the web package:
- v3 exports both `House` and `HouseIcon`; the bare name is marked `@deprecated`. Import
  the `*Icon` form in new code.
- Props are the same three that matter: `size`, `weight`, `color`. There is no
  `className`, so `color` has to be passed explicitly wherever the web relied on
  `text-*` inheritance. RN does not cascade colour onto an SVG child.
- Weights in use: `regular` (default), `bold` (small inline chips), `duotone` (quick grid
  tiles, halal seal), `fill` (open and closed dot, active nav icon).
- Sizes are literal: chips 10 to 11, meta rows 12 to 13, amenity rows 18, quick grid 24,
  nav bar 22, halal placeholder 40.

Two icons are **not** Phosphor and have to be ported by hand into `react-native-svg`:
- `components/HijabIcon.tsx`, one `<path>` on a `0 0 106.76 122.88` viewBox, used for
  the sisters and hijab amenities. Copy the `d` string verbatim and swap `fill` from
  `currentColor` to a prop.
- `components/TasbihCounterIcon.tsx`, two `<rect>`s and a `<circle>` on a 24 x 24 box,
  stroke 1.8, round caps and joins.

`components/Spinner.tsx` is a third SVG, but it animates with a CSS keyframe. In RN,
draw the same circle and arc with `react-native-svg` and rotate it with a looping
`Animated` or Reanimated value. Its colours are `#b5d4bc` for the track and `#051F20`
for the arc (the `var(--color-…)` fallbacks written in that file, `#A8B28A` and
`#485530`, are leftovers from the cream palette and never apply, because `index.css`
defines the variables).

---

## 4. Typography

### 4.1 UI font
The web uses `system-ui, -apple-system, sans-serif`. Leave `fontFamily` unset in RN and
you get San Francisco on iOS and Roboto on Android, which is the correct equivalent.
Do not bundle Inter or anything else "to make it consistent".

### 4.2 Amiri (Arabic, and Latin display)
The web self-hosts Amiri 400, 400 italic and 700 as subsetted woff2 in
`frontend/suhba/public/fonts/`. RN cannot use woff2: ship the TTFs instead. The iOS port
already has `Amiri-Regular.ttf`, `Amiri-Bold.ttf` and `Amiri-Italic.ttf` under
`suhba ios/Suhba/Suhba/Resources/Fonts/`; reuse those files.

Load them with `expo-font`'s `useFonts` (or link them in a bare project) and **render
nothing until the fonts have loaded**. If you render first, every Arabic line paints in
the system fallback and then reflows, which on Android changes line heights and makes the
Azkar cards jump.

Android does not synthesise bold or italic for a bundled family. Register one family name
per face and reference it directly:

```ts
export const fonts = {
  amiri: 'Amiri-Regular',
  amiriBold: 'Amiri-Bold',
  amiriItalic: 'Amiri-Italic',
}
```

Never write `{ fontFamily: 'Amiri-Regular', fontWeight: '700' }` and expect bold.

Where Amiri is used:
- Dhikr card Arabic: 30, `leading-relaxed` (48.75), right aligned
- Azkar and Duaa card Arabic: 26.4, `leading-loose` (52.8), right aligned
- Azkar nav cards Arabic heading: 20 semibold
- Quick grid halal tile: `حلال` at 24; nav bar halal tab: `حلال` at 20
- Halal placeholder heading: 20

### 4.3 Transliteration is Georgia italic, and Android has no Georgia
The web asks for `Georgia, serif` italic at 14 in `moss`. iOS ships Georgia. **Android
does not**, so Android Chrome already falls back to a generic serif today. Two honest
options, pick one and write it down:
- bundle one serif italic and use it on both platforms, which makes RN match itself but
  differ slightly from desktop Safari, or
- `Platform.select({ ios: 'Georgia-Italic', android: 'serif' })`, which reproduces the
  web's own split exactly.

This spec assumes the second, because the goal is parity with the web, including its
imperfections.

### 4.4 Arabic and RTL
```tsx
<Text style={{ fontFamily: fonts.amiri, fontSize: 26.4, lineHeight: 52.8,
               textAlign: 'right' }}>
  {item.ar}
</Text>
```
That is all. The platform's bidi engine shapes and orders the Arabic correctly from the
characters themselves. Do not set `I18nManager.forceRTL`, do not set
`writingDirection` on containers, and do not mirror any layout.

---

## 5. Core components

Exact values, each mapping to one web file.

### 5.1 Card, `components/Card.tsx`
`backgroundColor: '#FFFFFF'`, `borderWidth: 1`, `borderColor: '#E2E8F0'`,
`borderRadius: 11`, `shadowSm`, inner `padding: 16`. List rows additionally
`gap: 12` in a column.

### 5.2 Pill and filter chip, `components/Pill.tsx`, `SpotsFilter.tsx`
`paddingHorizontal: 12`, `paddingVertical: 4` (filter pills) or `6` (toolbar pills),
12 to 14 medium, radius = half the height. Active: `moss` fill, white label, no border.
Inactive: white fill, `text-muted` label, 1 dp `divider` border.

### 5.3 Meta chip (card badges), `EventCard.tsx`
`paddingHorizontal: 8`, `paddingVertical: 2`, 11 semibold, fully rounded.
Category chip: `sage-tint` fill, `text-muted` label, 10 dp icon.
Outlined chip (recurrence, audience, registration): white fill, 1 dp `sage-light`
border, `moss` label.

### 5.4 Buttons
Route button on a card: `primary` fill, white 12 medium label,
`paddingHorizontal: 16, paddingVertical: 8`, fully rounded, `minHeight: 36`.
Full width variant (`Button.tsx` size `lg`): tip gradient, height 44, radius 20,
14 medium.

Use `Pressable`. The web's `hover:opacity-90` has no equivalent, so map it to the
pressed state: `style={({ pressed }) => [base, pressed && { opacity: 0.9 }]}`.
Any target under 44 dp gets `hitSlop` rather than a bigger pill, so the visual stays
identical while the tap area reaches the platform minimum.

### 5.5 Search field, `EventsPage.tsx`, `SpotsPage.tsx`
Full width `TextInput`, white, 1 dp `divider`, radius 11,
`paddingHorizontal: 16, paddingVertical: 10`, `fontSize: 14`,
`placeholderTextColor: '#64748B'`. Focus swaps the border to `sage-light`, so keep an
`onFocus`/`onBlur` boolean. Set `returnKeyType="search"`, `autoCorrect={false}` and
`clearButtonMode="while-editing"` (iOS); Android needs no clear button, the web has none
either.

### 5.6 Section label, `components/Sect.tsx`
`fontSize: 10, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 1,
color: '#64748B'`.

### 5.7 Sheet, `components/Modal.tsx`
This is the component the web got wrong twice, so read its current source before
porting. Bottom sheet, `maxHeight` 90 % of the screen, radius 16 on the top corners
only, white, backdrop `rgba(0,0,0,0.5)` that closes on press.
Header: fixed, `paddingHorizontal: 16, paddingVertical: 12`, 16 semibold one-line
title, close button on the right, 1 dp bottom divider.
Body: scrollable, and **its content must end above the home indicator**.

Two ways to build it:
- Core `Modal` with `animationType="slide"`, `transparent`, and
  `onRequestClose` wired to the same close handler, which is what makes Android's back
  button dismiss it. Inside: a flex column with the header at natural height and a
  `ScrollView` with `style={{ flex: 1 }}` plus
  `contentContainerStyle={{ paddingBottom: insets.bottom }}`.
- `@gorhom/bottom-sheet` if you want the drag-to-dismiss gesture, at the cost of pulling
  in Reanimated and Gesture Handler.

The web bug was a flex child without `min-height: 0`, so the scroll area stayed as tall
as its content and the bottom of the sheet was unreachable. RN's equivalent mistake is
giving the `ScrollView` no `flex: 1`, or nesting it in a `View` without one. Test it with
the longest event in the data, not with a short one.

### 5.8 Loading, empty and error, `components/LoadingState.tsx`
Loading: centred 72 dp spinner in `primary`, optional 14 muted label, 64 dp vertical
padding. Empty: centred 14 muted sentence, 32 dp horizontal padding. Error: same shape,
text in `#dc2626`. Every tab needs all three. A missing state reads as a broken screen,
and this is where the iOS port shipped two of its four blocking bugs.

### 5.9 Form field, `features/submit/FormField.tsx`
Label 12 medium uppercase, `letterSpacing: 0.96`, `text-muted`, 4 dp above the control.
Control: white, 1 dp `divider`, radius 11,
`paddingHorizontal: 12, paddingVertical: 10`, 14.
Error line: 12, `#dc2626`, directly under the control.

The web uses five control types RN does not have. Replacements:

| web | RN |
|---|---|
| `<input type="text" \| "tel" \| "url">` | `TextInput` with `keyboardType` / `autoCapitalize="none"` |
| `<textarea>` | `TextInput multiline` with a fixed `minHeight`, `textAlignVertical: 'top'` |
| `<select>` | `@react-native-picker/picker`, or a pill row where the options are few and already styled that way |
| `<input type="checkbox">` | `Pressable` with a `Check` icon, styled like the web's box; `Switch` looks native but does not match |
| `<input type="date" \| "time" \| "datetime-local">` | `@react-native-community/datetimepicker`, spinner on iOS, dialog on Android |

Wrap every form in `KeyboardAvoidingView` (`behavior="padding"` on iOS, unset on
Android) and give the `ScrollView` `keyboardShouldPersistTaps="handled"`, otherwise the
first tap after typing only dismisses the keyboard and the submit button appears dead.

---

## 6. App shell, `src/App.tsx`

The web shell is **not a router**. It is one component holding five pieces of state:
`activeTab`, `selectedSpot`, `selectedEvent`, `activeForm` and `legalDocument`. Changing
tab clears the other four. Forms and legal pages replace the content and turn the top
bar's back arrow on; spot and event details open as sheets over everything.

**Port that state machine verbatim.** It is 60 lines of plain React that work unchanged
in RN, and it is the most literal possible 1:1. The one thing it does not give you is the
Android hardware back button, so add:

```ts
useEffect(() => {
  const sub = BackHandler.addEventListener('hardwareBackPress', () => {
    if (selectedSpot || selectedEvent) { closeSheet(); return true }
    if (activeForm || legalDocument) { handleBack(); return true }
    if (activeTab !== 'start') { handleTabChange('start'); return true }
    return false
  })
  return () => sub.remove()
}, [...])
```

Reach for `@react-navigation/native` only if you later want deep links or OS-level state
restoration. If you do, render the nav bar through the `tabBar` prop so it stays the
custom component described in 6.2, and keep the sheets as RN `Modal`s rather than
navigator screens.

Root layout: `SafeAreaProvider` at the top, then a column `View` with `flex: 1` and
`backgroundColor: '#FFFFFF'`, and inside it the top bar, a `flex: 1` content area and the
nav bar. Horizontal safe-area insets apply to the whole app (the web sets
`pl-[env(safe-area-inset-left)]`), which matters in landscape on notched devices.

Set the status bar explicitly: dark content on a white bar, on both platforms. The app has
no dark mode, so also pin the colour scheme (`userInterfaceStyle: 'light'` in the Expo
config, `android:forceDarkAllowed="false"` in the Android theme). A half-ported dark mode
is the fastest way to an unreadable screen.

### 6.1 TopBar, `components/TopBar.tsx`
Height 56 plus the top inset, white, 1 dp bottom `divider`, `paddingHorizontal: 16`,
`gap: 12`. Apply the inset as `paddingTop`, not as a hardcoded 44 or 47.

Read the source carefully, because the behaviour is easy to get backwards: the **title is
only rendered when a back action exists**. On the five root tabs there is no title at
all, only the right-hand prayer countdown. On pushed views (the three forms and the two
legal pages) you get a `←` button plus an 18 semibold truncating title.

The back arrow is the literal character `←` at `fontSize: 20`, not an icon. Keep it.

### 6.2 NavBar, `components/NavBar.tsx`
Height 64 plus the bottom inset (as `paddingBottom`), white, 1 dp top `divider`, upward
shadow `0 -1px 4px rgba(0,0,0,0.06)`. Five equal tabs, `flex: 1` each:
`start`, `orte`, `halal`, `events`, `azkar`.

Icons at 22: `House`, `Mosque`, then **no icon** for halal but the Arabic word `حلال` in
Amiri at 20 with `lineHeight` left alone, then `Calendar`, `BookOpen`.
Active: colour `#051F20`, icon weight `fill`. Inactive: `rgba(5,31,32,0.35)`, weight
`regular`. Label 11 medium, 2 dp under the icon.

The halal tab is why a stock tab bar cannot be used. Any component that only accepts an
icon name will silently drop it.

### 6.3 Legal footer, `features/legal`, `features/social`
Rendered under the content of every scrolling screen except the legal pages themselves:
social links, then Impressum and Datenschutz, `paddingHorizontal: 16`,
`paddingBottom: 24`. This is required by Austrian law (ECG section 5), so it is not
optional chrome and must stay reachable from every view. In RN it goes in each screen's
`ListFooterComponent` or at the end of its `ScrollView`, which is exactly where the web
puts it.

External links (`SocialLinks`, the website row on a halal detail, `tel:` numbers) go
through `Linking.openURL`. Check `canOpenURL` for `tel:` on Android, where a tablet
without a dialer will otherwise throw.

---

## 7. Screens

Structure top to bottom. Values not repeated here are inherited from section 5.

### 7.1 Home, `features/home/HomePage.tsx`
A plain `ScrollView`, `padding: 16`, section spacing 24, 32 extra at the bottom. Four
blocks, in this order:

1. **PrayerTimesWidget**: hero gradient card, radius 11, padding 16, `shadowMd`. Header
   row: 14 dp clock icon plus "Gebetszeiten" at 12 in `rgba(255,255,255,0.7)` on the
   left, countdown at 14 semibold white on the right. Then six equal columns in a row
   with `gap: 4` (Fajr, Shorouk, Dhuhr, Asr, Maghrib, Isha), each radius 12,
   `paddingVertical: 10, paddingHorizontal: 4`, icon 18, name 10, time 12 medium
   tabular. Next prayer: `rgba(255,255,255,0.2)` fill with a 2 dp
   `rgba(255,255,255,0.4)` ring, amber-200 icon, white text. The others use
   `rgba(255,255,255,0.1)` and the emerald tints from 2.3; Shorouk is the same at 0.4.
   Loading is the same card at a fixed height of 116 with a 56 dp spinner.
2. **DhikrCard**: hero gradient, padding 20, radius 11, white text. Three concentric
   decorative circles, 200 dp, 10 % opacity, anchored 40 dp past the top-right corner and
   clipped (`overflow: 'hidden'`, which Android needs explicitly). Count badge
   `rgba(255,255,255,0.2)`, 12 semibold, fully rounded. Arabic 30 Amiri right aligned.
   Transliteration 14 italic at 80 %. Meaning 14 at 70 %. Footer row: dot indicators
   (active 16 x 8 rounded, inactive 8 x 8 at 40 %), the tasbih counter button, and
   "Weiter" at 12 medium with a 13 bold arrow.
3. **Quick grid**: section label, then a 2 x 2 grid, gap 12, tip gradient, radius 11,
   `paddingVertical: 16, paddingHorizontal: 8`, icon 24 duotone (halal tile: `حلال` at 24
   Amiri), label 12 semibold centred. RN has no CSS grid: use two rows of two
   `flex: 1` tiles.
4. **Nearby feed**: section label, then up to 3 cards: title 14 semibold (one line),
   location 12 muted (one line), tag 12 medium right aligned, distance and time 12 muted,
   route button.

### 7.2 Spots, `features/spots/SpotsPage.tsx`
1. Optional banner when location was denied: 12 muted, centred, `rgba(22,56,50,0.2)` fill.
2. Search field.
3. Toolbar row, horizontally scrollable with the scroll indicator hidden
   (`showsHorizontalScrollIndicator={false}`, the RN equivalent of the web's
   `.no-scrollbar`): segmented Liste/Karte, filter button with a count badge, segmented
   Distanz/Name.
4. Count line 12 muted on the left, "+ Ort hinzufügen" 12 medium `primary` on the right.
5. Expandable filter panel: card, padding 16, section spacing 16. Type pills, amenity
   pills (Juma, Wudu, Schwestern, Parkplatz, Hijab, Gebetskleidung, Geöffnet), then
   Reset (outlined) and Anwenden (`moss`) side by side at height 32.
6. The list itself.
7. Map view, same filter state as the list.

**List:** the web virtualises with `@tanstack/react-virtual` and `measureElement` because
rows vary in height. RN's `FlatList` does this natively. Use `FlatList` with
`contentContainerStyle={{ padding: 16, gap: 16 }}`, `keyExtractor` on the id, and no
`getItemLayout` (rows are not uniform). Keep the search field, toolbar and filter panel
**outside** the list, not in `ListHeaderComponent`, so they stay pinned exactly as the
web's `shrink-0` header does. The iOS port got this wrong and the header scrolled away.

**Map:** the web uses Leaflet with OpenStreetMap tiles and pins coloured by type. There
is no exact RN equivalent:
- `react-native-maps` is the common choice, but it renders Apple Maps on iOS and Google
  Maps on Android (which needs an API key and a billing account), so the basemap will not
  look like the web's.
- `@maplibre/maplibre-react-native` can render the same OSM raster tiles and is the
  closer match if basemap parity matters.

Pick one, write down which, and keep the pin colours in one place. Note that
`SpotsMap.tsx` still uses `#485530`, `#5A6840` and `#B89A70`, which are cream-era
leftovers that the iOS port also inherited. They are wrong in all three apps; fix them
together or not at all.

**Amenity icons** (`SpotAmenityIcons.tsx`): a row with `gap: 16`, icons at 18, the
open/closed dot at 12 `fill`. Each icon is wrapped in a hover `Tooltip` on the web. RN
has no hover, so either drop the tooltip (the icons are the web's primary affordance
anyway and the labels are hover-only decoration) or show the label on long press. Do not
add visible text labels, it changes the row's height and wraps the card.

### 7.3 Halal, `features/halal/HalalUnavailablePage.tsx`
`App.tsx` renders the **placeholder**, not the directory. Ship the placeholder: centred
card, `maxWidth: 384`, `paddingVertical: 32, paddingHorizontal: 24`, items centred,
gap 12. `SealCheck` at 40 duotone in `moss`, heading 20 Amiri, body 14 muted
`leading-relaxed`, "+ Betrieb vorschlagen" at 12 medium `primary`.

`HalalPage.tsx` and `HalalBusinessCard.tsx` still exist and are the reference for when
the data is verified, but nothing imports them today. Do not port them now.

### 7.4 Events, `features/events/EventsPage.tsx`
1. Search field, filter button with count badge, count line, "+ Event hinzufügen".
2. Filter panel: time pills, category pills (Gebet, Vortrag, Kurs, Workshop, Community,
   Jugend, Sport, Spende, Neue Muslime), audience pills, reset and apply.
3. **Event card**, padding 16, inner spacing 12: title 14 semibold `leading-snug` (one
   line), organiser 12 muted (one line); chip row with every category plus the
   recurrence chip; clock row and pin row with 12 dp icons and 12 muted text (one line
   each); footer row with free, registration and audience chips on the left and the route
   button on the right. The footer row is where failure mode 2 shows up: the left group
   needs `flexShrink: 1, minWidth: 0`, the button `flexShrink: 0`.
4. **Detail sheet**, `EventDetailModal.tsx` inside the shared sheet: header block
   `paddingHorizontal: 20, paddingVertical: 16` with the coloured category chips from 2.3
   (12 semibold, padding 10 / 4) and the title at 20 semibold `leading-snug`; body
   padding 20, spacing 16: time block on `sage-tint` radius 11 padding 16 with an 18 dp
   clock, date 14 medium, time 14 muted, recurrence 14 `moss` medium; address block
   (18 dp pin, address 14, district 12 muted); organiser; contact; description 14 muted
   `leading-relaxed`; registration link block; full-width route button.
5. **Registration link**, `RegistrationLink.tsx`: `sage-tint` card, radius 11, padding
   12, the URL itself at 14 `primary` underlined and wrapping (the web uses `break-all`;
   in RN a `<Text>` wraps by character when it has nowhere else to break, so just let it
   wrap), plus a copy button that swaps to a check for 2 seconds. Copying goes through
   `expo-clipboard`, replacing `navigator.clipboard` in `hooks/useCopyToClipboard.ts`;
   the 2 second timer logic in that hook ports unchanged. Do not replace this block with
   a "Zur Anmeldung" button, showing the target is the point.

Route buttons everywhere call `window.open(buildDirectionsUrl(...))`. In RN that is
`Linking.openURL(buildDirectionsUrl(...))`, and `utils/maps.ts` itself ports with no
changes: the Google Maps `?daddr=&travelmode=transit` URL opens the Maps app when it is
installed and the browser otherwise, on both platforms.

### 7.5 Azkar, `features/azkar/AzkarPage.tsx`
Page padding 16, spacing 16.
1. Two gradient nav cards side by side, gap 12, radius 11, padding 16: label 10 semibold
   uppercase `letterSpacing: 1.2` at 70 %, Arabic title 20 Amiri semibold, count 11 at
   60 %. The inactive card drops to 60 % opacity, the active one gets `shadowMd`. Sabah
   uses the tip gradient, Masa the reversed one.
2. ~~Daily tip card~~ — **correction, 2026-11-01:** `AzkarPage.tsx` does not render
   `DailyTipCard`. The component exists and `features/azkar/index.ts` exports it, but
   nothing imports it, so it is dead code on the web. Do not port it. If the card is
   wanted, wire it into the web page first; the shape it would take is hero gradient,
   radius 11, padding 16, label 10 uppercase at 70 %, body 14 `leading-relaxed`.
3. Azkar cards: white, radius 11, `overflow: 'hidden'`. Header row padding 16 / 16 / 12
   with the count badge (`primary` fill, white 12 bold, fully rounded) and, when
   tappable, the hint "zum Zählen tippen →" at 11 muted. Arabic 26.4 Amiri
   `lineHeight: 52.8`, right aligned, padding 16 with 20 at the bottom. Then a 1 dp
   `divider` separator and a block with the transliteration (serif italic 14 `moss`) and
   the meaning (13 muted `leading-relaxed`), padding 16 / 12, spacing 6.
4. Duaa cards: same, but the header holds the situation title as a `sage-tint` chip with
   `text-dark` 12 semibold.
5. Counter: a full-screen modal with the ring from `CounterRing.tsx`. Port the ring with
   `react-native-svg`: `viewBox="0 0 200 200"`, r 88, strokeWidth 7, the track at 12 %
   opacity, the progress circle using `strokeDasharray = 2π·88` and
   `strokeDashoffset = circumference · (1 - count/target)`, rotated -90 degrees, animated
   over 300 ms. Count at `clamp(48, 18vw, 72)` bold white tabular, label 14 at 50 %.

### 7.6 Submit forms, `features/submit/`
Spot, Business and Event share `FormField`. The event field order was changed
deliberately: title, description, category, **audience**, address, district, start, end,
recurrence, contact, registration, free checkbox. Submit button is full width, tip
gradient, radius 20, height 44.

Note two things the web does that the iOS port did not:
- the category field takes **several** categories, not one;
- the start can be announced as a **prayer** instead of a clock time
  (`submit.event.startKindLabel`), which then hides the end time.

Both are in `useSubmitEvent.ts`, which ports to RN unchanged. Success and error both need
a visible state; a form that silently does nothing is the most common "the app is broken"
report.

---

## 8. Data layer

### 8.1 What ports with no changes

These files are plain TypeScript with no browser API and no React DOM. Copy them as they
are. This is most of the app's actual logic:

| File | What it does |
|---|---|
| `types/index.ts` | every domain model |
| `utils/address.ts` | stops the district repeating inside the address |
| `utils/geo.ts` | haversine distance, rounding |
| `utils/maps.ts` | the directions URL |
| `utils/url.ts` | `toSafeHttpUrl`, adds the missing `https://` |
| `utils/eventTime.ts` | clock time, or "nach dem Maghrib-Gebet" |
| `utils/datetimeLocal.ts` | the form's local-time conversion |
| `utils/hijriCalendar.ts` | Hijri date |
| `features/prayers/prayerUtils.ts` | next prayer, countdown string |
| `features/events/recurrence.ts`, `audience.ts` | recurrence and audience labels |
| `features/*/use*.ts` | all the hooks except the two listed below |
| `services/*.ts` (except `adminService`) | fetch wrappers and the backend enum maps |
| `i18n.ts` + `locales/de.json` | 311 keys, German only, `lng` hardcoded |
| `data/*.ts` | Dhikr, Duaa, Azkar Sabah and Masa, and the 2026 prayer time table |

`i18next` and `react-i18next` both run in RN. Because `lng` is hardcoded to `de` and no
language detector is used, `i18n.ts` needs no change at all.

### 8.2 What has to be replaced

| Web | RN |
|---|---|
| `import.meta.env.VITE_API_BASE_URL` | `process.env.EXPO_PUBLIC_API_BASE_URL` or `react-native-config`; it appears in **five** files, so centralise it while porting |
| `hooks/useGeolocation.ts` (`navigator.geolocation`) | `expo-location`, same shape: returns a position and a status, falls back to Vienna centre `48.2082, 16.3738` |
| `hooks/useCopyToClipboard.ts` (`navigator.clipboard`) | `expo-clipboard`, the timer logic stays |
| `window.open(url)` | `Linking.openURL(url)` |
| `services/adminService.ts` | do not port, `/admin` is a web-only route guarded by a cookie |
| `features/prayers/PrayerTimesPage.tsx`, `PrayerCard`, `ShoroukRow` | do not port, nothing in `App.tsx` reaches them |
| `components/HijriDateBadge.tsx` | do not port, it is dead code, nothing imports it |

### 8.3 Backend

Base URL from the env var, all routes under `/api/v1`. `POST` sends
`X-User-Id: anonymous` unless a user id is passed.

| Endpoint | Purpose |
|---|---|
| `GET /events`, `/events/upcoming`, `/events/nearby?…` | event list |
| `GET /events/{id}` | detail |
| `POST /events` | submission |
| `GET /prayer-spots`, `/prayer-spots/nearby?latitude=&longitude=&radiusKm=` | spots |
| `GET /prayer-spots/{id}`, `POST /prayer-spots`, `POST /prayer-spots/{id}/upvote` | detail, submit, upvote |
| `GET /halal-spots`, `/halal-spots/featured`, `/halal-spots/nearby?…` | halal |
| `GET /prayer-times/{YYYY-MM-DD}` | IZW calendar, drives the widget and the countdown |

Enums, as mapped in `services/eventService.ts` and `useSubmitEvent.ts`:
- Category: `PRAYER, LECTURE, CLASS, WORKSHOP, COMMUNITY, YOUTH, SPORT, FUNDRAISER,
  NEW_MUSLIMS, OTHER` to Gebet, Vortrag, Kurs, Workshop, Community, Jugend, Sport,
  Spende, Neue Muslime, Sonstige. The payload field is `categories`, an array, and the
  backend rejects an empty one.
- Audience: `SISTERS_ONLY`, `BROTHERS_ONLY`. Absent means open to everyone and nothing is
  shown.
- Recurrence: `WEEKLY`, `BIWEEKLY`, `MONTHLY`.
- `startPrayer`: `FAJR, DHUHR, ASR, MAGHRIB, ISHA`. When set, the UI prints the prayer
  instead of a clock time.
- `registrationUrl` must match `^(https?://.*)?$`, which is why `toSafeHttpUrl` runs
  before every submit. A bare `www.example.at` comes back as a nameless 400.

An unknown enum value must degrade to `Sonstige` or `undefined`, never throw. The iOS
port threw, and one new backend value emptied the whole Events tab.

### 8.4 Dates, and the Intl smoke test

Instants arrive as ISO-8601 UTC and are **always** displayed in `Europe/Vienna`, locale
`de-AT`. Card format `Sa., 8. Nov., 18:00`, detail format `Samstag, 8. November`. Never
use the device time zone for display.

Four shipped files depend on `Intl` with an explicit `timeZone`:
`services/prayerTimesService.ts`, `features/prayers/usePrayerTimes.ts`,
`utils/eventTime.ts`, and the `formatDate` helpers in `EventCard.tsx` and
`EventDetailModal.tsx`. Hermes ships only partial Intl, and there are reports of
`Invalid timezone name` on Android. **Run this before building any screen:**

```ts
console.log(new Intl.DateTimeFormat('de-AT', {
  timeZone: 'Europe/Vienna', weekday: 'short', day: 'numeric', month: 'short',
  hour: '2-digit', minute: '2-digit',
}).format(new Date('2026-11-08T17:00:00Z')))
// expect: So., 8. Nov., 18:00   (CET, UTC+1 on that date)
// Correction, 2026-11-01: this line previously read "Sa.". 2026-11-08 is a Sunday.
// Verified on an iOS 26.5 simulator: Hermes gets the zone, the language and the date
// right, but renders "So. 8. Nov., 18:00" — it drops the comma after the weekday that
// full ICU emits. Assert on the hour, the day and the language, not on punctuation.
```

On a physical device of each platform, not just one simulator. If it throws, returns UTC,
or prints English, add `@formatjs/intl-datetimeformat` with its time zone data (and
`@formatjs/intl-pluralrules` for i18next) at the app entry point, before any other
import. Decide this on day one: retrofitting it after the screens are built means
re-testing every date on screen.

---

## 9. Project setup and hygiene

**Expo or bare?** Expo, unless there is a concrete reason not to. Every replacement in
8.2 has a first-party Expo module, the font loading in 4.2 is one hook, and the dev build
story is better. If the map choice lands on MapLibre or you need a native module Expo
does not wrap, a development build still covers it without ejecting.

Verified against the npm registry on 2026-11-01; these were the current versions that
day. Pin what you install and keep the Expo SDK's own compatible versions where they
differ.

| Package | Version seen | For |
|---|---|---|
| `expo` | 58.0.22 | app framework |
| `react-native` | 0.88.1 | (use the version the SDK pins) |
| `phosphor-react-native` | 3.0.6 | all 45 icons |
| `react-native-svg` | 15.16.0 | icon peer dep, spinner, counter ring, HijabIcon |
| `expo-linear-gradient` | 58.0.3 | the two 140deg gradients |
| `react-native-safe-area-context` | 5.11.0 | replaces `env(safe-area-inset-*)` |
| `expo-font` | 58.0.11 | Amiri |
| `expo-location` | 58.0.20 | replaces `navigator.geolocation` |
| `expo-clipboard` | 58.0.4 | replaces `navigator.clipboard` |
| `@react-native-community/datetimepicker` | 9.2.2 | the event form's date and time fields |
| `@react-native-picker/picker` | 2.11.4 | the `<select>` fields |
| `i18next` + `react-i18next` | as on web | the same `de.json` |
| `react-native-maps` 1.29.11 **or** `@maplibre/maplibre-react-native` 11.5.1 | | the spots map, see 7.2 |
| `@gorhom/bottom-sheet` | 5.2.14 | optional, only for a draggable sheet |
| `@formatjs/intl-datetimeformat` | 8.0.1 | only if the smoke test in 8.4 fails |

Not needed, despite being the obvious reflex: `nativewind`. It would let you keep the
Tailwind class strings, but it adds a build step and a second styling model on top of a
port that already has to re-examine every layout for the flex defaults in failure mode 1.
Translate the classes once into a `tokens.ts` plus `StyleSheet.create`, as described in
section 1, and the styling stays debuggable.

Permissions and config:
- Location: a German `NSLocationWhenInUseUsageDescription` explaining that it is used for
  distances, and `ACCESS_COARSE_LOCATION` plus `ACCESS_FINE_LOCATION` on Android. The app
  must work without it: without permission the web falls back to the centre of Vienna and
  says so in a banner. Match that, do not hide the distances.
- The API is HTTPS, so no ATS exception on iOS and no cleartext traffic on Android. Add
  neither.
- Light mode only, see section 6.
- A new RN project gets its own `.gitignore`. Note that the monorepo root `.gitignore`
  currently excludes `suhba ios/` entirely, so the iOS app is not versioned with the rest.
  Decide deliberately whether the RN app lives in this repo and is tracked, or gets its
  own, before the first commit.

---

## 10. Acceptance test

A screen is done when all of this holds, **on both platforms**. "It runs on the iOS
simulator" is step 1 of 7.

1. **Builds and runs clean**, iOS and Android, with no yellow box about missing fonts or
   a missing native module.
2. **Fonts resolve.** Arabic renders in Amiri, the transliteration in a serif italic.
   If the Arabic looks like the system Arabic face, the font did not load, and on Android
   that will happen silently.
3. **Side by side against the web at 390 x 664.** Open the same screen in the simulator
   and in the browser at that viewport, and compare card padding, type sizes, chip
   heights and the gap between rows. Do the Android pass separately: `includeFontPadding`
   and the shadow approximation both show up here.
4. **Long content.** Take the longest event in the data and confirm the detail sheet
   scrolls to the end with the route button fully above the home indicator. Repeat for a
   spot with every amenity and for an Azkar entry with a long translation.
5. **Every state.** Loading, empty, error and permission-denied are reachable and styled
   on every tab. Turn off the network and look at each one. Nothing may render as a blank
   screen.
6. **Navigation.** Android back closes the sheet, then leaves the form, then returns to
   Start, then exits. Switching tabs clears the open form and the open detail, exactly as
   `handleTabChange` does on the web.
7. **Devices.** A small phone (iPhone SE, 375 x 667), a large one, and one Android device
   with the system font size turned up, to confirm nothing clips into an unreadable state
   even though the layout itself does not scale.

### Screen checklist

| Screen | iOS | Android | Side-by-side | States | Long content |
|---|---|---|---|---|---|
| Home | ☐ | ☐ | ☐ | ☐ | ☐ |
| Spots list | ☐ | ☐ | ☐ | ☐ | ☐ |
| Spots map | ☐ | ☐ | ☐ | ☐ | ☐ |
| Spot detail sheet | ☐ | ☐ | ☐ | ☐ | ☐ |
| Halal placeholder | ☐ | ☐ | ☐ | ☐ | ☐ |
| Events list | ☐ | ☐ | ☐ | ☐ | ☐ |
| Event detail sheet | ☐ | ☐ | ☐ | ☐ | ☐ |
| Azkar and Duaa | ☐ | ☐ | ☐ | ☐ | ☐ |
| Counter | ☐ | ☐ | ☐ | ☐ | ☐ |
| Submit spot | ☐ | ☐ | ☐ | ☐ | ☐ |
| Submit business | ☐ | ☐ | ☐ | ☐ | ☐ |
| Submit event | ☐ | ☐ | ☐ | ☐ | ☐ |
| Legal pages | ☐ | ☐ | ☐ | ☐ | ☐ |

---

## 11. The ten bugs the iOS port shipped

The SwiftUI port was reviewed and fixed on 2026-11-01. Nine of the ten defects were
logic, not layout, and every one of them is reproducible in React Native. Read this list
before writing the data layer, not after.

**Four were blocking:**

1. **The location permission request cancelled itself.** The code asked for
   authorisation and then immediately requested a position, while the system dialog was
   still open. The OS answered "denied", and the app showed "Standort nicht verfügbar"
   before the user had tapped anything. In RN: `await`
   `Location.requestForegroundPermissionsAsync()` and check its `status` before calling
   `getCurrentPositionAsync`, and treat "not asked yet" as a third state, not as denied.
2. **Prayer times went stale overnight.** They were fetched once per app launch. RN apps
   stay in memory for days, so an app opened the next morning shows yesterday's times and
   a countdown to a prayer that has passed. The web has the same module-level cache in
   `usePrayerTimes.ts`, keyed by the Vienna date, but a browser tab gets reloaded and an
   app does not. Add an `AppState` listener: on `active`, recompute the Vienna date key
   and refetch when it changed.
3. **A failed prayer-times fetch was invisible and unrecoverable.** `PrayerTimesWidget`
   returns an empty fragment when `data` is null, so on a cold backend the card is simply
   absent and the countdown disappears from every tab, with no message and no retry until
   the app is killed. This one is **in the web code too**. Give the widget an error state
   with a retry button and note it as a deliberate improvement over the web, rather than
   copying the silence.
4. **A website without a scheme returned a bare 400.** The backend requires
   `^(https?://.*)?$`. `toSafeHttpUrl` in `utils/url.ts` already fixes this and ports
   unchanged; just make sure every submit form actually calls it.

**Six were smaller, and five of them are structural enough to reappear:**

5. **Cancelled requests poisoned the cache.** Switching tabs mid-load left the view model
   in its error state and it never retried, because the "already loaded for this
   position" marker had been set before the request finished. In RN: only record success
   after the response lands, and swallow abort errors instead of rendering them.
6. **The end time defaulted to "now"**, which is almost always before the start.
7. **The "next full hour" default landed two hours out**, because the date API searched
   forward from a time that had already passed. Compute it, do not search for it.
8. **"Heute" and "Diese Woche" filtered in device time**, not Vienna time. Every date
   comparison in a filter needs the same `Europe/Vienna` treatment as the display code.
9. **A flow layout counted one gap too many** and left the route button less width than
   it needed. The RN equivalent is failure mode 2.
10. A dead binding in the Halal view, which is iOS-specific and does not carry over.

**Two project-level findings**, both iOS-specific but worth the general lesson: a
duplicated key in the project file silently dropped the UI test target's configuration,
and a leftover `armv7` requirement would have been rejected by App Store Connect. The
RN equivalents live in `app.json` / `Info.plist` / `AndroidManifest.xml`. Build a release
artefact for both stores early, not the week you want to ship.

**Known divergences inherited from the web.** These are not bugs to fix quietly, because
fixing them changes behaviour in both apps:

- `getNextPrayer` in `prayerUtils.ts` compares Vienna clock strings against the **device**
  clock (`now.getHours()`). In Vienna they agree. Abroad, the countdown is wrong in the
  web app too.
- `useSubmitEvent.ts` converts the form's wall-clock input through the **device** time
  zone when building the UTC instant. Same assumption, same place to change it if it ever
  moves.
- The map pin colours in `SpotsMap.tsx` (`#485530`, `#5A6840`, `#B89A70`) are from the
  retired cream palette.
- `Tooltip` is hover-only, so its labels are already invisible on every touch device,
  including mobile Safari.
