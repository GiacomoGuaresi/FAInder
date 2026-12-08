# Linguaggio estetico FAI: regole per un'applicazione coerente

Analisi di fondoambiente.it (home e "Come puoi lasciare al FAI"), basata sugli stili calcolati dal browser a dicembre 2026. Valori in px con base 16px.

---

## 1. Principi

1. **Istituzionale ed editoriale.** Lo stile è quello di un museo o di una rivista d'arte, non di una startup. Le fotografie grandi fanno da protagoniste, la tipografia serif dà eleganza e l'interfaccia resta in secondo piano.
2. **Due colori di brand e nient'altro.** L'arancio corallo serve per le azioni, il verde bosco per le superfici istituzionali. Il resto è bianco, grigio o nero.
3. **Contrasto serif e sans.** I titoli emozionali sono in EB Garamond. Etichette, pulsanti e testo funzionale sono in Libre Franklin, spesso in maiuscolo e in grassetto pesante (800).
4. **Geometria quasi squadrata.** Raggi piccoli (4px) per pulsanti e card. Fanno eccezione le miniature fotografiche (10px) e i campi di ricerca a pillola.
5. **Profondità minima.** Quasi nessuna ombra: la gerarchia nasce da colore di sfondo, fotografia e overlay scuri.

---

## 2. Colori

### Brand
| Token | HEX | Uso |
|---|---|---|
| `--fai-orange` | `#E74F30` | CTA primaria, link, bordi dei pulsanti outline, testo in evidenza |
| `--fai-orange-logo` | `#E94E25` | Solo il logo e il marchio |
| `--fai-orange-soft` | `#E96145` | Variante chiara per hover e superfici secondarie |
| `--fai-green` | `#054238` | Sezioni istituzionali a tutta larghezza, pulsante di ricerca, testi e bordi accentati |

### Neutri
| Token | HEX | Uso |
|---|---|---|
| `--fai-black` | `#111111` | Footer, sezioni scure |
| `--fai-ink` | `#222222` | Testo principale, titoli su sfondo chiaro |
| `--fai-ink-2` | `#333333` / `#444444` | Testo secondario |
| `--fai-muted` | `#808080` | Didascalie, metadati, breadcrumb inattivo |
| `--fai-muted-dark` | `#CCCCCC` | Testo attenuato su sfondo scuro |
| `--fai-line` | `#C4C4C4` | Bordi dei campi e divisori |
| `--fai-line-soft` | `#ECECEC` | Divisori leggeri |
| `--fai-grey-200` | `#E6E6E6` | Fasce di sfondo |
| `--fai-grey-100` | `#F2F2F2` | Sottomenu, sezioni alternate, sfondo dei caroselli |
| `--fai-page` | `#FAFBFF` | Sfondo della pagina (un bianco leggermente freddo) |
| `--fai-white` | `#FFFFFF` | Header, card, testo su foto e su verde |

> **Nell'app** lo sfondo è `#F7F7F8` al posto del bianco e di `#FAFBFF`: pagine, header, bottom sheet e pulsanti flottanti. Il bianco resta solo a card e campi di testo, che così si staccano dallo sfondo.

### Regole d'uso
- Una sola CTA arancio piena per vista, di solito nell'header ("FAI LA TESSERA") o nell'hero.
- Le azioni secondarie usano pulsanti **outline** arancio su chiaro e outline bianchi su foto o su verde.
- Il verde si usa solo come **superficie** (sezioni intere, cerchi di icone), mai come colore di un pulsante rettangolare.
- Il testo su fotografia è sempre bianco, con un overlay scuro sotto (vedi §8).
- Arancio e verde non vanno mai affiancati come superfici della stessa dimensione.

---

## 3. Tipografia

Font da Google Fonts:
```html
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;600;700;800&family=Libre+Franklin:wght@400;500;800&display=swap" rel="stylesheet">
```

| Famiglia | Stack | Ruolo |
|---|---|---|
| Serif | `"EB Garamond", Georgia, serif` | Titoli, titoli di card, numeri e date decorative |
| Sans | `"Libre Franklin", sans-serif` | Testo, link, pulsanti, etichette, navigazione |

### Scala
| Livello | Font | Size / line-height | Peso | Note |
|---|---|---|---|---|
| Display (hero) | Garamond | 80 / 88px (1.1) | 600 | Bianco su foto, centrato |
| Sottotitolo hero | Garamond | 32 / 44.8px (1.4) | 400 | Bianco, centrato |
| H1 di pagina | Garamond | 36 / 50.4px | 400–600 | |
| Titolo di sezione | Garamond | 32 / 44.8px | 600 | Centrato (es. "Eventi da non perdere") |
| Data o numero decorativo | Garamond | 32 / 32px | 800 | Nelle card evento |
| Titolo di card | Garamond | 28 / 39.2px | 600 | |
| Titolo piccolo | Garamond | 20 / 24–28px | 700 | |
| Corpo | Franklin | 16 / 30px (~1.9) | 400 | Interlinea molto ariosa |
| Link e menu | Franklin | 16px | 400 | |
| Etichetta o categoria | Franklin | 14 / 19.6px | 800 | **MAIUSCOLO** |
| Pulsante | Franklin | 14px | 800 | **MAIUSCOLO**, letter-spacing 0.04em (0.56px) |
| Tab e sottomenu | Franklin | 14px | 500 | MAIUSCOLO |
| Didascalia | Franklin | 12 / 16.8px | 400 | |

### Regole
- Line-height: **1.4** per i titoli Garamond e **~1.9** per il corpo.
- I titoli **non** vanno mai in maiuscolo. Etichette, pulsanti e tab **sempre** in maiuscolo.
- Letter-spacing normale ovunque tranne nei pulsanti (0.04em).
- I titoli di sezione sono centrati, il testo lungo è allineato a sinistra.

---

## 4. Spaziatura e layout

- **Unità base: 8px.** Valori ricorrenti: 8, 16, 20, 28, 56px.
- **Contenitore:** `max-width: 1180px`, centrato. Colonne di testo: `max-width: 800px` (o 700px). Header e hero fino a 1440px.
- **Header:** altezza 96px, padding 20px, sfondo bianco, ombra `0 0 6px rgba(0,0,0,.1)`, sticky.
- **Card evento:** larghezza 300px, padding 56px 28px, gap di 16px tra le card.
- **Griglia di miniature:** tile 200×200 con gap di 16px, centrate.
- **Sezioni:** respiro verticale ampio, 64–96px tra un blocco e l'altro. Il titolo di sezione sta sopra, centrato, con 32–48px di stacco dal contenuto.
- **Caroselli orizzontali** con scroll nativo e barra visibile su una fascia `#F2F2F2`, seguiti da un pulsante outline centrato ("SCOPRI TUTTI GLI EVENTI").

### Breakpoint (mobile-first)
| Nome | min-width |
|---|---|
| sm | 576px |
| md | **768px** (principale) |
| lg | **1024px** (principale; sotto `max-width: 1023px` si usa la navigazione mobile) |
| xl | 1280px |

---

## 5. Raggi, bordi, ombre

| Elemento | border-radius |
|---|---|
| Pulsanti, card, tab | **4px** |
| Miniature fotografiche e box media | **10px** |
| Pannelli grandi o modali | 32px (raro) |
| Campo di ricerca | **64px** (pillola) |
| Pulsanti icona (ricerca, avatar) | 50% |
| Hero e foto a tutta larghezza | 0 |

- **Bordi:** 2px pieni per i pulsanti, 1px per le cornici decorative e i divisori.
- **Ombre:** solo due, da usare con parsimonia.
  - Header o elementi flottanti: `0 0 6px rgba(0,0,0,.1)`
  - Dropdown o pannelli: `0 4px 24px rgba(10,22,51,.1)`
- Le card **non** hanno ombra.

---

## 6. Componenti

### Pulsante
```
altezza 44px · padding 12.8px 17.6px (0.8em 1.1em) · radius 4px
border 2px solid · Libre Franklin 14px/800 · UPPERCASE · letter-spacing .04em
```
| Variante | Default | Hover |
|---|---|---|
| **Primario** (`--orange`) | bg `#E74F30`, testo bianco, bordo arancio | bg bianco, testo arancio, bordo arancio (si inverte) |
| **Outline arancio** | bg trasparente o bianco, testo e bordo arancio | bg arancio, testo bianco |
| **Outline bianco** (su foto o verde) | trasparente, testo e bordo bianchi | bg bianco, testo arancio |

Transizione: `all .3s ease`.

### Campo di ricerca
- Pillola bianca, altezza 42px, radius 64px, testo 16px, placeholder `#808080`.
- Icona "×" per cancellare e, a destra, un **pulsante circolare verde** `#054238` con lente bianca.
- Niente bordo visibile: lo stacco dallo sfondo è dato da un'ombra leggera.

### Header
Logo a sinistra, poi ricerca a pillola, CTA primaria arancio, icona account (cerchio con contorno) e menu hamburger, il tutto su sfondo bianco.

### Hero
- Foto a tutta larghezza e alta quanto la viewport, con `object-fit: cover`.
- Overlay scuro dal basso o uniforme (`rgba(0,0,0,.25–.45)`).
- Titolo Garamond 80px bianco e sottotitolo 32px, centrati.
- Una CTA primaria arancio sotto il sottotitolo (pagine interne).
- Credito fotografico in basso a sinistra, Franklin 12px bianco ("Ph. Nome Cognome © FAI").
- Indicatori dello slider: punti bianchi in basso a destra, quello attivo pieno.

### Breadcrumb
Franklin 12–14px su foto o fondo chiaro, separatori `›`, ultima voce non cliccabile.

### Tab o sottomenu di sezione
Fascia `#F2F2F2` sotto l'hero, voci in Franklin 14px/500 maiuscolo distribuite in orizzontale. La voce attiva è sottolineata o in arancio.

### Card evento o mostra (firma visiva del sito)
- Rettangolo 300×~570px, radius 4px, con foto di sfondo e overlay scuro (o tinta piena: blu notte, nero).
- **Cornice interna**: bordo 1px bianco semitrasparente, rientrato di 28px, che incornicia il contenuto come un passe-partout.
- Una linea sottile in alto, poi la categoria (Franklin 14px/800 maiuscolo bianco), il titolo (Garamond 28px/600 bianco, centrato) e la data (Garamond 32px/800).
- Tutto il testo è centrato.

### Miniatura luogo
Quadrato 200×200, radius 10px, foto `cover`, senza testo sopra (il nome compare all'hover o sotto).

### Sezione istituzionale
Fascia a tutta larghezza in verde `#054238`, titolo Garamond 32px bianco centrato, contenuto (video, testo, CTA outline bianco) centrato a `max-width: 800px`.

### Footer
Sfondo `#111111` o `#222222`, testo bianco e `#CCCCCC`, link Franklin 14–16px.

---

## 7. Iconografia
- Icone lineari, monocromatiche, con tratto di circa 2px, in stile Material.
- 24px nell'header. Pulsanti icona circolari da 40–44px.
- Colori: `#222222` su chiaro, bianco su scuro o verde.

## 8. Fotografia
- Paesaggi italiani, architettura storica, giardini e dettagli artistici, con luce naturale e colori autentici, non saturati.
- Sempre `object-fit: cover`. Le foto a tutta larghezza non hanno raggi.
- Sotto ogni testo sovrapposto c'è un overlay scuro, per avere un contrasto AA.
- Il credito del fotografo è visibile.

## 9. Movimento
- Transizioni standard: `all .3s` (hover di pulsanti e link) e `opacity .3s`.
- Entrate di contenuto: `opacity 1s` con delay di 1s (fade lento ed elegante).
- Pannelli e menu: `width .5s cubic-bezier(.9, 0, .3, .9)`.
- Niente bounce né animazioni vistose.

## 10. Accessibilità
- Target cliccabili di almeno 44px (è l'altezza dei pulsanti).
- Arancio su bianco: usare 14px/800 o testi grandi. Per il testo corrente su chiaro preferire `#222222`.
- Il sito include un widget di accessibilità flottante in basso a sinistra (blu `#3E72EA`, di terze parti, da non considerare un colore del brand).

---

## 11. Token CSS pronti all'uso

```css
:root {
  /* Brand */
  --fai-orange: #E74F30;
  --fai-orange-logo: #E94E25;
  --fai-orange-soft: #E96145;
  --fai-green: #054238;

  /* Neutri */
  --fai-black: #111111;
  --fai-ink: #222222;
  --fai-ink-2: #444444;
  --fai-muted: #808080;
  --fai-muted-dark: #CCCCCC;
  --fai-line: #C4C4C4;
  --fai-line-soft: #ECECEC;
  --fai-grey-200: #E6E6E6;
  --fai-grey-100: #F2F2F2;
  --fai-page: #FAFBFF;
  --fai-white: #FFFFFF;

  /* Tipografia */
  --font-serif: "EB Garamond", Georgia, serif;
  --font-sans: "Libre Franklin", sans-serif;
  --fs-display: 80px;  --lh-display: 1.1;
  --fs-h1: 36px;
  --fs-h2: 32px;       --lh-heading: 1.4;
  --fs-h3: 28px;
  --fs-h4: 20px;
  --fs-body: 16px;     --lh-body: 1.875;
  --fs-label: 14px;
  --fs-caption: 12px;

  /* Spazi */
  --space-1: 8px;  --space-2: 16px; --space-3: 20px;
  --space-4: 28px; --space-5: 32px; --space-6: 56px; --space-7: 96px;

  /* Layout */
  --container: 1180px;
  --container-text: 800px;
  --header-h: 96px;

  /* Forme */
  --radius-sm: 4px;
  --radius-media: 10px;
  --radius-lg: 32px;
  --radius-pill: 64px;

  /* Ombre */
  --shadow-header: 0 0 6px rgba(0,0,0,.1);
  --shadow-float: 0 4px 24px rgba(10,22,51,.1);

  /* Movimento */
  --t-fast: .3s;
  --ease-panel: cubic-bezier(.9, 0, .3, .9);
}

body {
  background: var(--fai-page);
  color: var(--fai-ink);
  font: 400 var(--fs-body)/var(--lh-body) var(--font-sans);
}
h1, h2, h3 { font-family: var(--font-serif); font-weight: 600; line-height: var(--lh-heading); }

.btn {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 44px; padding: .8em 1.1em;
  border: 2px solid var(--fai-orange); border-radius: var(--radius-sm);
  font: 800 14px/1 var(--font-sans); letter-spacing: .04em; text-transform: uppercase;
  transition: all var(--t-fast);
  cursor: pointer;
}
.btn--primary { background: var(--fai-orange); color: #fff; }
.btn--primary:hover { background: #fff; color: var(--fai-orange); }
.btn--outline { background: transparent; color: var(--fai-orange); }
.btn--outline:hover { background: var(--fai-orange); color: #fff; }
.btn--outline-light { background: transparent; color: #fff; border-color: #fff; }
.btn--outline-light:hover { background: #fff; color: var(--fai-orange); }

.label { font: 800 var(--fs-label)/1.4 var(--font-sans); text-transform: uppercase; }

.card-event {
  position: relative; width: 300px; padding: 56px 28px;
  border-radius: var(--radius-sm); color: #fff; text-align: center;
  background: center/cover no-repeat; overflow: hidden;
}
.card-event::before { content: ""; position: absolute; inset: 0; background: rgba(0,0,0,.45); }
.card-event__frame { position: relative; border: 1px solid rgba(255,255,255,.6); padding: 32px 16px; }

.search {
  display: flex; align-items: center; height: 42px; padding-left: 16px;
  background: #fff; border-radius: var(--radius-pill); box-shadow: var(--shadow-header);
}
.search__btn { width: 36px; height: 36px; border-radius: 50%; background: var(--fai-green); color: #fff; border: 0; }

.section--green { background: var(--fai-green); color: #fff; padding: var(--space-7) var(--space-2); }
```

---

## 12. Checklist rapida
- [ ] Titoli in EB Garamond, mai in maiuscolo
- [ ] Pulsanti ed etichette in Libre Franklin 800 maiuscolo
- [ ] Una sola CTA arancio piena per vista
- [ ] Verde solo come superficie
- [ ] Radius 4px per l'interfaccia, 10px per le foto, pillola per la ricerca
- [ ] Niente ombre sulle card
- [ ] Testo su foto bianco con overlay scuro
- [ ] Sfondo `#F7F7F8` (pagine, header, sheet); bianco solo per card e campi di testo
- [ ] Corpo 16px con interlinea di circa 1.9 e molto spazio bianco
