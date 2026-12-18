// Browser-FEM (früher Wandschnitt 2D): Oberfläche der Seite werkzeuge/wandschnitt (Editor, Bild, Ergebnisse, Speichern).
// Einbinden: <div id="wandschnitt"></div>. Rechenkern in wandschnitt-loeser.js, Materialien und Vorlagen in wandschnitt-daten.js.
(function () {
  'use strict';

  // ANSYS-Legende: neun Bänder von Blau nach Rot (wie hero-anim.js)
  const BAENDER = [[0, 0, 255], [0, 178, 255], [0, 255, 255], [0, 255, 178], [0, 255, 0], [178, 255, 0], [255, 255, 0], [255, 178, 0], [255, 0, 0]];
  const SPEICHER = 'wandschnitt-modell', RASTER = 'wandschnitt-raster', ALLE = 'wandschnitt-alle';
  const ROLLEN = [['innen', 'innen'], ['aussen', 'außen'], ['sonstige', 'sonstige']];
  // Umgebungen: Tönung der Fläche [r, g, b, a] und Farbe der Kanten, nach der Richtung des Wärmestroms
  const TON = { hinein: [[229, 48, 9, 26], '#e53009'], hinaus: [[0, 158, 227, 33], '#009ee3'], ohne: [[135, 147, 154, 41], '#87939a'] };
  const NETZWEITEN = [2, 5, 10, 20, 50, 100, 200];
  const EIGENE_FARBEN = ['#eadff0', '#dfe8d2', '#f3dfc8', '#d6e3ee', '#ead2d2', '#dcd7c4'];
  const SCHRIFT = '"Source Sans Pro", Arial, sans-serif';
  const NUMMER_R = 9;                 // Halbmesser der Materialnummern im Bild, in Pixeln
  const de = (v, n) => (Number.isFinite(v) ? v.toFixed(n).replace(/^-(0(\.0*)?)$/, '$1').replace('.', ',').replace('-', '−') : '');
  const dz = v => de(v, Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 10 ? 2 : 3);
  const zahl = s => parseFloat(String(s).replace(',', '.'));
  const ganz = v => Math.round(v * 1000) / 1000;
  const stellen4 = v => (Math.abs(v) < 1 && Math.abs(v) >= 1e-6 ? +v.toPrecision(4) : ganz(v));      // im Zahlenfeld, kleine Werte mit vier gültigen Stellen
  const lam = v => String(stellen4(v)).replace('.', ',');
  const istKreis = r => r.form === 'kreis';
  const kasten = r => (istKreis(r) ? { x0: r.x - r.d / 2, x1: r.x + r.d / 2, y0: r.y - r.d / 2, y1: r.y + r.d / 2 } : r);

  const el = (tag, attrs, ...kinder) => fuellen(document.createElement(tag), attrs, kinder);
  const svg = (tag, attrs, ...kinder) => fuellen(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kinder);      // fürs Diagramm
  function fuellen(e, attrs, kinder) {
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kinder.flat(2)) if (c !== null && c !== undefined && c !== false) e.append(c);
    return e;
  }

  function starten(wurzel) {
    const L = window.WandschnittLoeser, D = window.WandschnittDaten;
    let modell = null, erg = null, iso = null, feld = null, nummerJe = null, vorlageId = '', geaendert = false;
    const opt = { baender: true, isolinien: true, nummern: true, netz: false, mass: 'aussen', pfad: 'T', raster: 1, gekoppelt: true };
    try { const r = +localStorage.getItem(RASTER); if ([1, 10, 100].includes(r)) opt.raster = r; } catch (e) { /* ohne Speicher gilt 1 mm */ }
    // folgen: nach jeder Änderung wieder das ganze Modell zeigen; aus, sobald jemand zoomt, verschiebt oder „Detail“ wählt
    const ansicht = { s: 1, ox: 0, oy: 0, w: 0, h: 0, folgen: true };
    const verlauf = [], aufgeklappt = new Set();
    let schonen = false;      // ein Link hat das eigene Modell abgelöst: im Speicher bleibt es, bis jemand etwas ändert
    let markiert = null, griff = null, griffUnter = null, druck = null, pfadZeiger = null;

    const stoffe = () => {
      const m = new Map(D.BIBLIOTHEK.map(s => [s.id, s]));
      modell.eigeneStoffe.forEach((s, k) => m.set(s.id, Object.assign({ eigen: true, gruppe: 'Eigene Materialien', quelle: 'eigener Wert', farbe: EIGENE_FARBEN[k % EIGENE_FARBEN.length] }, s)));
      return m;
    };
    const bereichVon = id => modell.bereiche.find(b => b.id === id);
    const vorlageVon = id => D.VORLAGEN.find(v => v.id === id);

    // ---------- Vorlagen zu Übungen ----------
    // Sie zeigen das Ergebnis der Übung und werden deshalb erst frei, wenn deren Selbsttest fertig ist: dieselbe Regel,
    // nach der die Kursseite die Lösung zeigt (checkAllQuestionsFinished in answer-checker.js). Nur didaktisch, kein Schutz.
    // Für Lehrende: ?alle=1 gibt in diesem Browser alles frei, ?alle=0 nimmt es zurück.
    let fragen = {};                  // assets/qcatalog.json: { '/…/Uebung-2:q0': { attempts, points } }
    const uebung = v => v.seite.includes('/03_Selbsttests/');
    function fertig(frage) {
      const lies = was => localStorage.getItem(`answer_${was}_${frage}`), best = JSON.parse(lies('best'));
      return (best && best.points > 0) || +lies('attempts') >= fragen[frage].attempts || lies('done') === '1';
    }
    function frei(v) {
      if (!uebung(v)) return true;
      try {
        const eigene = Object.keys(fragen).filter(q => q.includes(`/${v.seite.slice(0, -1)}:`));
        return localStorage.getItem(ALLE) === '1' || (eigene.length > 0 && eigene.every(fertig));
      } catch (e) { return false; }                             // Speicher gesperrt: dann kennt auch die Kursseite keinen Fortschritt
    }
    function freigeben() {
      for (const o of ui.vorlage.options) {
        const v = vorlageVon(o.value);
        if (v) { o.disabled = !frei(v); o.text = v.titel + (o.disabled ? ' (frei nach dem Selbsttest)' : ''); }
      }
    }
    const nochZu = v => melden(`${v.titel} (${v.gruppe.slice(0, 2)}): frei nach dem Selbsttest`, 10000);
    function tonVon(id) {
      const z = erg && erg.ok && erg.auswertung.find(q => q.id === id);
      return !z || Math.abs(z.strom) < 1e-6 ? TON.ohne : z.strom > 0 ? TON.hinein : TON.hinaus;
    }
    const tonFarbe = id => { const [r, g, b] = tonVon(id)[0]; return `rgba(${r}, ${g}, ${b}, .45)`; };

    // ---------- Gerüst ----------
    const ui = {};
    const knopf = (text, fn, attrs) => el('button', Object.assign({ type: 'button', onclick: fn }, attrs), text);
    const klein = (text, titel, fn, attrs) => knopf(text, fn, Object.assign({ class: 'ws-klein', title: titel, 'aria-label': titel }, attrs));
    const gruppiert = (liste, gruppe, eintrag) => Array.from(new Set(liste.map(gruppe)), g => el('optgroup', { label: g }, liste.filter(q => gruppe(q) === g).map(eintrag)));
    ui.vorlage = el('select', { 'aria-label': 'Vorlage', onchange: () => vorlageLaden(ui.vorlage.value) },
      el('option', { value: '', text: 'Vorlage wählen …' }), gruppiert(D.VORLAGEN, v => v.gruppe, v => el('option', { value: v.id, text: v.titel })));
    try { const alle = new URLSearchParams(location.search).get('alle'); if (alle) localStorage.setItem(ALLE, alle); } catch (e) { /* Speicher gesperrt */ }
    freigeben();
    const katalog = fetch('../../assets/qcatalog.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(k => { fragen = k; freigeben(); });
    for (const e of ['storage', 'pageshow']) window.addEventListener(e, freigeben);
    ui.seite = el('a', { class: 'ws-link', target: '_blank', rel: 'noopener' }, 'Zur Kursseite');
    ui.ursprung = knopf('Zurücksetzen', () => vorlageLaden(vorlageId), { title: 'Vorlage im Ausgangszustand laden' });
    ui.zurueck = knopf('Rückgängig', rueckgaengig, { title: 'Letzte Änderung zurücknehmen (Strg+Z)', disabled: true });
    ui.meldung = el('span', { class: 'ws-meldung', 'aria-live': 'polite' });
    ui.datei = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: jsonLaden });
    ui.text = el('span');
    // Aufgabenskizze der Kursseite unter dem Text; zugeklappt lädt das Bild gar nicht erst
    ui.skizzeBild = el('img', { alt: '', loading: 'lazy', decoding: 'async' });
    ui.skizzeLink = el('a', { target: '_blank', rel: 'noopener', title: 'Skizze groß in einem neuen Tab' }, ui.skizzeBild);
    ui.skizze = el('details', { class: 'ws-skizze', open: true }, el('summary', { text: 'Aufgabenskizze aus der Kursseite' }), ui.skizzeLink);
    ui.vorlagetext = el('div', { class: 'ws-vorlagetext' }, ui.text, ' ', ui.seite, ui.skizze);
    ui.legende = el('div', { class: 'ws-legende', 'aria-label': 'Farblegende Temperatur' });
    ui.nummern = el('div', { class: 'ws-nummern', 'aria-label': 'Materialnummern im Bild', hidden: true });
    ui.bild = el('canvas', { class: 'ws-bild', role: 'img', 'aria-label': 'Wandschnitt mit Temperaturfeld' });
    ui.detail = knopf('Detail', () => { ansicht.folgen = false; zeigen(detailKasten()); }, { title: 'Auf die wichtigste Stelle zoomen, zum Beispiel das Rohr' });
    ui.fehler = el('div', { class: 'ws-fehler', 'aria-live': 'polite', hidden: true });
    ui.status = el('div', { class: 'ws-status', 'aria-live': 'off' });
    ui.netz = el('select', { 'aria-label': 'Netzweite', onchange: () => aendern(() => { modell.netz = +ui.netz.value; }) });
    ui.raster = el('select', { 'aria-label': 'Raster beim Ziehen', title: 'Schrittweite beim Ziehen im Bild, wenn keine Kante in Reichweite ist',
      onchange: () => { opt.raster = +ui.raster.value; try { localStorage.setItem(RASTER, ui.raster.value); } catch (e) { /* dann gilt die Wahl bis zum Neuladen */ } } },
    [1, 10, 100].map(v => el('option', { value: v, text: `${v} mm` })));
    ui.raster.value = String(opt.raster);
    ui.grenze = el('input', { type: 'number', step: 'any', 'aria-label': 'Grenzlinie in °C', onchange: () => aendern(() => { const v = zahl(ui.grenze.value); modell.grenze = Number.isFinite(v) ? v : null; }) });
    const schalter = (key, text, title) => el('label', { title }, el('input', { type: 'checkbox', checked: opt[key], onchange: e => { opt[key] = e.target.checked; feld = null; zeichnen(); } }), text);
    ui.hilfe = el('ul', { class: 'ws-hilfe', hidden: true }, [
      'Kante ziehen: Kanten auf derselben Linie wandern gemeinsam, ebenso Kreise mit derselben Mitte. Ohne den Haken „Kanten gekoppelt“ unter dem Bild oder mit gedrückter Alt-Taste (Mac: Option) bewegt sich nur die Kante der Fläche, auf deren Seite der Zeiger steht.',
      'Einrasten beim Ziehen: Kanten, Kreise, Sonden und Pfadenden rasten an anderen Kanten, an Kreisen und an den Achsen ein, eine gestrichelte Hilfslinie zeigt die Linie. Sonst gilt das Raster unter dem Bild, mit Umschalt das zehnfache. Mit Strg (Mac: cmd) geht es frei.',
      'Kreis: an der Mitte ziehen verschiebt ihn, am Rand ziehen ändert den Durchmesser.',
      'Klick ins Material setzt eine Sonde. Sonden lassen sich ziehen.',
      'Pfad: in den Ergebnissen anlegen oder mit Umschalt von einer freien Stelle aus ziehen. Die Enden A und B lassen sich ziehen.',
      'Nach jeder Änderung zeigt das Bild wieder das ganze Modell. Nach Zoomen, Verschieben oder „Detail“ bleibt der Ausschnitt, bis Sie „Alles“ wählen.',
      'Freie Stelle ziehen verschiebt den Ausschnitt. Strg und Mausrad zoomt, auf dem Trackpad das Spreizen von zwei Fingern.',
      'Ränder: Rot heißt, dort strömt in Summe Wärme in das Bauteil, Blau heißt hinaus. Schraffiert heißt adiabat, also Schnitt, Symmetrie oder ein Spalt ohne Material: Dort fließt keine Wärme.',
    ].map(t => el('li', { text: t })));
    ui.ergebnisse = el('div', { class: 'ws-ergebnisse', role: 'tabpanel' });
    ui.schnitt = el('select', { 'aria-label': 'Art des Schnitts', onchange: () => aendern(() => { if (ui.schnitt.value) modell.form = 'rotation'; else delete modell.form; }, true) },
      el('option', { value: '', text: 'eben, je Meter Tiefe' }), el('option', { value: 'rotation', text: 'rotationssymmetrisch, x = Radius' }));
    ui.flaechen = el('div', { class: 'ws-liste' });
    ui.umgebungen = el('div', { class: 'ws-liste' });
    ui.stoffe = el('div', { class: 'ws-liste' });
    const karte = (titel, ...inhalt) => el('section', { class: 'ws-karte' }, el('div', { class: 'ws-kartentitel' }, titel), inhalt);
    const text = t => el('div', { class: 'ws-text', text: t }), achtung = t => el('div', { class: 'ws-text ws-achtung', text: t });
    const mm = v => `${String(ganz(v)).replace('.', ',').replace('-', '−')} mm`;
    ui.aufbau = el('div', { class: 'ws-aufbau', role: 'tabpanel' },
      karte('Flächen', el('label', { class: 'ws-feld' }, 'Schnitt', ui.schnitt), ui.flaechen,
        el('div', { class: 'ws-knoepfe' }, knopf('+ Rechteck', () => flaecheNeu()), knopf('+ Kreis', () => flaecheNeu('kreis'))),
        text('Maße in mm. Spätere Flächen überdecken frühere. Neue Flächen erscheinen in der Bildmitte, mit einem anderen Material als die Flächen darunter und daneben. Kreise wirken nur dort, wo schon ein Rechteck liegt. Kanten ins Leere sind adiabat. Die Materialwerte sind vorläufig und werden noch gegen die Normen geprüft.')),
      karte('Umgebungen (Randbedingungen)', ui.umgebungen,
        el('div', { class: 'ws-knoepfe' }, knopf('+ Umgebung', umgebungNeu)),
        text('Eine Umgebung wirkt an allen Materialkanten, die ihre Fläche berühren. Die Rolle innen oder außen brauchen nur f_Rsi und ψ.')),
      karte('Eigene Materialien', ui.stoffe, el('div', { class: 'ws-knoepfe' }, knopf('+ Eigenes Material', stoffNeu))));
    const tafeln = [['ergebnisse', 'Ergebnisse'], ['aufbau', 'Aufbau ändern']];
    ui.reiter = el('div', { class: 'ws-reiter', role: 'tablist' }, tafeln.map(([id, t]) => knopf(t, () => reiterWaehlen(id), { role: 'tab', 'data-tafel': id })));

    wurzel.textContent = '';
    wurzel.append(
      el('div', { class: 'ws-leiste' },
        el('label', {}, 'Vorlage', ui.vorlage), ui.ursprung, ui.zurueck,
        knopf('Leeres Modell', leerLaden), knopf('Link kopieren', linkKopieren), knopf('Datei speichern', jsonSpeichern, { title: 'Modell als JSON-Datei speichern' }),
        knopf('Datei laden', () => ui.datei.click(), { title: 'Modell aus einer JSON-Datei laden' }), ui.datei),
      el('div', { class: 'ws-haupt' },
        el('div', { class: 'ws-bildspalte' },
          el('div', { class: 'ws-bildrahmen' }, ui.legende,
            el('div', { class: 'ws-leinwand' }, ui.bild, ui.hilfe, ui.meldung,
              el('div', { class: 'ws-zoom' }, ui.detail, knopf('Alles', () => { ansicht.folgen = true; einpassen(); }, { title: 'Ganzes Modell zeigen, auch nach jeder Änderung' }),
                klein('−', 'Verkleinern', () => zoomen(1 / 1.5)), klein('+', 'Vergrößern', () => zoomen(1.5)))), ui.nummern),
          ui.fehler,
          el('div', { class: 'ws-statuszeile' }, ui.status,
            knopf('Bedienung', ev => { ui.hilfe.hidden = !ui.hilfe.hidden; ev.target.setAttribute('aria-expanded', String(!ui.hilfe.hidden)); }, { class: 'ws-klein', 'aria-expanded': 'false' })),
          el('div', { class: 'ws-anzeige' },
            schalter('baender', 'Temperaturbänder'), schalter('isolinien', 'Isothermen'), schalter('nummern', 'Materialnummern'), schalter('netz', 'Netz'),
            el('label', {}, 'Grenzlinie', ui.grenze, '°C'), el('label', {}, 'Netzweite', ui.netz), el('label', {}, 'Raster', ui.raster),
            schalter('gekoppelt', 'Kanten gekoppelt', 'Kanten auf derselben Linie wandern beim Ziehen gemeinsam. Ohne Haken bewegt sich nur die Kante der Fläche, auf deren Seite der Zeiger steht. Alt (Mac: Option) kehrt es für eine Bewegung um.'))),
        el('div', { class: 'ws-tafel' }, ui.vorlagetext, ui.reiter, ui.ergebnisse, ui.aufbau)));
    function reiterWaehlen(id) {
      for (const b of ui.reiter.children) b.setAttribute('aria-selected', String(b.dataset.tafel === id));
      for (const [t] of tafeln) ui[t].hidden = t !== id;
    }
    reiterWaehlen('ergebnisse');

    // ---------- Modell ändern ----------
    // Ab der ersten Änderung gilt der Link in der Adresse nicht mehr, sonst lädt ein Neuladen ihn wieder
    function linkVorbei() {
      schonen = false;
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    }
    // Stand vor einer Änderung für „Rückgängig“ merken, mit dem Ausschnitt
    function merken(ausLink) {
      if (!ausLink) linkVorbei();
      verlauf.push(JSON.stringify({ modell, vorlageId, geaendert, ansicht }));
      if (verlauf.length > 100) verlauf.shift();
    }
    // nurAnzeige: Sonden und Pfad ändern die Lösung nicht, dann wird nicht neu gerechnet (wichtig beim Ziehen)
    function aendern(fn, listenNeu, nurAnzeige) {
      merken();
      fn();
      nachAenderung(listenNeu, nurAnzeige);
    }
    function nachAenderung(listenNeu, nurAnzeige) {
      geaendert = true;
      if (!nurAnzeige) {
        neuRechnen = true;
        if (!griff) ansichtNachfuehren();             // beim Ziehen erst nach dem Loslassen, sonst liefe die Kante dem Zeiger davon
      }
      rechnenSpaeter(listenNeu);
    }
    let geplant = false, listenFaellig = false, neuRechnen = true;
    function rechnenSpaeter(listenNeu) {
      listenFaellig = listenFaellig || !!listenNeu;
      if (geplant) return;
      geplant = true;
      requestAnimationFrame(() => { geplant = false; rechnenJetzt(); });
    }
    function rechnenJetzt() {
      if (neuRechnen) {
        neuRechnen = false;
        try { erg = L.rechnen(modell, D.BIBLIOTHEK); }
        catch (e) { erg = { ok: false, fehler: ['Diese Anordnung lässt sich nicht rechnen. Verschieben Sie die letzte Fläche ein wenig oder nehmen Sie die Änderung zurück.'] }; }
        iso = null; feld = null; nummerJe = null;
      }
      pfadZeiger = null;
      if (listenFaellig) { listenFaellig = false; listen(); } else werteNachfuehren();
      kopfzeile();
      zeichnen();
      ergebnisse();
      speichernSpaeter();
    }
    function kopfzeile() {
      const v = vorlageVon(vorlageId);
      ui.vorlage.value = v ? vorlageId : '';
      ui.ursprung.disabled = !v || !geaendert;              // nur sperren, nicht ausblenden: die Leiste darf beim Ziehen nicht umbrechen
      ui.zurueck.disabled = !verlauf.length;
      ui.vorlagetext.hidden = !v;
      if (v) { ui.text.textContent = v.text; ui.seite.href = '../../' + v.seite; }
      const sk = v && v.skizze;
      ui.skizze.hidden = !sk;
      if (sk && ui.skizzeLink.dataset.bild !== sk.bild) {        // nur bei neuem Bild setzen, kopfzeile läuft bei jeder Änderung
        ui.skizzeLink.dataset.bild = sk.bild;
        ui.skizzeLink.href = ui.skizzeBild.src = '../../' + sk.bild;
        ui.skizzeBild.alt = sk.text;
      }
      ui.detail.hidden = !detailKasten();
      ui.netz.textContent = '';
      for (const n of Array.from(new Set(NETZWEITEN.concat(modell.netz))).sort((a, b) => a - b)) ui.netz.append(el('option', { value: n, text: `${ganz(n)} mm`.replace('.', ',') }));
      ui.netz.value = modell.netz;
      if (document.activeElement !== ui.grenze) ui.grenze.value = modell.grenze === null ? '' : modell.grenze;
      ui.schnitt.value = modell.form || '';
    }
    function setzen(m, id) {
      modell = D.normalisieren(m);
      vorlageId = id || '';
      geaendert = false;
      listenFaellig = true; neuRechnen = true;
      ansicht.folgen = !ausschnitt();                 // Vorlagen mit festem Ausschnitt (großer Boden) zeigen erst den Ausschnitt
      einpassen(ausschnitt(), true);
      rechnenJetzt();
    }
    function vorlageLaden(id) {
      const v = vorlageVon(id);
      if (!v) return;
      if (!frei(v)) { nochZu(v); return; }
      merken();
      setzen(v.modell(), id);
    }
    function leerLaden() {
      merken();
      setzen({ netz: 20, grenze: null, rechtecke: [], sonden: [], eigeneStoffe: [], bereiche: [
        { id: 'aussen', name: 'Außenluft', rolle: 'aussen', T: -5, h: 25, vorlage: 'rse004' },
        { id: 'raum', name: 'Raum', rolle: 'innen', T: 20, h: 1 / 0.13, vorlage: 'rsi013' }] }, '');
      reiterWaehlen('aufbau');
    }
    function rueckgaengig() {
      if (!verlauf.length) return;
      const s = JSON.parse(verlauf.pop()), breite = ansicht.w;
      griff = griffUnter = druck = markiert = null;
      linkVorbei();
      modell = s.modell; vorlageId = s.vorlageId; geaendert = s.geaendert;
      if (s.ansicht.w === breite) { Object.assign(ansicht, s.ansicht); ui.bild.style.height = ansicht.h + 'px'; } else { ansicht.folgen = true; einpassen(null, true); }
      listenFaellig = true; neuRechnen = true;
      rechnenJetzt();
    }
    document.addEventListener('keydown', ev => {
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z' && !/^(text|number)$/.test(ev.target.type || '')) { ev.preventDefault(); rueckgaengig(); }
    });
    // Neue Fläche in der Bildmitte. Liegt dort schon eine gleich große, rückt die neue rechts daneben. Ihr Material unterscheidet
    // sich von allen Materialflächen, die sie überdeckt oder berührt, denn das Bild zeigt nur Grenzen zwischen verschiedenen Materialien.
    const NEUE_STOFFE = { rechteck: ['ks1800', 'eps035', 'stb1', 'stahl'], kreis: ['stahl', 'pehd', 'eps035', 'ks1800'] };
    function flaecheNeu(form) {
      const b = sichtbar(), g = Math.max(1, Math.round(Math.min(b.x1 - b.x0, b.y1 - b.y0) / 5)), r = form ? g / 2 : g, y = Math.round((b.y0 + b.y1) / 2);
      const bei = x => ({ x0: x - r, x1: x + r, y0: y - r, y1: y + r }), gleich = (p, q) => ['x0', 'x1', 'y0', 'y1'].every(a => Math.abs(p[a] - q[a]) < 1e-6);
      let x = Math.round((b.x0 + b.x1) / 2);
      for (let n = 0; n < 100 && modell.rechtecke.some(q => gleich(kasten(q), bei(x))); n++) x += 2 * r;
      const k = bei(x), daneben = new Set(modell.rechtecke.filter(q => {
        const p = kasten(q), ix = Math.min(p.x1, k.x1) - Math.max(p.x0, k.x0), iy = Math.min(p.y1, k.y1) - Math.max(p.y0, k.y0);
        return q.art !== 'luft' && ix >= 0 && iy >= 0 && ix + iy > 0;     // überdeckt oder hat eine Kante gemeinsam, nicht nur eine Ecke
      }).map(q => q.stoff));
      const st = stoffe(), liste = NEUE_STOFFE[form ? 'kreis' : 'rechteck'];
      const inhalt = { art: 'material', stoff: liste.concat(Array.from(st.keys())).find(id => st.has(id) && !daneben.has(id)) || liste[0] };
      aendern(() => modell.rechtecke.push(form ? Object.assign({ form }, inhalt, { x, y, d: g }) : Object.assign(inhalt, k)), true);
    }
    const freieId = (liste, vorsilbe) => { let n = liste.length + 1; while (liste.some(q => q.id === vorsilbe + n)) n++; return n; };
    function umgebungNeu() {
      const n = freieId(modell.bereiche, 'b');
      aendern(() => modell.bereiche.push({ id: 'b' + n, name: 'Umgebung ' + n, rolle: 'sonstige', T: 20, h: 8, vorlage: 'frei', unendlich: false }), true);
    }
    function stoffNeu() {
      const n = freieId(modell.eigeneStoffe, 'eigen');
      aendern(() => modell.eigeneStoffe.push({ id: 'eigen' + n, name: 'Eigenes Material ' + n, lambda: 1 }), true);
    }

    // ---------- Listen im Reiter „Aufbau ändern“ ----------
    const listen = () => neuAufbauen(() => { listeFlaechen(); listeUmgebungen(); listeStoffe(); });
    // Nach dem Neuaufbau bekommt dasselbe Bedienelement den Fokus zurück (Schlüssel data-fokus), damit die Tabulatortaste weiterführt.
    // Eine angefangene Eingabe (offen) bleibt stehen; ohne sie zu schließen, übernähme der Browser sie beim Entfernen des Feldes.
    function neuAufbauen(fn) {
      const a = document.activeElement, key = a && wurzel.contains(a) ? a.dataset.fokus : null, eingabe = a && a.offen ? a.value : null;
      if (a) a.offen = false;
      fn();
      const neu = key && wurzel.querySelector(`[data-fokus="${key}"]`);
      if (!neu) return;
      if (neu !== a) {
        neu.focus({ preventScroll: true });
        if (eingabe !== null) neu.value = eingabe; else if (neu.select) neu.select();
      }
      neu.offen = eingabe !== null;
    }
    // Eingabefeld: übernimmt beim Verlassen oder mit der Eingabetaste, bis dahin ist die Eingabe offen
    function eingabefeld(key, attrs, uebernehmen) {
      const inp = el('input', Object.assign({ 'data-fokus': key }, attrs)), fertig = () => { if (inp.offen) { inp.offen = false; uebernehmen(); } };
      inp.addEventListener('input', () => { inp.offen = true; });
      inp.addEventListener('change', fertig);
      inp.addEventListener('blur', fertig);
      return inp;
    }
    // Zahlenfeld: lesen liefert den Wert aus dem Modell, schreiben setzt ihn (leer: auch null); die Liste wird dabei nicht neu aufgebaut
    function zahlenfeld(key, lesen, schreiben, { leer, listenNeu, nurAnzeige, ...attrs }) {
      const inp = eingabefeld(key, Object.assign({ type: 'number', step: 'any' }, attrs), () => {
        const v = zahl(inp.value);
        const erlaubt = Number.isFinite(v) ? !(inp.min !== '' && v < +inp.min) && !(inp.max !== '' && v > +inp.max) : leer;
        if (!erlaubt || v === lesen()) inp.nachfuehren();
        else aendern(() => schreiben(Number.isFinite(v) ? v : null), listenNeu, nurAnzeige);
      });
      inp.nachfuehren = () => {
        if (inp.offen) return;
        const v = lesen(), vorher = inp.value;
        inp.value = v === null || v === undefined ? '' : stellen4(v);
        if (inp.value !== vorher && inp === document.activeElement) inp.select();      // sonst hängt sich die nächste Eingabe hinten an
      };
      inp.nachfuehren();
      return inp;
    }
    function werteNachfuehren() {
      for (const inp of ui.aufbau.querySelectorAll('input[type="number"]')) inp.nachfuehren();
      for (const f of ui.aufbau.querySelectorAll('[data-umgebung]')) f.style.background = tonFarbe(f.dataset.umgebung);
    }
    const beschriftet = (t, ...teile) => el('label', { class: 'ws-feld' }, t, teile);
    function textfeld(key, objekt, label) {
      const inp = eingabefeld(key, { type: 'text', value: objekt.name, 'aria-label': label }, () => {
        const name = inp.value.trim();
        if (name && name !== objekt.name) aendern(() => { objekt.name = name; }, true); else inp.value = objekt.name;
      });
      return inp;
    }
    function auswahl(key, label, optionen, wert, schreiben) {
      const sel = el('select', { 'data-fokus': key, 'aria-label': label }, optionen);
      sel.value = wert;
      sel.addEventListener('change', () => aendern(() => schreiben(sel.value), true));
      return sel;
    }
    const entfernen = (titel, benutzt, fn) => (benutzt ? el('small', { text: 'in Benutzung' }) : klein('✕', titel, () => aendern(fn, true)));
    const zeile = (kopf, ...rest) => el('div', { class: 'ws-zeile' }, el('div', { class: 'ws-zeilenkopf' }, kopf), rest);

    // Nimmt Strahlung, Wärmestromdichte oder Wärmequelle wieder weg; steht noch kein Wert im Modell, klappt es nur zu
    function wegnehmen(objekt, felder, schluessel) {
      aufgeklappt.delete(schluessel);
      if (felder.some(f => f in objekt)) aendern(() => felder.forEach(f => { delete objekt[f]; }), true);
      else listen();
    }

    function listeFlaechen() {
      ui.flaechen.textContent = '';
      const st = stoffe(), liste = modell.rechtecke;
      const material = gruppiert(Array.from(st.values()).sort((a, b) => !!b.eigen - !!a.eigen), s => s.gruppe, s => el('option', { value: 's:' + s.id, text: `${s.name} (λ ${lam(s.lambda)})` }));
      const tauschen = (a, b) => { if (b >= 0 && b < liste.length) [liste[a], liste[b]] = [liste[b], liste[a]]; };
      liste.forEach((r, k) => {
        const luft = r.art === 'luft', kreis = istKreis(r), s = st.get(r.stoff), nr = `Fläche ${k + 1}`;
        const was = auswahl(`f${k}`, nr + ': Umgebung oder Material', [
          el('optgroup', { label: 'Umgebungen' }, modell.bereiche.map(b => el('option', { value: 'b:' + b.id, text: b.name }))), material.map(g => g.cloneNode(true))],
        luft ? 'b:' + r.bereich : 's:' + r.stoff, v => {
          if (v[0] === 'b') { r.art = 'luft'; r.bereich = v.slice(2); delete r.stoff; delete r.quelle; } else { r.art = 'material'; r.stoff = v.slice(2); delete r.bereich; }
        });
        if (s && !luft) was.title = `λ = ${lam(s.lambda)} W/(m·K), Quelle: ${s.quelle}`;
        // Läge „von“ hinter „bis“, wandert das andere Ende mit und die Breite bleibt: so lassen sich beide der Reihe nach eintippen
        const mass = (feldname, t) => zahlenfeld(`f${k}-${feldname}`, () => r[feldname], v => {
          const von = feldname[0] + '0', bis = feldname[0] + '1', breite = r[bis] - r[von];
          r[feldname] = v;
          if (!kreis && r[von] >= r[bis]) r[feldname === von ? bis : von] = ganz(feldname === von ? v + breite : v - breite);
        }, { 'aria-label': `${nr}: ${t}`, min: feldname === 'd' ? 0 : null });
        const quelleKey = `f${k}-quelle`, quelleZeigen = r.quelle || aufgeklappt.has(r);
        const z = zeile([
          el('span', { class: 'ws-nr', text: k + 1 }),
          el('span', { class: 'ws-farbe' + (kreis ? ' ws-rund' : ''), 'data-umgebung': luft ? r.bereich : null, style: `background: ${luft ? tonFarbe(r.bereich) : s ? s.farbe : '#dddddd'}` }), was,
          el('span', { class: 'ws-zeilenknoepfe' }, klein('⌖', nr + ' heranzoomen', () => { const q = kasten(r), rand = 0.15 * Math.max(q.x1 - q.x0, q.y1 - q.y0); zeigen({ x0: q.x0 - rand, x1: q.x1 + rand, y0: q.y0 - rand, y1: q.y1 + rand }); }),
            klein('↑', nr + ' früher zeichnen', () => aendern(() => tauschen(k, k - 1), true), { disabled: !k }),
            klein('↓', nr + ' später zeichnen (überdeckt mehr)', () => aendern(() => tauschen(k, k + 1), true), { disabled: k === liste.length - 1 }),
            klein('✕', nr + ' löschen', () => aendern(() => liste.splice(k, 1), true)))],
        el('div', { class: 'ws-felder' },
          kreis ? [beschriftet('Mitte x', mass('x', 'x der Mitte')), beschriftet('y', mass('y', 'y der Mitte')), beschriftet('Ø', mass('d', 'Durchmesser'))]
            : [el('span', { class: 'ws-feld' }, 'x', mass('x0', 'x von'), 'bis', mass('x1', 'x bis')), el('span', { class: 'ws-feld' }, 'y', mass('y0', 'y von'), 'bis', mass('y1', 'y bis'))],
          luft ? null : quelleZeigen
            ? [beschriftet('Wärmequelle', zahlenfeld(quelleKey, () => r.quelle || null, v => { if (v) r.quelle = v; else delete r.quelle; }, { leer: true, 'aria-label': nr + ': Wärmequelle in W/m³', title: 'In Mechanical: Internal Heat Generation' }), 'W/m³'),
              klein('✕', nr + ': Wärmequelle entfernen', () => wegnehmen(r, ['quelle'], r), { 'data-fokus': quelleKey + '-knopf' })]
            : klein('+ Quelle', nr + ': Wärmequelle in W/m³ eingeben', () => { aufgeklappt.add(r); listen(); wurzel.querySelector(`[data-fokus="${quelleKey}"]`).focus(); }, { 'data-fokus': quelleKey + '-knopf' })));
        z.addEventListener('mouseenter', () => { markiert = r; zeichnen(); });
        z.addEventListener('mouseleave', () => { markiert = null; zeichnen(); });
        ui.flaechen.append(z);
      });
      if (!liste.length) ui.flaechen.append(text('Noch keine Fläche. Beginnen Sie mit einem Rechteck und legen Sie daneben ein zweites, dessen Füllung eine Umgebung ist.'));
    }

    function listeUmgebungen() {
      ui.umgebungen.textContent = '';
      const benutzt = new Set(modell.rechtecke.filter(r => r.art === 'luft').map(r => r.bereich));
      modell.bereiche.forEach((b, k) => {
        const norm = D.NORMWERTE.find(n => n.id === b.vorlage);
        const rand = auswahl(`u${k}-rand`, `${b.name}: Randbedingung`, [
          el('option', { value: 'frei', text: 'α eingeben' }), D.NORMWERTE.map(n => el('option', { value: n.id, text: n.name, title: n.quelle })),
          el('option', { value: 'fest', text: 'feste Temperatur (α → ∞)' })],
        b.unendlich ? 'fest' : norm ? b.vorlage : 'frei', v => {
          b.unendlich = v === 'fest';
          b.vorlage = b.unendlich ? 'frei' : v;
          const n = D.NORMWERTE.find(q => q.id === v);
          if (n) b.h = 1 / n.R;
          if (b.unendlich) { delete b.eps; delete b.Ts; delete b.q; }
        });
        const mehr = art => !b.unendlich && (b[art] || aufgeklappt.has(b.id + art));
        // „+“ und „✕“ teilen sich den Schlüssel data-fokus: nach dem Wegnehmen steht der Fokus wieder auf „+“
        const dazu = (art, t, titel) => klein(t, titel, () => { aufgeklappt.add(b.id + art); listen(); wurzel.querySelector(`[data-fokus="u${k}-${art}"]`).focus(); }, { 'data-fokus': `u${k}-${art}-knopf` });
        const weg = (art, felder, was) => klein('✕', `${b.name}: ${was} entfernen`, () => wegnehmen(b, felder, b.id + art), { 'data-fokus': `u${k}-${art}-knopf` });
        const setzenOderWeg = art => v => { if (v) b[art] = v; else delete b[art]; };
        ui.umgebungen.append(zeile([
          el('span', { class: 'ws-farbe', 'data-umgebung': b.id, style: `background: ${tonFarbe(b.id)}` }), textfeld(`u${k}-name`, b, 'Name der Umgebung'),
          beschriftet('Rolle', auswahl(`u${k}-rolle`, `${b.name}: Rolle`, ROLLEN.map(([v, t]) => el('option', { value: v, text: t })), b.rolle, v => { b.rolle = v; })),
          el('span', { class: 'ws-zeilenknoepfe' }, entfernen(`Umgebung ${b.name} löschen`, benutzt.has(b.id), () => modell.bereiche.splice(k, 1)))],
        el('div', { class: 'ws-felder' },
          beschriftet('T', zahlenfeld(`u${k}-T`, () => b.T, v => { b.T = v; }, { 'aria-label': `${b.name}: Temperatur in °C`, title: 'In Mechanical: Ambient Temperature' }), '°C'), rand,
          b.unendlich ? null : beschriftet('α', zahlenfeld(`u${k}-h`, () => b.h, v => { b.h = v; }, { min: 0, disabled: !!norm, 'aria-label': `${b.name}: Wärmeübergangskoeffizient α`, title: 'In Mechanical: Film Coefficient' }), 'W/(m²·K)')),
        mehr('eps') ? el('div', { class: 'ws-felder' },
          beschriftet('Strahlung: ε', zahlenfeld(`u${k}-eps`, () => b.eps || null, setzenOderWeg('eps'), { min: 0, max: 1, leer: true, 'aria-label': `${b.name}: Emissionsgrad ε der Oberfläche`, title: 'In Mechanical: Radiation, Emissivity' })),
          beschriftet('zu Flächen mit', zahlenfeld(`u${k}-Ts`, () => (Number.isFinite(b.Ts) ? b.Ts : b.T), v => { if (v === null || v === b.T) delete b.Ts; else b.Ts = v; }, { leer: true, 'aria-label': `${b.name}: Temperatur der umgebenden Flächen` }), '°C'), weg('eps', ['eps', 'Ts'], 'Strahlung')) : null,
        mehr('eps') && norm ? el('div', { class: 'ws-text ws-achtung', text: `${norm.name.replace(/^.*(R_s[ie]).*$/, '$1')} enthält die Strahlung schon. Mit ε zählt sie doppelt: lieber „α eingeben“ wählen.` }) : null,
        mehr('q') ? el('div', { class: 'ws-felder' },
          beschriftet('Wärmestromdichte', zahlenfeld(`u${k}-q`, () => b.q || null, setzenOderWeg('q'), { leer: true, 'aria-label': `${b.name}: Wärmestromdichte in das Bauteil`, title: 'In Mechanical: Heat Flux' }), 'W/m² in das Bauteil'), weg('q', ['q'], 'Wärmestromdichte')) : null,
        b.unendlich || (mehr('eps') && mehr('q')) ? null : el('div', { class: 'ws-felder' },
          mehr('eps') ? null : dazu('eps', '+ Strahlung', `${b.name}: Strahlung zur Umgebung dazunehmen`),
          mehr('q') ? null : dazu('q', '+ Wärmestromdichte', `${b.name}: Wärmestromdichte dazunehmen, zum Beispiel Sonne`))));
      });
    }

    function listeStoffe() {
      ui.stoffe.textContent = '';
      const benutzt = new Set(modell.rechtecke.filter(r => r.art !== 'luft').map(r => r.stoff));
      modell.eigeneStoffe.forEach((s, k) => ui.stoffe.append(zeile([
        textfeld(`s${k}-name`, s, 'Name des Materials'),
        beschriftet('λ', zahlenfeld(`s${k}-l`, () => s.lambda, v => { if (v > 0) s.lambda = v; }, { listenNeu: true, min: 0, 'aria-label': `${s.name}: Wärmeleitfähigkeit λ` }), 'W/(m·K)'),
        el('span', { class: 'ws-zeilenknoepfe' }, entfernen(`${s.name} löschen`, benutzt.has(s.id), () => modell.eigeneStoffe.splice(k, 1)))])));
      if (!modell.eigeneStoffe.length) ui.stoffe.append(text('Noch keine. Die Auswahl oben enthält die üblichen Baustoffe.'));
    }

    // ---------- Ansicht ----------
    function huelle() {
      const r = modell.rechtecke.filter(q => !istKreis(q)), k = (r.length ? r : modell.rechtecke).map(kasten);
      if (!k.length) return { x0: 0, x1: 1000, y0: 0, y1: 1000 };
      return { x0: Math.min(...k.map(q => q.x0)), x1: Math.max(...k.map(q => q.x1)), y0: Math.min(...k.map(q => q.y0)), y1: Math.max(...k.map(q => q.y1)) };
    }
    // Startansicht einer Vorlage, wenn sie nicht das ganze Modell zeigt
    function ausschnitt() {
      const v = vorlageVon(vorlageId);
      if (!v || !v.ausschnitt) return null;
      const [x0, x1, y0, y1] = v.ausschnitt;
      return { x0, x1, y0, y1 };
    }
    // Wichtigste Stelle für „Detail“: alle Kreise mit Rand, sonst die Startansicht
    function detailKasten() {
      const k = modell.rechtecke.filter(istKreis).map(kasten);
      if (!k.length) return ausschnitt();
      const x0 = Math.min(...k.map(q => q.x0)), x1 = Math.max(...k.map(q => q.x1)), y0 = Math.min(...k.map(q => q.y0)), y1 = Math.max(...k.map(q => q.y1));
      const rand = 0.4 * Math.max(x1 - x0, y1 - y0);
      return { x0: x0 - rand, x1: x1 + rand, y0: y0 - rand, y1: y1 + rand };
    }
    const sichtbar = () => ({ x0: invX(0), x1: invX(ansicht.w), y0: invY(ansicht.h), y1: invY(0) });
    function zeigen(b, still) {
      const rand = 22, bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
      ansicht.s = Math.min((ansicht.w - 2 * rand) / bw, (ansicht.h - 2 * rand) / bh);
      ansicht.ox = (ansicht.w - ansicht.s * bw) / 2 - ansicht.s * b.x0;
      ansicht.oy = (ansicht.h + ansicht.s * bh) / 2 + ansicht.s * b.y0;
      feld = null;
      if (!still) zeichnen();
    }
    // Bildhöhe nach dem Seitenverhältnis, aber so, dass das Bild mit der Anzeigeleiste darunter ohne Scrollen in das Fenster passt
    function einpassen(kastenNeu, still) {
      const b = kastenNeu || huelle();
      const w = Math.max(240, ui.bild.clientWidth || 600), oben = ui.bild.closest('.ws-haupt').getBoundingClientRect().top + window.scrollY;
      const hoechstens = Math.max(380, Math.min(760, (window.innerHeight || 900) - oben - 78));
      const h = Math.round(Math.min(Math.max(w * Math.max(1, b.y1 - b.y0) / Math.max(1, b.x1 - b.x0), 320), hoechstens));
      ui.bild.style.height = h + 'px';
      ansicht.w = w; ansicht.h = h;
      zeigen(b, still);
    }
    // Nach einer Änderung der Flächen: mit „folgen“ wieder das ganze Modell zeigen. Sonst bleibt der Ausschnitt und wächst nur,
    // wenn eine geänderte oder neue Fläche vorher ganz zu sehen war und es jetzt nicht mehr ist.
    function ansichtNachfuehren() {
      if (!ansicht.w) return;
      if (ansicht.folgen) { einpassen(null, true); return; }
      const v = sichtbar(), vorher = verlauf.length ? JSON.parse(verlauf[verlauf.length - 1]).modell.rechtecke : [];
      const drin = k => k.x0 >= v.x0 - 1e-6 && k.x1 <= v.x1 + 1e-6 && k.y0 >= v.y0 - 1e-6 && k.y1 <= v.y1 + 1e-6;
      const gleich = new Set(vorher.map(r => JSON.stringify(r)));
      const b = Object.assign({}, v);
      let wachsen = false;
      modell.rechtecke.forEach((r, i) => {
        const k = kasten(r);
        if (gleich.has(JSON.stringify(r)) || drin(k) || (vorher[i] && !drin(kasten(vorher[i])))) return;
        b.x0 = Math.min(b.x0, k.x0); b.x1 = Math.max(b.x1, k.x1); b.y0 = Math.min(b.y0, k.y0); b.y1 = Math.max(b.y1, k.y1);
        wachsen = true;
      });
      if (wachsen) zeigen(b, true);
    }
    function zoomen(f, px = ansicht.w / 2, py = ansicht.h / 2) {
      ansicht.folgen = false;
      const x = invX(px), y = invY(py);
      ansicht.s = Math.min(400, Math.max(0.01, ansicht.s * f));
      ansicht.ox = px - x * ansicht.s; ansicht.oy = py + y * ansicht.s;
      feld = null;
      zeichnen();
    }
    const X = x => ansicht.ox + x * ansicht.s, Y = y => ansicht.oy - y * ansicht.s;
    const invX = px => (px - ansicht.ox) / ansicht.s, invY = py => (ansicht.oy - py) / ansicht.s;
    const farbeVar = (name, ersatz) => getComputedStyle(wurzel).getPropertyValue(name).trim() || ersatz;

    // Nachkommastellen, mit denen sich die neun Stufen der Legende unterscheiden
    const stufenStellen = () => Math.max(1, Math.min(4, Math.ceil(-Math.log10((erg.tMax - erg.tMin) / 9 || 1))));
    function bandVon(T) {
      if (!(erg.tMax > erg.tMin)) return 4;
      return Math.max(0, Math.min(8, Math.floor((T - erg.tMin) / (erg.tMax - erg.tMin) * 9 + 1e-6)));      // Zugabe gegen Rundungsrauschen auf der Bandgrenze
    }

    // Feld in Bildschirmauflösung: jede Pixelmitte aus den Knoten, Farbe nach Band oder Material, Umgebungen getönt
    function feldBild() {
      const w = Math.round(ansicht.w), h = Math.round(ansicht.h);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d'), img = g.createImageData(w, h), px = img.data, welche = new Int16Array(w * h);      // welche: Material je Pixel, Nummer in stoffListe + 1
      const { xs, ys, NX, EX, art, T, stoffDer, bereichDer } = erg;
      const ci = new Int32Array(w), cf = new Float64Array(w);
      for (let p = 0; p < w; p++) {
        const x = invX(p + 0.5), i = L.zelleBei(xs, x);
        ci[p] = i;
        cf[p] = i < 0 ? 0 : (x - xs[i]) / (xs[i + 1] - xs[i]);
      }
      const st = stoffe(), farben = erg.stoffListe.map(s => {
        const f = ((st.get(s.id) || s).farbe || '#dddddd').replace('#', '');
        return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16), 255];
      });
      const toene = erg.bereiche.map(b => tonVon(b.id)[0]);
      const setzen = (o, f) => { px[o] = f[0]; px[o + 1] = f[1]; px[o + 2] = f[2]; px[o + 3] = f.length > 3 ? f[3] : 255; };
      for (let q = 0; q < h; q++) {
        const y = invY(q + 0.5), j = L.zelleBei(ys, y);
        if (j < 0) continue;
        const fy = (y - ys[j]) / (ys[j + 1] - ys[j]);
        for (let p = 0; p < w; p++) {
          const i = ci[p], z = i < 0 ? 0 : art[i + j * EX];
          if (z === 1) {
            const k = i + j * NX, fx = cf[p];
            welche[q * w + p] = stoffDer[i + j * EX] + 1;
            setzen(4 * (q * w + p), opt.baender ? BAENDER[bandVon((1 - fy) * ((1 - fx) * T[k] + fx * T[k + 1]) + fy * ((1 - fx) * T[k + NX] + fx * T[k + NX + 1]))] : farben[stoffDer[i + j * EX]]);
          } else if (z === 2) setzen(4 * (q * w + p), toene[bereichDer[i + j * EX]]);
        }
      }
      // Von Kreisen geschnittene Zellen dreiecksweise
      for (const teile of erg.stuecke.values()) for (const st of teile) if (st.art) for (const [a, b, d] of st.dreiecke) {
        const ax = X(erg.X[a]), ay = Y(erg.Y[a]), bx = X(erg.X[b]) - ax, by = Y(erg.Y[b]) - ay, dx = X(erg.X[d]) - ax, dy = Y(erg.Y[d]) - ay, D = bx * dy - dx * by;
        if (!D) continue;
        const p0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, dx) - 0.5)), p1 = Math.min(w - 1, Math.floor(ax + Math.max(0, bx, dx) - 0.5));
        const q0 = Math.max(0, Math.ceil(ay + Math.min(0, by, dy) - 0.5)), q1 = Math.min(h - 1, Math.floor(ay + Math.max(0, by, dy) - 0.5));
        for (let q = q0; q <= q1; q++) for (let p = p0; p <= p1; p++) {
          const x = p + 0.5 - ax, y = q + 0.5 - ay, u = (x * dy - dx * y) / D, v = (bx * y - x * by) / D;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          setzen(4 * (q * w + p), st.art === 2 ? toene[st.nr] : opt.baender ? BAENDER[bandVon(T[a] + u * (T[b] - T[a]) + v * (T[d] - T[a]))] : farben[st.nr]);
          welche[q * w + p] = st.art === 1 ? st.nr + 1 : 0;
        }
      }
      g.putImageData(img, 0, 0);
      c.welche = welche;
      return c;
    }

    function isolinienHolen() {
      if (iso) return iso;
      iso = [];
      if (erg.tMax > erg.tMin) for (let k = 1; k < 9; k++) { const w = erg.tMin + k * (erg.tMax - erg.tMin) / 9; iso.push({ w, seg: L.isolinie(erg, w) }); }
      if (modell.grenze !== null && modell.grenze > erg.tMin && modell.grenze < erg.tMax) iso.push({ w: modell.grenze, grenze: true, seg: L.isolinie(erg, modell.grenze) });
      return iso;
    }

    // ---------- Zeichnen ----------
    // belegt: Kästen [x0, y0, x1, y1] von Beschriftungen, damit sich keine zwei überdecken
    const passt = (k, belegt) => k[0] >= 2 && k[1] >= 2 && k[2] <= ansicht.w - 2 && k[3] <= ansicht.h - 2 && !belegt.some(b => k[0] < b[2] && k[2] > b[0] && k[1] < b[3] && k[3] > b[1]);
    function schreiben(g, t, x, y, farbe, ohneHof) {
      if (!ohneHof) { g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(255, 255, 255, .92)'; g.strokeText(t, x, y); }
      g.fillStyle = farbe; g.fillText(t, x, y);
    }
    function umriss(g, r) {
      g.beginPath();
      if (istKreis(r)) g.arc(X(r.x), Y(r.y), r.d / 2 * ansicht.s, 0, 2 * Math.PI);
      else g.rect(X(r.x0), Y(r.y1), (r.x1 - r.x0) * ansicht.s, (r.y1 - r.y0) * ansicht.s);
    }
    function strecken(g, seg) {
      g.beginPath();
      for (const s of seg) { g.moveTo(X(s[0]), Y(s[1])); g.lineTo(X(s[2]), Y(s[3])); }
      g.stroke();
    }

    function zeichnen() {
      if (!modell || !ansicht.w) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), b = ui.bild;
      const w = Math.round(ansicht.w), h = Math.round(ansicht.h);
      if (b.width !== Math.round(w * dpr) || b.height !== Math.round(h * dpr)) { b.width = Math.round(w * dpr); b.height = Math.round(h * dpr); }
      const g = b.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const text2 = farbeVar('--kurs-text-2', '#566166'), akzent = farbeVar('--kurs-accent', '#009ee3'), warn = farbeVar('--kurs-c-warn', '#e53009');
      const zoom = ui.detail.parentElement, belegt = [[zoom.offsetLeft - 4, 0, w, zoom.offsetTop + zoom.offsetHeight + 4]];
      const schild = griff && griffSchild(g);
      if (schild) belegt.push(schild.k);
      if (erg && erg.ok) {
        raender(g, text2);                       // unter dem Feld: zu sehen ist nur die Seite außerhalb des Materials
        if (!feld) feld = feldBild();
        g.imageSmoothingEnabled = false;
        g.drawImage(feld, 0, 0, w, h);
        // Kanten des Modells dünn; Grenzen zwischen zwei Materialien als weiße Fuge, damit sie sich vom Farbbild und den dunklen Isothermen abheben
        const kanten = [], zwischen = [];
        for (const [p, q, art] of erg.grenzen) (art === -2 ? zwischen : kanten).push([erg.X[p], erg.Y[p], erg.X[q], erg.Y[q]]);
        g.lineCap = 'round';
        g.lineWidth = 3; g.strokeStyle = '#ffffff';
        strecken(g, zwischen);
        g.lineCap = 'butt';
        g.lineWidth = 1.2; g.strokeStyle = 'rgba(20, 28, 32, .8)';
        strecken(g, kanten);
        if (opt.netz) netzZeichnen(g);
        const I = opt.isolinien && opt.baender ? isolinienHolen() : [];
        for (const st of I) {
          g.lineWidth = st.grenze ? 2.4 : 1; g.strokeStyle = st.grenze ? warn : 'rgba(0, 0, 0, .55)';
          if (st.grenze) g.setLineDash([7, 4]);
          strecken(g, st.seg);
          g.setLineDash([]);
        }
        if (erg.rotation) drehachse(g, text2, belegt);
        if (modell.pfad) pfadZeichnen(g, belegt, akzent);
        markenZeichnen(g, belegt);
        umgebungsnamen(g, text2, belegt);
        ui.bild.dataset.nummern = opt.nummern ? nummernZeichnen(g, belegt) : '[]';
        isothermenBeschriften(g, I, warn, belegt);
      } else {
        ui.bild.dataset.nummern = '[]';
        // Ohne Rechnung (Fehler im Modell) wenigstens die Flächen zeigen
        const st = stoffe();
        for (const r of modell.rechtecke) {
          g.fillStyle = r.art === 'luft' ? 'rgba(135, 147, 154, .16)' : (st.get(r.stoff) || {}).farbe || '#dddddd';
          umriss(g, r); g.fill();
          g.lineWidth = 1; g.strokeStyle = 'rgba(20, 28, 32, .8)';
          if (r.art !== 'luft') g.stroke();
        }
      }
      if (markiert) flaecheZeigen(g, markiert, akzent);
      if (griff || griffUnter) griffZeichnen(g, griff || griffUnter, akzent);
      if (griff && griff.hilfe) hilfslinien(g, griff.hilfe, akzent);
      if (schild) {
        const [x0, y0, x1, y1] = schild.k;
        g.fillStyle = '#ffffff'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.lineWidth = 1.5; g.strokeStyle = akzent; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
        g.font = `700 12px ${SCHRIFT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
        schreiben(g, schild.t, x0 + 6, (y0 + y1) / 2 + 0.5, '#1b2327', true);
      }
      legende();
      nummernListe();
    }
    // Ränder außerhalb des Materials: farbiges Band, wo eine Umgebung wirkt, Schraffur an adiabaten Kanten (nicht an der Drehachse)
    function raender(g, farbe) {
      const zuege = new Map();                                // Farbe → Pfad; einzeln gezeichnete Teilstücke hätten feine Lücken
      const zug = f => { if (!zuege.has(f)) zuege.set(f, new Path2D()); return zuege.get(f); };
      for (const [a, b, art] of erg.grenzen) {
        const x0 = X(erg.X[a]), y0 = Y(erg.Y[a]), x1 = X(erg.X[b]), y1 = Y(erg.Y[b]);
        if (art === -2 || (art === -1 && erg.rotation && erg.X[a] < 1e-6 && erg.X[b] < 1e-6)) continue;
        if (Math.max(x0, x1) < -8 || Math.min(x0, x1) > ansicht.w + 8 || Math.max(y0, y1) < -8 || Math.min(y0, y1) > ansicht.h + 8) continue;
        if (art >= 0) { const z = zug(tonVon(erg.bereiche[art].id)[1]); z.moveTo(x0, y0); z.lineTo(x1, y1); } else {
          const senkrecht = Math.abs(x1 - x0) < Math.abs(y1 - y0), [u, v] = senkrecht ? [Math.min(y0, y1), Math.max(y0, y1)] : [Math.min(x0, x1), Math.max(x0, x1)];
          for (let t = Math.ceil(Math.max(u, -8) / 8) * 8; t < Math.min(v, Math.max(ansicht.w, ansicht.h) + 8); t += 8) {
            const x = senkrecht ? x0 : t, y = senkrecht ? t : y0;
            zug('').moveTo(x - 6, y + 6); zug('').lineTo(x + 6, y - 6);
          }
        }
      }
      for (const [f, z] of zuege) { g.lineWidth = f ? 6 : 1; g.strokeStyle = f || farbe; g.stroke(z); }
    }
    function netzZeichnen(g) {
      const { xs, ys, EX, EY, art } = erg;
      g.beginPath();
      for (let j = 0; j < EY; j++) for (let i = 0; i < EX; i++) {
        if (art[i + j * EX] === 1) g.rect(X(xs[i]), Y(ys[j + 1]), (xs[i + 1] - xs[i]) * ansicht.s, (ys[j + 1] - ys[j]) * ansicht.s);
      }
      for (const teile of erg.stuecke.values()) for (const st of teile) if (st.art === 1) for (const n of st.dreiecke) {
        n.forEach((k, i) => (i ? g.lineTo(X(erg.X[k]), Y(erg.Y[k])) : g.moveTo(X(erg.X[k]), Y(erg.Y[k]))));
        g.closePath();
      }
      g.lineWidth = 0.5; g.strokeStyle = 'rgba(0, 0, 0, .45)'; g.stroke();
    }
    function drehachse(g, farbe, belegt) {
      const x = X(0);
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ansicht.h);
      g.lineWidth = 1.2; g.strokeStyle = farbe; g.setLineDash([14, 4, 2, 4]); g.stroke(); g.setLineDash([]);
      g.font = `600 12px ${SCHRIFT}`; g.textAlign = 'right'; g.textBaseline = 'middle';
      const k = [x - 8 - g.measureText('Drehachse').width, 6, x - 4, 22];
      if (passt(k, belegt)) { belegt.push(k); schreiben(g, 'Drehachse', x - 6, 14, farbe, true); }
    }
    // Punkt mit Beschriftung; die Beschriftung nimmt die erste freie Lage (rechts oben, links oben, rechts unten, links unten)
    function marke(g, x, y, t, farbe, belegt) {
      const px = X(x), py = Y(y);
      if (px < -5 || py < -5 || px > ansicht.w + 5 || py > ansicht.h + 5) return;
      g.beginPath(); g.arc(px, py, 4.5, 0, 2 * Math.PI);
      g.fillStyle = farbe; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke();
      g.font = `600 12px ${SCHRIFT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
      const tw = g.measureText(t).width;
      const lagen = [[9, -11], [-9 - tw, -11], [9, 11], [-9 - tw, 11]].map(([dx, dy]) => [px + dx - 2, py + dy - 8, px + dx + tw + 2, py + dy + 8]);
      const k = lagen.find(l => passt(l, belegt)) || lagen[0];
      belegt.push(k, [px - 6, py - 6, px + 6, py + 6]);
      schreiben(g, t, k[0] + 2, k[1] + 8, '#1b2327');
    }
    // Pfad: Strecke mit hellem Rand, die Enden A und B wie Sonden; dazu die Stelle, auf die im Diagramm der Zeiger zeigt
    function pfadZeichnen(g, belegt, akzent) {
      const p = modell.pfad;
      g.save();
      g.beginPath(); g.moveTo(X(p.x0), Y(p.y0)); g.lineTo(X(p.x1), Y(p.y1));
      g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(255, 255, 255, .9)'; g.stroke();
      g.lineWidth = 2; g.strokeStyle = '#1b2327'; g.stroke();
      g.restore();
      // Die Strecke in Stücken als belegt melden: Namen und Isothermenwerte stehen dann neben dem Pfad statt darauf
      const ax = X(p.x0), ay = Y(p.y0), bx = X(p.x1), by = Y(p.y1), n = Math.min(5000, Math.ceil(Math.hypot(bx - ax, by - ay) / 40) || 1);
      for (let i = 0; i < n; i++) {
        const xa = ax + (bx - ax) * i / n, ya = ay + (by - ay) * i / n, xb = ax + (bx - ax) * (i + 1) / n, yb = ay + (by - ay) * (i + 1) / n;
        const k = [Math.min(xa, xb) - 4, Math.min(ya, yb) - 4, Math.max(xa, xb) + 4, Math.max(ya, yb) + 4];
        if (k[2] > 0 && k[0] < ansicht.w && k[3] > 0 && k[1] < ansicht.h) belegt.push(k);
      }
      marke(g, p.x0, p.y0, 'A', '#1b2327', belegt);
      marke(g, p.x1, p.y1, 'B', '#1b2327', belegt);
      if (pfadZeiger) {
        g.beginPath(); g.arc(X(pfadZeiger.x), Y(pfadZeiger.y), 6.5, 0, 2 * Math.PI);
        g.lineWidth = 3; g.strokeStyle = akzent; g.stroke();
      }
    }
    function markenZeichnen(g, belegt) {
      for (const s of modell.sonden) belegt.push([X(s.x) - 6, Y(s.y) - 6, X(s.x) + 6, Y(s.y) + 6]);      // zuerst alle Punkte: kein Text liegt auf der Sonde daneben
      for (const s of modell.sonden) {
        const p = L.sonde(erg, s.x, s.y);
        marke(g, s.x, s.y, p ? `${s.name}: ${de(p.T, 2)} °C` : `${s.name}: kein Material`, '#1b2327', belegt);
      }
      // Kleinste Oberflächentemperatur je Innenraum, außer eine Sonde sitzt schon dort oder sie ist überall gleich
      for (const z of erg.auswertung) {
        if (z.rolle !== 'innen' || z.tMax - z.tMin < 0.005 || modell.sonden.some(s => Math.abs(s.x - z.ortMin[0]) < 1 && Math.abs(s.y - z.ortMin[1]) < 1)) continue;
        marke(g, z.ortMin[0], z.ortMin[1], `${z.name} min ${de(z.tMin, 2)} °C`, '#0b4f9c', belegt);
      }
    }
    // Name, Temperatur und Wärmestrom jeder Umgebung an ihrer freiesten Stelle, bei kleinen Kreisen daneben
    function umgebungsnamen(g, farbe, belegt) {
      const R = 8, nx = Math.floor(ansicht.w / R), ny = Math.floor(ansicht.h / R), B = nx + 1, einheit = erg.rotation ? 'W' : 'W/m';
      const ci = Array.from({ length: nx }, (_, p) => L.zelleBei(erg.xs, invX((p + 0.5) * R))), cj = Array.from({ length: ny }, (_, q) => L.zelleBei(erg.ys, invY((q + 0.5) * R)));
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const zeilenSchreiben = (zeilen, mx, oben, f, ohneHof) => zeilen.forEach((t, i) => { g.font = `${i === zeilen.length - 1 && i ? 400 : 600} 12px ${SCHRIFT}`; schreiben(g, t, mx, oben + 8 + 15 * i, f, ohneHof); });
      erg.bereiche.forEach((b, nr) => {
        const z = erg.auswertung.find(q => q.id === b.id);
        if (!z) return;
        const T = `${de(b.T, 1)} °C`, strom = z.sprung ? [] : [`${dz(z.strom)} ${einheit}`];
        g.font = `600 12px ${SCHRIFT}`;
        const breiteVon = zeilen => Math.max(...zeilen.map(t => g.measureText(t).width)) + 6;
        const S = new Int32Array(B * (ny + 1));          // Summenfeld: Rasterpunkte in dieser Umgebung
        for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) {
          const c = ci[p] < 0 || cj[q] < 0 ? -1 : ci[p] + cj[q] * erg.EX;
          S[p + 1 + (q + 1) * B] = (c >= 0 && erg.art[c] === 2 && erg.bereichDer[c] === nr ? 1 : 0) + S[p + (q + 1) * B] + S[p + 1 + q * B] - S[p + q * B];
        }
        for (const zeilen of [[`${b.name} ${T}`, ...strom], [b.name, T, ...strom], [[`${b.name} ${T}`, ...strom].join(', ')]]) {
          const tw = breiteVon(zeilen), th = 15 * zeilen.length + 2;
          for (const luft of [3, 2, 1.4, 1]) {
            const a = Math.ceil(tw * luft / R), c = Math.ceil(th * luft / R), stellen = [];
            for (let q = 0; q + c <= ny; q++) for (let p = 0; p + a <= nx; p++) {
              if (S[p + a + (q + c) * B] - S[p + (q + c) * B] - S[p + a + q * B] + S[p + q * B] !== a * c) continue;
              const mx = (p + a / 2) * R, my = (q + c / 2) * R, k = [mx - tw / 2, my - th / 2, mx + tw / 2, my + th / 2];
              if (passt(k, belegt)) stellen.push([mx, my, k]);
            }
            if (!stellen.length) continue;
            const sx = stellen.reduce((s, q) => s + q[0], 0) / stellen.length, sy = stellen.reduce((s, q) => s + q[1], 0) / stellen.length;
            const [mx, , k] = stellen.reduce((m, q) => (Math.hypot(q[0] - sx, q[1] - sy) < Math.hypot(m[0] - sx, m[1] - sy) ? q : m));
            belegt.push(k);
            zeilenSchreiben(zeilen, mx, k[1], farbe, true);
            return;
          }
        }
        const kreise = modell.rechtecke.filter(istKreis), r = kreise.find(q => q.art === 'luft' && q.bereich === b.id);
        if (!r || X(r.x) < 0 || X(r.x) > ansicht.w || Y(r.y) < 0 || Y(r.y) > ansicht.h) return;
        const zeilen = [`${b.name} ${T}`, ...strom], tw = breiteVon(zeilen), th = 2 + 15 * zeilen.length, weg = 0.36 * ansicht.s * Math.max(...kreise.filter(q => q.x === r.x && q.y === r.y).map(q => q.d)) + 4;
        // möglichst weit weg von den anderen Kreisen, damit der Name nicht beim falschen Rohr steht
        const andere = kreise.filter(q => q.x !== r.x || q.y !== r.y), fern = k => Math.min(1e6, ...andere.map(q => Math.hypot((k[0] + k[2]) / 2 - X(q.x), (k[1] + k[3]) / 2 - Y(q.y))));
        const k = [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => { const x = X(r.x) + sx * weg - (sx < 0 ? tw : 0), y = Y(r.y) + sy * weg - (sy < 0 ? th : 0); return [x, y, x + tw, y + th]; })
          .filter(q => passt(q, belegt)).sort((a, c) => fern(c) - fern(a))[0];
        if (!k) return;
        belegt.push(k);
        zeilenSchreiben(zeilen, (k[0] + k[2]) / 2, k[1], '#1b2327');
      });
    }
    // Isothermen nur dort beschriften, wo kein anderer Text und keine andere Isotherme im Weg ist; enge Stellen liest man an der Legende ab
    function isothermenBeschriften(g, I, warn, belegt) {
      const R = 6, nx = Math.ceil(ansicht.w / R), ny = Math.ceil(ansicht.h / R), spur = new Uint8Array(nx * ny);
      const drin = (x, y) => x >= 0 && y >= 0 && x < ansicht.w && y < ansicht.h;
      I.forEach((st, k) => {
        for (const s of st.seg) {
          const x0 = X(s[0]), y0 = Y(s[1]), x1 = X(s[2]), y1 = Y(s[3]), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3) || 1;
          for (let i = 0; i <= n && n < 2000; i++) {
            const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, c = ((x / R) | 0) + ((y / R) | 0) * nx;
            if (drin(x, y)) spur[c] = spur[c] && spur[c] !== k + 1 ? 255 : k + 1;
          }
        }
      });
      g.font = `600 11px ${SCHRIFT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const stellen = stufenStellen();
      for (const k of I.map((_, i) => i).reverse()) {                    // die Grenzlinie steht hinten und kommt zuerst dran
        const st = I[k], t = de(st.w, stellen) + (st.grenze ? ' °C' : ''), tw = g.measureText(t).width;
        const punkte = st.seg.map(s => [X((s[0] + s[2]) / 2), Y((s[1] + s[3]) / 2)]).filter(p => drin(...p));
        const sx = punkte.reduce((s, p) => s + p[0], 0) / punkte.length, sy = punkte.reduce((s, p) => s + p[1], 0) / punkte.length;
        punkte.sort((a, b) => Math.hypot(a[0] - sx, a[1] - sy) - Math.hypot(b[0] - sx, b[1] - sy));
        const kastenUm = p => [p[0] - tw / 2 - 3, p[1] - 8, p[0] + tw / 2 + 3, p[1] + 8];
        const allein = q => {
          for (let y = Math.max(0, (q[1] / R) | 0); y <= q[3] / R && y < ny; y++) for (let x = Math.max(0, (q[0] / R) | 0); x <= q[2] / R && x < nx; x++) if (spur[x + y * nx] && spur[x + y * nx] !== k + 1) return false;
          return true;
        };
        const p = punkte.find(q => passt(kastenUm(q), belegt) && allein(kastenUm(q))) || (st.grenze && punkte.find(q => passt(kastenUm(q), belegt)));
        if (!p) continue;
        belegt.push(kastenUm(p));
        schreiben(g, t, p[0], p[1], st.grenze ? warn : '#1b2327');
      }
    }
    // ---------- Materialnummern ----------
    // Nummer je Material in der Reihenfolge der Flächenliste, nur für Materialien, die nach dem Überdecken noch im Modell liegen
    function stoffNummern() {
      if (nummerJe) return nummerJe;
      const da = new Uint8Array(erg.stoffListe.length);
      erg.art.forEach((z, c) => { if (z === 1) da[erg.stoffDer[c]] = 1; });
      for (const teile of erg.stuecke.values()) for (const st of teile) if (st.art === 1) da[st.nr] = 1;
      let n = 0;
      nummerJe = Array.from(da, v => (v ? ++n : 0));
      return nummerJe;
    }
    // Zusammenhängende Materialflecken im Feldbild. Je Pixel der Abstand zum Rand seines Flecks (3 je Pixel quer, 4 schräg; der Bildrand
    // zählt mit). Je Fleck die Plätze im Inneren, an denen eine Nummer ganz hineinpasst: erst die mit viel Luft rundherum (nicht direkt
    // an einem Rohr mitten im Erdreich), dann die knappen, jeweils nach Nähe zum Schwerpunkt. Passt sie nirgends, ist der Fleck schmal;
    // sein Anker ist die Mitte der schmalen Stelle nahe dem Schwerpunkt.
    function stoffFlecken(welche, w, h) {
      const n = w * h, d = new Uint16Array(n), fleck = new Int32Array(n).fill(-1), reihe = new Int32Array(n), liste = [];
      for (let q = 0; q < h; q++) for (let p = 0, o = q * w; p < w; p++, o++) {          // vorwärts: links, oben, schräg oben
        const m = welche[o];
        if (!m) continue;
        if (!p || !q || welche[o - 1] !== m || welche[o - w] !== m) { d[o] = 3; continue; }
        d[o] = Math.min(d[o - 1] + 3, d[o - w] + 3, welche[o - w - 1] === m ? d[o - w - 1] + 4 : 4, p < w - 1 && welche[o - w + 1] === m ? d[o - w + 1] + 4 : 4);
      }
      for (let q = h - 1; q >= 0; q--) for (let p = w - 1, o = q * w + w - 1; p >= 0; p--, o--) {      // rückwärts: rechts, unten, schräg unten
        const m = welche[o];
        if (!m || d[o] === 3) continue;
        if (p === w - 1 || q === h - 1 || welche[o + 1] !== m || welche[o + w] !== m) { d[o] = 3; continue; }
        d[o] = Math.min(d[o], d[o + 1] + 3, d[o + w] + 3, welche[o + w + 1] === m ? d[o + w + 1] + 4 : 4, p > 0 && welche[o + w - 1] === m ? d[o + w - 1] + 4 : 4);
      }
      const frei = 3 * (NUMMER_R + 2);
      let ende = 0;
      for (let s = 0; s < n; s++) {
        const m = welche[s];
        if (!m || fleck[s] >= 0) continue;
        const id = liste.length, anfang = ende;                // Breitensuche; die Pixel des Flecks stehen danach in reihe[anfang, ende)
        let kopf = ende, sx = 0, sy = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, dmax = 0;
        fleck[s] = id; reihe[ende++] = s;
        while (kopf < ende) {
          const o = reihe[kopf++], p = o % w, q = (o - p) / w;
          sx += p; sy += q;
          if (p < x0) x0 = p;
          if (p > x1) x1 = p;
          if (q < y0) y0 = q;
          if (q > y1) y1 = q;
          if (d[o] > dmax) dmax = d[o];
          if (p > 0 && fleck[o - 1] < 0 && welche[o - 1] === m) { fleck[o - 1] = id; reihe[ende++] = o - 1; }
          if (p < w - 1 && fleck[o + 1] < 0 && welche[o + 1] === m) { fleck[o + 1] = id; reihe[ende++] = o + 1; }
          if (q > 0 && fleck[o - w] < 0 && welche[o - w] === m) { fleck[o - w] = id; reihe[ende++] = o - w; }
          if (q < h - 1 && fleck[o + w] < 0 && welche[o + w] === m) { fleck[o + w] = id; reihe[ende++] = o + w; }
        }
        const zahl = ende - anfang, cx = sx / zahl + 0.5, cy = sy / zahl + 0.5, innen = [], luftig = Math.max(frei, 0.6 * dmax);      // viel Luft: 60 % des größten Randabstands
        let anker = null, bestA = Infinity, mitte = null;
        for (let i = anfang; i < ende; i++) {
          const o = reihe[i], v = d[o];
          if (v + 1 < dmax && v < frei) continue;
          const p = o % w, q = (o - p) / w, x = p + 0.5, y = q + 0.5, a = (x - cx) ** 2 + (y - cy) ** 2;
          if (v + 1 >= dmax && a < bestA) { bestA = a; anker = [x, y]; }
          if (v < frei) continue;
          const platz = [x, y, a + (v >= luftig ? 0 : 1e9)];
          if (!mitte || platz[2] < mitte[2]) mitte = platz;
          if (!(p & 7) && !(q & 7)) innen.push(platz);        // Raster 8 px reicht als Auswahl
        }
        if (mitte) innen.push(mitte);
        innen.sort((u, v) => u[2] - v[2]);
        innen.length = Math.min(innen.length, 200);
        liste.push({ nr: m - 1, n: zahl, cx, cy, x0, y0, x1, y1, innen, anker, schmal: !mitte });
      }
      return { liste, fleck, w, h };
    }
    // Nummern ins Bild: in breite Flecken nahe der Mitte, an schmale mit Hinweislinie daneben. Die Nummer einer schmalen Schicht steht lieber
    // über Luft als über anderem Material, nie auf einer anderen schmalen Schicht und nicht an einer Linie, die durch eine andere Beschriftung führt.
    // Gibt die gesetzten Nummern zurück (Nummer, Lage, mit Hinweislinie), für Tests.
    function nummernZeichnen(g, belegt) {
      const nr = stoffNummern(), F = feld.flecken || (feld.flecken = stoffFlecken(feld.welche, feld.width, feld.height)), R = NUMMER_R;
      const kastenUm = (x, y) => [x - R - 2, y - R - 2, x + R + 2, y + R + 2], gesetzt = [];
      const aufSchmal = (x, y) => {
        for (let q = Math.max(0, Math.round(y - R)); q <= Math.min(F.h - 1, y + R); q += 2) for (let p = Math.max(0, Math.round(x - R)); p <= Math.min(F.w - 1, x + R); p += 2) {
          const k = F.fleck[q * F.w + p];
          if (k >= 0 && F.liste[k].schmal) return true;
        }
        return false;
      };
      const imWeg = (ax, ay, x, y) => {          // erst ab 8 px vom Anker, denn dort darf eine Sonde sitzen
        const l = Math.hypot(x - ax, y - ay), n = Math.ceil(l / 5);
        for (let i = Math.ceil(8 / l * n); i < n; i++) { const px = ax + (x - ax) * i / n, py = ay + (y - ay) * i / n; if (belegt.some(b => px > b[0] && px < b[2] && py > b[1] && py < b[3])) return true; }
        return false;
      };
      const flecken = F.liste.filter(f => f.n >= 2 && nr[f.nr]).sort((a, b) => a.schmal - b.schmal || b.n - a.n).slice(0, 60);
      for (const f of flecken) {
        const t = String(nr[f.nr]);
        if (!f.schmal) {
          const p = f.innen.find(([x, y]) => passt(kastenUm(x, y), belegt));
          if (p) { gesetzt.push({ f, t, x: p[0], y: p[1] }); belegt.push(kastenUm(p[0], p[1])); }
          continue;
        }
        const [ax, ay] = f.anker;
        // dasselbe Material in der Nähe schon beschriftet: neben einer schmalen Schicht (etwa drei gleiche Kabel) keine zweite Nummer,
        // bei Krümeln von wenigen Pixeln auch nicht neben einer breiten Fläche
        const nahe = e => e.f.nr === f.nr && (e.linie || f.n < 6) && Math.hypot((e.linie ? e.ax : e.x) - ax, (e.linie ? e.ay : e.y) - ay) < 120;
        if (gesetzt.some(nahe)) continue;
        // bevorzugt vom Schwerpunkt weg (Ring um ein Rohr), sonst quer zur Schicht
        const bw = f.x1 - f.x0 + 1, bh = f.y1 - f.y0 + 1, weg = Math.hypot(ax - f.cx, ay - f.cy) > 3 ? Math.atan2(ay - f.cy, ax - f.cx) : null;
        const schief = a => (weg !== null ? (1 - Math.cos(a - weg)) / 2 : bh > 1.5 * bw ? Math.abs(Math.sin(a)) : bw > 1.5 * bh ? Math.abs(Math.cos(a)) : 0);
        const lagen = [];
        for (const l of [26, 38, 52, 70, 92]) for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8, x = ax + l * Math.cos(a), y = ay + l * Math.sin(a);
          const imMaterial = x >= 0 && y >= 0 && x < F.w && y < F.h && feld.welche[Math.floor(y) * F.w + Math.floor(x)] > 0;
          lagen.push([l + 30 * schief(a) + (imMaterial ? 35 : 0), x, y]);
        }
        lagen.sort((u, v) => u[0] - v[0]);
        const p = lagen.find(([, x, y]) => passt(kastenUm(x, y), belegt) && !aufSchmal(x, y) && !imWeg(ax, ay, x, y));
        if (!p) continue;
        const [, x, y] = p, n = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 12));
        gesetzt.push({ f, t, x, y, ax, ay, linie: true });
        belegt.push(kastenUm(x, y), [ax - 4, ay - 4, ax + 4, ay + 4]);
        for (let i = 0; i < n; i++) {
          const xa = ax + (x - ax) * i / n, ya = ay + (y - ay) * i / n, xb = ax + (x - ax) * (i + 1) / n, yb = ay + (y - ay) * (i + 1) / n;
          belegt.push([Math.min(xa, xb) - 3, Math.min(ya, yb) - 3, Math.max(xa, xb) + 3, Math.max(ya, yb) + 3]);
        }
      }
      g.save();
      g.lineCap = 'round';
      for (const e of gesetzt) if (e.linie) {
        const l = Math.hypot(e.x - e.ax, e.y - e.ay), ex = e.x - (e.x - e.ax) * R / l, ey = e.y - (e.y - e.ay) * R / l;
        g.beginPath(); g.moveTo(e.ax, e.ay); g.lineTo(ex, ey);
        g.lineWidth = 3.5; g.strokeStyle = 'rgba(255, 255, 255, .9)'; g.stroke();
        g.lineWidth = 1.3; g.strokeStyle = '#1b2327'; g.stroke();
        g.beginPath(); g.arc(e.ax, e.ay, 2.4, 0, 2 * Math.PI);
        g.fillStyle = '#1b2327'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#ffffff'; g.stroke();
      }
      g.font = `700 11px ${SCHRIFT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const e of gesetzt) {
        g.beginPath(); g.arc(e.x, e.y, R, 0, 2 * Math.PI);
        g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#1b2327'; g.stroke();
        g.fillStyle = '#1b2327'; g.fillText(e.t, e.x, e.y + 0.5);
      }
      g.restore();
      return JSON.stringify(gesetzt.map(e => [+e.t, Math.round(e.x), Math.round(e.y), e.linie ? 1 : 0]));
    }
    // Liste unter dem Bild: Nummer und Name; neu aufgebaut nur, wenn sich etwas ändert
    function nummernListe() {
      const st = stoffe(), nr = opt.nummern && erg && erg.ok ? stoffNummern() : [];
      const eintraege = nr.map((n, k) => [n, (st.get(erg.stoffListe[k].id) || erg.stoffListe[k]).name]).filter(e => e[0]);
      const stand = JSON.stringify(eintraege);
      if (ui.nummern.dataset.stand === stand) return;
      ui.nummern.dataset.stand = stand;
      ui.nummern.hidden = !eintraege.length;
      ui.nummern.textContent = '';
      ui.nummern.append(...eintraege.map(([n, name]) => el('span', {}, el('b', { text: String(n) }), name)));
    }
    const pfadEnde = (p, key) => (key === 'a' ? { x: p.x0, y: p.y0 } : { x: p.x1, y: p.y1 });
    // Hilfslinien beim Einrasten: gestrichelt über das ganze Bild, auf hellem Grund, damit sie auf jedem Temperaturband zu sehen sind
    function hilfslinien(g, h, farbe) {
      if (!h.x.length && !h.y.length) return;
      g.save();
      g.beginPath();
      for (const x of h.x) { g.moveTo(X(x), 0); g.lineTo(X(x), ansicht.h); }
      for (const y of h.y) { g.moveTo(0, Y(y)); g.lineTo(ansicht.w, Y(y)); }
      g.lineWidth = 4; g.strokeStyle = 'rgba(255, 255, 255, .85)'; g.stroke();
      g.setLineDash([7, 5]); g.lineWidth = 2; g.strokeStyle = farbe; g.stroke();
      g.restore();
    }
    function griffZeichnen(g, k, farbe) {
      const z = k.ziele[0];
      if (!z) return;                                 // Pfad mit Umschalt, noch nicht gezogen
      if (k.einzeln && k.art === 'kante') flaecheZeigen(g, z.r, farbe);          // zu welcher Fläche die Kante gehört
      g.beginPath();
      if (k.art === 'kante') for (const { r, key } of k.ziele) {
        if (k.achse === 'x') { g.moveTo(X(r[key]), Y(r.y0)); g.lineTo(X(r[key]), Y(r.y1)); } else { g.moveTo(X(r.x0), Y(r[key])); g.lineTo(X(r.x1), Y(r[key])); }
      } else if (k.art === 'pfad') { const e = pfadEnde(z, k.key); g.arc(X(e.x), Y(e.y), 7, 0, 2 * Math.PI); }
      else if (z.d > 0) umriss(g, z); else g.arc(X(z.x), Y(z.y), 7, 0, 2 * Math.PI);
      g.lineWidth = 3; g.strokeStyle = farbe; g.stroke();
    }
    // Umriss einer Fläche, gestrichelt auf Weiß, damit er auch im Farbbild zu sehen ist
    function flaecheZeigen(g, r, farbe) {
      umriss(g, r);
      g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.stroke();
      g.lineWidth = 3; g.strokeStyle = farbe; g.setLineDash([8, 5]); g.stroke(); g.setLineDash([]);
    }
    // Maß am gezogenen Griff: Text und Kasten [x0, y0, x1, y1]
    function griffSchild(g) {
      const n = ansicht.s > 4 ? 1 : 0, z = griff.ziele[0], x = griff.achse === 'x';
      if (!z) return null;
      let px, py, t;
      if (griff.art === 'kante') {
        const r = z.r, wert = r[z.key];
        px = x ? X(wert) + 8 : X((r.x0 + r.x1) / 2); py = x ? Y((r.y0 + r.y1) / 2) : Y(wert) - 16;
        t = `${griff.achse} = ${de(wert, n)} mm`;
      } else if (griff.art === 'pfad') {
        const e = pfadEnde(z, griff.key);
        px = X(e.x) + 12; py = Y(e.y);
        t = `${griff.key.toUpperCase()}: ${erg && erg.rotation ? 'r' : 'x'} ${de(e.x, n)}, y ${de(e.y, n)} mm`;
      } else {
        px = X(z.x) + (z.d > 0 ? z.d / 2 * ansicht.s : 0) + 12; py = Y(z.y);
        t = griff.art === 'durchmesser' ? `Ø ${de(z.d, n)} mm` : `x ${de(z.x, n)}, y ${de(z.y, n)} mm`;
      }
      g.font = `700 12px ${SCHRIFT}`;
      const b = g.measureText(t).width + 12, x0 = Math.max(2, Math.min(px, ansicht.w - 2 - b)), y0 = Math.max(2, Math.min(py - 10, ansicht.h - 22));
      return { t, k: [x0, y0, x0 + b, y0 + 20] };
    }
    function legende() {
      ui.legende.textContent = '';
      if (!erg || !erg.ok || !opt.baender) return;
      const n = stufenStellen();
      ui.legende.append(el('b', { text: '°C' }));
      for (let k = 8; k >= 0; k--) {
        const oben = erg.tMin + (k + 1) * (erg.tMax - erg.tMin) / 9;
        ui.legende.append(el('div', {},
          el('span', { style: `background: rgb(${BAENDER[k].join(',')})` }),
          el('span', { text: k === 8 ? `${de(oben, n)} Max` : de(oben, n) })));
      }
      ui.legende.append(el('div', {}, el('span', {}), el('span', { text: `${de(erg.tMin, n)} Min` })));
    }

    // ---------- Ergebnisse ----------
    const ergebnisse = () => neuAufbauen(ergebnisseBauen);
    function ergebnisseBauen() {
      const E = ui.ergebnisse;
      E.textContent = '';
      ui.fehler.textContent = '';
      ui.fehler.hidden = erg.ok || !modell.rechtecke.length;      // ein leeres Modell ist kein Fehler
      if (!erg.ok) { ui.fehler.append(...erg.fehler.map(text)); ui.status.textContent = ''; delete ui.status.dataset.rechnung; return; }
      const tabelle = (koepfe, ...reihen) => el('table', { class: 'ws-t' }, el('tr', {}, koepfe.map(t => el('th', { text: t }))), reihen);
      const reihe = (attrs, ...zellen) => el('tr', attrs, zellen.map(z => (z instanceof Node ? el('td', {}, z) : el('td', { text: z }))));
      const einheit = erg.rotation ? 'W' : 'W/m', A = erg.auswertung;

      // Je Umgebung: Wärmestrom, mittlere Wärmestromdichte, Oberflächentemperaturen, f_Rsi
      const frsi = new Map(erg.frsi.map(f => [f.id, f]));
      const ampel = f => el('span', { class: f.wert >= 0.7 ? 'ws-ok' : 'ws-warn', title: f.wert >= 0.7 ? 'Mindestwert 0,70 eingehalten' : 'unter 0,70: Schimmelgefahr' }, de(f.wert, 3));
      // Anteile am Wärmestrom einer Umgebung, in Prozent nur, wenn alle in dieselbe Richtung gehen
      const anteile = z => {
        const teile = [['Strahlung', z.strahlung], ['Konvektion', z.strom - z.strahlung - z.eintrag], ['aus der Wärmestromdichte', z.eintrag]].filter(q => Math.abs(q[1]) > 1e-9);
        const prozent = teile.every(q => q[1] * z.strom > 0);
        return `${z.name}: davon ${teile.map(([t, v]) => `${t} ${dz(v)} ${einheit}${prozent ? ` (${de(100 * v / z.strom, 1)} %)` : ''}`).join(', ')}.`;
      };
      const sprung = A.filter(z => z.sprung);
      const nicht025 = erg.frsi.some(f => Math.abs(1 / bereichVon(f.id).h - 0.25) > 0.001);
      E.append(karte('Wärmeströme und Oberflächentemperaturen',
        tabelle(['Umgebung', 'Wärmestrom ' + einheit, 'im Mittel W/m²', 'min °C', 'max °C'].concat(frsi.size ? 'f_Rsi' : []),
          A.map(z => reihe({}, z.name, z.sprung ? 'kein Wert' : dz(z.strom), z.sprung ? '' : dz(z.strom / z.flaeche), de(z.tMin, 2), de(z.tMax, 2), ...(frsi.size ? [frsi.has(z.id) ? ampel(frsi.get(z.id)) : ''] : []))),
          erg.quelle ? reihe({}, 'Wärmequellen im Material', dz(erg.quelle), '', '', '', ...(frsi.size ? [''] : [])) : null),
        text(`${erg.rotation ? 'Für den ganzen Umfang (360°)' : 'Je Meter Bauteiltiefe'}. Positiv: Wärme strömt in das Bauteil, wie bei der Reaction Probe in Mechanical.`),
        sprung.length ? achtung(`${sprung.map(z => z.name).join(' und ')}: Bei x = ${mm(sprung[0].sprung[0])}, y = ${mm(sprung[0].sprung[1])} stoßen zwei feste Temperaturen aneinander. Der Wärmestrom hat dort keinen endlichen Wert, jedes feinere Netz gäbe einen größeren. Mit α statt fester Temperatur an einer der beiden Kanten ist er bestimmt.`) : null,
        erg.grob > 1 ? achtung(`Für die eingestellte Netzweite bräuchte das Modell zu viele Knoten. An Kanten und Kreisen ist das Netz ${de(erg.grob, 1)}-mal so grob wie eingestellt.`) : null,
        A.filter(z => z.strahlung || z.eintrag).map(z => text(anteile(z))),
        frsi.size ? text(`f_Rsi = (θsi,${erg.frsi[0].warm ? 'min' : 'max'} − θe)/(θi − θe), Mindestwert 0,70 nach DIN 4108-2 mit R_si 0,25.` + (nicht025 ? ' Eingestellt ist innen ein anderer Wert, für den Nachweis R_si 0,25 wählen.' : '')) : null,
        erg.frsiFehlt ? text('f_Rsi gibt es nur für genau zwei Temperaturen, ohne Wärmequellen, Strahlung und Wärmestromdichte.') : null));

      const p = erg.psi;
      if (!p.fehler) E.append(...psiKarten(p, tabelle, reihe));
      else if (!p.entfaellt) E.append(karte('ψ-Wert', text(p.fehler)));

      E.append(karte('Sonden',
        modell.sonden.length ? tabelle(['Name', erg.rotation ? 'r mm' : 'x mm', 'y mm', 'T °C', 'q W/m²', ''], modell.sonden.map((s, k) => {
          const w = L.sonde(erg, s.x, s.y), ort = f => zahlenfeld(`p${k}-${f}`, () => s[f], v => { s[f] = v; }, { 'aria-label': `${s.name}: ${f} in mm`, nurAnzeige: true });
          return reihe({}, textfeld(`p${k}-name`, s, 'Name der Sonde'), ort('x'), ort('y'), w ? de(w.T, 3) : 'kein Material', w ? dz(w.q) : '', klein('✕', `Sonde ${s.name} löschen`, () => aendern(() => modell.sonden.splice(k, 1), false, true)));
        })) : null,
        text(modell.sonden.length ? 'q ist der Betrag der Wärmestromdichte.' : 'Ein Klick ins Material setzt eine Sonde.')));
      E.append(pfadKarte(tabelle, reihe));
      const grob = erg.netzweite > modell.netz * 1.01 ? `, Zellen bis ${de(erg.netzweite, 0)} mm` : '';
      ui.status.dataset.rechnung = `${erg.knoten.toLocaleString('de-DE')} Knoten${grob}, ${de(erg.ms.gesamt, 0)} ms`;
      if (!ui.status.dataset.zeiger) ui.status.textContent = ui.status.dataset.rechnung;
    }
    // Gerade Wand: U-Wert mit den Widerständen der Schichten. Sonst ψ = L2D − Σ U·l mit den Schnitten durch die ungestörten Bauteile
    function psiKarten(p, tabelle, reihe) {
      const kurz = s => s.name.replace(/,? (WLS|\d).*$/, '').replace(/ \(.*\)$/, ''), e0 = p.elemente[0];
      if (Math.abs(p.psiAussen) < 1e-6 && Math.abs(p.psiInnen) < 1e-6 && p.elemente.every(e => Math.abs(e.U - e0.U) < 1e-9)) {
        return [karte('U-Wert der Wand',
          tabelle(['Schicht von außen', 'd mm', 'λ W/(m·K)', 'R m²·K/W'],
            reihe({}, 'Übergang außen', '', '', de(e0.Rse, 3)),
            e0.schichten.map(s => reihe({}, kurz(s), de(s.d, 0), lam(s.lambda), de(s.d / 1000 / s.lambda, 3))),
            reihe({}, 'Übergang innen', '', '', de(e0.Rsi, 3)),
            reihe({ class: 'ws-summe' }, 'Summe', '', '', de(1 / e0.U, 3))),
          el('div', { class: 'ws-text' }, 'U = 1/ΣR = ', el('span', { class: 'ws-gross', text: `${de(e0.U, 3)} W/(m²·K)` })),
          Math.abs(e0.Rsi - 0.13) > 0.001 || Math.abs(e0.Rse - 0.04) > 0.001 ? text('Der U-Wert einer Wand nach Norm gilt mit R_si 0,13 und R_se 0,04. Eingestellt sind andere Werte.') : null)];
      }
      const key = opt.mass === 'aussen' ? 'lAussen' : 'lInnen', psi = p.L2D - p.elemente.reduce((s, e) => s + e.U * e[key] / 1000, 0);
      const umschalter = el('div', { class: 'ws-umschalter', role: 'group', 'aria-label': 'Maßbezug' },
        [['aussen', 'Außenmaß'], ['innen', 'Innenmaß']].map(([v, t]) => klein(t, `ψ mit ${t}en`, () => { opt.mass = v; ergebnisse(); }, { 'aria-pressed': String(opt.mass === v) })));
      return [karte(['ψ-Wert', umschalter],
        el('div', { class: 'ws-text' }, 'ψ = L2D − Σ U·l = ', el('span', { class: 'ws-gross', text: `${de(psi, 3)} W/(m·K)` })),
        tabelle(['Schnitt', 'U W/(m²·K)', 'l mm', 'U·l W/(m·K)'], p.elemente.map(e => reihe({ title: 'Aufbau von außen: ' + e.schichten.map(s => `${kurz(s)} ${de(s.d, 0)} mm`).join(', ') }, e.lage, de(e.U, 4), de(e[key], 0), de(e.U * e[key] / 1000, 4)))),
        text(`L2D = Φ/(θi − θe) = ${de(p.phi, 3)} W/m / ${de(p.Ti - p.Te, 1)} K = ${de(p.L2D, 4)} W/(m·K), nach DIN EN ISO 10211. Aufbau je Schnitt: Maus über die Zeile halten.`),
        modell.bereiche.some(b => b.rolle === 'innen' && Math.abs(1 / b.h - 0.13) > 0.001) ? text('ψ nach Norm gilt mit R_si 0,13. Eingestellt ist innen ein anderer Wert.') : null)];
    }

    // ---------- Pfad ----------
    const PFAD_PUNKTE = 400;
    // Neuer Pfad waagerecht durch das sichtbare Material, bei Rohren und Kabeln durch die Mitte des ersten Kreises darin
    function pfadNeu() {
      const st = modell.rechtecke.filter(r => r.art === 'material' && !istKreis(r));
      const m = st.length ? { x0: Math.min(...st.map(r => r.x0)), x1: Math.max(...st.map(r => r.x1)), y0: Math.min(...st.map(r => r.y0)), y1: Math.max(...st.map(r => r.y1)) } : huelle();
      const v = sichtbar(), b = { x0: Math.max(m.x0, v.x0), x1: Math.min(m.x1, v.x1), y0: Math.max(m.y0, v.y0), y1: Math.min(m.y1, v.y1) };
      const k = b.x1 > b.x0 && b.y1 > b.y0 ? b : m;
      const kreis = modell.rechtecke.find(r => istKreis(r) && r.x > k.x0 && r.x < k.x1 && r.y > k.y0 && r.y < k.y1);
      const y = runden(kreis ? kreis.y : (k.y0 + k.y1) / 2);
      aendern(() => { modell.pfad = { x0: runden(k.x0), y0: y, x1: runden(k.x1), y1: y }; }, false, true);
    }
    function pfadKarte(tabelle, reihe) {
      const p = modell.pfad;
      if (!p) return karte('Pfad', text('Eine Strecke durch das Modell. Die Temperatur längs der Strecke erscheint als Diagramm, wie beim Pfad (Path) in Mechanical.'),
        el('div', { class: 'ws-knoepfe' }, knopf('Pfad anlegen', pfadNeu)),
        text('Oder im Bild mit gedrückter Umschalttaste von einer freien Stelle aus ziehen.'));
      const w = opt.pfad, xr = erg.rotation ? 'r' : 'x', laenge = Math.hypot(p.x1 - p.x0, p.y1 - p.y0);
      const punkte = laenge > 1e-9 ? L.pfad(erg, p.x0, p.y0, p.x1, p.y1, PFAD_PUNKTE) : [], werte = punkte.filter(q => q[w] !== null).map(q => q[w]);
      const einheit = w === 'T' ? '°C' : 'W/m²', zahlText = w === 'T' ? v => de(v, 2) : dz;
      const ende = key => { const e = pfadEnde(p, key), s = L.sonde(erg, e.x, e.y); return s ? zahlText(s[w]) : 'kein Material'; };
      const ort = (f, t) => zahlenfeld('pf-' + f, () => p[f], v => { p[f] = v; }, { 'aria-label': `Pfad ${t} in mm`, nurAnzeige: true });
      const umschalter = el('div', { class: 'ws-umschalter', role: 'group', 'aria-label': 'Größe im Diagramm' },
        [['T', 'Temperatur'], ['q', 'Betrag der Wärmestromdichte']].map(([v, titel]) => klein(v, titel, () => { opt.pfad = v; ergebnisse(); }, { 'aria-pressed': String(w === v) })));
      return karte(['Pfad', umschalter],
        tabelle(['Ende', xr + ' mm', 'y mm', w + ' ' + einheit],
          reihe({}, 'A', ort('x0', 'A ' + xr), ort('y0', 'A y'), ende('a')),
          reihe({}, 'B', ort('x1', 'B ' + xr), ort('y1', 'B y'), ende('b'))),
        werte.length ? pfadDiagramm(punkte, w, einheit, zahlText) : achtung(laenge > 1e-9 ? 'Der Pfad läuft nirgends durch Material.' : 'A und B liegen aufeinander.'),
        werte.length ? text(`Länge ${de(laenge, laenge < 100 ? 1 : 0)} mm, ${w} von ${zahlText(Math.min(...werte))} bis ${zahlText(Math.max(...werte))} ${einheit}.` +
          (werte.length < punkte.length ? ' Lücken: dort liegt kein Material.' : '') + (w === 'q' ? ' q ist der Betrag der Wärmestromdichte.' : '') + ' Zeiger über dem Diagramm: Wert und Stelle im Bild.') : null,
        el('div', { class: 'ws-knoepfe' },
          werte.length ? knopf('CSV speichern', () => pfadCsv(punkte), { title: 'Werte längs des Pfads als Tabelle, Semikolon und Dezimalkomma' }) : null,
          knopf('Pfad löschen', () => aendern(() => { delete modell.pfad; }, false, true))));
    }
    // Runde Teilung einer Achse: Schritt 1, 2 oder 5 mal eine Zehnerpotenz; aussen: die Enden auf die Teilung erweitern
    function teilung(lo, hi, n, aussen) {
      const roh = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(roh))), f = roh / p;
      const schritt = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
      const a = aussen ? Math.floor(lo / schritt + 1e-9) : Math.ceil(lo / schritt - 1e-9), b = aussen ? Math.ceil(hi / schritt - 1e-9) : Math.floor(hi / schritt + 1e-9);
      const werte = [];
      for (let k = a; k <= b; k++) werte.push(k * schritt);
      return { werte, stellen: Math.max(0, -Math.floor(Math.log10(schritt) + 1e-9)) };
    }
    // Diagramm über dem Weg s von A nach B, Lücken ohne Material; der Zeiger zeigt den Wert und die Stelle im Bild
    function pfadDiagramm(punkte, w, einheit, zahlText) {
      const B = 400, H = 210, li = 48, re = 14, ob = 22, un = 40, n = punkte.length - 1;
      const laenge = punkte[n].s, werte = punkte.filter(q => q[w] !== null).map(q => q[w]);
      let lo = Math.min(...werte), hi = Math.max(...werte);
      if (hi - lo < 1e-6 * Math.max(1, Math.abs(hi))) { lo -= 0.5; hi += 0.5; }
      const ty = teilung(lo, hi, 4, true), tx = teilung(0, laenge, 5, false);
      lo = ty.werte[0]; hi = ty.werte[ty.werte.length - 1];
      const sx = s => li + (B - li - re) * s / laenge, sy = v => ob + (H - ob - un) * (hi - v) / (hi - lo);
      let d = '', offen = false;
      for (const q of punkte) {
        if (q[w] === null) { offen = false; continue; }
        d += `${offen ? 'L' : 'M'}${sx(q.s).toFixed(1)} ${sy(q[w]).toFixed(1)} `;
        offen = true;
      }
      const sn = laenge < 100 ? 1 : 0;
      const zLinie = svg('line', { y1: ob, y2: H - un }), zPunkt = svg('circle', { r: 3.5 }), zText = svg('text', { y: ob + 12 });
      const zeiger = svg('g', { class: 'zeiger', visibility: 'hidden' }, zLinie, zPunkt, zText);
      const bild = svg('svg', { class: 'ws-diagramm', viewBox: `0 0 ${B} ${H}`, role: 'img', 'aria-label': `Diagramm: ${w} längs des Pfads von A nach B` },
        ty.werte.map(v => [svg('line', { class: 'gitter', x1: li, x2: B - re, y1: sy(v), y2: sy(v) }), svg('text', { x: li - 6, y: sy(v) + 3.5, 'text-anchor': 'end', text: de(v, ty.stellen) })]),
        tx.werte.map(s => [svg('line', { class: 'achse', x1: sx(s), x2: sx(s), y1: H - un, y2: H - un + 4 }), svg('text', { x: sx(s), y: H - un + 16, 'text-anchor': 'middle', text: de(s, tx.stellen) })]),
        svg('line', { class: 'achse', x1: li, x2: li, y1: ob, y2: H - un }), svg('line', { class: 'achse', x1: li, x2: B - re, y1: H - un, y2: H - un }),
        svg('text', { x: 4, y: 11, text: `${w} in ${einheit}` }),
        svg('text', { class: 'ende', x: li, y: H - 5, 'text-anchor': 'middle', text: 'A' }), svg('text', { class: 'ende', x: B - re, y: H - 5, 'text-anchor': 'middle', text: 'B' }),
        svg('text', { x: (li + B - re) / 2, y: H - 5, 'text-anchor': 'middle', text: 'Weg s in mm' }),
        svg('path', { class: 'kurve', d }), zeiger);
      bild.addEventListener('pointermove', ev => {
        const k = bild.getBoundingClientRect(), s = ((ev.clientX - k.left) / k.width * B - li) / (B - li - re) * laenge;
        const q = punkte[Math.max(0, Math.min(n, Math.round(s / laenge * n)))], x = sx(q.s);
        zLinie.setAttribute('x1', x); zLinie.setAttribute('x2', x);
        zPunkt.setAttribute('visibility', q[w] === null ? 'hidden' : 'visible');
        if (q[w] !== null) { zPunkt.setAttribute('cx', x); zPunkt.setAttribute('cy', sy(q[w])); }
        zText.textContent = `s ${de(q.s, sn)} mm: ${q[w] === null ? 'kein Material' : zahlText(q[w]) + ' ' + einheit}`;
        zText.setAttribute('x', x); zText.setAttribute('text-anchor', x > B * 0.62 ? 'end' : x < B * 0.38 ? 'start' : 'middle');
        zeiger.setAttribute('visibility', 'visible');
        pfadZeiger = { x: q.x, y: q.y };
        zeichnen();
      });
      bild.addEventListener('pointerleave', () => { zeiger.setAttribute('visibility', 'hidden'); pfadZeiger = null; zeichnen(); });
      return bild;
    }
    function pfadCsv(punkte) {
      const z = v => (v === null ? '' : String(+v.toFixed(6)).replace('.', ','));
      const kopf = `s in mm;${erg.rotation ? 'r' : 'x'} in mm;y in mm;T in °C;q in W/m²`;
      herunterladen('﻿' + [kopf].concat(punkte.map(p => [p.s, p.x, p.y, p.T, p.q].map(z).join(';'))).join('\r\n') + '\r\n', 'text/csv;charset=utf-8', 'browser_fem_pfad.csv');
    }

    // ---------- Ziehen, Sonden, Zoom ----------
    // Ohne den Haken „Kanten gekoppelt“ bewegt sich nur die Kante einer Fläche, Alt kehrt das um
    const einzelnVon = ev => ev.altKey === opt.gekoppelt;
    // Was unter dem Zeiger liegt: Pfadende, Sonde, Kreismitte, Kreisrand oder Rechteckkante. einzeln: ohne Mitläufer.
    // nurAnzeige: Pfad und Sonden, ihr Ziehen braucht keine neue Rechnung
    function griffBei(px, py, einzeln) {
      const abstand = q => Math.hypot(px - X(q.x), py - Y(q.y)), R = r => r.d / 2 * ansicht.s, p = modell.pfad;
      const ende = erg && erg.ok && p && ['b', 'a'].find(key => abstand(pfadEnde(p, key)) < 8);
      if (ende) return { art: 'pfad', ziele: [p], key: ende, cursor: 'move', nurAnzeige: true };
      const sonde = erg && erg.ok && modell.sonden.filter(s => abstand(s) < 8).pop();
      if (sonde) return { art: 'punkt', ziele: [sonde], cursor: 'move', nurAnzeige: true };
      const kreise = modell.rechtecke.filter(istKreis), mitte = kreise.filter(r => abstand(r) < (R(r) < 12 ? R(r) + 4 : 9)).pop();
      if (mitte) return { art: 'punkt', ziele: einzeln ? [mitte] : kreise.filter(q => q.x === mitte.x && q.y === mitte.y), cursor: 'move', einzeln };
      const mx = invX(px), my = invY(py), drin = r => mx >= r.x0 && mx <= r.x1 && my >= r.y0 && my <= r.y1;
      let best = null, bd = 7;
      for (const r of kreise) {
        const d = Math.abs(abstand(r) - R(r));
        if (d < bd) { bd = d; best = { art: 'durchmesser', ziele: [r], cursor: 'nesw-resize' }; }
      }
      for (const r of modell.rechtecke) {
        if (istKreis(r)) continue;
        const inY = py >= Y(r.y1) - 6 && py <= Y(r.y0) + 6, inX = px >= X(r.x0) - 6 && px <= X(r.x1) + 6;
        for (const [key, d, ok] of [['x0', Math.abs(px - X(r.x0)), inY], ['x1', Math.abs(px - X(r.x1)), inY], ['y0', Math.abs(py - Y(r.y0)), inX], ['y1', Math.abs(py - Y(r.y1)), inX]]) {
          // Liegen Kanten aufeinander, zählt die Fläche, in der der Zeiger steht, unter mehreren die oberste
          const gleich = best && best.r && Math.abs(d - bd) < 0.01;
          if (ok && (gleich ? drin(r) || !drin(best.r) : d < bd)) { bd = d; best = { art: 'kante', r, key }; }
        }
      }
      return best && best.art === 'kante' ? kanteVon(best, einzeln) : best;
    }
    // Rechteckkante mit allen Kanten auf derselben Linie und den Grenzen, bis zu denen sie sich ziehen lässt
    function kanteVon({ r: r0, key: k0 }, einzeln) {
      const achse = k0[0], wert = r0[k0], paar = [achse + '0', achse + '1'];
      const ziele = einzeln ? [{ r: r0, key: k0 }]
        : modell.rechtecke.filter(r => !istKreis(r)).flatMap(r => paar.filter(key => Math.abs(r[key] - wert) < 1e-6).map(key => ({ r, key })));
      let lo = -Infinity, hi = Infinity;
      for (const { r, key } of ziele) if (key === paar[0]) hi = Math.min(hi, r[paar[1]] - 0.5); else lo = Math.max(lo, r[paar[0]] + 0.5);
      return { art: 'kante', achse, ziele, lo, hi, cursor: achse === 'x' ? 'ew-resize' : 'ns-resize', einzeln };
    }
    // Schrittweite: 1 mm, stark vergrößert 0,1 mm, oder das Raster beim Ziehen; mit Umschalt das Zehnfache
    const runden = (v, grob, raster = 1) => { const s = (raster > 1 ? raster : ansicht.s > 4 ? 0.1 : 1) * (grob ? 10 : 1); return ganz(Math.round(v / s) * s); };
    // Einrasten beim Ziehen: Linien je Achse aus Rechteckkanten, Kreismitten und Kreisrändern, dazu die Achsen x = 0 und y = 0.
    // Was mit dem Griff wandert, zählt nicht (sonst bliebe es an seiner alten Stelle hängen).
    const FANGEN = 8;                                 // Reichweite in Bildpunkten
    function fanglinien(g) {
      const x = [0], y = [0], wandert = new Set(g.art === 'punkt' || g.art === 'durchmesser' ? g.ziele : []);
      const gezogen = (r, key) => g.art === 'kante' && g.ziele.some(z => z.r === r && z.key === key);
      for (const r of modell.rechtecke) {
        if (wandert.has(r)) continue;
        if (istKreis(r)) { x.push(r.x - r.d / 2, r.x, r.x + r.d / 2); y.push(r.y - r.d / 2, r.y, r.y + r.d / 2); continue; }
        for (const key of ['x0', 'x1']) if (!gezogen(r, key)) x.push(r[key]);
        for (const key of ['y0', 'y1']) if (!gezogen(r, key)) y.push(r[key]);
      }
      // Einzeln gezogen soll sich die Kante lösen: die Linie, auf der sie lag, hält sie nicht fest
      const z = g.ziele[0], start = !g.einzeln ? {} : g.art === 'kante' ? { [g.achse]: z.r[z.key] } : { x: z.x, y: z.y };
      const los = (liste, v) => liste.filter(w => !(Math.abs(w - v) < 1e-6));
      return { x: los(x, start.x), y: los(y, start.y) };
    }
    // Gezogene Koordinate: auf die nächste Linie in Reichweite (merkt sie als Hilfslinie), sonst ins Raster; frei (Strg): nur fein gerundet
    function fangen(v, linien, grob, frei, hilfe) {
      if (frei) return runden(v, grob);
      let t = null, bd = FANGEN / ansicht.s;
      for (const w of linien) { const d = Math.abs(w - v); if (d <= bd) { bd = d; t = w; } }
      if (t === null) return runden(v, grob, opt.raster);
      hilfe.push(t);
      return t;
    }
    // Anfang eines Pfads mit Umschalt: rastet ein wie beim Ziehen
    function fangPunkt(px, py, frei) {
      const f = fanglinien({ art: '', ziele: [] }), h = { x: [], y: [] };
      return [fangen(invX(px), f.x, false, frei, h.x), fangen(invY(py), f.y, false, frei, h.y)];
    }
    // Kreisrand: rastet ein, wo er eine Linie berührt (Durchmesser = zweimal ihr Abstand von der Mitte), sonst Durchmesser im Raster
    function durchmesser(k, x, y, grob, frei, hilfe) {
      const r = Math.hypot(x - k.x, y - k.y);
      if (!frei) {
        let best = null, bd = FANGEN / ansicht.s;
        for (const [achse, m] of [['x', k.x], ['y', k.y]]) for (const t of griff.fang[achse]) {
          const a = Math.abs(t - m), d = Math.abs(a - r);
          if (a > 0.25 && d <= bd) { bd = d; best = [achse, t, a]; }
        }
        if (best) { hilfe[best[0]].push(best[1]); return ganz(2 * best[2]); }
      }
      return Math.max(0.5, runden(2 * r, grob, frei ? 1 : opt.raster));
    }
    function griffBewegen(x, y, grob, frei) {
      const erst = !!griff.neu;
      if (erst) {                                     // Pfad mit Umschalt: A liegt, wo gedrückt wurde, B folgt dem Zeiger
        druck.geaendert = true; merken();
        modell.pfad = { x0: griff.neu[0], y0: griff.neu[1], x1: griff.neu[0], y1: griff.neu[1] };
        griff = { art: 'pfad', ziele: [modell.pfad], key: 'b', cursor: 'move', nurAnzeige: true };
      }
      if (!griff.fang) griff.fang = fanglinien(griff);
      const f = griff.fang, hilfe = { x: [], y: [] }, neu = [];   // neu: [Objekt, Eigenschaft, Wert]
      if (griff.art === 'pfad') { const [kx, ky] = griff.key === 'a' ? ['x0', 'y0'] : ['x1', 'y1']; neu.push([griff.ziele[0], kx, fangen(x, f.x, grob, frei, hilfe.x)], [griff.ziele[0], ky, fangen(y, f.y, grob, frei, hilfe.y)]); }
      else if (griff.art === 'punkt') { const px = fangen(x, f.x, grob, frei, hilfe.x), py = fangen(y, f.y, grob, frei, hilfe.y); for (const z of griff.ziele) neu.push([z, 'x', px], [z, 'y', py]); }
      else if (griff.art === 'durchmesser') neu.push([griff.ziele[0], 'd', durchmesser(griff.ziele[0], x, y, grob, frei, hilfe)]);
      else {
        const a = griff.achse, v0 = fangen(a === 'x' ? x : y, f[a], grob, frei, hilfe[a]), v = Math.min(griff.hi, Math.max(griff.lo, v0));
        if (v !== v0) hilfe[a].length = 0;           // an der Grenze angekommen: die Linie liegt woanders
        for (const z of griff.ziele) neu.push([z.r, z.key, v]);
      }
      const hilfeNeu = JSON.stringify(hilfe) !== JSON.stringify(griff.hilfe || { x: [], y: [] });
      griff.hilfe = hilfe;
      if (!erst && neu.every(([o, k, v]) => o[k] === v)) { if (hilfeNeu) zeichnen(); return; }
      if (!druck.geaendert) { druck.geaendert = true; merken(); }
      for (const [o, k, v] of neu) o[k] = v;
      nachAenderung(false, griff.nurAnzeige);
    }
    const zeiger = ev => { const r = ui.bild.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const schluessel = g => (g ? g.art + (g.key || '') + !!g.einzeln + JSON.stringify(g.ziele.map(z => [modell.rechtecke.indexOf(z.r || z), modell.sonden.indexOf(z), z.key])) : '');

    ui.bild.addEventListener('pointerdown', ev => {
      if (!modell || ev.button) return;
      const [px, py] = zeiger(ev);
      griff = griffBei(px, py, einzelnVon(ev));
      if (!griff && ev.shiftKey && erg && erg.ok) griff = { art: 'pfad', neu: fangPunkt(px, py, ev.ctrlKey || ev.metaKey), ziele: [], cursor: 'crosshair', nurAnzeige: true };
      druck = { px, py, ox: ansicht.ox, oy: ansicht.oy, bewegt: false };
      ui.bild.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    });
    ui.bild.addEventListener('pointermove', ev => {
      if (!modell) return;
      const [px, py] = zeiger(ev);
      if (druck && Math.hypot(px - druck.px, py - druck.py) > 4) druck.bewegt = true;
      if (druck && !druck.bewegt) return;
      if (griff) { griffBewegen(invX(px), invY(py), ev.shiftKey, ev.ctrlKey || ev.metaKey); zeigerStatus(invX(px), invY(py)); return; }
      if (druck) {
        ansicht.ox = druck.ox + px - druck.px; ansicht.oy = druck.oy + py - druck.py;
        ansicht.folgen = false;
        feld = null;
        ui.bild.style.cursor = 'grabbing';
        zeichnen();
        return;
      }
      const neu = griffBei(px, py, einzelnVon(ev));
      if (schluessel(neu) !== schluessel(griffUnter)) { griffUnter = neu; zeichnen(); }
      ui.bild.style.cursor = neu ? neu.cursor : 'crosshair';
      zeigerStatus(invX(px), invY(py));
    });
    const loslassen = ev => {
      const klick = druck && !druck.bewegt && !griff && erg && erg.ok && ev.type === 'pointerup';
      if (klick) {
        const x = runden(invX(druck.px)), y = runden(invY(druck.py));
        if (L.sonde(erg, x, y)) aendern(() => modell.sonden.push({ name: 'S' + (modell.sonden.length + 1), x, y }), false, true);
      }
      const gezogen = griff && !griff.nurAnzeige && druck && druck.geaendert;
      griff = null; druck = null;
      if (gezogen) ansichtNachfuehren();              // erst jetzt, damit die Kante beim Ziehen unter dem Zeiger blieb
      zeichnen();
    };
    ui.bild.addEventListener('pointerup', loslassen);
    ui.bild.addEventListener('pointercancel', loslassen);
    ui.bild.addEventListener('pointerleave', () => {
      if (!griff && griffUnter) { griffUnter = null; zeichnen(); }
      delete ui.status.dataset.zeiger;
      ui.status.textContent = ui.status.dataset.rechnung || '';
    });
    ui.bild.addEventListener('wheel', ev => {
      if (!modell || !(ev.ctrlKey || ev.metaKey)) return;          // ohne Taste scrollt die Seite wie gewohnt
      ev.preventDefault();
      zoomen(Math.exp(-Math.max(-50, Math.min(50, ev.deltaY)) * 0.01), ...zeiger(ev));
    }, { passive: false });
    function zeigerStatus(x, y) {
      if (!erg || !erg.ok) return;
      const n = ansicht.s > 4 ? 1 : 0, teile = [`${erg.rotation ? 'r' : 'x'} ${de(x, n)} mm, y ${de(y, n)} mm`], s = L.sonde(erg, x, y);
      if (s) teile.push(`${de(s.T, 2)} °C`, `q ${dz(s.q)} W/m²`, s.stoff.name);
      else {
        const i = L.zelleBei(erg.xs, x), j = L.zelleBei(erg.ys, y), c = i + j * erg.EX;
        if (i >= 0 && j >= 0 && erg.art[c] === 2) { const z = erg.bereiche[erg.bereichDer[c]]; teile.push(`${z.name}, ${de(z.T, 1)} °C`); }
      }
      ui.status.dataset.zeiger = '1';
      ui.status.textContent = teile.join(' · ') + ' · ' + (ui.status.dataset.rechnung || '');
    }

    // ---------- Speichern und Laden ----------
    let speichernZeit = 0;
    function speichernSpaeter() {
      clearTimeout(speichernZeit);
      speichernZeit = setTimeout(() => {
        if (schonen) return;
        try { localStorage.setItem(SPEICHER, JSON.stringify({ modell, vorlageId, geaendert })); } catch (e) { /* Speicher gesperrt: dann eben nicht */ }
      }, 400);
    }
    function melden(t, dauer = 4000) {
      ui.meldung.textContent = t;
      clearTimeout(melden.zeit);
      melden.zeit = setTimeout(() => { ui.meldung.textContent = ''; }, dauer);
    }
    async function linkKopieren() {
      const url = location.origin + location.pathname + (vorlageVon(vorlageId) && !geaendert ? '#vorlage=' + vorlageId : '#modell=' + await D.kodieren(modell));
      try { await navigator.clipboard.writeText(url); melden('Link kopiert'); }
      catch (e) { window.prompt('Link zum Modell (kopieren mit Strg+C bzw. Cmd+C):', url); }
    }
    function herunterladen(inhalt, typ, name) {
      const a = el('a', { href: URL.createObjectURL(new Blob([inhalt], { type: typ })), download: name });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    function jsonSpeichern() { herunterladen(JSON.stringify(modell, null, 2), 'application/json', 'browser_fem.json'); }
    function jsonLaden() {
      const f = ui.datei.files && ui.datei.files[0];
      if (!f) return;
      f.text().then(t => { const m = D.normalisieren(JSON.parse(t)); merken(); setzen(m, ''); geaendert = true; melden('Modell geladen'); })
        .catch(() => melden('Die Datei ist kein gültiges Modell.'))
        .finally(() => { ui.datei.value = ''; });
    }
    async function ausAdresse() {
      const h = location.hash, eigenes = geaendert || schonen;
      const laden = (m, id) => {
        if (modell) merken(true);
        setzen(m, id);
        schonen = eigenes;
        if (eigenes) melden('Ihr voriges Modell kommt mit „Rückgängig“ zurück.');
        return true;
      };
      if (h.startsWith('#modell=')) {
        try { laden(await D.dekodieren(h.slice(8)), ''); geaendert = true; return true; } catch (e) { melden('Der Link enthält kein gültiges Modell.'); }
      }
      const v = h.startsWith('#vorlage=') && vorlageVon(h.slice(9));
      if (!v) return false;
      if (uebung(v)) await katalog;
      if (!frei(v)) { nochZu(v); return false; }
      return laden(v.modell(), v.id);
    }

    // ---------- Start ----------
    // Ein gespeichertes eigenes Modell kommt auch dann zuerst, wenn der Link ein anderes nennt: so holt „Rückgängig“ es zurück
    (async () => {
      const gespeichert = nurEigenes => {
        try {
          const g = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
          if (!g || !g.modell || (nurEigenes && g.geaendert === false)) return false;
          const v = g.geaendert === false && vorlageVon(g.vorlageId);      // unverändert: neu aus der Liste, sie kann inzwischen korrigiert sein
          if (v && !frei(v)) return false;
          setzen(v ? v.modell() : g.modell, g.vorlageId); geaendert = g.geaendert !== false; kopfzeile();
          return true;
        } catch (e) { return false; }
      };
      const eigenes = gespeichert(true);
      if (await ausAdresse() || eigenes) return;
      await katalog;                                            // die zuletzt gezeigte Vorlage kann eine Übung sein
      if (!gespeichert()) setzen(vorlageVon('aussenwand-a').modell(), 'aussenwand-a');
    })();
    window.addEventListener('hashchange', () => { ausAdresse(); });
    let breite = 0;
    // Das Bild nimmt Farben und Schrift der Seite: neu zeichnen nach dem Wechsel Hell/Dunkel und wenn die Schrift geladen ist
    new MutationObserver(zeichnen).observe(document.body, { attributes: true, attributeFilter: ['data-md-color-scheme'] });
    for (const dicke of [400, 600, 700]) document.fonts.load(`${dicke} 12px ${SCHRIFT}`).then(zeichnen, () => {});
    // Neue Breite: erst im nächsten Bild einpassen; die neue Höhe noch im Rückruf meldet Safari als Fehler „ResizeObserver loop“
    new ResizeObserver(() => requestAnimationFrame(() => {
      const w = ui.bild.clientWidth;
      if (!modell || Math.abs(w - breite) < 2) return;
      const erstes = !breite;
      breite = w;
      if (!erstes || Math.abs(w - ansicht.w) > 1) einpassen(ansicht.folgen ? null : ausschnitt());
    })).observe(ui.bild);
  }

  // Beta-Sperre: data-passwort="salz:sha256" am Container. Nur ein Sichtschutz, kein Zugriffsschutz (der Code ist öffentlich).
  async function hashVon(text) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
  }
  function sperre(wurzel, weiter) {
    const [salz, soll] = wurzel.dataset.passwort.split(':'), SCHLUESSEL = 'wandschnitt-beta';
    let gemerkt = null;
    try { gemerkt = localStorage.getItem(SCHLUESSEL); } catch (e) { /* ohne Speicher jedes Mal fragen */ }
    if (gemerkt === soll) { weiter(); return; }
    const eingabe = el('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'Passwort' });
    const meldung = el('span', { class: 'ws-sperre-meldung', 'aria-live': 'polite' });
    const form = el('form', { class: 'ws-sperre' },
      el('div', { text: 'Browser-FEM ist noch in der Erprobung und nur mit Passwort zugänglich.' }),
      eingabe, el('button', { type: 'submit' }, 'Öffnen'), meldung);
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (await hashVon(salz + eingabe.value) === soll) {
        try { localStorage.setItem(SCHLUESSEL, soll); } catch (e) { /* dann beim nächsten Mal wieder fragen */ }
        weiter();
      } else {
        meldung.textContent = 'Das Passwort stimmt nicht.';
        eingabe.select();
      }
    });
    wurzel.textContent = '';
    wurzel.append(form);
  }

  function init() {
    const wurzel = document.getElementById('wandschnitt');
    if (!wurzel || !window.WandschnittLoeser || !window.WandschnittDaten) return;
    if (wurzel.dataset.passwort) sperre(wurzel, () => starten(wurzel));
    else starten(wurzel);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
