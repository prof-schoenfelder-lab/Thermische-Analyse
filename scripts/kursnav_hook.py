"""MkDocs-Hook: legt die Kursnavigation als assets/kursnav.json in die Site.

Das Dashboard des Backends lädt die Datei von der Kursseite und zeigt an jeder Seite, wie viele
Leute gerade dort sind. So passt die Ansicht ohne Serverupdate immer zur veröffentlichten Navigation.
Format: Seite {"t": Titel, "u": Adresse ab Kurswurzel}, Abschnitt {"t": Titel, "k": [Einträge]}.
"""

import json
import os

_nav = None


def on_nav(nav, config, files):
    global _nav
    _nav = nav
    return nav


def _eintrag(item):
    if item.is_section:
        return {"t": item.title, "k": [_eintrag(k) for k in item.children if k.is_section or k.is_page]}
    return {"t": "Übersicht" if item.is_index and item.parent else item.title, "u": item.url}


def on_post_build(config):
    out = os.path.join(config["site_dir"], "assets", "kursnav.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump([_eintrag(i) for i in _nav.items if i.is_section or i.is_page], f, ensure_ascii=False)
