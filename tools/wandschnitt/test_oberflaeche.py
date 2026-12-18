# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Tests für die Oberfläche von Browser-FEM (früher Wandschnitt 2D, docs/assets/js/wandschnitt.js), ohne mkdocs.

Aufruf:  uv run tools/wandschnitt/test_oberflaeche.py [chrome|firefox|webkit]
Ohne Angabe das installierte Chrome. Firefox und WebKit (Kern von Safari) einmalig laden mit
         uv run --with playwright python -m playwright install firefox webkit
"""
import asyncio
import hashlib
import json
import re
import sys
from pathlib import Path
from types import SimpleNamespace

from playwright.async_api import async_playwright

BROWSER = sys.argv[1] if len(sys.argv) > 1 else 'chrome'
assert BROWSER in ('chrome', 'firefox', 'webkit'), BROWSER

WURZEL = Path(__file__).resolve().parents[2] / 'docs'
# Wird unten aus Dateien beantwortet, kein Server nötig. localhost, damit die Seite als sicher gilt (Zwischenablage, crypto.subtle);
# nicht Port 1, den sperrt WebKit, bevor der Test die Anfrage abfangen kann
URSPRUNG = 'http://localhost:8999/'
ADRESSE = URSPRUNG + 'werkzeuge/wandschnitt/'
# Firefox und WebKit melden den Zeiger nur auf ganze Bildpunkte, Chrome auch Bruchteile: frei gezogene Stellen dort auf 1 mm genau
ZEIGER_MM = 0 if BROWSER == 'chrome' else 1
SEITE = '''<!doctype html><html lang="de"><meta charset="utf-8"><link rel="stylesheet" href="/assets/styles/wandschnitt.css">
<style>html { font-size: 21.6px } body { margin: 100px 17px 0; font: 20px Arial }</style><div id="wandschnitt" class="ws"%s></div>
<script src="/assets/js/wandschnitt-loeser.js"></script><script src="/assets/js/wandschnitt-daten.js"></script><script src="/assets/js/wandschnitt.js"></script></html>'''
# Fragenkatalog wie in assets/qcatalog.json, mit dem Baustein der Kursseite aus den Übungen gelesen
sys.path.insert(0, str(WURZEL.parent / 'scripts'))
import answers_hook  # noqa: E402
for datei in sorted(WURZEL.glob('P*/03_Selbsttests/Uebung-*.md')):
    answers_hook.on_page_content(datei.read_text(), SimpleNamespace(url=str(datei.relative_to(WURZEL).with_suffix('')) + '/'),
                                 {'site_url': URSPRUNG + 'Thermische-Analyse', 'config_file_path': str(WURZEL.parent / 'mkdocs.yml')}, None)
KATALOG = {q: {'attempts': e['attempts'], 'points': e['points']} for q, e in answers_hook._answers.items()}
fehlgeschlagen = 0


def pruefe(name, ok, info=''):
    global fehlgeschlagen
    print(f"{'ok    ' if ok else 'FEHLER'} {name}{': ' + str(info) if info != '' else ''}")
    fehlgeschlagen += not ok


async def lauf():
    async with async_playwright() as p:
        if BROWSER == 'chrome':
            browser = await p.chromium.launch(channel='chrome', headless=True)
        else:
            browser = await getattr(p, BROWSER).launch(headless=True)
        # Die Zwischenablage lesen darf ein Test nur in Chrome; in Firefox und WebKit fängt link_kopieren den Text ab
        rechte = ['clipboard-read', 'clipboard-write'] if BROWSER == 'chrome' else []
        kontext = await browser.new_context(viewport={'width': 1440, 'height': 810}, permissions=rechte)
        s = await kontext.new_page()
        seitenfehler, sperre, katalog = [], {'attribut': ''}, {'status': 200}
        s.on('pageerror', lambda e: seitenfehler.append(str(e)))

        async def antworten(route):
            pfad = re.sub('^' + re.escape(URSPRUNG) + r'|[?#].*$', '', route.request.url)
            if pfad == 'assets/qcatalog.json':
                return await route.fulfill(status=katalog['status'], json=KATALOG)
            if pfad.startswith('assets/') or pfad.endswith('.png'):         # .png: Aufgabenskizzen der Kursseiten
                return await route.fulfill(path=WURZEL / pfad)
            await route.fulfill(content_type='text/html', body=SEITE % sperre['attribut'])
        await s.route('**/*', antworten)

        # Wartet in der Seite statt nach der Uhr: zwei Bildwechsel (dort rechnet das Werkzeug), danach ms Millisekunden
        ruhe = lambda ms=0: s.evaluate('ms => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms))))', ms)

        async def laden(anker='', leeren=True, alle=True):
            """alle: auch die Vorlagen zu Übungen sind frei, wie für Lehrende"""
            await s.goto('about:blank')
            await s.goto(ADRESSE)
            if leeren:
                await s.evaluate("alle => { localStorage.clear(); if (alle) localStorage.setItem('wandschnitt-alle', '1'); }", alle)
            await s.goto('about:blank')
            await s.goto(ADRESSE + anker)
            await ruhe(100)

        async def modell():
            await ruhe(450)                                    # gespeichert wird 400 ms nach der letzten Änderung
            return json.loads(await s.evaluate("localStorage.getItem('wandschnitt-modell')"))['modell']

        async def punkt(x, y, seite=None):
            """Bildschirmkoordinaten zu einer Stelle im Modell (mm), gemessen an der Anzeige unter dem Zeiger.
            Geeicht auf ganzen Bildpunkten, weil Firefox und WebKit Bruchteile abschneiden; dort auch das Ziel auf ganze Bildpunkte gerundet"""
            seite = seite or s
            k = await seite.locator('.ws-bild').bounding_box()
            werte = []
            for fx, fy in ((.3, .3), (.6, .7)):
                px, py = round(k['x'] + fx * k['width']), round(k['y'] + fy * k['height'])
                await seite.mouse.move(px, py)
                a, b = re.match(r'[xr] (\S+) mm, y (\S+) mm', await seite.locator('.ws-status').inner_text()).groups()
                werte.append((px, py, *(float(v.replace('.', '').replace(',', '.').replace('−', '-')) for v in (a, b))))
            (px0, py0, x0, y0), (px1, py1, x1, y1) = werte
            zx, zy = px0 + (x - x0) * (px1 - px0) / (x1 - x0), py0 + (y - y0) * (py1 - py0) / (y1 - y0)
            return (zx, zy) if BROWSER == 'chrome' else (round(zx), round(zy))

        async def ziehen(von, nach, taste=None):
            a, b = await punkt(*von), await punkt(*nach)
            if taste:
                await s.keyboard.down(taste)
            await s.mouse.move(*a)
            await s.mouse.down()
            await s.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, steps=4)
            await s.mouse.move(*b, steps=4)
            await s.mouse.up()
            if taste:
                await s.keyboard.up(taste)

        knopf = lambda t: s.get_by_role('button', name=t, exact=True)
        feld = lambda key: s.locator(f'[data-fokus="{key}"]')

        async def link_kopieren():
            await s.evaluate("document.querySelector('.ws-meldung').textContent = ''")
            if BROWSER != 'chrome':
                await s.evaluate("navigator.clipboard.writeText = t => { window.kopiert = t; return Promise.resolve(); }")
            await knopf('Link kopieren').click()
            await s.locator('.ws-meldung', has_text='Link kopiert').wait_for()
            return await s.evaluate('navigator.clipboard.readText()' if BROWSER == 'chrome' else 'window.kopiert')

        # Alle Vorlagen
        await laden()
        ids = await s.evaluate('WandschnittDaten.VORLAGEN.map(v => v.id)')
        for n in ids:
            await laden('#vorlage=' + n)
            ok = await s.locator('.ws-fehler').is_hidden() and await s.locator('.ws-ergebnisse .ws-t tr').count() > 2
            if not ok:
                pruefe(f'Vorlage {n}', False)
        pruefe('Alle Vorlagen zeigen Ergebnisse', not seitenfehler, f'{len(ids)} Vorlagen')

        # Zahlen eingeben: Tabulatortaste führt zum nächsten Feld, dort ist der Inhalt markiert
        await laden('#vorlage=aussenwand')
        await s.get_by_role('tab', name='Aufbau ändern').click()
        await feld('f2-x1').click()
        await feld('f2-x1').fill('150')
        await s.keyboard.press('Tab')
        await ruhe()
        pruefe('Tabulator nach Zahl: Fokus im nächsten Feld', await s.evaluate('document.activeElement.dataset.fokus') == 'f2-y0')
        pruefe('Zahl kommt im Modell an', (await modell())['rechtecke'][2]['x1'] == 150)
        await feld('u0-name').fill('Nordseite')
        await s.keyboard.press('Tab')
        await ruhe()
        pruefe('Tabulator nach Name: Fokus bei der Rolle', await s.evaluate('document.activeElement.dataset.fokus') == 'u0-rolle')
        pruefe('Neuer Name in Liste und Ergebnissen', 'Nordseite' in await s.locator('.ws-ergebnisse').text_content() and 'Nordseite' in await feld('f0').text_content())
        await feld('f2-x1').fill('')
        await s.keyboard.press('Tab')
        pruefe('Leeres Feld stellt den alten Wert wieder her', await feld('f2-x1').input_value() == '150')

        # Angefangene Eingabe übersteht eine Neuberechnung und den Neuaufbau der Listen, zählt aber erst nach dem Verlassen des Feldes
        for art, ausloesen in (('Neuberechnung', "q('f2-x0').value = 10; q('f2-x0').dispatchEvent(new Event('input')); q('f2-x0').dispatchEvent(new Event('change'))"),
                               ('Neuaufbau', "q('u1-rolle').dispatchEvent(new Event('change'))")):
            await feld('f3-x1').click()
            await s.keyboard.press('ControlOrMeta+a')
            await s.keyboard.type('33')
            await s.evaluate('(() => { const q = k => document.querySelector(`[data-fokus="${k}"]`); %s; })()' % ausloesen)
            await ruhe()
            vorher = (await modell())['rechtecke'][3]['x1']
            await s.keyboard.type('0')
            await s.keyboard.press('Tab')
            pruefe(f'Angefangene Zahl übersteht: {art}', vorher == 315 and (await modell())['rechtecke'][3]['x1'] == 330, [vorher, (await modell())['rechtecke'][3]['x1']])
            await feld('f3-x1').fill('315')
            await s.keyboard.press('Tab')

        # „von“ und „bis“ der Reihe nach, auch wenn „von“ zunächst hinter „bis“ liegt
        for f, v in (('x0', 400), ('x1', 500)):
            await feld(f'f3-{f}').fill(str(v))
            await s.keyboard.press('Tab')
        r = (await modell())['rechtecke'][3]
        pruefe('Von und bis nacheinander eintippen', [r['x0'], r['x1']] == [400, 500], [r['x0'], r['x1']])
        for f, v in (('x1', 100), ('x0', 50)):
            await feld(f'f3-{f}').fill(str(v))
            await s.keyboard.press('Tab')
        r = (await modell())['rechtecke'][3]
        pruefe('Bis und von nacheinander eintippen', [r['x0'], r['x1']] == [50, 100], [r['x0'], r['x1']])
        await feld('f3-x0').fill('400')
        await s.keyboard.press('Tab')
        await ruhe()
        await s.keyboard.type('500')
        await s.keyboard.press('Tab')
        r = (await modell())['rechtecke'][3]
        pruefe('Weitertippen nach dem Tabulator ersetzt die nachgeführte Zahl', [r['x0'], r['x1']] == [400, 500], [r['x0'], r['x1']])

        # Kleine Wärmeleitfähigkeit mit allen Stellen, in Feld, Auswahl und U-Wert-Tabelle
        await laden('#vorlage=aussenwand')
        await s.get_by_role('tab', name='Aufbau ändern').click()
        await knopf('+ Eigenes Material').click()
        await feld('f2').select_option('s:' + (await modell())['eigeneStoffe'][0]['id'])
        await feld('s0-l').fill('0.0245')
        await s.keyboard.press('Tab')
        await ruhe()
        pruefe('λ 0,0245 im Feld und in der Auswahl', await feld('s0-l').input_value() == '0.0245' and 'λ 0,0245' in await feld('f2').text_content())
        pruefe('λ 0,0245 in der U-Wert-Tabelle', '0,0245' in await s.locator('.ws-ergebnisse').text_content())

        # Kante ziehen, mit Umschalt und Alt, Rückgängig
        await laden('#vorlage=aussenwand')
        await ziehen((315, 800), (365, 800), 'Shift')
        m = await modell()
        pruefe('Kante ziehen: Wand und Raum wandern mit', m['rechtecke'][3]['x1'] == m['rechtecke'][1]['x0'] == 370 or m['rechtecke'][3]['x1'] == m['rechtecke'][1]['x0'] == 360, m['rechtecke'][3]['x1'])
        await knopf('Rückgängig').click()
        pruefe('Rückgängig nimmt das Ziehen zurück', (await modell())['rechtecke'][3]['x1'] == 315)
        await ziehen((0, 800), (-50, 800), 'Alt')
        m = await modell()
        pruefe('Mit Alt nur eine Kante', (m['rechtecke'][0]['x1'] < 0) != (m['rechtecke'][2]['x0'] < 0), [m['rechtecke'][0]['x1'], m['rechtecke'][2]['x0']])

        # Ohne den Haken „Kanten gekoppelt“ bewegt sich nur die Kante der Fläche, auf deren Seite der Zeiger steht (Wunsch Felix 18.12.2026)
        gekoppelt = s.get_by_label('Kanten gekoppelt', exact=True)
        fuge = lambda m: [m['rechtecke'][2]['x1'], m['rechtecke'][3]['x0']]        # Trennfuge: Kante der Wand, Kante der Dämmung
        await laden('#vorlage=aussenwand')
        pruefe('Kanten sind beim Start gekoppelt', await gekoppelt.is_checked())
        await gekoppelt.uncheck()
        await ziehen((169, 800), (120, 800))
        f = fuge(await modell())
        pruefe('Einzeln, links angefasst: nur die Wand wird dünner', abs(f[0] - 120) <= ZEIGER_MM and f[1] == 175, f)
        await knopf('Rückgängig').click()
        await ziehen((181, 800), (230, 800))
        f = fuge(await modell())
        pruefe('Einzeln, rechts angefasst: nur die Dämmung wird dünner', f[0] == 175 and abs(f[1] - 230) <= ZEIGER_MM, f)
        await knopf('Rückgängig').click()
        a, b, c = await punkt(181, 800), await punkt(260, 800), await punkt(187, 800)
        await s.mouse.move(*a)
        await s.mouse.down()
        await s.mouse.move(*b, steps=3)
        await s.mouse.move(*c, steps=3)
        await s.mouse.up()
        f = fuge(await modell())
        pruefe('Einzeln: die Kante daneben hält nicht fest, kleiner Spalt möglich', f[0] == 175 and abs(f[1] - 187) <= ZEIGER_MM, f)
        await ziehen((187, 800), (178, 800))
        f = fuge(await modell())
        pruefe('Einzeln: beim nächsten Ziehen rastet sie wieder ein', f == [175, 175], f)
        await ziehen((181, 800), (230, 800), 'Alt')
        f = fuge(await modell())
        pruefe('Mit Alt kehrt es sich um: beide Kanten', f[0] == f[1] and abs(f[0] - 230) <= ZEIGER_MM, f)
        await knopf('Rückgängig').click()
        await gekoppelt.check()
        for seite, i in ((169, 0), (181, 1)):                              # Alt bei gesetztem Haken: auch hier entscheidet die Seite
            await ziehen((seite, 800), (seite + (i - .5) * 100, 800), 'Alt')
            f = fuge(await modell())
            pruefe(f'Mit Alt nur die Kante {"rechts" if i else "links"} vom Zeiger', f[i] != 175 and f[1 - i] == 175, f)
            await knopf('Rückgängig').click()

        # Rückgängig mitten im Ziehen: der Rest der Bewegung ändert nichts mehr
        await laden('#vorlage=aussenwand')
        a, b, c = await punkt(315, 800), await punkt(360, 800), await punkt(420, 800)
        await s.mouse.move(*a)
        await s.mouse.down()
        await s.mouse.move(*b, steps=3)
        await s.keyboard.press('ControlOrMeta+z')
        await s.mouse.move(*c, steps=3)
        await s.mouse.up()
        m = await modell()
        pruefe('Rückgängig mitten im Ziehen', m['rechtecke'][3]['x1'] == 315 and len(m['sonden']) == 2, m['rechtecke'][3]['x1'])

        # Einrasten: an anderen Kanten mit Hilfslinie, sonst im Raster; mit Strg (Mac: cmd) frei; das Raster merkt sich der Browser
        await laden('#vorlage=aussenwand')
        await ziehen((169, 800), (100, 800), 'Alt')                          # nur die Kante der Wand, die Dämmung bleibt bei 175
        x1 = (await modell())['rechtecke'][2]['x1']
        pruefe('Vorbereitung: Wand endet bei 100 mm', abs(x1 - 100) <= ZEIGER_MM, x1)
        a, b, c, oben = await punkt(100, 800), await punkt(172, 800), await punkt(175, 800), await punkt(175, 1000)
        k = await s.locator('.ws-bild').bounding_box()
        await s.mouse.move(*a)
        await s.mouse.down()
        await s.mouse.move(*b, steps=4)
        await ruhe()
        # Hilfslinie: Akzentfarbe in der Spalte x = 175 oberhalb der Wand, wo sonst nichts in dieser Farbe liegt
        linie = await s.evaluate('''([x, h]) => { const c = document.querySelector('.ws-bild'), f = c.width / c.clientWidth;
            const d = c.getContext('2d').getImageData(Math.round(x * f) - 2, 0, 5, Math.max(1, Math.round(h * f))).data;
            for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && Math.abs(d[i + 1] - 158) < 40 && Math.abs(d[i + 2] - 227) < 40) return true;
            return false; }''', [c[0] - k['x'], oben[1] - k['y'] - 3])
        await s.mouse.up()
        m = await modell()
        pruefe('Kante rastet an der Nachbarkante ein', m['rechtecke'][2]['x1'] == 175, m['rechtecke'][2]['x1'])
        pruefe('Beim Einrasten zeigt eine Hilfslinie die Linie', linie and oben[1] - k['y'] > 8, oben[1] - k['y'])
        await s.get_by_label('Raster beim Ziehen').select_option('100')
        await ziehen((315, 800), (436, 800))
        x1 = (await modell())['rechtecke'][3]['x1']
        pruefe('Raster 100 mm', x1 == 400, x1)
        await ziehen((400, 800), (437, 800), 'ControlOrMeta')
        x1 = (await modell())['rechtecke'][3]['x1']
        pruefe('Mit Strg frei, ohne Raster', x1 % 100 != 0 and abs(x1 - 437) <= 1, x1)
        await laden('#vorlage=aussenwand', leeren=False)
        pruefe('Das Raster bleibt nach dem Neuladen', await s.get_by_label('Raster beim Ziehen').input_value() == '100')
        await laden('#vorlage=aussenwand')
        await ziehen((175, 500), (312, 300))                                 # Sonde an der Trennfuge nahe an die Oberfläche außen
        sn = (await modell())['sonden'][1]
        pruefe('Sonde rastet an der Oberfläche ein', sn['x'] == 315 and abs(sn['y'] - 300) <= 1, sn)

        # Sonden: Klick, Ziehen, Eingabe, Löschen
        await laden('#vorlage=aussenwand')
        await s.mouse.click(*await punkt(230, 300))
        m = await modell()
        pruefe('Klick setzt eine Sonde', len(m['sonden']) == 3 and abs(m['sonden'][2]['x'] - 230) < 4, m['sonden'][-1])
        await ziehen((m['sonden'][2]['x'], m['sonden'][2]['y']), (200, 200))
        pruefe('Sonde ziehen', abs((await modell())['sonden'][2]['y'] - 200) < 5)
        await feld('p2-x').fill('175')
        await s.keyboard.press('Tab')
        await ruhe()
        pruefe('Tabulator in der Sondentabelle', await s.evaluate('document.activeElement.dataset.fokus') == 'p2-y')
        pruefe('Sonde per Zahl an die Trennfuge', '17,88' in await s.locator('.ws-ergebnisse .ws-t').last.inner_text())
        await knopf('Sonde S3 löschen').click()
        pruefe('Sonde löschen', len((await modell())['sonden']) == 2)

        # Kreise: Mitte verschiebt alle mit derselben Mitte, der Rand ändert den Durchmesser
        await laden('#vorlage=heizungsrohr-daemmung')
        await ziehen((0, 0), (10, 5))
        k = [r for r in (await modell())['rechtecke'] if r.get('form') == 'kreis']
        pruefe('Kreise wandern gemeinsam', all(abs(r['x'] - 10) < .3 and abs(r['y'] - 5) < .3 for r in k), [(r['x'], r['y']) for r in k])
        await knopf('Rückgängig').click()
        await gekoppelt.uncheck()
        await ziehen((0, 0), (3, 2))
        k = [r for r in (await modell())['rechtecke'] if r.get('form') == 'kreis']
        pruefe('Einzeln: nur der oberste Kreis wandert', [r['x'] for r in k[:-1]] == [0, 0] and abs(k[-1]['x'] - 3) < .3 and abs(k[-1]['y'] - 2) < .3, [(r['x'], r['y']) for r in k])
        await knopf('Rückgängig').click()
        await gekoppelt.check()
        await ziehen((33.45 * .8, -33.45 * .6), (40 * .8, -40 * .6))
        k = [r for r in (await modell())['rechtecke'] if r.get('form') == 'kreis']
        pruefe('Rand ziehen ändert den Durchmesser', abs(k[0]['d'] - 80) < 1 and k[1]['d'] == 26.9, [r['d'] for r in k])
        w = k[0]['d'] / 2 * 0.7071
        await ziehen((w, w), (49.3 * 0.7071, 49.3 * 0.7071))               # bis kurz vor die Kante des Kastens bei 50 mm
        k = [r for r in (await modell())['rechtecke'] if r.get('form') == 'kreis']
        pruefe('Kreisrand rastet an der Kante ein', k[0]['d'] == 100, [r['d'] for r in k])

        # Zoom und Verschieben
        await laden('#vorlage=erdkabel')
        await knopf('Detail').click()
        status = lambda: s.locator('.ws-status').text_content()
        await s.mouse.move(*await punkt(0, -1000))
        pruefe('Detail zeigt das Kabel', 'Aluminium' in await status(), await status())
        a = await punkt(0, -1000)
        await s.mouse.move(*a)
        await s.keyboard.down('Control')
        await s.mouse.wheel(0, -50)
        await s.keyboard.up('Control')
        b, c = await punkt(0, -1000), await punkt(10, -1000)
        pruefe('Strg und Mausrad zoomt um den Zeiger', abs(a[0] - b[0]) < 1.5 and abs(a[1] - b[1]) < 1.5 and c[0] - b[0] > 20, [round(v, 1) for v in (*a, *b)])
        await ziehen((25, -1000), (35, -1000))
        d = await punkt(0, -1000)
        pruefe('Freie Stelle ziehen verschiebt den Ausschnitt', d[0] - b[0] > 30 and len((await modell())['sonden']) == 2, round(d[0] - b[0]))
        await knopf('Alles').click()
        pruefe('Alles zeigt wieder das ganze Modell', abs((await punkt(2000, 0))[0] - (await punkt(-2000, 0))[0]) < 800)

        # Aufgabenskizze der Vorlage unter dem Text, beim leeren Modell keine
        await laden('#vorlage=fussbodenheizung')
        await s.wait_for_function("document.querySelector('.ws-skizze img').complete", timeout=5000)
        sk = await s.evaluate("(() => { const i = document.querySelector('.ws-skizze img'); return [i.getAttribute('src'), i.naturalWidth, i.alt]; })()")
        pruefe('Aufgabenskizze der Vorlage', sk[0] == '../../P1_Einfuehrung/images/p1_uebung3.excalidraw.png' and sk[1] == 2000 and 'Fußbodenheizung' in sk[2], sk)
        await knopf('Leeres Modell').click()
        await ruhe()
        pruefe('Leeres Modell ohne Skizze', await s.locator('.ws-skizze').is_hidden())

        # Ansicht folgt dem Modell: nach einer Änderung wieder alles im Bild
        im_bild = lambda k, p: k['x'] <= p[0] <= k['x'] + k['width'] and k['y'] <= p[1] <= k['y'] + k['height']
        await laden('#vorlage=aussenwand')
        await s.get_by_role('tab', name='Aufbau ändern').click()
        await feld('f1-x1').fill('1500')                                   # Raumluft bis x = 1500 mm
        await s.keyboard.press('Tab')
        await ruhe()
        k = await s.locator('.ws-bild').bounding_box()
        pruefe('Nach einer Eingabe ist wieder alles im Bild', im_bild(k, await punkt(1500, 500)) and im_bild(k, await punkt(-200, 500)))
        await laden('#vorlage=aussenwand')
        k = await s.locator('.ws-bild').bounding_box()
        a = await punkt(515, 500)
        await s.mouse.move(*a)
        await s.mouse.down()
        await s.mouse.move(k['x'] + k['width'] + 150, a[1], steps=6)
        await s.mouse.up()
        await ruhe()
        x1 = (await modell())['rechtecke'][1]['x1']
        k = await s.locator('.ws-bild').bounding_box()
        pruefe('Kante über den Bildrand gezogen: danach alles im Bild', x1 > 600 and im_bild(k, await punkt(x1, 500)), x1)
        # Nach dem Zoomen bleibt der Ausschnitt, er wächst nur, wenn eine Fläche sonst aus dem Bild liefe
        await laden('#vorlage=aussenwand')
        await knopf('Vergrößern').click()
        im_rahmen = lambda p, k: (p[0] - k['x'], p[1] - k['y'])             # die Seite darf dabei scrollen
        vorher = im_rahmen(await punkt(0, 500), await s.locator('.ws-bild').bounding_box())
        await s.get_by_role('tab', name='Aufbau ändern').click()
        await feld('f2-x1').fill('150')
        await s.keyboard.press('Tab')
        await ruhe()
        nachher = im_rahmen(await punkt(0, 500), await s.locator('.ws-bild').bounding_box())
        pruefe('Gezoomt: Ausschnitt bleibt nach einer Änderung', abs(vorher[0] - nachher[0]) < 1.5 and abs(vorher[1] - nachher[1]) < 1.5, [vorher, nachher])
        await knopf('+ Rechteck').click()
        await ruhe()
        neu = (await modell())['rechtecke'][4]
        await feld('f4-x1').fill('3000')
        await s.keyboard.press('Tab')
        await ruhe()
        k = await s.locator('.ws-bild').bounding_box()
        pruefe('Gezoomt: Ausschnitt wächst mit der neuen Fläche', im_bild(k, await punkt(3000, (neu['y0'] + neu['y1']) / 2)))

        # Neue Flächen bleiben sichtbar: nie genau auf einer gleich großen, Material anders als darunter und daneben
        await laden('#vorlage=aussenwand')
        await s.get_by_role('tab', name='Aufbau ändern').click()
        for _ in range(2):
            await knopf('+ Rechteck').click()
            await ruhe()
        f5, f6 = (await modell())['rechtecke'][4:6]
        pruefe('Neues Rechteck hebt sich vom Material darunter ab', f5['stoff'] not in ('ks1800', 'eps035'), f5['stoff'])
        pruefe('Zweites neues Rechteck liegt daneben, nicht darauf', f6['x0'] == f5['x1'] and (f6['y0'], f6['y1'], f6['x1'] - f6['x0']) == (f5['y0'], f5['y1'], f5['x1'] - f5['x0']), [f5, f6])
        pruefe('Zweites neues Rechteck mit anderem Material als das erste', f6['stoff'] != f5['stoff'], f6['stoff'])
        for _ in range(2):
            await knopf('+ Kreis').click()
            await ruhe()
        k1, k2 = (await modell())['rechtecke'][6:8]
        pruefe('Zweiter neuer Kreis liegt daneben, nicht darauf', (k2['x'], k2['y'], k2['d']) == (k1['x'] + k1['d'], k1['y'], k1['d']), [k1, k2])
        pruefe('Zweiter neuer Kreis mit anderem Material als der erste', k2['stoff'] != k1['stoff'], [k1['stoff'], k2['stoff']])

        # Materialnummern: Schalter, Liste unter dem Bild in der Reihenfolge der Flächen, jede Nummer im Bild und keine über einer anderen,
        # schmale Schichten mit Hinweislinie, auch unter einer Sonde; neue Fläche und Rückgängig; ganz überdeckte Materialien ohne Nummer
        nummern = lambda: s.evaluate("JSON.parse(document.querySelector('.ws-bild').dataset.nummern || '[]')")
        liste = lambda: s.evaluate("[...document.querySelectorAll('.ws-nummern span')].map(e => e.querySelector('b').textContent + ' ' + e.lastChild.textContent)")
        einzeln = lambda n: all((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 >= 18 ** 2 for i, a in enumerate(n) for b in n[i + 1:])     # Kreise mit 9 px Halbmesser
        schalter_nr = s.get_by_label('Materialnummern', exact=True)
        await laden('#vorlage=balkonplatte-trennung')
        pruefe('Materialnummern: Schalter an', await schalter_nr.is_checked())
        pruefe('Materialnummern: Liste in der Reihenfolge der Flächen', await liste() == ['1 EPS, WLS 035', '2 Kalksandstein 1800 kg/m³', '3 Stahlbeton, 1 % Bewehrung', '4 Kragplattenanschluss, Dämmkörper 80 mm (λ_eq)'], await liste())
        n = await nummern()
        pruefe('Materialnummern: jede Nummer der Liste im Bild, keine über einer anderen', sorted({e[0] for e in n}) == [1, 2, 3, 4] and einzeln(n), n)
        await laden('#vorlage=heizungsrohr')
        n = await nummern()
        pruefe('Materialnummern: dünne Rohrwand mit Hinweislinie', [e[0] for e in n] == [1] and n[0][3] == 1, n)
        await laden('#vorlage=erdkabel')
        n = await nummern()
        pruefe('Materialnummern: auch der Leiter unter der Sonde', sorted(e[0] for e in n) == [1, 2, 3] and einzeln(n), n)
        await schalter_nr.uncheck()
        await ruhe()
        pruefe('Materialnummern aus: keine im Bild, keine Liste', await nummern() == [] and await s.locator('.ws-nummern').is_hidden())
        await schalter_nr.check()
        await ruhe()
        pruefe('Materialnummern wieder an', len(await nummern()) == 3 and await s.locator('.ws-nummern').is_visible())
        await laden('#vorlage=aussenwand')
        await s.get_by_role('tab', name='Aufbau ändern').click()
        vorher = await liste()
        await knopf('+ Rechteck').click()
        await ruhe()
        mit_neuer = await liste()
        await knopf('Rückgängig').click()
        await ruhe()
        pruefe('Neue Fläche: ihr Material kommt in die Liste', mit_neuer == vorher + ['3 Stahlbeton, 1 % Bewehrung'], mit_neuer)
        pruefe('Rückgängig: Liste wie vorher', await liste() == vorher, await liste())
        m = await modell()
        daemmung = next(r for r in m['rechtecke'] if r.get('stoff') == 'eps035')
        m['rechtecke'].append(dict(daemmung, stoff='stb1'))                 # deckt die Dämmung ganz ab
        await s.evaluate("m => localStorage.setItem('wandschnitt-modell', JSON.stringify({ modell: m, vorlageId: 'aussenwand', geaendert: true }))", m)
        await laden(leeren=False)
        pruefe('Ganz überdecktes Material: keine Nummer, die anderen rücken auf', await liste() == ['1 Kalksandstein 1800 kg/m³', '2 Stahlbeton, 1 % Bewehrung'], await liste())

        # Pfad der Vorlage mit Diagramm; Ende B ziehen rechnet nicht neu
        await laden('#vorlage=fussbodenheizung')
        pkarte = s.locator('.ws-karte', has=s.locator('.ws-kartentitel', has_text='Pfad'))
        pruefe('Pfad der Vorlage mit Diagramm', await pkarte.locator('svg.ws-diagramm path.kurve').count() == 1 and '29,87' in await pkarte.inner_text())
        await s.evaluate("(() => { const L = window.WandschnittLoeser, r = L.rechnen; window.rechnungen = 0; L.rechnen = (...a) => { window.rechnungen++; return r(...a); }; })()")
        await ziehen((0, 65), (-75, 65))
        p = (await modell())['pfad']
        pruefe('Pfadende B rastet an der Ecke ein', p['x1'] == -75 and p['y1'] == 65 and p['x0'] == 0, p)
        pruefe('Pfad ziehen rechnet nicht neu', await s.evaluate('window.rechnungen') == 0, await s.evaluate('window.rechnungen'))
        for f, v in (('x1', '-75'), ('y1', '65')):
            await feld('pf-' + f).fill(v)
            await s.keyboard.press('Tab')
        await ruhe()
        pruefe('B zwischen den Rohren: 28,78 °C wie auf der Kursseite', '28,78' in await pkarte.locator('.ws-t').inner_text())
        await s.locator('.ws-diagramm').hover()
        pruefe('Zeiger über dem Diagramm zeigt den Wert', 's ' in await s.locator('.ws-diagramm .zeiger text').text_content() and await s.locator('.ws-diagramm .zeiger').get_attribute('visibility') == 'visible')
        await pkarte.get_by_role('button', name='Betrag der Wärmestromdichte').click()
        pruefe('Umschalter q: Diagramm der Wärmestromdichte', 'q in W/m²' in await s.locator('.ws-diagramm').text_content())
        async with s.expect_download() as laden_csv:
            await knopf('CSV speichern').click()
        zeilen = Path(await (await laden_csv.value).path()).read_text(encoding='utf-8-sig').splitlines()
        pruefe('CSV: Kopf und 401 Zeilen', zeilen[0] == 's in mm;x in mm;y in mm;T in °C;q in W/m²' and len(zeilen) == 402, zeilen[:2])

        # Pfad mit Umschalt ziehen, löschen, anlegen, Rückgängig, im Link
        await laden('#vorlage=aussenwand')
        await ziehen((70, 300), (250, 300), 'Shift')
        p = (await modell()).get('pfad')
        pruefe('Umschalt und Ziehen legt einen Pfad an', bool(p) and all(abs(p[a] - soll) <= ZEIGER_MM for a, soll in (('x0', 70), ('y0', 300), ('x1', 250), ('y1', 300))), p)
        await knopf('Pfad löschen').click()
        pruefe('Pfad löschen', 'pfad' not in await modell())
        await knopf('Pfad anlegen').click()
        p = (await modell()).get('pfad')
        pruefe('Pfad anlegen: waagerecht quer durch die Wand', bool(p) and [p['x0'], p['x1']] == [0, 315] and p['y0'] == p['y1'] == 500, p)
        url = await link_kopieren()
        await laden(url[url.index('#'):])
        pruefe('Pfad kommt mit dem Link', (await modell()).get('pfad') == p)
        await knopf('Pfad löschen').click()
        await knopf('Rückgängig').click()
        pruefe('Rückgängig holt den Pfad zurück', (await modell()).get('pfad') == p)

        # Vorlagen wechseln, zurücksetzen, Rückgängig über den Wechsel
        await laden('#vorlage=aussenwand')
        await ziehen((315, 800), (400, 800))
        await knopf('Zurücksetzen').click()
        pruefe('Vorlage zurücksetzen', (await modell())['rechtecke'][3]['x1'] == 315 and await knopf('Zurücksetzen').is_disabled())
        await s.get_by_label('Vorlage', exact=True).first.select_option('flansch')
        pruefe('Wechsel ohne Rückfrage', (await modell()).get('form') == 'rotation')
        await knopf('Rückgängig').click()
        pruefe('Rückgängig holt das vorige Modell', len((await modell())['rechtecke']) == 4 and await s.get_by_label('Vorlage', exact=True).first.input_value() == 'aussenwand')

        # Strahlung, Wärmequelle, Normwert mit Strahlung
        await laden('#vorlage=heizungsrohr')
        pruefe('Anteil der Strahlung steht bei den Ergebnissen', '46,7 %' in await s.locator('.ws-ergebnisse').text_content())
        await s.get_by_role('tab', name='Aufbau ändern').click()
        await feld('u0-rand').select_option('rsi013')
        await ruhe()
        pruefe('Warnung bei R_si und Strahlung', await s.locator('.ws-achtung').count() == 1)
        await feld('u0-rand').select_option('fest')
        await ruhe()
        m = await modell()
        pruefe('Feste Temperatur entfernt Strahlung', m['bereiche'][0]['unendlich'] and 'eps' not in m['bereiche'][0])
        await knopf('Fläche 2: Wärmequelle in W/m³ eingeben').click()
        pruefe('Quelle: Fokus im neuen Feld', await s.evaluate('document.activeElement.dataset.fokus') == 'f1-quelle')
        await s.keyboard.type('50000')
        await s.keyboard.press('Enter')
        await ruhe()
        pruefe('Wärmequelle zählt in der Bilanz', 'Wärmequellen im Material' in await s.locator('.ws-ergebnisse').text_content())
        # Der Fokus danach zählt für die Tastatur, darum ✕ mit Enter (Safari setzt beim Klicken keinen Fokus auf Knöpfe)
        await knopf('Fläche 2: Wärmequelle entfernen').focus()
        await s.keyboard.press('Enter')
        await ruhe()
        m = await modell()
        pruefe('✕ nimmt die Wärmequelle weg', 'quelle' not in m['rechtecke'][1] and 'Wärmequellen im Material' not in await s.locator('.ws-ergebnisse').text_content())
        pruefe('Nach ✕ steht der Fokus auf „+ Quelle“', await s.evaluate('document.activeElement.dataset.fokus') == 'f1-quelle-knopf')
        await knopf('Rückgängig').click()
        await ruhe()
        pruefe('Rückgängig holt die Wärmequelle zurück', (await modell())['rechtecke'][1].get('quelle') == 50000)

        # „+ Strahlung“ und „+ Wärmestromdichte“ lassen sich mit ✕ wieder wegnehmen (Befund Felix 17.12.2026: bei R_se ging es nicht)
        await laden('#vorlage=aussenwand')
        await s.get_by_role('tab', name='Aufbau ändern').click()
        n = 'Außenluft'
        k = [b['name'] for b in (await modell())['bereiche']].index(n)
        await feld(f'u{k}-rand').select_option('rse004')
        await ruhe()
        await knopf(f'{n}: Strahlung zur Umgebung dazunehmen').click()
        await ruhe()
        pruefe('„+ Strahlung“ bei R_se: Warnung erscheint', await s.locator('.ws-achtung').count() == 1)
        await knopf(f'{n}: Strahlung entfernen').focus()
        await s.keyboard.press('Enter')
        await ruhe()
        pruefe('✕ klappt die Strahlung wieder zu', await s.locator('.ws-achtung').count() == 0 and await feld(f'u{k}-eps').count() == 0
               and await knopf(f'{n}: Strahlung zur Umgebung dazunehmen').count() == 1)
        pruefe('Nach ✕ steht der Fokus auf „+ Strahlung“', await s.evaluate('document.activeElement.dataset.fokus') == f'u{k}-eps-knopf')
        await knopf(f'{n}: Strahlung zur Umgebung dazunehmen').click()
        await s.keyboard.type('0.9')
        await s.keyboard.press('Enter')
        await ruhe()
        pruefe('ε steht im Modell', (await modell())['bereiche'][k].get('eps') == 0.9)
        await knopf(f'{n}: Strahlung entfernen').click()
        await ruhe()
        b = (await modell())['bereiche'][k]
        pruefe('✕ nimmt ε aus dem Modell', 'eps' not in b and 'Ts' not in b, b)
        await knopf('Rückgängig').click()
        await ruhe()
        pruefe('Rückgängig holt die Strahlung zurück', (await modell())['bereiche'][k].get('eps') == 0.9 and await feld(f'u{k}-eps').count() == 1)
        await knopf(f'{n}: Wärmestromdichte dazunehmen, zum Beispiel Sonne').click()
        await s.keyboard.type('100')
        await s.keyboard.press('Enter')
        await ruhe()
        pruefe('Wärmestromdichte steht im Modell', (await modell())['bereiche'][k].get('q') == 100)
        await knopf(f'{n}: Wärmestromdichte entfernen').click()
        await ruhe()
        pruefe('✕ nimmt die Wärmestromdichte weg', 'q' not in (await modell())['bereiche'][k]
               and await knopf(f'{n}: Wärmestromdichte dazunehmen, zum Beispiel Sonne').count() == 1)

        # Sonne: Konvektion und eingetragene Wärmestromdichte getrennt, f_Rsi mit Begründung nicht angezeigt
        await laden('#vorlage=betonwand-sonne')
        t = await s.locator('.ws-ergebnisse').text_content()
        pruefe('Sonne: Anteile am Wärmestrom', 'Konvektion −395,7 W/m' in t and 'Wärmestromdichte 420,0 W/m' in t and 'f_Rsi gibt es nur' in t)
        sonne = next(b['name'] for b in (await modell())['bereiche'] if b.get('q'))
        await s.get_by_role('tab', name='Aufbau ändern').click()
        await knopf(f'{sonne}: Wärmestromdichte entfernen').click()
        await ruhe()
        pruefe('Vorgegebene Wärmestromdichte lässt sich wegnehmen', not any(b.get('q') for b in (await modell())['bereiche'])
               and 'Wärmestromdichte 420,0 W/m' not in await s.locator('.ws-ergebnisse').text_content())

        # Grenze zwischen zwei Materialien als weiße Fuge, damit sie sich vom Farbbild und den dunklen Isothermen abhebt (Wunsch Felix 17.12.2026).
        # Doppelte Pixeldichte, abgelesen an der Fuge Kalksandstein/EPS bei y 150 mm, fern der Sonde: die Fuge ist 3 Pixel breit, also mindestens 4 Bildpunkte ganz weiß
        k2 = await browser.new_context(viewport={'width': 1440, 'height': 810}, device_scale_factor=2)
        s2 = await k2.new_page()
        s2.on('pageerror', lambda e: seitenfehler.append(str(e)))
        await s2.route('**/*', antworten)
        await s2.goto(ADRESSE + '#vorlage=aussenwand')
        for t in ('Isothermen', 'Materialnummern'):
            await s2.get_by_label(t, exact=True).uncheck()
        px, py = await punkt(175, 150, s2)
        await s2.mouse.move(2, 2)
        await s2.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
        reihe = await s2.evaluate('''([px, py]) => {
            const c = document.querySelector('.ws-bild'), k = c.getBoundingClientRect(), f = c.width / k.width, g = c.getContext('2d');
            const x = Math.round((px - k.left) * f), y = Math.round((py - k.top) * f);
            return Array.from({ length: 25 }, (_, i) => Array.from(g.getImageData(x - 12 + i, y, 1, 1).data.slice(0, 3)));
        }''', [px, py])
        weiss = [i - 12 for i, p in enumerate(reihe) if min(p) >= 250]
        pruefe('Materialgrenze als weiße Fuge', len(weiss) >= 4 and max(weiss) - min(weiss) <= 7, reihe)
        await k2.close()

        # Lässt sich eine Anordnung nicht rechnen, steht eine Meldung da und keine alten Zahlen
        await laden('#vorlage=aussenwand')
        await s.evaluate("(() => { const f = WandschnittLoeser.rechnen; let n = 0; WandschnittLoeser.rechnen = (...a) => { if (n++ === 0) throw new Error('Probe'); return f(...a); }; })()")
        await s.get_by_role('tab', name='Aufbau ändern').click()
        await feld('f3-x1').fill('330')
        await s.keyboard.press('Tab')
        await ruhe()
        pruefe('Fehler im Löser: Meldung statt alter Zahlen', await s.locator('.ws-fehler').is_visible() and '6,90' not in await s.locator('.ws-ergebnisse').text_content())
        await knopf('Rückgängig').click()
        pruefe('Danach rechnet es wieder', await s.locator('.ws-fehler').is_hidden() and '6,90' in await s.locator('.ws-ergebnisse').text_content())

        # Leeres Modell von Hand: Wand zwischen zwei Umgebungen
        await knopf('Leeres Modell').click()
        await ruhe()
        pruefe('Leeres Modell ohne Fehlermeldung', await s.locator('.ws-fehler').is_hidden() and await s.get_by_text('Noch keine Fläche. Beginnen').is_visible())
        for _ in range(3):
            await knopf('+ Rechteck').click()
            await ruhe()
        for k, (was, x0, x1) in enumerate((('b:aussen', -100, 0), ('s:ks1800', 0, 200), ('b:raum', 200, 300))):
            await feld(f'f{k}').select_option(was)
            await ruhe()
            for f, v in (('x0', x0), ('x1', x1), ('y0', 0), ('y1', 500)):
                await feld(f'f{k}-{f}').fill(str(v))
                await s.keyboard.press('Enter')
        await ruhe()
        q = 25 / (.13 + .2 / .99 + .04)
        pruefe('Wand von Hand wie die Handrechnung', f'{q:.2f}'.replace('.', ',') in await s.locator('.ws-ergebnisse').text_content(), f'{q:.2f} W/m²')
        pruefe('U-Wert der geraden Wand', f'{q / 25:.3f}'.replace('.', ',') in await s.locator('.ws-gross').text_content())

        # Links: kurz bei unveränderter Vorlage, sonst mit Modell; nach einer Änderung gilt der gespeicherte Stand
        await laden('#vorlage=aussenwand')
        pruefe('Kurzer Link für eine Vorlage', (await link_kopieren()).endswith('#vorlage=aussenwand'))
        await ziehen((315, 800), (400, 800))
        geaendert = (await modell())['rechtecke'][3]['x1']
        pruefe('Änderung löscht den Anker in der Adresse', '#' not in s.url)
        link = await link_kopieren()
        await laden(link[link.index('#'):])
        pruefe('Link bringt das geänderte Modell zurück', (await modell())['rechtecke'][3]['x1'] == geaendert, f'{len(link)} Zeichen')
        await laden(leeren=False)
        pruefe('Letztes Modell bleibt beim Neuladen', (await modell())['rechtecke'][3]['x1'] == geaendert)

        # Ein Link verdrängt das eigene Modell nicht: es kommt mit Rückgängig zurück und bleibt gespeichert, bis jemand etwas ändert
        await laden('#vorlage=flansch', leeren=False)
        gezeigt = lambda: s.get_by_label('Vorlage', exact=True).first.input_value()
        pruefe('Link öffnet die Vorlage', await gezeigt() == 'flansch')
        pruefe('Eigenes Modell bleibt gespeichert', (await modell())['rechtecke'][3]['x1'] == geaendert)
        await knopf('Rückgängig').click()
        pruefe('Rückgängig holt das eigene Modell', (await modell())['rechtecke'][3]['x1'] == geaendert and await gezeigt() == '' and '#' not in s.url)
        await laden('#vorlage=flansch', leeren=False)
        await laden(leeren=False)
        pruefe('Nach dem Link kommt wieder das eigene Modell', (await modell())['rechtecke'][3]['x1'] == geaendert and await gezeigt() == '')

        # Vorlagen zu Übungen werden erst frei, wenn der Selbsttest der Übung fertig ist (Wunsch Felix 18.12.2026)
        uebungen = await s.evaluate("WandschnittDaten.VORLAGEN.filter(v => v.titel.startsWith('Übung')).map(v => v.id)")
        zu = lambda: s.evaluate("Array.from(document.querySelector('.ws select').options).filter(o => o.disabled).map(o => o.value)")
        seitentext = lambda: s.locator('#wandschnitt').text_content()
        await laden(alle=False)
        pruefe('Frischer Browser: alle Übungen zu, die Beispiele frei', await zu() == uebungen and 0 < len(uebungen) < len(ids), f'{len(uebungen)} von {len(ids)} zu')
        pruefe('Start mit einem Beispiel', await gezeigt() == 'aussenwand-a')
        await laden('#vorlage=aussenecke', alle=False)
        pruefe('Link auf eine Übung, die noch zu ist: Hinweis statt Ergebnis', await gezeigt() == 'aussenwand-a'
               and await s.locator('.ws-meldung').text_content() == 'Übung 2: Außenecke (P1): frei nach dem Selbsttest')

        # Stand aus der Zeit, als das Werkzeug noch mit der Außenecke startete: unverändert kommt er nicht wieder, ein eigener Umbau bleibt
        for umgebaut in (False, True):
            await laden(alle=False)
            await s.evaluate('''umgebaut => { const m = WandschnittDaten.VORLAGEN.find(v => v.id === 'aussenecke').modell(); if (umgebaut) m.netz = 40;
                localStorage.setItem('wandschnitt-modell', JSON.stringify({ modell: m, vorlageId: 'aussenecke', geaendert: umgebaut })); }''', umgebaut)
            await laden(leeren=False)
            pruefe(f'Gespeicherte Übung, {"umgebaut" if umgebaut else "unverändert"}', await gezeigt() == ('aussenecke' if umgebaut else 'aussenwand-a'))
        await knopf('Zurücksetzen').click()
        pruefe('Zurücksetzen gibt die Übung nicht frei', (await modell())['netz'] == 40 and 'frei nach dem Selbsttest' in await s.locator('.ws-meldung').text_content())

        # Eine Vorlage wurde seit dem letzten Besuch korrigiert: unverändert gespeichert kommt sie in der neuen Fassung
        await laden()
        await s.evaluate('''() => { const m = WandschnittDaten.VORLAGEN.find(v => v.id === 'aussenwand').modell(); m.sonden = [];
            localStorage.setItem('wandschnitt-modell', JSON.stringify({ modell: m, vorlageId: 'aussenwand', geaendert: false })); }''')
        await laden(leeren=False)
        pruefe('Unverändert gespeicherte Vorlage kommt in der aktuellen Fassung', await gezeigt() == 'aussenwand' and len((await modell())['sonden']) == 2)

        # Selbsttest in einem anderen Tab: gelöst, Versuche verbraucht und als Gast richtig beantwortet zählen wie auf der Kursseite
        fragen = [q for q in KATALOG if '/P1_Einfuehrung/03_Selbsttests/Uebung-2:' in q]
        tab = await kontext.new_page()
        await tab.route('**/*', antworten)
        await tab.goto(URSPRUNG + 'assets/qcatalog.json')
        merke = lambda was, frage, wert: tab.evaluate('([k, w]) => localStorage.setItem(k, w)', [f'answer_{was}_{frage}', wert])
        await laden(alle=False)
        await merke('best', fragen[0], '{"points":5}')
        await merke('attempts', fragen[1], str(KATALOG[fragen[1]]['attempts']))
        await merke('attempts', fragen[2], str(KATALOG[fragen[2]]['attempts'] - 1))
        await ruhe(150)
        pruefe('Eine Frage offen: Übung bleibt zu', len(fragen) == 3 and await zu() == uebungen)
        await merke('done', fragen[2], '1')
        await ruhe(150)
        pruefe('Selbsttest fertig: genau diese Übung wird ohne Neuladen frei', await zu() == [n for n in uebungen if n != 'aussenecke'])
        await tab.close()
        await s.get_by_label('Vorlage', exact=True).first.select_option('aussenecke')
        await ruhe(450)
        pruefe('Freie Übung zeigt das Ergebnis', '17,39' in await seitentext())
        await laden(leeren=False)
        pruefe('Freie Übung kommt beim Neuladen wieder', await gezeigt() == 'aussenecke')
        await laden('#vorlage=aussenecke', leeren=False)
        pruefe('Link auf eine freie Übung', await gezeigt() == 'aussenecke')

        # Für Lehrende: ?alle=1 öffnet alles und gilt im Browser weiter, ?alle=0 nimmt es zurück
        await laden(alle=False)
        zustaende = []
        for anker in ('?alle=1', '', '?alle=0', ''):
            await laden(anker, leeren=False)
            zustaende.append(len(await zu()))
        pruefe('Alles frei für Lehrende und zurück', zustaende == [0, 0, len(uebungen), len(uebungen)], zustaende)

        # Ohne Fragenkatalog startet das Werkzeug trotzdem
        katalog['status'] = 404
        await laden(alle=False)
        pruefe('Fragenkatalog fehlt: Beispiele gehen, Übungen bleiben zu', await gezeigt() == 'aussenwand-a' and await zu() == uebungen)
        katalog['status'] = 200

        # Datei speichern und laden
        await laden(link[link.index('#'):])
        async with s.expect_download() as warten:
            await knopf('Datei speichern').click()
        datei = await (await warten.value).path()
        await s.get_by_label('Vorlage', exact=True).first.select_option('flansch')
        await s.locator('input[type=file]').set_input_files(files=[{'name': 'wandschnitt.json', 'mimeType': 'application/json', 'buffer': Path(datei).read_bytes()}])
        await ruhe(100)
        pruefe('Datei speichern und laden', (await modell())['rechtecke'][3]['x1'] == geaendert and 'form' not in await modell())
        await s.locator('input[type=file]').set_input_files(files=[{'name': 'falsch.json', 'mimeType': 'application/json', 'buffer': b'{"a": 1}'}])
        await s.locator('.ws-meldung', has_text='kein gültiges Modell').wait_for()
        pruefe('Falsche Datei wird gemeldet', 'kein gültiges Modell' in await s.locator('.ws-meldung').text_content() and (await modell())['rechtecke'][3]['x1'] == geaendert)

        # Das Bild bleibt stehen, wenn sich etwas ändert, sonst springt die Kante beim Ziehen unter dem Zeiger weg
        for breite in (1280, 1440, 1920):
            await s.set_viewport_size({'width': breite, 'height': 810})
            await laden('#vorlage=aussenwand')
            vorher = await s.locator('.ws-bild').bounding_box()
            await s.get_by_role('tab', name='Aufbau ändern').click() if breite < 1800 else None
            await feld('f3-x1').fill('400')
            await s.keyboard.press('Tab')
            await link_kopieren()
            pruefe(f'Bild springt nicht, Breite {breite}', vorher == await s.locator('.ws-bild').bounding_box(), await s.locator('.ws-meldung').text_content())

        # Andere Fensterbreite ohne Neuladen: das Bild zeichnet sich in der neuen Breite (ResizeObserver, eingepasst im nächsten Bild).
        # Bei 1100 px rutscht die Leiste unter das Bild, das Bild wird also breiter
        await s.set_viewport_size({'width': 1440, 'height': 810})
        await laden('#vorlage=aussenwand')
        vorher = await s.evaluate("document.querySelector('.ws-bild').clientWidth")
        await s.set_viewport_size({'width': 1100, 'height': 810})
        await ruhe(100)
        c = await s.evaluate("(() => { const c = document.querySelector('.ws-bild'); return [c.width, c.clientWidth]; })()")
        pruefe('Andere Fensterbreite: Bild passt sich an', c[1] != vorher and c[0] == c[1], [vorher, *c])

        # Schmales Fenster: nichts ragt seitlich heraus
        await s.set_viewport_size({'width': 390, 'height': 844})
        for n in ('balkonplatte', 'heizungsrohr', 'betonwand-sonne'):
            await laden('#vorlage=' + n)
            for reiter in ('Ergebnisse', 'Aufbau ändern'):
                await s.get_by_role('tab', name=reiter).click()
                mehr = await s.evaluate('document.documentElement.scrollWidth - innerWidth')
                pruefe(f'Handybreite, {n}, {reiter}', mehr <= 0, f'{mehr} px zu breit' if mehr > 0 else '')
        await s.set_viewport_size({'width': 1440, 'height': 810})

        # Wechsel zwischen hell und dunkel zeichnet das Bild neu
        await laden('#vorlage=aussenwand')
        bild = lambda: s.evaluate("document.querySelector('.ws-bild').toDataURL()")
        hell = await bild()
        await s.evaluate("document.body.style.setProperty('--kurs-text-2', '#a3b1ba'); document.body.setAttribute('data-md-color-scheme', 'slate')")
        await ruhe()
        pruefe('Hell/Dunkel: Bild wird neu gezeichnet', await bild() != hell)

        # Passwortsperre mit einem Testpasswort
        sperre['attribut'] = ' data-passwort="salz:%s"' % hashlib.sha256(b'salzprobe').hexdigest()
        await laden('#vorlage=aussenwand')
        pruefe('Sperre verdeckt das Werkzeug', await s.locator('.ws-bild').count() == 0)
        for wort, offen in (('falsch', 0), ('probe', 1)):
            await s.get_by_label('Passwort').fill(wort)
            await knopf('Öffnen').click()
            await ruhe(150)
            pruefe(f'Passwort „{wort}“', await s.locator('.ws-bild').count() == offen)

        pruefe('Keine Fehler in der Seite', not seitenfehler, '; '.join(seitenfehler))
        await browser.close()


asyncio.run(lauf())
print(f'\n{BROWSER}: ' + (f'{fehlgeschlagen} Test(s) fehlgeschlagen' if fehlgeschlagen else 'Alle Tests bestanden'))
sys.exit(1 if fehlgeschlagen else 0)
