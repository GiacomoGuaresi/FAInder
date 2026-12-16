<div align="center">
  <img src="assets/images/LOGO.png" alt="FAInder logo" width="160"/>
  <h1>FAInder</h1>
  <p>The places of FAI (Fondo Ambiente Italiano) on a map, with a personal log of the ones you have visited.</p>
  <p><a href="README.it.md">Italiano</a></p>
</div>

FAInder is an Android/iOS app for FAI members and anyone curious about Italian heritage. It shows about 2,000 places on a map (FAI properties and the venues that offer benefits to FAI members), lets you filter them by category, and keeps track of where you have been. It is an independent project, **not affiliated with FAI**.

<p align="center">
  <img src="docs/screenshots/map.jpg" alt="Map with the places around Bergamo" width="160"/>
  <img src="docs/screenshots/detail.jpg" alt="Place sheet of a visited place, with the saving noted" width="160"/>
  <img src="docs/screenshots/visited.jpg" alt="List of visited places" width="160"/>
  <img src="docs/screenshots/card.jpg" alt="Membership card page: savings against the cost of the card" width="160"/>
  <img src="docs/screenshots/stats.jpg" alt="Statistics screen with the savings section" width="160"/>
</p>

## What it does

- **Map** of all places around you (native, clustered), with search by place name or address and filters by category.
- **Place sheet** (bottom sheet) with a photo of the place when one is available (from the FAI website, otherwise from Wikimedia Commons), the description, the visit date you can edit, a link to the official FAI page and directions in your maps app.
- **Check-in**: mark a place as visited, favourite or not interesting; each state has its own marker colour and its own list.
- **Membership card**: a shortcut in the side menu opens your FAI card in Google Wallet.
- **Savings**: note how much the card saved you on each visit and see whether the membership has paid for itself before it expires.
- **Statistics**: visits per year, favourite categories and seasons, savings, most recent visits.

Everything you mark stays on your phone. There is no account and no server.

## Status

Version 2.0: a full UI/UX revamp on Expo SDK 58 following the FAI design language ([docs/DESIGN.md](docs/DESIGN.md)), with a native MapLibre map. Developed and tested on Android. The same code can be built for iOS, but no iOS build is distributed.

## Try it

Download the APK from the [releases page](https://github.com/GiacomoGuaresi/FAInder/releases) and install it on an Android phone (you need to allow installation from unknown sources).

To run it from source:

```bash
git clone https://github.com/GiacomoGuaresi/FAInder.git
cd FAInder
npm install
npm start
```

More in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## How it is built

- **App**: React Native with Expo (SDK 58) and Expo Router, in TypeScript.
- **Map**: native MapLibre (`@maplibre/maplibre-react-native`) with OpenFreeMap vector tiles (OpenMapTiles + OpenStreetMap data); places are a clustered GeoJSON source drawn with the FAI mark in their status colour (visited, favourite…); a check-in only updates the source data and never moves the map. The camera is limited to Italy (islands included, minimum zoom 5). Address search uses Nominatim, restricted to Italy. No API keys.
- **Storage**: AsyncStorage for visits, favourites and filters.
- **Data**: a Python script reads two public FAI endpoints, looks up a freely licensed photo on Wikipedia for the places FAI has none for, and writes `data/beni-fai.json`; a GitHub Action runs it every night and commits the file when it changes. The app downloads the file from this repository and falls back to the bundled copy when offline.
- **Tests**: the logic for filters, visits and statistics lives in `lib/` and is covered by Jest; the data script is covered by pytest. CI runs lint, type check and tests on every pull request.

Details on the data in [docs/DATA.md](docs/DATA.md). The visual language (colours, type, components) is described in [docs/DESIGN.md](docs/DESIGN.md).

## About the data

FAInder uses only information that the FAI website already serves publicly, without login. For each place the JSON file holds name, coordinates, categories, a short description and the link to the official page, where the app always sends you for the full content.

"FAI" and all texts about the places belong to Fondo Ambiente Italiano and their respective owners. Accuracy and freshness are not guaranteed. If FAI or another rights holder wants something changed or removed, please [open an issue](https://github.com/GiacomoGuaresi/FAInder/issues) and I will act on it promptly.

## How it was made

I wrote the app by hand in February 2026 (66 commits; the other commits in the history are the nightly data updates made by GitHub Actions). In November 2026 I used Claude to tidy up the documentation, move the logic into `lib/`, and add tests and CI: those commits are co-authored and marked as such.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Code under the [MIT License](LICENSE). The data about the places remains subject to the terms of the FAI website.
