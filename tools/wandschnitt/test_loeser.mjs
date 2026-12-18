// Tests für den Rechenkern von Browser-FEM (früher Wandschnitt 2D, docs/assets/js/wandschnitt-loeser.js), ohne Abhängigkeiten.
//
// Aufruf:  node tools/wandschnitt/test_loeser.mjs
//
// Sollwerte: Außenecke aus tools/sollwerte/p1_uebungen.py (scikit-fem, P2-Dreiecke) und ANSYS (Felix, 20.10.2026),
// Wärmestrom innen mit scikit-fem auf demselben Netz nachgerechnet (9,6775 W/m bei 4 und 6 mm Netzweite),
// 1D-Wand gegen die Handrechnung mit Widerständen in Reihe, Kreise und Rotationssymmetrie gegen die Formeln für Rohr
// und Zylinder. Beispiele aus dem Praktikum: Sollwert und Toleranz wie auf der Kursseite. Dazu die 2D-Prüffälle der DIN EN ISO 10211.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const L = require('../../docs/assets/js/wandschnitt-loeser.js');
const D = require('../../docs/assets/js/wandschnitt-daten.js');

let fehlerZahl = 0;
const pruefe = (name, ok, info = '') => {
  console.log(`${ok ? 'ok    ' : 'FEHLER'} ${name}${info ? ': ' + info : ''}`);
  if (!ok) fehlerZahl++;
};
const nahe = (a, b, tol) => Math.abs(a - b) <= tol;
const vorlage = id => D.VORLAGEN.find(v => v.id === id).modell();
const rechne = m => L.rechnen(D.normalisieren(m), D.BIBLIOTHEK);
const strom = (e, id) => e.auswertung.find(z => z.id === id).strom;

// Außenecke (P1 Übung 2)
{
  const m = vorlage('aussenecke'), e = rechne(m);
  pruefe('Außenecke rechnet', e.ok, e.ok ? `${e.knoten} Knoten, ${e.ms.gesamt.toFixed(1)} ms` : e.fehler.join(' '));
  const ecke = L.sonde(e, 315, 315), wand = L.sonde(e, 1000, 315);
  pruefe('Ecke innen 17,385 °C (scikit-fem), ANSYS 17,384 °C', nahe(ecke.T, 17.385, 0.01), ecke.T.toFixed(4));
  pruefe('Wand ungestört 18,497 °C (scikit-fem)', nahe(wand.T, 18.497, 0.01), wand.T.toFixed(4));
  const f = e.frsi.find(z => z.id === 'raum');
  pruefe('f_Rsi 0,8954', nahe(f.wert, 0.8954, 0.0005), f.wert.toFixed(5));
  pruefe('kleinste Oberflächentemperatur liegt in der Ecke', nahe(f.ort[0], 315, 1e-6) && nahe(f.ort[1], 315, 1e-6), f.ort.join(', '));
  const innen = e.auswertung.find(z => z.id === 'raum');
  pruefe('Wärmestrom innen 9,6775 W/m (scikit-fem)', nahe(innen.strom, 9.6775, 0.02), innen.strom.toFixed(4));
  pruefe('Energiebilanz', Math.abs(e.bilanz) < 1e-6 * innen.strom, e.bilanz.toExponential(1) + ' W/m');

  // ψ: zwei flankierende Wände, Außenmaß 1000 mm, Innenmaß 685 mm
  const p = e.psi, U = 1 / (0.25 + 0.175 / 0.99 + 0.14 / 0.035 + 0.04);
  pruefe('ψ: zwei flankierende Bauteile', p.elemente && p.elemente.length === 2, p.fehler || p.elemente.map(x => x.lage).join(', '));
  pruefe('ψ: U der Wand wie 1D', p.elemente.every(x => nahe(x.U, U, 1e-9)), p.elemente.map(x => x.U.toFixed(5)).join(', '));
  pruefe('ψ: Außenmaß 1000 mm, Innenmaß 685 mm', p.elemente.every(x => nahe(x.lAussen, 1000, 1e-6) && nahe(x.lInnen, 685, 1e-6)),
    p.elemente.map(x => `${x.lAussen}/${x.lInnen}`).join(', '));
  pruefe('ψ: L2D = Φ/(θi − θe)', nahe(p.L2D, innen.strom / 25, 1e-12), p.L2D.toFixed(5));
  pruefe('ψ außen negativ, innen positiv (Außenecke)', p.psiAussen < 0 && p.psiInnen > 0, `ψe ${p.psiAussen.toFixed(4)}, ψi ${p.psiInnen.toFixed(4)} W/(m·K)`);

  // Netzkonvergenz an der Ecke
  const werte = [40, 20, 10].map(h => L.sonde(rechne(Object.assign(vorlage('aussenecke'), { netz: h })), 315, 315).T);
  pruefe('Netzkonvergenz Ecke (40, 20, 10 mm)', werte.every(t => nahe(t, 17.385, 0.02)), werte.map(t => t.toFixed(4)).join(', '));
}

// Prüffälle 1 und 2 nach DIN EN ISO 10211, Anhang mit der Validierung von Rechenverfahren: höchstens 0,1 K und 0,1 W/m Abweichung
{
  const luft = (bereich, x0, x1, y0, y1) => ({ art: 'luft', bereich, x0, x1, y0, y1 }), mat = (stoff, x0, x1, y0, y1) => ({ art: 'material', stoff, x0, x1, y0, y1 });
  const stoffe = o => Object.entries(o).map(([id, lambda]) => ({ id, name: id, lambda }));
  // Fall 1: halbe Viereckstütze 200 x 400 mm, oben 20 °C, sonst 0 °C. Sollwerte: Reihe über sin(kx) · sinh(ky) / sinh(400k) mit k = nπ/400
  const reihe = (x, y) => {
    let s = 0;
    for (let n = 1; n < 200; n += 2) {
      const k = n * Math.PI / 400;
      s += 80 / (n * Math.PI) * Math.sin(k * x) * (Math.exp(k * (y - 400)) - Math.exp(-k * (y + 400))) / (1 - Math.exp(-800 * k));
    }
    return s;
  };
  const punkte = [50, 100, 150, 200, 250, 300, 350].flatMap(y => [50, 100, 150, 200].map(x => [x, y]));
  // Fall 2: gedämmte Wand mit Aluminium. Geometrie und Sollwerte: https://www.simscale.com/docs/validation-cases/thermal-bridge-case-2/
  const soll = [[0, 47.5, 7.1], [500, 47.5, 0.8], [0, 41.5, 7.9], [15, 41.5, 6.3], [500, 41.5, 0.8], [0, 36.5, 16.4], [15, 36.5, 16.3], [0, 0, 16.8], [500, 0, 18.3]];
  for (const netz of [20, 5]) {
    const e1 = rechne({ netz, bereiche: [{ id: 'oben', T: 20, unendlich: true }, { id: 'rest', T: 0, unendlich: true }], eigeneStoffe: stoffe({ m: 1 }),
      rechtecke: [luft('oben', 0, 200, 400, 450), luft('rest', -50, 0, 0, 400), luft('rest', 0, 200, -50, 0), mat('m', 0, 200, 0, 400)] });
    const d1 = Math.max(...punkte.map(([x, y]) => Math.abs(L.sonde(e1, x, y).T - reihe(x, y))));
    pruefe(`ISO 10211 Fall 1, Netz ${netz} mm`, d1 < 0.1, `an 28 Punkten höchstens ${d1.toFixed(3)} K`);
    const e2 = rechne({ netz, bereiche: [{ id: 'kalt', T: 0, h: 1 / 0.06 }, { id: 'warm', T: 20, h: 1 / 0.11 }], eigeneStoffe: stoffe({ beton: 1.15, holz: 0.12, daemmung: 0.029, alu: 230 }),
      rechtecke: [luft('kalt', 0, 500, 47.5, 60), luft('warm', 0, 500, -20, 0), mat('daemmung', 0, 500, 1.5, 41.5), mat('beton', 0, 500, 41.5, 47.5), mat('holz', 0, 15, 36.5, 41.5),
        mat('alu', 0, 15, 35, 36.5), mat('alu', 0, 1.5, 1.5, 35), mat('alu', 0, 500, 0, 1.5)] });
    const d2 = Math.max(...soll.map(([x, y, T]) => Math.abs(L.sonde(e2, x, y).T - T)));
    pruefe(`ISO 10211 Fall 2, Netz ${netz} mm`, d2 < 0.1 && nahe(strom(e2, 'warm'), 9.5, 0.1), `an 9 Punkten höchstens ${d2.toFixed(3)} K, ${strom(e2, 'warm').toFixed(3)} W/m gegen 9,5`);
  }
}

// 1D-Wand: Streifen 200 mm hoch, oben und unten adiabat
const wand1d = (hi, he, unendlich) => ({
  version: 1, netz: 10, grenze: null,
  bereiche: [
    { id: 'a', name: 'außen', rolle: 'aussen', T: -5, h: he, unendlich },
    { id: 'i', name: 'innen', rolle: 'innen', T: 20, h: hi, unendlich },
  ],
  rechtecke: [
    { art: 'luft', bereich: 'a', x0: -50, x1: 0, y0: 0, y1: 200 }, { art: 'luft', bereich: 'i', x0: 315, x1: 365, y0: 0, y1: 200 },
    { art: 'material', stoff: 'eps035', x0: 0, x1: 140, y0: 0, y1: 200 }, { art: 'material', stoff: 'ks1800', x0: 140, x1: 315, y0: 0, y1: 200 },
  ],
  sonden: [], eigeneStoffe: [],
});
{
  const e = rechne(wand1d(4, 25, false));
  const R = 0.25 + 0.14 / 0.035 + 0.175 / 0.99 + 0.04, q = 25 / R;
  const tsi = L.sonde(e, 315, 100).T, tf = L.sonde(e, 140, 100).T;
  pruefe('1D-Wand: Oberfläche innen', nahe(tsi, 20 - q * 0.25, 1e-9), `${tsi.toFixed(6)} gegen ${(20 - q * 0.25).toFixed(6)}`);
  pruefe('1D-Wand: Trennfuge', nahe(tf, 20 - q * (0.25 + 0.175 / 0.99), 1e-9), tf.toFixed(6));
  pruefe('1D-Wand: Wärmestrom = q · 0,2 m', nahe(e.auswertung.find(z => z.id === 'i').strom, q * 0.2, 1e-9), (q * 0.2).toFixed(6) + ' W/m');
  const iso = L.isolinie(e, 10);
  pruefe('1D-Wand: Isotherme 10 °C senkrecht', iso.length > 0 && iso.every(s => nahe(s[0], s[2], 1e-9)), iso.length + ' Strecken');
  const tx = (20 - q * (0.25 + 0.175 / 0.99) - 10) / q * 0.035 * 1000;   // 10 °C liegt im EPS: Abstand von der Trennfuge nach außen
  pruefe('1D-Wand: Lage der Isotherme 10 °C', iso.every(s => nahe(s[0], 140 - tx, 1e-6)), `${iso[0][0].toFixed(3)} gegen ${(140 - tx).toFixed(3)} mm`);
  // Pfad quer durch die Wand, von der Außenluft bis in die Raumluft, alle 0,5 mm (kein Punkt genau auf einer Kante)
  const P = L.pfad(e, -50.25, 100, 365.25, 100, 831), tse = -5 + q * 0.04;
  const hand = x => (x <= 140 ? tse + q * x / 35 : tse + q * (4 + (x - 140) / 990));    // EPS 1/35, Kalksandstein 1/990 m²K/W je mm
  const imMaterial = P.filter(p => p.T !== null);
  pruefe('Pfad: im Material wie die Handrechnung', imMaterial.length === 630 && imMaterial.every(p => nahe(p.T, hand(p.x), 1e-8)), `${imMaterial.length} Punkte`);
  pruefe('Pfad: Lücken genau in den Umgebungen', P.every(p => (p.T === null) === (p.x < 0 || p.x > 315)));
  pruefe('Pfad: s ist der Abstand von A', nahe(P[831].s, 415.5, 1e-9) && nahe(P[1].s, 0.5, 1e-12), P[831].s.toFixed(6) + ' mm');
}
{
  const e = rechne(wand1d(4, 25, true));
  const tsi = L.sonde(e, 315, 100).T, tse = L.sonde(e, 0, 100).T;
  pruefe('h → ∞: Oberflächen nehmen die Lufttemperatur an', nahe(tsi, 20, 1e-4) && nahe(tse, -5, 1e-4), `${tsi.toFixed(6)} / ${tse.toFixed(6)}`);
  const q = 25 / (0.14 / 0.035 + 0.175 / 0.99);
  pruefe('h → ∞: Wärmestrom ohne Übergangswiderstände', nahe(e.auswertung.find(z => z.id === 'i').strom, q * 0.2, 1e-4), (q * 0.2).toFixed(5) + ' W/m');
}

// Außenwand (P1 Vorzeigebeispiel, Fall b): eindimensional, ψ = 0
{
  const e = rechne(vorlage('aussenwand'));
  const q = 30 / (1 / 7.7 + 0.175 / 0.99 + 0.14 / 0.035 + 1 / 25);
  pruefe('Außenwand: q = 6,9019 W/m² wie P1 Fall b', nahe(e.auswertung.find(z => z.id === 'raum').strom, q * 1.0, 1e-9), `${q.toFixed(4)} W/m²`);
  pruefe('Außenwand: ψ = 0 (gerade Wand, oben und unten geschnitten)', e.psi.elemente && nahe(e.psi.psiAussen, 0, 1e-9) && nahe(e.psi.psiInnen, 0, 1e-9),
    e.psi.fehler || `${e.psi.psiAussen.toExponential(1)} / ${e.psi.psiInnen.toExponential(1)}`);
}

// Wände liegen wie in ihrer Aufgabenskizze: innen links, außen rechts (Befund 18.12.2026: drei lagen gespiegelt)
{
  const x0 = (id, rolle) => { const m = vorlage(id); return m.rechtecke.find(r => r.art === 'luft' && m.bereiche.find(b => b.id === r.bereich).rolle === rolle).x0; };
  const falsch = ['aussenwand-a', 'aussenwand', 'altbau', 'betonwand-nacht', 'betonwand-sonne'].filter(id => !(x0(id, 'innen') < 0 && x0(id, 'aussen') > 0));
  pruefe('Wände: innen links, außen rechts wie in der Skizze', !falsch.length, falsch.join(', '));
}

// Balkonplatte: Außenmaß über die Decke durchgehend, Innenmaß bis zur Decke
{
  const ohne = rechne(vorlage('balkonplatte')), mit = rechne(vorlage('balkonplatte-trennung'));
  pruefe('Balkonplatte rechnet', ohne.ok && mit.ok, `${ohne.knoten} und ${mit.knoten} Knoten, ${ohne.ms.gesamt.toFixed(1)} und ${mit.ms.gesamt.toFixed(1)} ms`);
  const p = ohne.psi;
  pruefe('Balkonplatte: Wand oben und unten flankierend', p.elemente && p.elemente.length === 2, p.fehler || p.elemente.map(x => x.lage).join(', '));
  pruefe('Balkonplatte: Außenmaß 1100 mm, Innenmaß 1000 mm', p.elemente.every(x => nahe(x.lAussen, 1100, 1e-6) && nahe(x.lInnen, 1000, 1e-6)),
    p.elemente.map(x => `${x.lAussen}/${x.lInnen}`).join(', '));
  pruefe('Balkonplatte: Trennung senkt ψ', mit.psi.psiAussen < p.psiAussen && mit.psi.psiAussen > 0,
    `ψe ohne ${p.psiAussen.toFixed(3)}, mit ${mit.psi.psiAussen.toFixed(3)} W/(m·K)`);
  pruefe('Balkonplatte: Energiebilanz', Math.abs(ohne.bilanz) < 1e-6 && Math.abs(mit.bilanz) < 1e-6, ohne.bilanz.toExponential(1));
}

// Beispiele aus dem Praktikum gegen die Werte der Kursseite (Toleranz der Selbsttests)
{
  const soll = (name, wert, ziel, tol, stellen = 2) => pruefe(`${name}: ${ziel} ± ${tol}`, nahe(wert, ziel, tol), wert.toFixed(stellen));
  const T = (e, x, y) => L.sonde(e, x, y).T;
  let e = rechne(vorlage('aussenwand-a'));
  soll('P1 Außenwand a), q in W/m²', strom(e, 'raum'), 7.1826, 0.0005, 4);
  soll('P1 Außenwand a), Trennfuge', T(e, 175, 500), 18.73, 0.005);
  e = rechne(vorlage('altbau'));
  soll('P1 Übung 1, q in W/m²', strom(e, 'raum'), 6.37, 0.05);
  soll('P1 Übung 1, U-Wert', e.psi.elemente[0].U, 0.212, 0.002, 4);
  soll('P1 Übung 1, Oberfläche innen', T(e, 0, 500), 19.17, 0.05);
  e = rechne(vorlage('fussbodenheizung'));
  soll('P1 Übung 3, über dem Rohr', T(e, 0, 65), 29.87, 0.15);
  soll('P1 Übung 3, zwischen den Rohren', T(e, -75, 65), 28.78, 0.15);
  soll('P1 Übung 3, q in W/m²', -strom(e, 'raum') / 0.15, 100.2, 3);
  {
    // Pfad wie auf der Kursseite: senkrecht durch die Rohrmitte, von der Dämmung (y = 0) bis zur Oberfläche (y = 65 mm)
    const pf = D.normalisieren(vorlage('fussbodenheizung')).pfad, P = L.pfad(e, pf.x0, pf.y0, pf.x1, pf.y1, 400);
    pruefe('P1 Übung 3: Pfad wie auf der Kursseite', JSON.stringify(pf) === '{"x0":0,"y0":0,"x1":0,"y1":65}', JSON.stringify(pf));
    pruefe('P1 Übung 3: Pfadende ist die Oberfläche über dem Rohr', nahe(P[400].T, T(e, 0, 65), 1e-12), P[400].T.toFixed(3) + ' °C');
    const luecke = P.filter(p => p.T === null);
    pruefe('P1 Übung 3: Lücke nur im Rohr (Wasser, y 12 bis 28 mm)', luecke.length > 0 && luecke.every(p => p.y >= 12 && p.y <= 28) && P.every(p => p.T !== null || (p.y > 11.5 && p.y < 28.5)), `${luecke.length} von 401 Punkten`);
  }
  const ohneStrahlung = vorlage('heizungsrohr');
  ohneStrahlung.bereiche[0].eps = 0;
  soll('P2 Übung 1 a), nur Konvektion, W/m', strom(rechne(ohneStrahlung), 'wasser'), 26.38, 0.4);
  e = rechne(vorlage('heizungsrohr'));
  soll('P2 Übung 1 b), mit Strahlung, W/m', strom(e, 'wasser'), 49.09, 0.7);
  soll('P2 Übung 1 c), Anteil Strahlung in %', 100 * e.auswertung.find(z => z.id === 'keller').strahlung / strom(e, 'keller'), 46.7, 1);
  soll('P2 Übung 1 d), gedämmt, W/m', strom(rechne(vorlage('heizungsrohr-daemmung')), 'wasser'), 9.8, 0.3);
  e = rechne(vorlage('erdkabel'));
  soll('P2 Übung 3 a), Leiter', e.tMax, 57.72, 0.8);
  soll('P2 Übung 3, Wärmequelle in W/m', e.quelle, 35.6, 0.3);
  soll('P2 Übung 3 b), Leiter', rechne(vorlage('erdkabel-sand')).tMax, 95.67, 1.2);
  soll('P3 Fernwärmerohr, W/m', strom(rechne(vorlage('fernwaermerohr')), 'vorlauf'), 19.46, 0.1);
  soll('P3 Fernwärmerohr, zweimal die Hälfte, W/m', 2 * strom(rechne(vorlage('fernwaermerohr-halb')), 'vorlauf'), 19.48, 0.1);
  soll('P3 Pufferspeicher, W', strom(rechne(vorlage('pufferspeicher')), 'wasser'), 77.275, 0.1);
  e = rechne(vorlage('vor-ruecklauf'));
  soll('P3 Übung 1, Vorlauf, W/m', strom(e, 'vorlauf'), 18.55, 0.4);
  soll('P3 Übung 1, Rücklauf, W/m', strom(e, 'ruecklauf'), 9.46, 0.25);
  e = rechne(vorlage('balkonplatte'));
  soll('P3 Übung 2, Wärmestrom, W/m', -strom(e, 'aussen'), 35.92, 0.7);
  soll('P3 Übung 2, ψ_e ohne Trennung', e.psi.psiAussen, 0.931, 0.02, 3);
  soll('P3 Übung 2, ψ_e mit Trennung', rechne(vorlage('balkonplatte-trennung')).psi.psiAussen, 0.234, 0.01, 3);
  const schimmel = vorlage('balkonplatte');
  for (const b of schimmel.bereiche) if (b.rolle === 'innen') b.h = 4;
  e = rechne(schimmel);
  soll('P3 Übung 2 d), Ecke mit R_si 0,25', e.frsi[0].tMin, 13.66, 0.1);
  soll('P3 Übung 2 e), f_Rsi', e.frsi[0].wert, 0.746, 0.007, 3);
  soll('P3 Übung 3 a), Flansch ohne Kappe, W', strom(rechne(vorlage('flansch')), 'wasser'), 35.03, 0.5);
  soll('P3 Übung 3 b), Flansch mit Kappe, W', strom(rechne(vorlage('flansch-kappe')), 'wasser'), 13.77, 0.2);
  e = rechne(vorlage('betonwand-nacht'));
  soll('P4 Nacht, innen', T(e, 0, 300), 18.261, 0.001, 3);
  soll('P4 Nacht, außen', T(e, 300, 300), 12.464, 0.001, 3);
  e = rechne(vorlage('betonwand-sonne'));
  soll('P4 Sonne stationär, innen', T(e, 0, 300), 25.07, 0.01);
  soll('P4 Sonne stationär, außen', T(e, 300, 300), 41.98, 0.01);
}
pruefe('Alle Vorlagen: Energiebilanz und höchstens 10 000 Knoten', D.VORLAGEN.every(v => {
  const e = rechne(v.modell());
  return e.ok && e.knoten <= 10000 && Math.abs(e.bilanz) < 1e-3 && e.auswertung.length === v.modell().bereiche.length;
}), `${D.VORLAGEN.length} Vorlagen`);

// Kreise und Rotation gegen Formeln
{
  // Rohr, innen 80 °C, außen 10 °C: Φ/L = 2π λ ΔT / ln(da/di); der Kreis liegt schräg im Raster und füllt das Rechteck nicht aus
  const ring = (x, y, netz) => rechne({
    netz, bereiche: [{ id: 'i', T: 80, unendlich: true }, { id: 'a', T: 10, unendlich: true }], eigeneStoffe: [{ id: 'm', lambda: 0.5 }],
    rechtecke: [{ art: 'luft', bereich: 'a', x0: 0, x1: 300, y0: 0, y1: 260 }, { form: 'kreis', art: 'material', stoff: 'm', x, y, d: 200 }, { form: 'kreis', art: 'luft', bereich: 'i', x, y, d: 80 }],
  });
  const ziel = 2 * Math.PI * 0.5 * 70 / Math.log(200 / 80);
  const werte = [[150, 130, 20], [137.3, 121.9, 20], [150, 130, 5]].map(a => strom(ring(...a), 'i'));
  pruefe('Kreisring: Wärmestrom wie die Formel (0,5 %)', werte.every(w => nahe(w / ziel, 1, 0.005)), `${werte.map(w => w.toFixed(2)).join(', ')} gegen ${ziel.toFixed(2)} W/m`);

  // Rotation: dieselbe Rohrwand als Halbschnitt, Stück von 500 mm Länge, dazu Konvektion außen
  const rohr = rechne({
    form: 'rotation', netz: 10, bereiche: [{ id: 'i', T: 80, unendlich: true }, { id: 'a', T: 10, h: 12 }], eigeneStoffe: [{ id: 'm', lambda: 0.5 }],
    rechtecke: [{ art: 'luft', bereich: 'i', x0: 0, x1: 40, y0: 0, y1: 500 }, { art: 'luft', bereich: 'a', x0: 100, x1: 150, y0: 0, y1: 500 }, { art: 'material', stoff: 'm', x0: 40, x1: 100, y0: 0, y1: 500 }],
  });
  const zielRohr = 70 / (Math.log(100 / 40) / (2 * Math.PI * 0.5 * 0.5) + 1 / (12 * 2 * Math.PI * 0.1 * 0.5));
  pruefe('Rotationssymmetrisches Rohr wie die Formel (0,1 %)', nahe(strom(rohr, 'i') / zielRohr, 1, 0.001), `${strom(rohr, 'i').toFixed(3)} gegen ${zielRohr.toFixed(3)} W`);
  pruefe('Rotation: Fläche außen 2πrL', nahe(rohr.auswertung.find(z => z.id === 'a').flaeche, 2 * Math.PI * 0.1 * 0.5, 1e-9));

  // Vollzylinder mit Wärmequelle: T(0) − T(R) = q R² / (4 λ)
  const stab = rechne({
    form: 'rotation', netz: 2, bereiche: [{ id: 'a', T: 20, unendlich: true }], eigeneStoffe: [{ id: 'm', lambda: 2 }],
    rechtecke: [{ art: 'luft', bereich: 'a', x0: 50, x1: 70, y0: 0, y1: 100 }, { art: 'material', stoff: 'm', x0: 0, x1: 50, y0: 0, y1: 100, quelle: 40000 }],
  });
  pruefe('Zylinder mit Wärmequelle: Mitte wie die Formel', nahe(L.sonde(stab, 0, 50).T, 20 + 40000 * 0.05 ** 2 / (4 * 2), 0.05), L.sonde(stab, 0, 50).T.toFixed(3) + ' gegen 32,5 °C');

  // Strahlung zwischen Platte und Umgebung ohne Konvektion: Handrechnung über q = λ/d (Ti − T) = ε σ (T⁴ − Ts⁴)
  const platte = rechne({
    netz: 20, bereiche: [{ id: 'i', T: 100, unendlich: true }, { id: 'a', T: 20, h: 0, eps: 0.8, Ts: 0 }], eigeneStoffe: [{ id: 'm', lambda: 1 }],
    rechtecke: [{ art: 'luft', bereich: 'i', x0: -50, x1: 0, y0: 0, y1: 100 }, { art: 'luft', bereich: 'a', x0: 200, x1: 250, y0: 0, y1: 100 }, { art: 'material', stoff: 'm', x0: 0, x1: 200, y0: 0, y1: 100 }],
  });
  const To = L.sonde(platte, 200, 50).T, qStrahl = 0.8 * 5.670374419e-8 * ((To + 273.15) ** 4 - 273.15 ** 4);
  pruefe('Nur Strahlung: Leitung und Strahlung im Gleichgewicht', nahe(qStrahl, (100 - To) / 0.2, 1e-4), `${To.toFixed(3)} °C, ${qStrahl.toFixed(5)} gegen ${((100 - To) / 0.2).toFixed(5)} W/m², ${platte.schritte} Schritte`);
}

// Anordnungen abseits der Vorlagen
{
  const luft = (bereich, x0, x1, y0, y1) => ({ art: 'luft', bereich, x0, x1, y0, y1 });
  const mat = (stoff, x0, x1, y0, y1) => ({ art: 'material', stoff, x0, x1, y0, y1 });
  const rund = (was, x, y, d) => Object.assign({ form: 'kreis', x, y, d }, was);
  const fest = (id, T) => ({ id, T, unendlich: true });
  const AUSSEN = { id: 'aussen', rolle: 'aussen', T: -5, h: 25 }, RAUM = { id: 'raum', rolle: 'innen', T: 20, h: 1 / 0.13 };
  const schnitt = rechtecke => rechne({ netz: 20, bereiche: [AUSSEN, RAUM], rechtecke });

  // ψ: Umgebungen dürfen über den Schnitt hinausragen, aber nicht vor ihm enden
  const ecke = (i, x1) => { const m = vorlage('aussenecke'); m.rechtecke[i].x1 = x1; return rechne(m).psi; };
  const werte = [ecke(0, 1000), ecke(0, 1100), ecke(2, 1100)];
  pruefe('ψ: gleich, wenn eine Umgebung übersteht', werte.every(p => nahe(p.psiAussen, -0.0606, 0.0005) && nahe(p.psiInnen, 0.0804, 0.0005)), werte.map(p => p.psiAussen.toFixed(4)).join(', '));
  pruefe('ψ: Meldung, wenn eine Umgebung vor dem Schnitt endet', /Schnitt/.test(ecke(0, 950).fehler), ecke(0, 950).fehler);

  // ψ: Baustoffwechsel in der Wand, 1500 mm Vollziegel über 500 mm Stahlbeton. Längen enden am Wechsel, ψ = L2D − Σ U·l
  const wechsel = schnitt([luft('aussen', -200, 0, 0, 2000), luft('raum', 365, 565, 0, 2000), mat('vz1600', 0, 365, 500, 2000), mat('stb1', 0, 365, 0, 500)]);
  const U = lambda => 1 / (0.13 + 0.365 / lambda + 0.04), lam = id => D.BIBLIOTHEK.find(s => s.id === id).lambda, w = wechsel.psi;
  pruefe('ψ: Längen enden am Baustoffwechsel', w.elemente.map(x => Math.round(x.lAussen)).sort().join() === '1500,500', w.elemente.map(x => `${x.lage} ${Math.round(x.lAussen)}`).join(', '));
  pruefe('ψ: Wert am Baustoffwechsel', nahe(w.psiAussen, strom(wechsel, 'raum') / 25 - 1.5 * U(lam('vz1600')) - 0.5 * U(lam('stb1')), 1e-9) && nahe(w.psiAussen, 0.023, 0.001), w.psiAussen.toFixed(4));

  // ψ: Attika 500 mm über dem Flachdach, Außenmaß bis Oberkante Dach, Innenmaß bis Unterkante Decke
  const attika = schnitt([luft('aussen', -300, 1500, 0, 2200), luft('raum', 315, 1500, 0, 1000), mat('eps035', 0, 140, 0, 1900), mat('ks1800', 140, 315, 0, 1000),
    mat('stb1', 140, 1500, 1000, 1200), mat('eps035', 140, 1500, 1200, 1400), mat('ks1800', 140, 315, 1200, 1900)]).psi;
  pruefe('ψ: Attika, Längen 1400/1000 und 1500/1185 mm', attika.elemente.map(x => `${x.lAussen}/${x.lInnen}`).sort().join() === '1400/1000,1500/1185', attika.elemente.map(x => `${x.lage} ${x.lAussen}/${x.lInnen}`).join(', '));
  pruefe('ψ: Attika, Wert', nahe(attika.psiAussen, 0.278, 0.002) && nahe(attika.psiInnen, 0.423, 0.002), `ψe ${attika.psiAussen.toFixed(3)}, ψi ${attika.psiInnen.toFixed(3)}`);
  const schacht = schnitt([luft('aussen', -300, 2300, -300, 1500), luft('raum', 200, 1800, 200, 1500), mat('ks1800', 0, 200, 0, 1500), mat('ks1800', 1800, 2000, 0, 1500), mat('ks1800', 200, 1800, 0, 200)]).psi;
  pruefe('ψ: kein Wert bei zwei Anschlüssen in einem Schnitt', !!schacht.fehler, schacht.fehler || 'ψ ' + schacht.psiAussen);

  // f_Rsi: nur bei genau zwei Temperaturen; im Sommer zählt die höchste Oberflächentemperatur
  const frsi = aendern => { const m = vorlage('aussenecke'); aendern(m); const e = rechne(m); return { e, f: e.frsi[0] }; };
  const sommer = frsi(m => { m.bereiche[0].T = 35; });
  pruefe('f_Rsi: im Sommer derselbe Wert', nahe(sommer.f.wert, 0.8954, 0.0005) && !sommer.f.warm, sommer.f.wert.toFixed(4));
  const ohne = [m => { m.bereiche[0].q = 300; }, m => { m.bereiche[0].eps = 0.9; m.bereiche[0].Ts = -15; }, m => { m.rechtecke.filter(r => r.art === 'material')[0].quelle = 500; }].map(frsi);
  pruefe('f_Rsi: kein Wert mit Sonne, Strahlung oder Wärmequelle', ohne.every(x => x.e.ok && !x.f && x.e.frsiFehlt));
  const gegen = vorlage('aussenwand'), q0 = gegen.rechtecke.filter(r => r.art === 'material');
  q0[0].quelle = 100; q0[1].quelle = -100 * (q0[0].x1 - q0[0].x0) / (q0[1].x1 - q0[1].x0);
  pruefe('ψ und f_Rsi: kein Wert mit Quelle und gleich großer Senke', (e => e.ok && Math.abs(e.quelle) < 1e-9 && !!e.psi.fehler && !e.frsi.length)(rechne(gegen)));

  // Anteile am Wärmestrom
  const sonne = rechne(vorlage('betonwand-sonne')).auswertung.find(z => z.eintrag);
  pruefe('Sonne: Eintrag 700 W/m² auf 0,6 m, Rest ist Konvektion', nahe(sonne.eintrag, 420, 1e-9) && nahe(sonne.strom - sonne.eintrag, 30 * (20 - sonne.tMax) * 0.6, 1e-6), `${sonne.eintrag.toFixed(1)} und ${(sonne.strom - sonne.eintrag).toFixed(1)} W/m`);
  const block = rechne({ netz: 20, bereiche: [fest('o', 100), fest('r', 0)], eigeneStoffe: [{ id: 'm', lambda: 1 }], rechtecke: [luft('o', 0, 200, 400, 450), luft('r', -50, 0, 0, 400), luft('r', 200, 250, 0, 400), luft('r', 0, 200, -50, 0), mat('m', 0, 200, 0, 400)] });
  pruefe('Zwei feste Temperaturen in einer Ecke: Wärmestrom ohne Wert, Temperatur stimmt', block.auswertung.every(z => z.sprung && z.sprung[1] === 400) && nahe(L.sonde(block, 100, 200).T, 5.49, 0.15), L.sonde(block, 100, 200).T.toFixed(2) + ' gegen 5,49 °C in der Mitte');
  pruefe('Feste Temperaturen mit Abstand haben einen Wärmestrom', rechne(wand1d(4, 25, true)).auswertung.every(z => !z.sprung));

  // Zwei Umgebungen verschiedener Temperatur berühren sich: der Wärmestrom hängt nicht von der Netzweite ab.
  // Sollwerte für λ 0,035 und 0,5: scikit-fem, P2-Dreiecke, um die Berührstelle verfeinert
  const heiss = fest('warm', 60), kalt = { id: 'kalt', T: 10, h: 25 };
  for (const [name, bereiche, rechtecke, soll] of [
    ['Ecke, fest 60 °C neben Luft', [heiss, kalt], [luft('warm', -50, 100, -50, 0), luft('kalt', -50, 0, 0, 300), mat('m', 0, 100, 0, 300)], [5.6829, 41.3572]],
    ['Fläche, fest 60 °C neben Luft', [heiss, kalt], [luft('warm', -50, 0, 0, 200), luft('kalt', -50, 0, 200, 400), mat('m', 0, 100, 0, 400)], [3.3907, 27.8626]],
    ['Fläche, Raum neben Außenluft', [{ id: 'warm', T: 20, h: 1 / 0.13 }, { ...kalt, T: -5 }], [luft('warm', -50, 0, 0, 200), luft('kalt', -50, 0, 200, 400), mat('m', 0, 100, 0, 400)], [1.2268, 7.9434]],
  ]) {
    const w = [0.035, 0.5].flatMap((lambda, i) => [100, 20, 5].map(netz => strom(rechne({ netz, bereiche, rechtecke, eigeneStoffe: [{ id: 'm', lambda }] }), 'warm') / soll[i] - 1));
    pruefe(`Berührstelle: ${name} (1,5 %, Netz 100, 20, 5 mm)`, w.every(x => Math.abs(x) < 0.015), w.map(x => (100 * x).toFixed(1)).join(', ') + ' %');
  }

  // Wärmestromdichte an Sonden
  const rohr = rechne(vorlage('fernwaermerohr'));
  pruefe('Sonde am Fernwärmerohr: 54,44 ± 0,5 W/m² wie auf der Kursseite', nahe(L.sonde(rohr, 0, -842.7).q, 54.44, 0.5), L.sonde(rohr, 0, -842.7).q.toFixed(2));
  const ring = rechne({ netz: 20, bereiche: [fest('i', 80), fest('a', 10)], eigeneStoffe: [{ id: 'm', lambda: 0.5 }], rechtecke: [luft('a', 0, 300, 0, 260), rund({ art: 'material', stoff: 'm' }, 137.3, 121.9, 200), rund({ art: 'luft', bereich: 'i' }, 137.3, 121.9, 80)] });
  const qRing = r => 0.5 * 70 / Math.log(2.5) / r, abw = [];
  for (const r of [40.5, 60, 99.5]) for (let k = 0; k < 24; k++) abw.push(Math.abs(L.sonde(ring, 137.3 + r * Math.cos(k * 0.27), 121.9 + r * Math.sin(k * 0.27)).q / qRing(r / 1000) - 1));
  pruefe('Sonden im Kreisring: Wärmestromdichte wie die Formel (1 %)', Math.max(...abw) < 0.01, `größte Abweichung ${(100 * Math.max(...abw)).toFixed(1)} %`);

  // Netz: kleine Radien, dünne Trennlagen, große und volle Modelle
  const achse = rechne({ form: 'rotation', netz: 20, bereiche: [fest('i', 80), fest('a', 20)], eigeneStoffe: [{ id: 'd', lambda: 0.035 }], rechtecke: [luft('i', 0, 1, 0, 1000), luft('a', 10, 30, 0, 1000), mat('d', 1, 10, 0, 1000)] });
  const zielAchse = 2 * Math.PI * 0.035 * 60 / Math.log(10);
  pruefe('Rotation, Radius 1 bis 10 mm (1 %)', nahe(strom(achse, 'i') / zielAchse, 1, 0.01), `${strom(achse, 'i').toFixed(3)} gegen ${zielAchse.toFixed(3)} W`);
  const lage = rechne({ netz: 20, bereiche: [fest('i', 80), fest('a', 20)], eigeneStoffe: [{ id: 'd', lambda: 0.04 }, { id: 'b', lambda: 1 }],
    rechtecke: [luft('a', -400, 400, -400, 400), rund({ art: 'material', stoff: 'b' }, 0, 0, 700), rund({ art: 'material', stoff: 'd' }, 0, 0, 500.6), rund({ art: 'luft', bereich: 'i' }, 0, 0, 500)] });
  const zielLage = 60 / (Math.log(250.3 / 250) / (2 * Math.PI * 0.04) + Math.log(350 / 250.3) / (2 * Math.PI));
  pruefe('Trennlage 0,3 mm um ein Rohr Ø 500 (0,5 %)', nahe(strom(lage, 'i') / zielLage, 1, 0.005), `${strom(lage, 'i').toFixed(1)} gegen ${zielLage.toFixed(1)} W/m`);
  const hoch = h => { const m = vorlage('aussenwand'); for (const r of m.rechtecke) r.y1 = h; return rechne(m); };
  pruefe('Wand 1 km hoch: rechnet zügig, q unverändert', nahe(strom(hoch(1e6), 'raum') / 1000, 6.9019, 1e-3) && hoch(1e6).ms.gesamt < 2000, `${hoch(1e6).knoten} Knoten, ${hoch(1e6).ms.gesamt.toFixed(0)} ms`);
  pruefe('Mehr als 1 km wird gemeldet', /1 km/.test((hoch(1.1e6).fehler || [''])[0]));
  const voll = vorlage('balkonplatte');
  voll.bereiche.push({ id: 'w', rolle: 'sonstige', T: 35, h: 1000 });
  for (const [x, y] of [[600, 1040], [800, 1070], [1000, 1110], [1200, 1160]]) voll.rechtecke.push(rund({ art: 'luft', bereich: 'w' }, x, y, 16));
  const v = rechne(voll);      // −38,237 W/m mit bis zu 200 000 Knoten
  pruefe('Balkonplatte mit vier Rohren: gröberes Netz, 1 %', v.grob > 1 && v.knoten <= 25000 && nahe(strom(v, 'aussen') / -38.237, 1, 0.01), `${strom(v, 'aussen').toFixed(2)} W/m, ${v.knoten} Knoten`);
  pruefe('Vorlagen rechnen mit der eingestellten Netzweite', D.VORLAGEN.every(x => rechne(x.modell()).grob === 1));

  // Kreis an Kreis: großer Stahlkreis neben dem Erdkabel
  const kabel = vorlage('erdkabel');
  kabel.rechtecke.push(rund({ art: 'material', stoff: 'stahl' }, 100, -900, 300));
  pruefe('Kreis dicht neben dem Kabel rechnet', (e => e.ok && Math.abs(e.bilanz) < 1e-5 && nahe(e.tMax, 19.7, 0.1))(rechne(kabel)));

  // Zufällige Kreise, auch berührend und fast gleich groß: jede Zelle restlos und ohne Überlappung zerlegt, Kanten passen zusammen
  let saat = 7, schlecht = 0, kanten = 0;
  const zufall = () => (saat = (saat * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const w2 = (a, b) => Math.round(a + (b - a) * zufall()), aus = l => l[Math.floor(zufall() * l.length)], N = 150;
  for (let n = 0; n < N; n++) {
    const r = [luft('a', -400, 1, -300, 300), mat('b', 0, 500, -300, 300)], vor = [];
    for (let k = w2(2, 4); k > 0; k--) {
      const alt = vor.length && zufall() < 0.7 ? aus(vor) : null;
      let x = w2(-50, 450), y = w2(-250, 250), d = aus([w2(5, 400), 20, 100]);
      if (alt && zufall() < 0.4) { x = alt.x; y = alt.y; d = Math.max(2, alt.d + aus([0.001, 0.01, 0.3, 2, -1, -10])); } else if (alt) { const a = aus([0, 90, 180, 270, w2(0, 359)]) * Math.PI / 180; x = alt.x + (alt.d + d) / 2 * Math.cos(a); y = alt.y + (alt.d + d) / 2 * Math.sin(a); }
      const kreis = rund(zufall() < 0.3 ? { art: 'luft', bereich: aus(['a', 'i']) } : { art: 'material', stoff: aus(['b', 'd']) }, x, y, d);
      vor.push(kreis); r.push(kreis);
    }
    let e;
    try { e = rechne({ netz: aus([20, 50, 100]), bereiche: [{ id: 'a', T: 0, h: 10 }, { id: 'i', T: 100, h: 50 }], eigeneStoffe: [{ id: 'b', lambda: 2 }, { id: 'd', lambda: 0.04 }], rechtecke: r }); } catch (f) { schlecht++; continue; }
    if (!e.ok) { schlecht++; continue; }
    const zahl = new Map();
    let ok = true;
    for (const [c, teile] of e.stuecke) {
      const i = c % e.EX, j = Math.floor(c / e.EX), soll = (e.xs[i + 1] - e.xs[i]) * (e.ys[j + 1] - e.ys[j]);
      let ist = 0;
      for (const { n: ecken } of teile) ecken.forEach((a, q) => {
        const b = ecken[(q + 1) % ecken.length], k = Math.min(a, b) + ',' + Math.max(a, b);
        ist += (e.X[a] * e.Y[b] - e.X[b] * e.Y[a]) / 2;
        zahl.set(k, (zahl.get(k) || 0) + 1);
      });
      ok = ok && Math.abs(ist / soll - 1) < 1e-6;
    }
    kanten += zahl.size;
    if (!ok || Math.max(0, ...zahl.values()) > 2) schlecht++;
  }
  pruefe('Zufällige Kreise: Zellen lückenlos zerlegt', schlecht === 0, `${N} Modelle, ${kanten} Kanten, ${schlecht} falsch`);
}

// Fehlerfälle
{
  const m = vorlage('aussenecke');
  m.rechtecke.push({ art: 'material', stoff: 'ks1800', x0: 2000, x1: 2100, y0: 2000, y1: 2100 });
  const e = rechne(m);
  pruefe('Material ohne Umgebung wird gemeldet', !e.ok && /keine Umgebung/.test(e.fehler[0]), e.ok ? 'kein Fehler' : e.fehler[0]);
  const e2 = rechne(Object.assign(vorlage('aussenecke'), { rechtecke: [] }));
  pruefe('Modell ohne Material wird gemeldet', !e2.ok, e2.ok ? 'kein Fehler' : e2.fehler[0]);
  const e3 = rechne(Object.assign(vorlage('aussenecke'), { form: 'rotation' }));
  pruefe('Rotation: Rechteck links der Drehachse wird gemeldet', !e3.ok && /Drehachse/.test(e3.fehler[0]), e3.ok ? 'kein Fehler' : e3.fehler[0]);
}

// Modell im Link: hin und zurück
{
  const m = D.normalisieren(vorlage('balkonplatte-trennung'));
  const text = await D.kodieren(m), zurueck = await D.dekodieren(text);
  pruefe('Link hin und zurück', JSON.stringify(zurueck) === JSON.stringify(m), `${text.length} Zeichen`);
  const laengen = [];
  for (const v of D.VORLAGEN) {
    const a = D.normalisieren(v.modell()), b = await D.kodieren(a);
    laengen.push(b.length);
    if (JSON.stringify(await D.dekodieren(b)) !== JSON.stringify(a)) pruefe('Link ' + v.id, false);
  }
  pruefe('Links aller Vorlagen', true, `höchstens ${Math.max(...laengen)} Zeichen`);
  // Modell aus der ersten Fassung (Stand 30.11.2026) ohne die neuen Felder
  const alt = D.normalisieren({ version: 1, netz: 20, grenze: null, bereiche: [{ id: 'a', name: 'Luft', rolle: 'innen', T: 20, h: 4, vorlage: 'rsi025', unendlich: false }], rechtecke: [{ art: 'luft', bereich: 'a', x0: 0, x1: 10, y0: 0, y1: 10 }], sonden: [], eigeneStoffe: [] });
  pruefe('Alte Links bleiben lesbar', !('form' in alt) && !('eps' in alt.bereiche[0]) && !('pfad' in alt) && alt.rechtecke[0].x1 === 10);
  const mitPfad = D.normalisieren(vorlage('fussbodenheizung'));
  pruefe('Pfad bleibt im Link', JSON.stringify((await D.dekodieren(await D.kodieren(mitPfad))).pfad) === JSON.stringify(mitPfad.pfad));
  pruefe('Unbrauchbarer Pfad fällt weg', !('pfad' in D.normalisieren(Object.assign(vorlage('aussenwand'), { pfad: { x0: 1, y0: 'a', x1: 2, y1: 3 } }))));
}

// Aufgabenskizze je Vorlage: Datei liegt auf der Kursseite, Bildtext vorhanden
{
  const fehlt = D.VORLAGEN.filter(v => !v.skizze || !v.skizze.text || !existsSync(new URL('../../docs/' + v.skizze.bild, import.meta.url)));
  pruefe('Jede Vorlage hat eine Aufgabenskizze', !fehlt.length, fehlt.length ? fehlt.map(v => v.id).join(', ') : `${D.VORLAGEN.length} Vorlagen`);
}

// Übungsvorlagen: Die Kursseite hat Fragen und verlinkt die Vorlage nur im Block „Lösung“, sonst würde sie nie oder zu früh frei
{
  const falsch = D.VORLAGEN.filter(v => v.seite.includes('/03_Selbsttests/')).filter(v => {
    const [vorher, loesung = ''] = readFileSync(new URL(`../../docs/${v.seite.slice(0, -1)}.md`, import.meta.url), 'utf8').split('class="solution-images"');
    return !/class="(numeric|multiple-choice)-question"/.test(vorher) || vorher.includes('#vorlage=') || !loesung.includes(`wandschnitt.md#vorlage=${v.id})`);
  });
  pruefe('Jede Übungsvorlage ist in der Lösung ihrer Übung verlinkt', !falsch.length, falsch.map(v => v.id).join(', '));
}

console.log(fehlerZahl ? `\n${fehlerZahl} Test(s) fehlgeschlagen` : '\nAlle Tests bestanden');
process.exit(fehlerZahl ? 1 : 0);
