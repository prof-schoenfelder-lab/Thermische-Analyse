"""MkDocs-Hook: legt die Kursnavigation als assets/kursnav.json in die Site.

Das Dashboard des Backends lädt die Datei von der Kursseite und zeigt an jeder Seite, wie viele
Leute gerade dort sind. So passt die Ansicht ohne Serverupdate immer zur veröffentlichten Navigation.
Format: Seite {"t": Titel, "u": Adresse ab Kurswurzel, "f": [[Frage, Kürzel, Überschrift], …]} (f nur mit
Fragen, in Seitenreihenfolge, Kürzel „a“ aus „a) …“, sonst die Nummer), Abschnitt {"t": Titel, "k": [Einträge]}.
Läuft nach answers_hook.py, das die data-qid vergibt.
"""

import html as html_
import json
import os
import re

_nav = None
_fragen = {}
_TEILE = re.compile(r'<h[1-6][^>]*>(.*?)</h[1-6]>|data-qid="[^"]*:(\w+)"', re.S)


def on_page_content(html, page, config, files):
    titel, liste = "", []
    for m in _TEILE.finditer(html):
        if m.group(2):
            kuerzel = re.match(r"([a-z])\)\s*", titel)
            liste.append([m.group(2), kuerzel.group(1) if kuerzel else str(len(liste) + 1), titel])
        else:
            titel = html_.unescape(re.sub(r"<[^>]+>", "", m.group(1))).replace("¶", "").strip()
    _fragen[page.url] = liste
    return html


def on_nav(nav, config, files):
    global _nav
    _nav = nav
    return nav


def _eintrag(item):
    if item.is_section:
        return {"t": item.title, "k": [_eintrag(k) for k in item.children if k.is_section or k.is_page]}
    seite = {"t": "Übersicht" if item.is_index and item.parent else item.title, "u": item.url}
    if _fragen.get(item.url):
        seite["f"] = _fragen[item.url]
    return seite


def on_post_build(config):
    out = os.path.join(config["site_dir"], "assets", "kursnav.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump([_eintrag(i) for i in _nav.items if i.is_section or i.is_page], f, ensure_ascii=False)
