"""Foto di riserva da Wikipedia/Wikimedia Commons per i luoghi che il FAI lascia senza immagine.

Si cerca una voce di Wikipedia vicino alle coordinate del luogo e la si accetta solo
se il titolo combacia con il nome del luogo: meglio nessuna foto che quella sbagliata.
I risultati (anche i "non trovato") restano in un file di memoria, così ogni notte si
cercano solo i luoghi nuovi.
"""
import html
import json
import logging
import re
import unicodedata
from datetime import date
from time import sleep

import requests

log = logging.getLogger("FAI")

API_WIKIPEDIA = "https://it.wikipedia.org/w/api.php"
API_COMMONS = "https://commons.wikimedia.org/w/api.php"
# Wikimedia chiede un User-Agent che dica quale strumento sta chiamando
USER_AGENT = "FAInder-data-script (+https://github.com/GiacomoGuaresi/FAInder)"

RADIUS_M = 400
THUMB_WIDTH = 960
PAUSE_S = 1.0
RETRY_WAITS_S = (5, 20, 60)
RETRY_MISSES_AFTER_DAYS = 30
MAX_CONSECUTIVE_FAILURES = 5
SAVE_EVERY = 50
MAX_ARTIST_LENGTH = 60

# Parole che non distinguono un luogo dall'altro
STOPWORDS = {
    "di", "del", "della", "dello", "dei", "degli", "delle", "de", "d",
    "a", "al", "alla", "allo", "ai", "agli", "alle", "da", "dal", "dalla", "in", "nel", "nella",
    "e", "ed", "il", "lo", "la", "i", "gli", "le", "l", "un", "una", "su", "sul", "sulla", "per", "con",
}


class WikimediaUnavailable(Exception):
    """Wikimedia non risponde o chiede di rallentare: si riprova un'altra notte."""


def title_tokens(title):
    """Parole significative di un nome: senza accenti, parentesi, articoli e preposizioni."""
    text = re.sub(r"\([^)]*\)", " ", title or "")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return {token for token in re.findall(r"[a-z0-9]+", text) if token not in STOPWORDS}


def titles_match(place_title, page_title):
    """Vero se uno dei due nomi contiene tutte le parole dell'altro.

    Un nome di una sola parola vale solo se i due nomi coincidono: altrimenti
    "B&B Farindola" prenderebbe la foto del paese di Farindola.
    """
    place, page = title_tokens(place_title), title_tokens(page_title)
    if not place or not page:
        return False
    if place == page:
        return True
    smaller, larger = (place, page) if len(place) <= len(page) else (page, place)
    return len(smaller) >= 2 and smaller <= larger


def looks_like_photo(file_name):
    """Loghi, stemmi, cartine e disegni vettoriali non sono fotografie del luogo."""
    name = (file_name or "").lower()
    return bool(name) and not name.endswith(".svg") and not re.search(r"logo|stemma|coat_of_arms|location_map", name)


def api_get(url, params):
    """GET con pausa di cortesia e nuovi tentativi quando Wikimedia chiede di rallentare."""
    for wait in (*RETRY_WAITS_S, None):
        sleep(PAUSE_S)
        try:
            response = requests.get(url, params=params, headers={"User-Agent": USER_AGENT}, timeout=30)
        except requests.RequestException as error:
            failure = str(error)
        else:
            if response.status_code == 200:
                return response.json()
            failure = f"HTTP {response.status_code}"
        if wait is None:
            raise WikimediaUnavailable(failure)
        log.warning(f"⏳ Wikimedia: {failure}, riprovo tra {wait}s")
        sleep(wait)


def strip_markup(text):
    """Testo semplice da un frammento HTML dei metadati di Commons."""
    text = html.unescape(re.sub(r"<[^>]+>", "", text or ""))
    return re.sub(r"\s+", " ", text).strip()


def build_credit(metadata):
    """Autore e licenza come vanno citati: "Mario Rossi, CC BY-SA 4.0 · Wikimedia Commons"."""
    artist = strip_markup((metadata.get("Artist") or {}).get("value"))
    if len(artist) > MAX_ARTIST_LENGTH:
        artist = artist[: MAX_ARTIST_LENGTH - 1].rstrip() + "…"
    licence = strip_markup((metadata.get("LicenseShortName") or {}).get("value"))
    parts = ", ".join(part for part in (artist, licence) if part)
    return f"{parts} · Wikimedia Commons" if parts else "Wikimedia Commons"


def find_image(title, lat, lng, get=api_get):
    """Foto della voce di Wikipedia che corrisponde al luogo, oppure None."""
    data = get(API_WIKIPEDIA, {
        "action": "query",
        "format": "json",
        "generator": "geosearch",
        "ggscoord": f"{lat}|{lng}",
        "ggsradius": RADIUS_M,
        "ggslimit": 10,
        "prop": "pageimages",
        "piprop": "thumbnail|name",
        "pithumbsize": THUMB_WIDTH,
        "pilicense": "free",
        "pilimit": 10,
    })
    pages = sorted(((data.get("query") or {}).get("pages") or {}).values(), key=lambda page: page.get("index", 0))
    for page in pages:
        thumbnail = (page.get("thumbnail") or {}).get("source")
        file_name = page.get("pageimage")
        if not thumbnail or not looks_like_photo(file_name) or not titles_match(title, page.get("title", "")):
            continue
        info = get(API_COMMONS, {
            "action": "query",
            "format": "json",
            "titles": f"File:{file_name}",
            "prop": "imageinfo",
            "iiprop": "url|extmetadata",
        })
        for file_page in ((info.get("query") or {}).get("pages") or {}).values():
            image_info = (file_page.get("imageinfo") or [None])[0]
            if not image_info or not image_info.get("descriptionurl"):
                continue
            return {
                # Senza i parametri di tracciamento che l'API aggiunge in coda
                "url": thumbnail.split("?", 1)[0],
                "credit": build_credit(image_info.get("extmetadata") or {}),
                "source": "wikimedia",
                "page": image_info["descriptionurl"],
            }
        # File non su Commons: senza autore e licenza non si può citare, quindi niente foto
    return None


def load_cache(path):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def save_cache(path, cache):
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(cache, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")


def needs_lookup(entry, title, today):
    """Si cerca un luogo mai visto, rinominato, o "non trovato" da più di un mese."""
    if not entry or entry.get("title") != title:
        return True
    if entry.get("image"):
        return False
    try:
        checked = date.fromisoformat(entry.get("checked", ""))
    except ValueError:
        return True
    return (today - checked).days > RETRY_MISSES_AFTER_DAYS


def add_images(places, cache_path, today=None, lookup=find_image):
    """Aggiunge `image` ai luoghi che non ce l'hanno, usando la memoria e cercando il resto.

    Non solleva mai: se Wikimedia non risponde si smette per questa volta e i luoghi
    non ancora cercati restano senza foto fino alla prossima esecuzione.
    """
    today = today or date.today()
    cache = load_cache(cache_path)
    failures = 0
    looked_up = 0
    found = 0
    stopped = False

    for place in places:
        if place.get("image"):
            continue
        key = str(place["id"])
        entry = cache.get(key)
        if not stopped and needs_lookup(entry, place["title"], today):
            try:
                image = lookup(place["title"], place["lat"], place["lng"])
            except WikimediaUnavailable as error:
                failures += 1
                log.warning(f"⚠️  Wikimedia non disponibile per {place['title']}: {error}")
                if failures >= MAX_CONSECUTIVE_FAILURES:
                    stopped = True
                    log.warning("⛔ Troppi errori di fila: ricerca foto rimandata alla prossima esecuzione")
            else:
                failures = 0
                looked_up += 1
                entry = {"title": place["title"], "checked": today.isoformat(), "image": image}
                cache[key] = entry
                if image:
                    log.info(f"🖼️  Foto Wikimedia per {place['title']}")
                if looked_up % SAVE_EVERY == 0:
                    save_cache(cache_path, cache)
        if entry and entry.get("image") and entry.get("title") == place["title"]:
            place["image"] = entry["image"]
            found += 1

    # Via dalla memoria i luoghi che non esistono più
    current = {str(place["id"]) for place in places}
    for key in [key for key in cache if key not in current]:
        del cache[key]
    save_cache(cache_path, cache)
    log.info(f"🖼️  Wikimedia: {looked_up} luoghi cercati, {found} con foto")
    return found
