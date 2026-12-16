<div align="center">
  <img src="assets/images/LOGO.png" alt="Logo di FAInder" width="160"/>
  <h1>FAInder</h1>
  <p>I luoghi del FAI (Fondo Ambiente Italiano) su mappa, con il registro di quelli che hai visitato.</p>
  <p><a href="README.md">English</a></p>
</div>

FAInder è un'app Android/iOS per gli iscritti al FAI e per chi è curioso del patrimonio italiano. Mostra su mappa circa 2.000 luoghi (i beni del FAI e le strutture che offrono vantaggi agli iscritti), permette di filtrarli per categoria e tiene traccia di dove sei stato. È un progetto indipendente, **non affiliato al FAI**.

<p align="center">
  <img src="docs/screenshots/map.jpg" alt="Mappa con i luoghi intorno a Bergamo" width="160"/>
  <img src="docs/screenshots/detail.jpg" alt="Scheda di un luogo visitato, con il risparmio annotato" width="160"/>
  <img src="docs/screenshots/visited.jpg" alt="Elenco dei luoghi visitati" width="160"/>
  <img src="docs/screenshots/card.jpg" alt="Pagina della tessera: risparmio rispetto al costo" width="160"/>
  <img src="docs/screenshots/stats.jpg" alt="Schermata delle statistiche con la sezione del risparmio" width="160"/>
</p>

## Cosa fa

- **Mappa** dei luoghi intorno a te (nativa, con cluster), con ricerca per nome del luogo o indirizzo e filtri per categoria.
- **Scheda del luogo** (bottom sheet) con una foto del luogo quando c'è (dal sito FAI, altrimenti da Wikimedia Commons), la descrizione, la data della visita modificabile, il link alla pagina ufficiale FAI e le indicazioni nella tua app di mappe.
- **Check-in**: segna un luogo come visitato, preferito o non interessante; ogni stato ha il suo colore sulla mappa e il suo elenco.
- **Tessera**: dal menu laterale apri al volo la tua tessera FAI in Google Wallet.
- **Risparmio**: annota quanto ti ha fatto risparmiare la tessera a ogni visita e scopri se l'iscrizione si è ripagata prima della scadenza.
- **Statistiche**: visite per anno, categorie e stagioni preferite, risparmio, visite più recenti.

Tutto quello che segni resta sul telefono. Non c'è account e non c'è server.

## Stato

Versione 2.0: revamp completo di UI/UX su Expo SDK 58 seguendo il linguaggio di design FAI ([docs/DESIGN.md](docs/DESIGN.md)), con mappa nativa MapLibre. Sviluppata e provata su Android. Lo stesso codice si può compilare per iOS, ma non è distribuita una build iOS.

## Provala

Scarica l'APK dalla [pagina delle release](https://github.com/GiacomoGuaresi/FAInder/releases) e installalo su un telefono Android (va consentita l'installazione da origini sconosciute).

Per avviarla dai sorgenti:

```bash
git clone https://github.com/GiacomoGuaresi/FAInder.git
cd FAInder
npm install
npm start
```

Il resto è in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) (in inglese).

## Com'è fatta

- **App**: React Native con Expo (SDK 58) ed Expo Router, in TypeScript.
- **Mappa**: MapLibre nativo (`@maplibre/maplibre-react-native`) con le tile vettoriali di OpenFreeMap (OpenMapTiles + dati OpenStreetMap); i luoghi sono una source GeoJSON con cluster, disegnati con il marchio FAI nel colore del loro stato (visitato, preferito…); un check-in aggiorna solo i dati della source e non sposta la mappa. La camera resta sull'Italia (isole comprese, zoom minimo 5). La ricerca degli indirizzi usa Nominatim, limitata all'Italia. Nessuna chiave API.
- **Archiviazione**: AsyncStorage per visite, preferiti e filtri.
- **Dati**: uno script Python legge due endpoint pubblici del FAI, cerca su Wikipedia una foto con licenza libera per i luoghi che il FAI lascia senza, e scrive `data/beni-fai.json`; una GitHub Action lo esegue ogni notte e salva il file quando cambia. L'app scarica il file da questo repository e, senza rete, usa la copia inclusa.
- **Test**: la logica di filtri, visite e statistiche sta in `lib/` ed è coperta da Jest; lo script dei dati da pytest. La CI esegue lint, controllo dei tipi e test a ogni pull request.

I dettagli sui dati sono in [docs/DATA.md](docs/DATA.md) (in inglese). Il linguaggio visivo (colori, tipografia, componenti) è descritto in [docs/DESIGN.md](docs/DESIGN.md).

## Sui dati

FAInder usa solo informazioni che il sito del FAI già espone pubblicamente, senza login. Per ogni luogo il file JSON contiene nome, coordinate, categorie, una breve descrizione e il link alla pagina ufficiale, a cui l'app rimanda sempre per il contenuto completo.

Il nome "FAI" e i testi sui luoghi appartengono al Fondo Ambiente Italiano e ai rispettivi titolari. Accuratezza e aggiornamento non sono garantiti. Se il FAI o un altro titolare dei diritti vuole che qualcosa sia modificato o rimosso, può [aprire una issue](https://github.com/GiacomoGuaresi/FAInder/issues): intervengo subito.

## Come è stata fatta

Ho scritto l'app a mano a febbraio 2026 (66 commit; gli altri commit nella cronologia sono gli aggiornamenti notturni dei dati fatti da GitHub Actions). A novembre 2026 ho usato Claude per sistemare la documentazione, spostare la logica in `lib/` e aggiungere test e CI: quei commit sono co-firmati e riconoscibili.

## Contribuire

Vedi [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenza

Codice sotto [licenza MIT](LICENSE). I dati sui luoghi restano soggetti alle condizioni del sito FAI.
