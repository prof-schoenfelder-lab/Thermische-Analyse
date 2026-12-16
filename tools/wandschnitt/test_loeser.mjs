// Tests für den Rechenkern von Wandschnitt 2D (docs/assets/js/wandschnitt-loeser.js), ohne Abhängigkeiten.
//
// Aufruf:  node tools/wandschnitt/test_loeser.mjs
//
// Sollwerte: Außenecke aus tools/sollwerte/p1_uebungen.py (scikit-fem, P2-Dreiecke) und ANSYS (Felix, 20.10.2026),
// Wärmestrom innen mit scikit-fem auf demselben Netz nachgerechnet (9,6775 W/m bei 4 und 6 mm Netzweite),
// 1D-Wand gegen die Handrechnung mit Widerständen in Reihe, Kreise und Rotationssymmetrie gegen die Formeln für Rohr
// und Zylinder. Beispiele aus dem Praktikum: Sollwert und Toleranz wie auf der Kursseite.
import { createRequire } from 'node:module';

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
  soll('P1 Außenwand a), Trennfuge', T(e, 140, 500), 18.73, 0.005);
  e = rechne(vorlage('altbau'));
  soll('P1 Übung 1, q in W/m²', strom(e, 'raum'), 6.37, 0.05);
  soll('P1 Übung 1, U-Wert', e.psi.elemente[0].U, 0.212, 0.002, 4);
  soll('P1 Übung 1, Oberfläche innen', T(e, 505, 500), 19.17, 0.05);
  e = rechne(vorlage('fussbodenheizung'));
  soll('P1 Übung 3, über dem Rohr', T(e, 0, 65), 29.87, 0.15);
  soll('P1 Übung 3, zwischen den Rohren', T(e, -75, 65), 28.78, 0.15);
  soll('P1 Übung 3, q in W/m²', -strom(e, 'raum') / 0.15, 100.2, 3);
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
  pruefe('Alte Links bleiben lesbar', !('form' in alt) && !('eps' in alt.bereiche[0]) && alt.rechtecke[0].x1 === 10);
}

console.log(fehlerZahl ? `\n${fehlerZahl} Test(s) fehlgeschlagen` : '\nAlle Tests bestanden');
process.exit(fehlerZahl ? 1 : 0);
