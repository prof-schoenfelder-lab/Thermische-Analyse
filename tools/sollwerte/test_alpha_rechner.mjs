// Tests für den α-Rechner (docs/assets/js/alpha-rechner.js) gegen die Rechenbeispiele aus Çengel 2002 und gegen
// tools/sollwerte/p2_konvektion.py. Aufruf: node tools/sollwerte/test_alpha_rechner.mjs (Exit 1 bei Fehler)
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync(new URL('../../docs/assets/js/alpha-rechner.js', import.meta.url), 'utf8');
const ctx = { module: { exports: {} } };
vm.runInNewContext(code, ctx);
const { NU, FAELLE, zahl, zehner } = ctx.module.exports;

let fehler = 0;
function pruefe(name, ist, soll, toleranz = 0.01) {
  const abw = ist / soll - 1, ok = Math.abs(abw) <= toleranz;
  if (!ok) fehler++;
  console.log(`${ok ? 'ok    ' : 'FEHLER'} ${name}: ${ist.toPrecision(5)} gegen ${soll} (${(abw * 100).toFixed(2)} %)`);
}
const alpha = (fall, w) => FAELLE[fall].rechnen(w).alpha;

console.log('Formeln mit den Kennzahlen aus dem Buch (Nu):');
pruefe('Bsp. 7-2a Platte längs, vorn laminar, hinten turbulent', NU.platteLaengs(1.884e6, 0.7154), 2687);
pruefe('Bsp. 7-2b Platte längs, laminar', NU.platteLaengs(4.71e5, 0.7154), 408);
pruefe('Bsp. 7-5 Rohr quer angeströmt', NU.rohrQuer(4.219e4, 0.7202), 124);
pruefe('Bsp. 8-5 Wasser im Rohr, Dittus-Boelter erwärmt', NU.dittusBoelter(10760, 4.34, 0.4), 69.5);
pruefe('Bsp. 9-1 Rohr in ruhender Luft', NU.rohrFrei(1.869e6, 0.7241), 17.40);
pruefe('Bsp. 9-2a senkrechte Platte', NU.wand(7.656e8, 0.7202), 113.4);
pruefe('Bsp. 9-2c waagerechte Platte, warme Seite unten', NU.platteUnten(1.196e7), 15.86);
const b92b = NU.platteOben(1.196e7);
console.log(`info   Bsp. 9-2b warme Seite oben: Das Buch nimmt 0,54·Ra^¼ = 31,76 knapp über Ra 10⁷, der Rechner dort ` +
  `0,15·Ra^⅓ = ${b92b.toFixed(2)} (${((b92b / 31.76 - 1) * 100).toFixed(1)} %); bei 0,54·Ra^¼ ` +
  `${(0.54 * Math.pow(1.196e7, 0.25)).toFixed(2)}`);

console.log('\nGanze Rechnung mit Eingaben wie im Buch (Stofftabelle bei 1 atm):');
pruefe('Bsp. 7-5 Dampfrohr Ø 100 mm im Wind 8 m/s, 110 und 10 °C', alpha('rohr_quer', { D: 0.1, v: 8, TO: 110, TL: 10 }), 34.8);
pruefe('Bsp. 9-1 Rohr Ø 80 mm, 70 und 20 °C', alpha('rohr_frei', { D: 0.08, TO: 70, TL: 20 }), 5.869);
pruefe('Bsp. 9-2a Platte 0,6 m senkrecht, 90 und 30 °C', alpha('wand', { L: 0.6, TO: 90, TL: 30 }), 5.306);
pruefe('Bsp. 9-2c Platte 0,6 × 0,6 m, warme Seite unten', alpha('platte_unten', { a: 0.6, b: 0.6, TO: 90, TL: 30 }), 2.973);
pruefe('Bsp. 8-5 Wasser 40 °C, Ø 30 mm, 0,236 m/s, Dittus-Boelter',
  FAELLE.rohr_innen.rechnen({ D: 0.03, v: 0.236, TW: 40 }).zahlen.alphaDB.erwaermt, 1462);

console.log('\nGegen tools/sollwerte/p2_konvektion.py (gleiche Formeln und Stoffwerte):');
pruefe('Heizungsrohr Ø 26,9 mm, 59,3 und 15 °C', alpha('rohr_frei', { D: 0.0269, TO: 59.3, TL: 15 }), 6.99, 0.002);
pruefe('Raumwand 2,5 m, 17 und 20 °C', alpha('wand', { L: 2.5, TO: 17, TL: 20 }), 2.05, 0.003);
const wasser = FAELLE.rohr_innen.rechnen({ D: 0.0217, v: 0.5, TW: 60 });
pruefe('Wasser im Heizungsrohr, Gnielinski', wasser.alpha, 3513, 0.001);
pruefe('Wasser im Heizungsrohr, Dittus-Boelter abgekühlt', wasser.zahlen.alphaDB.abgekuehlt, 2949, 0.001);
pruefe('Platte 1 m im Wind 3 m/s, Film 25 °C', alpha('platte_laengs', { L: 1, v: 3, TO: 30, TL: 20 }), 6.68, 0.002);
pruefe('Rohr Ø 50 mm im Wind 3 m/s, Film 25 °C', alpha('rohr_quer', { D: 0.05, v: 3, TO: 30, TL: 20 }), 27.05, 0.002);
pruefe('Vakuumröhre Ø 70 mm im Wind 1 m/s, Film 25 °C', alpha('rohr_quer', { D: 0.07, v: 1, TO: 30, TL: 20 }), 12.80, 0.002);
pruefe('Platte warm oben A/p 0,1 m, ΔT 20 K, Film 25 °C', alpha('platte_oben', { a: 0.4, b: 0.4, TO: 35, TL: 15 }), 5.16, 0.002);
pruefe('Platte warm unten A/p 0,25 m, ΔT 20 K, Film 25 °C', alpha('platte_unten', { a: 1, b: 1, TO: 35, TL: 15 }), 2.05, 0.003);

console.log('\nEingaben, Grenzen und Hinweise:');
const fall = (name, ok) => { if (!ok) fehler++; console.log(`${ok ? 'ok    ' : 'FEHLER'} ${name}`); };
fall('„2,5“ wird 2,5', zahl('2,5') === 2.5);
fall('„−5“ wird −5', zahl('−5') === -5);
fall('„abc“ ist keine Zahl', Number.isNaN(zahl('abc')));
fall('Ra 4,69·10⁹ wird geschrieben als 4,69·10⁹', zehner(4.69e9) === '4,69·10⁹');
fall('Raumwand: Überschlag gilt nicht (turbulent)', FAELLE.wand.rechnen({ L: 2.5, TO: 17, TL: 20 }).neben[3] === false);
fall('Heizungsrohr: Überschlag gilt', FAELLE.rohr_frei.rechnen({ D: 0.0269, TO: 59.3, TL: 15 }).neben[3] === true);
fall('gleiche Temperaturen: Fehlermeldung', !!FAELLE.wand.rechnen({ L: 1, TO: 20, TL: 20 }).fehler);
fall('Film 130 °C: Fehlermeldung', !!FAELLE.wand.rechnen({ L: 1, TO: 200, TL: 60 }).fehler);
fall('Film 0 °C: Hinweis „linear verlängert“',
  FAELLE.rohr_quer.rechnen({ D: 0.05, v: 3, TO: 5, TL: -5 }).hinweise.some((t) => t.includes('verlängert')));
fall('Wasser 90 °C: Fehlermeldung', !!FAELLE.rohr_innen.rechnen({ D: 0.02, v: 0.5, TW: 90 }).fehler);
fall('Wasser langsam: laminar 3,66 λ/D', Math.abs(FAELLE.rohr_innen.rechnen({ D: 0.02, v: 0.01, TW: 60 }).alpha - 3.66 * 0.651 / 0.02) < 0.01);
fall('Re im Übergang: Hinweis statt α',
  FAELLE.rohr_innen.rechnen({ D: 0.02, v: 0.06, TW: 60 }).hinweise.some((t) => t.includes('Übergang')));
fall('kalte Platte oben: Hinweis auf die andere Karte',
  FAELLE.platte_oben.rechnen({ a: 0.5, b: 0.5, TO: 10, TL: 20 }).hinweise.some((t) => t.includes('warme Seite unten')));
fall('Platte 6 m im Wind 8 m/s: nicht mehr laminar, Überschlag gilt nicht',
  FAELLE.platte_laengs.rechnen({ L: 6, v: 8, TO: 30, TL: 20 }).neben[3] === false);

console.log('\nBefunde der unabhängigen Prüfung vom 24.11.2026:');
const { rechne, alphaText } = ctx.module.exports;
fall('„1e400“ ist keine Zahl (Überlauf)', Number.isNaN(zahl('1e400')));
fall('riesige Höhe: Fehlermeldung statt NaN', !!rechne('wand', { L: 1e300, TO: 30, TL: 20 }).fehler);
fall('Filmtemperatur 120,4 °C wird nicht auf 120 gerundet', (rechne('wand', { L: 1, TO: 140.8, TL: 100 }).fehler || '').includes('120,4'));
fall('kleine Ra als 4,00·10⁻³ statt 0,00', zehner(0.004) === '4,00·10⁻³');
fall('9,996 wird 10,0 und nicht 10,00', zehner(9.996) === '10,0' && alphaText(9.996) === '10,0 W/(m²·K)');
fall('99,96 wird 100 und nicht 100,0', alphaText(99.96) === '100 W/(m²·K)');
const kaltK1 = rechne('platte_oben', { a: 0.5, b: 0.5, TO: 10, TL: 20 });
const warmK1 = rechne('platte_oben', { a: 0.5, b: 0.5, TO: 20, TL: 10 });
fall('Karte „warme Seite oben“ mit kalter Fläche rechnet „kalte Seite unten“ (gleiche Formel)', Math.abs(kaltK1.alpha / warmK1.alpha - 1) < 1e-12);
const kaltK2 = rechne('platte_unten', { a: 0.5, b: 0.5, TO: 10, TL: 25 });
pruefe('Karte „warme Seite unten“, kalt oben 10/25 °C: 0,27·Ra^¼ (Prüfrunde 4: 2,28)', kaltK2.alpha, 2.28, 0.01);

console.log('\nKugel und Überschlag der Platten (Korrektur 30.11.2026):');
pruefe('Kugel: Formel 9-26 bei Ra 2,53·10⁶, Pr 0,727', NU.kugel(2.53e6, 0.727),
  2 + 0.589 * Math.pow(2.53e6, 0.25) / Math.pow(1 + Math.pow(0.469 / 0.727, 9 / 16), 4 / 9), 1e-12);
pruefe('Kugel Ø 100 mm, 50 und 20 °C gegen p2_konvektion.py', rechne('kugel', { D: 0.1, TO: 50, TL: 20 }).alpha, 5.297, 0.002);
const po = rechne('platte_oben', { a: 0.5, b: 0.5, TO: 50, TL: 20 });
pruefe('Platte oben 0,5 × 0,5 m: Überschlag 1,32 (ΔT/(A/p))^0,25', po.neben[2], 1.32 * Math.pow(30 / 0.125, 0.25), 1e-12);
fall('Platte oben: Überschlag höchstens 6 % unter genau', po.neben[2] / po.alpha > 0.94 && po.neben[2] / po.alpha < 1.01);
fall('Platte oben über Ra 10⁷: Überschlag gilt nicht', rechne('platte_oben', { a: 2, b: 2, TO: 50, TL: 20 }).neben[3] === false);
const pu = rechne('platte_unten', { a: 0.5, b: 0.5, TO: 50, TL: 20 });
fall('Platte unten: Überschlag 10 bis 16 % unter genau', pu.neben[2] / pu.alpha > 0.84 && pu.neben[2] / pu.alpha < 0.91);

console.log('\nBefunde der Prüfrunde 2 (30.11.2026):');
fall('Rohr D 1 mm (Ra ≈ 1): Überschlag gilt nicht', rechne('rohr_frei', { D: 0.001, TO: 30, TL: 20 }).neben[3] === false);
fall('Wand mit Ra unter 10⁴: Überschlag gilt nicht', rechne('wand', { L: 0.01, TO: 30, TL: 20 }).neben[3] === false);
fall('Platte unten unter Ra 10⁵: Überschlag gilt nicht', rechne('platte_unten', { a: 0.05, b: 0.05, TO: 30, TL: 20 }).neben[3] === false);
fall('Luft −300 °C: Fehlermeldung', !!rechne('wand', { L: 1, TO: 500, TL: -300 }).fehler);
fall('zehner(5e-324) ohne Infinity', !zehner(5e-324).includes('Infinity'));
fall('α 2·10³⁰ als Zehnerpotenz', alphaText(2e30) === '2,00·10³⁰ W/(m²·K)');
fall('α 0,003 nicht als 0,00', alphaText(0.003) === '3,00·10⁻³ W/(m²·K)');
fall('Re genau 3000 ist Übergang, nicht Gnielinski', Number.isNaN(rechne('rohr_innen', { D: 0.02, v: 3000 * 0.4739e-6 / 0.02, TW: 60 }).alpha));

console.log('\nBefunde der Prüfrunde 3 (30.11.2026):');
fall('Platte unten Ra 6,4·10⁴: Überschlag gilt nicht', rechne('platte_unten', { a: 0.2, b: 0.2, TO: 25, TL: 20 }).neben[3] === false);
fall('Platte unten Ra 1,5·10¹⁰: Überschlag gilt', rechne('platte_unten', { a: 10, b: 10, TO: 30, TL: 20 }).neben[3] === true);
fall('„1 000“ wird 1000', zahl('1 000') === 1000);
fall('„−1e−3“ wird −0,001', zahl('−1e−3') === -0.001);

console.log('\nBefunde der Prüfrunde 4 (30.11.2026):');
pruefe('Karte „warme Seite oben“, 1 × 2 m, 10/25 °C: 0,15·Ra^⅓ (Prüfrunde 4: 4,42)', rechne('platte_oben', { a: 1, b: 2, TO: 10, TL: 25 }).alpha, 4.42, 0.01);
fall('Wand L = 1e-50 m: Fehlermeldung', !!rechne('wand', { L: 1e-50, TO: 30, TL: 20 }).fehler);

console.log('\nDiagramme unter den Rechnern:');
// Die Kurve muss am eingegebenen Wert genau durch α des Rechners laufen, halbe und doppelte Größe nur die Maße ändern
const start = (name) => {
  const w = {};
  FAELLE[name].ein.forEach((e) => { const x = zahl(e.start); w[e.k] = (FAELLE[name].mm || []).includes(e.k) ? x / 1000 : x; });
  return w;
};
for (const name of Object.keys(FAELLE)) {
  const kv = FAELLE[name].kurve, w = start(name);
  fall(`${name}: Diagramm eingestellt`, !!kv);
  if (!kv) continue;
  const a0 = rechne(name, w).haupt[1], x0 = kv.wert(w);
  pruefe(`${name}: Kurve bei x = ${x0} trifft α`, rechne(name, kv.setze(w, x0)).haupt[1], a0, 1e-12);
  const halb = kv.groesse.skaliere(w, 0.5), geaendert = Object.keys(w).filter((k) => halb[k] !== w[k]);
  fall(`${name}: halbe Größe ändert nur ${geaendert.join(', ')}`, geaendert.length > 0 && geaendert.every((k) => ['L', 'D', 'a', 'b'].includes(k)));
}
// Kalte Oberfläche: ΔT-Achse schiebt die Oberfläche unter die Luft
const kv = FAELLE.platte_oben.kurve, wk = { a: 0.5, b: 0.5, TO: 10, TL: 20 };
fall('kalte Platte: ΔT 10 K gibt Oberfläche 10 °C', kv.wert(wk) === 10 && kv.setze(wk, 10).TO === 10);

console.log(fehler ? `\n${fehler} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
