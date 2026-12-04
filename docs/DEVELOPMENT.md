# Development

## Requirements

- Node.js 22 or newer and npm
- For running on a device: Android Studio (Android) or Xcode (iOS)
- Python 3.11 or newer, only for the data script

No API keys and no `.env` values are needed: `.env.example` is empty on purpose.

## Run the app

```bash
npm install
npm start          # Expo dev server
npm run android    # build and run on an Android device or emulator
npm run ios        # build and run on an iOS simulator
```

The map is native MapLibre (`@maplibre/maplibre-react-native`, New Architecture only, configured through its config plugin in `app.config.js`), so the app does not run in Expo Go: use a development build (`npm run android` / `npm run ios`) after `npx expo prebuild --clean`. The map style URL lives in `lib/constants.ts` (`MAP_STYLE_URL`, OpenFreeMap). The web target (`npm run web`) is not maintained.

## Checks

Colours, fonts, spacing and radii come only from `constants/theme.ts` (see `docs/DESIGN.md`); `__tests__/theme-gate.test.ts` fails if a hex colour literal appears in `app/`, `components/` or `contexts/`.

```bash
npm run lint         # ESLint (Expo config)
npm run typecheck    # tsc --noEmit
npm test             # Jest, tests in __tests__/
python -m pytest scripts   # tests for the data script (needs: pip install requests pytest)
```

CI (`.github/workflows/ci.yml`) runs all of them on pull requests and on pushes to `main`, except for pushes that only change `data/`.

## Project layout

```
app/                 screens (Expo Router)
  _layout.tsx          fonts, providers, root stack with themed headers
  (tabs)/_layout.tsx   the two tabs (map, card), header and side menu
  (tabs)/index.tsx     map, search, filters, place sheet, check-in
  (tabs)/tessera.tsx   membership card
  luoghi/[kind].tsx    lists (visitati, preferiti, non-interessati, altri), pushed from the menu
  statistiche.tsx, about.tsx
lib/                 logic without React: places state and lists, data loading, GeoJSON for the map, filters, visits, statistics, text helpers
__tests__/           Jest tests for lib/
components/ui/       design primitives (Button, Chip, Card, SearchPill, ...) following docs/DESIGN.md
components/map/      MapLibre map (PlacesMap), floating controls, category filter sheet and search results
components/card/     membership card: pinch-zoom image, manual 86:54 cropper, upload sheet
contexts/            shared state: places + user log, category filters, the single place bottom sheet
components/, constants/   other UI building blocks and the theme tokens
data/beni-fai.json   places shown by the app, regenerated every night
scripts/             data script, its tests, local build script
```

## Data stored on the phone

All in AsyncStorage:

| Key | Content |
| --- | --- |
| `fai_visited_places` | `[{ "id": 123, "visitDate": "2026-02-14T10:00:00.000Z" }]`. Older versions stored a plain array of ids; `lib/visited.ts` reads both. |
| `fai_favorites_places` | array of place ids |
| `fai_not_interested_places` | array of place ids |
| `fai_category_filters`, `fai_hidden_categories` | arrays of category ids |
| `fai_card_pdf` | `{ "fileName": "tessera-<timestamp>.jpg", "mimeType": "image/jpeg", "kind": "image" }`: the file lives in the app's document directory (`Paths.document`). Older versions stored `{ uri, mimeType }` pointing into the cache; `lib/cardStorage.ts` migrates it on first load if the file still exists. |

## Building the APK

Releases are built locally:

```bash
./scripts/build-local.sh
```

It runs `expo prebuild --clean` and then `eas build --platform android --profile production --local`, which needs the Android SDK, a JDK and an Expo account (`eas login`). The APK is written to the project root; `*.apk` is git-ignored. Attach it to a GitHub release.

`.github/workflows/build-apk.yml` is an attempt to do the same through EAS in CI. It has never completed successfully and does not publish a release: treat it as work in progress.
