"""Test dello script di raccolta dati. Nessuna chiamata di rete: `requests.get` è sostituito."""
import json

import fetch_beni_fai as f


class FakeResponse:
    def __init__(self, data):
        self._data = data

    def raise_for_status(self):
        pass

    def json(self):
        return {"data": self._data}


def luogo(lid, nome="Luogo", lat=45.0, lng=9.0):
    return {"id": lid, "nome": nome, "slug": f"luogo-{lid}", "coord_geo_lat": lat, "coord_geo_long": lng}


def fake_get(pages_by_url):
    """Restituisce le pagine preparate per ogni URL, poi una pagina vuota."""
    def get(url, params, timeout):
        pages = pages_by_url.get(url, [])
        page = params["page"]
        return FakeResponse(pages[page - 1] if page <= len(pages) else [])
    return get


def test_clean_html_removes_tags_and_collapses_whitespace():
    assert f.clean_html("<p>Una  <b>villa</b>\r\n sul lago</p>") == "Una villa sul lago"


def test_clean_html_returns_none_for_empty_content():
    assert f.clean_html(None) is None
    assert f.clean_html("") is None
    assert f.clean_html("<p> </p>") is None


def test_fetch_fai_data_paginates_dedupes_and_skips_missing_coordinates(monkeypatch):
    pages = [
        [
            {"luogo": luogo(1, "Trattoria"), "descrizione_html": "<p>Cucina tipica</p>",
             "categorie": [{"id": 9, "categoria": "Soggiornare e mangiare"}]},
            {"luogo": luogo(1, "Trattoria"), "descrizione_html": "<p>Seconda offerta</p>", "categorie": []},
            {"luogo": luogo(2, lat=None)},
            {"luogo": None},
        ],
        [{"luogo": luogo(3, "Libreria"), "descrizione_html": "", "payoff": "Sconto ai soci", "categorie": []}],
    ]
    monkeypatch.setattr(f.requests, "get", fake_get({f.BASE_URL_FAI: pages}))
    monkeypatch.setattr(f, "sleep", lambda _: None)

    luoghi, totale = f.fetch_fai_data()

    assert totale == 5
    assert list(luoghi) == [1, 3]
    assert luoghi[1] == {
        "id": 1,
        "title": "Trattoria",
        "lat": 45.0,
        "lng": 9.0,
        "url": "https://fondoambiente.it/luoghi/luogo-1",
        "description": "Cucina tipica",
        "categories": [{"id": 9, "name": "Soggiornare e mangiare"}],
    }
    assert luoghi[3]["description"] == "Sconto ai soci"


def test_main_merges_sources_and_prefers_fai_data(monkeypatch, tmp_path):
    pages = {
        f.BASE_URL_BENI: [[{"luogo": luogo(1, "Villa"), "payoff": "Bene"}, {"luogo": luogo(2, "Castello")}]],
        f.BASE_URL_FAI: [[{"luogo": luogo(1, "Villa"), "payoff": "Offerta", "categorie": [{"id": 8, "categoria": "Arte"}]}]],
    }
    out = tmp_path / "data" / "beni-fai.json"
    monkeypatch.setattr(f.requests, "get", fake_get(pages))
    monkeypatch.setattr(f, "sleep", lambda _: None)
    monkeypatch.setattr(f, "OUT_FILE", out)
    monkeypatch.setattr(f.wikimedia_images, "add_images", lambda places, cache_path: 0)

    f.main()

    by_id = {item["id"]: item for item in json.loads(out.read_text(encoding="utf-8"))}
    assert set(by_id) == {1, 2}
    assert by_id[1]["categories"] == [{"id": 8, "name": "Arte"}]
    assert by_id[2]["categories"] == [{"id": None, "name": "Bene FAI"}]


def media(**fields):
    return {"id_tp_media": "F", "fl_online": 1, "mimetype": "image/jpeg",
            "url": "https://fai-platform.imgix.net/media/foto.jpg", "author": "Anna Bianchi", "credit": "© FAI ", **fields}


def test_pick_fai_image_takes_first_published_photo_with_credit():
    place = {"media": [media(fl_online=0, url="https://x/offline.jpg"), media(id_tp_media="V", url="https://x/video.mp4"),
                       media(), media(url="https://x/seconda.jpg")]}
    assert f.pick_fai_image(place) == {
        "url": "https://fai-platform.imgix.net/media/foto.jpg", "source": "fai", "credit": "Ph. Anna Bianchi © FAI"}


def test_pick_fai_image_credit_variants_and_missing_media():
    assert f.pick_fai_image({"media": [media(credit="Anna Bianchi")]})["credit"] == "Ph. Anna Bianchi"
    assert f.pick_fai_image({"media": [media(author=None)]})["credit"] == "© FAI"
    assert f.pick_fai_image({"media": [media(author="FAI")]})["credit"] == "© FAI"
    assert "credit" not in f.pick_fai_image({"media": [media(author=None, credit=None)]})
    assert f.pick_fai_image({"media": [media(url="http://insicuro/foto.jpg"), media(mimetype="application/pdf")]}) is None
    assert f.pick_fai_image({"media": []}) is None
    assert f.pick_fai_image({}) is None


def test_main_keeps_fai_photo_and_writes_data_when_wikimedia_fails(monkeypatch, tmp_path):
    with_photo = {**luogo(1, "Villa"), "media": [media()]}
    pages = {f.BASE_URL_BENI: [[{"luogo": with_photo, "payoff": "Bene"}, {"luogo": luogo(2, "Castello")}]]}
    out = tmp_path / "data" / "beni-fai.json"

    def broken(places, cache_path):
        raise RuntimeError("Wikimedia giù")

    monkeypatch.setattr(f.requests, "get", fake_get(pages))
    monkeypatch.setattr(f, "sleep", lambda _: None)
    monkeypatch.setattr(f, "OUT_FILE", out)
    monkeypatch.setattr(f.wikimedia_images, "add_images", broken)

    f.main()

    by_id = {item["id"]: item for item in json.loads(out.read_text(encoding="utf-8"))}
    assert by_id[1]["image"]["source"] == "fai"
    assert "image" not in by_id[2]
