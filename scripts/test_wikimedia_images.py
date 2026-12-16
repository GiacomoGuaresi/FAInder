"""Test della ricerca foto su Wikimedia. Nessuna chiamata di rete."""
import json
from datetime import date

import pytest

import wikimedia_images as w

TODAY = date(2026, 12, 15)


def geo(*pages):
    return {"query": {"pages": {str(i): {"index": i, **page} for i, page in enumerate(pages, 1)}}}


def page(title, file_name="Foto.jpg"):
    return {"title": title, "pageimage": file_name,
            "thumbnail": {"source": f"https://upload.wikimedia.org/thumb/{file_name}/960px-{file_name}?utm_source=api"}}


COMMONS = {"query": {"pages": {"7": {"imageinfo": [{
    "descriptionurl": "https://commons.wikimedia.org/wiki/File:Foto.jpg",
    "extmetadata": {"Artist": {"value": '<a href="//x">Mario&nbsp;Rossi</a>'}, "LicenseShortName": {"value": "CC BY-SA 4.0"}},
}]}}}}


def fake_get(geo_answer, commons_answer=COMMONS):
    calls = []

    def get(url, params):
        calls.append(url)
        return geo_answer if url == w.API_WIKIPEDIA else commons_answer
    get.calls = calls
    return get


@pytest.mark.parametrize("place,article,expected", [
    ("TEATRO CARLO FELICE", "Teatro Carlo Felice", True),
    ("MUSEO DELLA CERAMICA", "Museo della ceramica di Savona", True),
    ("MUSEO DELLE ARTI CREATIVE", "Nina, museo delle arti creative tessili", True),
    ("Duomo", "Duomo (Milano)", True),
    ("CITTÀ ALTA", "Citta alta", True),
    ("CASTELLO DI SAN PIETRO", "Chiesa di San Pietro", False),
    ("TEATRO VERDI", "Via Giuseppe Verdi", False),
    ("ALTROCANTO B&B FARINDOLA", "Farindola", False),
    ("LIBRERIA UBIK", "Catanzaro Lido", False),
    ("", "Qualcosa", False),
])
def test_titles_match(place, article, expected):
    assert w.titles_match(place, article) is expected


def test_find_image_returns_matching_page_with_credit():
    get = fake_get(geo(page("Chiesa di San Rocco", "Altra.jpg"), page("Castel Baradello")))
    assert w.find_image("CASTEL BARADELLO", 45.8, 9.1, get=get) == {
        "url": "https://upload.wikimedia.org/thumb/Foto.jpg/960px-Foto.jpg",
        "credit": "Mario Rossi, CC BY-SA 4.0 · Wikimedia Commons",
        "source": "wikimedia",
        "page": "https://commons.wikimedia.org/wiki/File:Foto.jpg",
    }
    assert get.calls == [w.API_WIKIPEDIA, w.API_COMMONS]


def test_find_image_none_without_match_results_or_commons_file():
    assert w.find_image("LIBRERIA UBIK", 38.8, 16.6, get=fake_get(geo(page("Catanzaro Lido")))) is None
    assert w.find_image("LIBRERIA UBIK", 38.8, 16.6, get=fake_get({"batchcomplete": ""})) is None
    not_on_commons = {"query": {"pages": {"-1": {"missing": ""}}}}
    assert w.find_image("CASTEL BARADELLO", 45.8, 9.1, get=fake_get(geo(page("Castel Baradello")), not_on_commons)) is None
    no_photo = geo({"title": "Castel Baradello"})
    assert w.find_image("CASTEL BARADELLO", 45.8, 9.1, get=fake_get(no_photo)) is None


def test_build_credit_shortens_long_artist_and_handles_missing_fields():
    long_credit = w.build_credit({"Artist": {"value": "A" * 200}, "LicenseShortName": {"value": "CC0"}})
    assert long_credit.endswith("…, CC0 · Wikimedia Commons") and len(long_credit) < 90
    assert w.build_credit({}) == "Wikimedia Commons"
    assert w.build_credit({"LicenseShortName": {"value": "Public domain"}}) == "Public domain · Wikimedia Commons"


class FakeResponse:
    def __init__(self, status, data=None):
        self.status_code = status
        self._data = data

    def json(self):
        return self._data


def test_api_get_retries_after_429_then_gives_up(monkeypatch):
    waits = []
    monkeypatch.setattr(w, "sleep", waits.append)
    answers = iter([FakeResponse(429), FakeResponse(200, {"ok": 1})])
    monkeypatch.setattr(w.requests, "get", lambda url, params, headers, timeout: next(answers))
    assert w.api_get("u", {}) == {"ok": 1}
    assert waits == [w.PAUSE_S, w.RETRY_WAITS_S[0], w.PAUSE_S]

    monkeypatch.setattr(w.requests, "get", lambda url, params, headers, timeout: FakeResponse(429))
    with pytest.raises(w.WikimediaUnavailable):
        w.api_get("u", {})


def place(pid, title="Castel Baradello", **extra):
    return {"id": pid, "title": title, "lat": 45.0, "lng": 9.0, **extra}


IMAGE = {"url": "https://upload.wikimedia.org/x.jpg", "source": "wikimedia"}


def test_add_images_uses_cache_and_looks_up_only_what_is_needed(tmp_path):
    cache_path = tmp_path / "wikimedia-images.json"
    cache_path.write_text(json.dumps({
        "1": {"title": "Castel Baradello", "checked": "2026-01-01", "image": IMAGE},
        "2": {"title": "Libreria", "checked": "2026-12-01", "image": None},
        "3": {"title": "Vecchio nome", "checked": "2026-12-01", "image": IMAGE},
        "4": {"title": "Museo", "checked": "2026-10-01", "image": None},
        "99": {"title": "Luogo sparito", "checked": "2026-12-01", "image": IMAGE},
    }), encoding="utf-8")
    places = [place(1), place(2, "Libreria"), place(3, "Nuovo nome"), place(4, "Museo"), place(5, "Mai visto"),
              place(6, "Con foto FAI", image={"url": "https://fai/x.jpg", "source": "fai"})]
    asked = []

    def lookup(title, lat, lng):
        asked.append(title)
        return IMAGE if title == "Mai visto" else None

    assert w.add_images(places, cache_path, today=TODAY, lookup=lookup) == 2

    assert asked == ["Nuovo nome", "Museo", "Mai visto"]
    assert places[0]["image"] == IMAGE and places[4]["image"] == IMAGE
    assert all("image" not in p for p in places[1:4])
    assert places[5]["image"]["source"] == "fai"
    cache = json.loads(cache_path.read_text(encoding="utf-8"))
    assert set(cache) == {"1", "2", "3", "4", "5"}
    assert cache["3"] == {"title": "Nuovo nome", "checked": "2026-12-15", "image": None}
    assert cache["2"]["checked"] == "2026-12-01"


def test_add_images_stops_after_repeated_failures_and_keeps_cached_photos(tmp_path):
    cache_path = tmp_path / "wikimedia-images.json"
    cache_path.write_text(json.dumps({"9": {"title": "In memoria", "checked": "2026-12-01", "image": IMAGE}}), encoding="utf-8")
    places = [place(i, f"Luogo {i}") for i in range(1, 9)] + [place(9, "In memoria")]
    asked = []

    def lookup(title, lat, lng):
        asked.append(title)
        raise w.WikimediaUnavailable("HTTP 429")

    assert w.add_images(places, cache_path, today=TODAY, lookup=lookup) == 1
    assert len(asked) == w.MAX_CONSECUTIVE_FAILURES
    assert places[8]["image"] == IMAGE
    assert set(json.loads(cache_path.read_text(encoding="utf-8"))) == {"9"}


def test_find_image_skips_logos_and_vector_drawings():
    for file_name in ("Imago_Museum_-_logo.svg", "Logo_aaa_museum_2020.jpg", "LogotipoMuseo.jpg", "Stemma_comune.png", "Pianta.svg"):
        get = fake_get(geo(page("Castel Baradello", file_name)))
        assert w.find_image("CASTEL BARADELLO", 45.8, 9.1, get=get) is None
        assert get.calls == [w.API_WIKIPEDIA]
    assert w.looks_like_photo("Torre_Castel_Baradello.jpg")
    assert not w.looks_like_photo(None)
    assert not w.looks_like_photo("Italy_relief_location_map.jpg")
    assert not w.looks_like_photo("LogotipoMuseo.jpg")
