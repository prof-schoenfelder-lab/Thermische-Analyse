// α-Rechner der Seite P2 „Konvektion“: In jeder Fallkarte Werte eingeben, heraus kommen Re oder Ra, Pr und α.
// Einbinden: <div class="ar-rechner" data-fall="wand"></div> oder in Markdown, auch in Kästen, als Absatz mit
// „{: .ar-rechner data-fall="wand" }“ darunter (ein rohes <div> beendet dort den Kasten). Fälle unten in FAELLE. Präfix ar-.
// Formeln wie auf der Seite (Çengel 2002), Stoffwerte wie tools/sollwerte/p2_konvektion.py.
// Der Rechenkern läuft ohne Seite auch in Node (module.exports), Tests: node tools/sollwerte/test_alpha_rechner.mjs
(function (root) {
  'use strict';

  var G = 9.81;
  // Stoffwerte: T in °C, λ in W/(m·K), ν in m²/s, Pr. Luft Çengel Tab. A-15, Wasser NIST (siedend), wie p2_konvektion.py
  var LUFT = [[7, 0.02416, 1.399e-5, 0.7344], [25, 0.02551, 1.562e-5, 0.7296], [45, 0.02699, 1.749e-5, 0.7241],
              [60, 0.02808, 1.896e-5, 0.7202], [80, 0.02953, 2.097e-5, 0.7154]];
  var WASSER = [[10, 0.5787, 1.3061e-6, 9.465], [20, 0.5980, 1.0032e-6, 7.007], [30, 0.6143, 0.8006e-6, 5.423],
                [40, 0.6284, 0.6577e-6, 4.340], [50, 0.6406, 0.5531e-6, 3.567], [60, 0.6510, 0.4739e-6, 2.996],
                [70, 0.6597, 0.4127e-6, 2.563], [80, 0.6670, 0.3643e-6, 2.227]];
  // Luft außerhalb der Tabelle linear verlängert, erlaubt von -20 bis 120 °C Filmtemperatur (dort unter 1,5 % neben Tab. A-15)
  var LUFT_MIN = -20, LUFT_MAX = 120;

  function stoffwerte(tab, T) {
    var i = 0;
    while (i < tab.length - 2 && T > tab[i + 1][0]) i++;
    var a = tab[i], b = tab[i + 1], s = (T - a[0]) / (b[0] - a[0]);
    return { lam: a[1] + s * (b[1] - a[1]), nu: a[2] + s * (b[2] - a[2]), Pr: a[3] + s * (b[3] - a[3]),
             ausserhalb: T < tab[0][0] || T > tab[tab.length - 1][0] };
  }

  // Nusselt-Zahlen wie auf der Seite (Çengel 2002: Tab. 9-1, Gl. 7-21, 7-24, 7-35, 8-68, 8-70)
  var NU = {
    wand: function (Ra, Pr) {
      return Math.pow(0.825 + 0.387 * Math.pow(Ra, 1 / 6) / Math.pow(1 + Math.pow(0.492 / Pr, 9 / 16), 8 / 27), 2);
    },
    rohrFrei: function (Ra, Pr) {
      return Math.pow(0.6 + 0.387 * Math.pow(Ra, 1 / 6) / Math.pow(1 + Math.pow(0.559 / Pr, 9 / 16), 8 / 27), 2);
    },
    platteOben: function (Ra) { return Ra < 1e7 ? 0.54 * Math.pow(Ra, 0.25) : 0.15 * Math.pow(Ra, 1 / 3); },
    platteUnten: function (Ra) { return 0.27 * Math.pow(Ra, 0.25); },
    kugel: function (Ra, Pr) { return 2 + 0.589 * Math.pow(Ra, 0.25) / Math.pow(1 + Math.pow(0.469 / Pr, 9 / 16), 4 / 9); },
    platteLaengs: function (Re, Pr) {
      return Re < 5e5 ? 0.664 * Math.sqrt(Re) * Math.pow(Pr, 1 / 3) : (0.037 * Math.pow(Re, 0.8) - 871) * Math.pow(Pr, 1 / 3);
    },
    rohrQuer: function (Re, Pr) {
      return 0.3 + 0.62 * Math.sqrt(Re) * Math.pow(Pr, 1 / 3) / Math.pow(1 + Math.pow(0.4 / Pr, 2 / 3), 0.25) *
        Math.pow(1 + Math.pow(Re / 282000, 5 / 8), 0.8);
    },
    gnielinski: function (Re, Pr) {
      var f = Math.pow(0.790 * Math.log(Re) - 1.64, -2);
      return (f / 8) * (Re - 1000) * Pr / (1 + 12.7 * Math.sqrt(f / 8) * (Math.pow(Pr, 2 / 3) - 1));
    },
    dittusBoelter: function (Re, Pr, n) { return 0.023 * Math.pow(Re, 0.8) * Math.pow(Pr, n); }
  };

  // ---- Zahlen deutsch schreiben ----------------------------------------------------------------------------------
  function de(x, n) { return x.toFixed(n).replace('.', ',').replace('-', '−'); }
  function gruppiert(x) { return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  var HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function hoch(e) { return (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map(function (c) { return HOCH[+c]; }).join(''); }
  function wiss(x) {                                 // 4,69·10⁹ und 4,00·10⁻³; toExponential rundet die Mantisse selbst
    var t = x.toExponential(2).split('e');
    return t[0].replace('.', ',') + '·10' + hoch(parseInt(t[1], 10));
  }
  function kurz(x) {                                 // Stellen nach dem Runden wählen: 9,996 wird 10,0, nicht 10,00
    if (x === 0) return '0';
    if (!(x >= 0.00995 && x < 99999.5)) return wiss(x);
    return x < 9.995 ? de(x, 2) : x < 99.95 ? de(x, 1) : gruppiert(x);
  }
  function zehner(x) { return kurz(x); }
  function potenz(x) { return '10' + hoch(Math.round(Math.log10(x))); }
  function alpha(x) { return kurz(x) + ' W/(m²·K)'; }
  function zahl(s) {
    var t = String(s).replace(/\s/g, '').replace(',', '.').replace(/−/g, '-');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
    var x = parseFloat(t);
    return isFinite(x) ? x : NaN;                    // 1e400 ist keine Zahl, die man rechnen kann
  }

  // ---- Rechnungen je Art ------------------------------------------------------------------------------------------
  function luft(Tf) {
    if (Tf < LUFT_MIN || Tf > LUFT_MAX) return null;
    return stoffwerte(LUFT, Tf);
  }
  function filmFehler(Tf) { return { fehler: 'Filmtemperatur ' + de(Tf, 1) + ' °C: Die Stoffwerte reichen nur von −20 bis 120 °C.' }; }
  function tempFehler(TO, TL) {
    if (TO < -273.15 || TL < -273.15) return { fehler: 'Temperaturen unter −273,15 °C gibt es nicht.' };
    return null;
  }
  function frei(L, TO, TL, fkt) {
    if (tempFehler(TO, TL)) return tempFehler(TO, TL);
    var dT = Math.abs(TO - TL), Tf = (TO + TL) / 2, s = luft(Tf);
    if (!s) return filmFehler(Tf);
    if (dT === 0) return { fehler: 'Oberfläche und Luft sind gleich warm: Dann strömt nichts, es gibt keine freie Konvektion.' };
    var Ra = G / (Tf + 273.15) * dT * Math.pow(L, 3) / (s.nu * s.nu) * s.Pr;
    return { Tf: Tf, s: s, dT: dT, Ra: Ra, alpha: fkt(Ra, s.Pr) * s.lam / L };
  }
  function wind(L, v, TO, TL, fkt) {
    if (tempFehler(TO, TL)) return tempFehler(TO, TL);
    var Tf = (TO + TL) / 2, s = luft(Tf);
    if (!s) return filmFehler(Tf);
    var Re = v * L / s.nu;
    return { Tf: Tf, s: s, Re: Re, alpha: fkt(Re, s.Pr) * s.lam / L };
  }
  function stoffKacheln(r, fluid) {
    var k = [['Filmtemperatur', de(r.Tf, 1) + ' °C']];
    if (r.Ra !== undefined) k.push(['Rayleigh-Zahl Ra', zehner(r.Ra)]);
    if (r.Re !== undefined) k.push(['Reynolds-Zahl Re', zehner(r.Re)]);
    k.push(['Prandtl-Zahl Pr', de(r.s.Pr, 3)], ['λ ' + fluid, de(r.s.lam, 4) + ' W/(m·K)']);
    return k;
  }
  function tabellenHinweis(r, h) {
    if (r.s && r.s.ausserhalb) h.push('Filmtemperatur außerhalb der Stofftabelle (7 bis 80 °C): Stoffwerte linear verlängert.');
    return h;
  }
  function ergebnis(r, kacheln, haupt, neben, hinweise) {
    return { fehler: null, kacheln: kacheln, haupt: haupt, neben: neben || null, hinweise: tabellenHinweis(r, hinweise || []),
             alpha: haupt[1], zahlen: r };
  }
  function ueberschlag(wert, gilt, grund) {
    return ['α Überschlag', alpha(wert) + (gilt ? '' : ', gilt hier nicht: ' + grund), wert, gilt];
  }

  function E(k, name, einheit, start, art) { return { k: k, name: name, einheit: einheit, start: start, art: art || 'pos' }; }
  var T_O = E('TO', 'Oberfläche', '°C', '', 'temp'), T_L = E('TL', 'Luft', '°C', '', 'temp');
  function mit(e, start) { var c = {}; for (var k in e) c[k] = e[k]; c.start = start; return c; }
  function mitWert(w, k, x) { var c = {}; for (var j in w) c[j] = w[j]; c[k] = x; return c; }
  function ohneNullen(s) { return s.indexOf(',') < 0 || s.indexOf('·') >= 0 ? s : s.replace(/0+$/, '').replace(/,$/, ''); }
  function mmText(m) { return ohneNullen(kurz(m * 1000)) + ' mm'; }
  function mText(m) { return ohneNullen(kurz(m)) + ' m'; }

  // ---- Einstellungen der Diagramme unter den Rechnern ---------------------------------------------------------------
  // x: über welcher Eingabe α aufgetragen wird; groesse: halbe und doppelte Größe als helle Linien;
  // vergleich: gestrichelte Linien, Wert aus dem Rechenergebnis r an der Stelle x; grenzen: hinterlegte Bereiche (Ra oder Re)
  var UEBERSCHLAG = { wert: function (r) { return r.neben && r.neben[3] ? r.neben[2] : NaN; },
                      text: 'Überschlag, nur wo er gilt', marke: 'Überschlag' };
  function groesse(keys, text, halb, doppelt) {
    return { text: text, halb: halb, doppelt: doppelt,
             skaliere: function (w, f) { var c = w; keys.forEach(function (k) { c = mitWert(c, k, w[k] * f); }); return c; } };
  }
  var DURCHMESSER = groesse(['D'], function (w) { return 'Ø ' + mmText(w.D); }, 'halber Durchmesser', 'doppelter Durchmesser');
  function ueberDT(g, vergleich, grenzen) {          // freie Konvektion: α über ΔT, Lufttemperatur fest
    return { titel: 'α über der Temperaturdifferenz, Luft und Maße fest', achse: 'ΔT = |Oberfläche − Luft| in K', bisMindestens: 20,
             wert: function (w) { return Math.abs(w.TO - w.TL); },
             setze: function (w, x) { return mitWert(w, 'TO', w.TO >= w.TL ? w.TL + x : w.TL - x); },
             groesse: g, vergleich: vergleich || [], grenzen: grenzen || [] };
  }
  function ueberV(titel, achse, bis, g, vergleich, grenzen) {
    return { titel: titel, achse: achse, bisMindestens: bis, wert: function (w) { return w.v; },
             setze: function (w, x) { return mitWert(w, 'v', x); }, groesse: g, vergleich: vergleich || [], grenzen: grenzen || [] };
  }

  function platte(w, oben) {
    var A = w.a * w.b, p = 2 * (w.a + w.b), L = A / p;
    // Die Karte legt die Formel fest: „warme Seite oben“ gilt auch für „kalte Seite unten“ und umgekehrt (Çengel Tab. 9-1).
    var kalt = w.TO < w.TL, wieOben = oben;
    var fkt = wieOben ? NU.platteOben : NU.platteUnten, bereich = wieOben ? [1e4, 1e11] : [1e5, 1e11];
    var r = frei(L, w.TO, w.TL, fkt);
    if (r.fehler) return r;
    var h = [];
    if (kalt) h.push('Oberfläche kälter als die Luft: Gerechnet ist „kalte Seite ' + (oben ? 'unten' : 'oben') +
                     '“. Liegt die kalte Seite ' + (oben ? 'oben' : 'unten') + ', gilt die Karte „warme Seite ' + (oben ? 'unten' : 'oben') + '“.');
    if (r.Ra < bereich[0] || r.Ra > bereich[1]) h.push('Ra liegt außerhalb ' + potenz(bereich[0]) + ' bis ' + potenz(bereich[1]) + ': Die genaue Formel gilt hier nicht.');
    if (wieOben && r.Ra > 5e6 && r.Ra < 2e7) h.push('Ra nahe 10⁷: Dort wechselt die Formel, α springt um rund 6 %.');
    // Überschlag mit L = A/p wie die genaue Formel (Çengel Tab. 15-1 nimmt 4A/p, das liegt 30 bis 40 % zu tief)
    var u = (wieOben ? 1.32 : 0.59) * Math.pow(r.dT / L, 0.25);
    var uGilt = r.Ra >= bereich[0] && r.Ra < (wieOben ? 1e7 : bereich[1]);
    var uGrund = r.Ra < bereich[0] ? 'Ra unter ' + potenz(bereich[0]) : (wieOben ? 'Ra über 10⁷, turbulent' : 'Ra über 10¹¹');
    var k = [['Länge L = A/p', de(L, L < 0.1 ? 4 : 3) + ' m']].concat(stoffKacheln(r, 'Luft'));
    return ergebnis(r, k, ['α genau', r.alpha], ueberschlag(u, uGilt, uGrund), h);
  }

  var FAELLE = {
    wand: {
      ein: [E('L', 'Höhe L', 'm', '2,5'), mit(T_O, '17'), mit(T_L, '20')],
      kurve: ueberDT(groesse(['L'], function (w) { return 'Höhe ' + mText(w.L); }, 'halbe Höhe', 'doppelte Höhe'), [UEBERSCHLAG],
                     [{ g: 'Ra', ab: 1e9, text: 'turbulent' }]),
      rechnen: function (w) {
        var r = frei(w.L, w.TO, w.TL, NU.wand);
        if (r.fehler) return r;
        var u = 1.42 * Math.pow(r.dT / w.L, 0.25);
        return ergebnis(r, stoffKacheln(r, 'Luft'), ['α genau', r.alpha], ueberschlag(u, r.Ra >= 1e4 && r.Ra < 1e9, r.Ra < 1e4 ? 'Ra unter 10⁴' : 'Ra über 10⁹, turbulent'));
      }
    },
    rohr_frei: {
      ein: [E('D', 'Außendurchmesser D', 'mm', '26,9'), mit(T_O, '59,3'), mit(T_L, '15')],
      mm: ['D'],
      kurve: ueberDT(DURCHMESSER, [UEBERSCHLAG], [{ g: 'Ra', ab: 1e9, text: 'turbulent' }]),
      rechnen: function (w) {
        var r = frei(w.D, w.TO, w.TL, NU.rohrFrei);
        if (r.fehler) return r;
        var u = 1.32 * Math.pow(r.dT / w.D, 0.25), h = [];
        if (r.Ra > 1e12) h.push('Ra über 10¹²: Die genaue Formel gilt hier nicht.');
        return ergebnis(r, stoffKacheln(r, 'Luft'), ['α genau', r.alpha], ueberschlag(u, r.Ra >= 1e4 && r.Ra < 1e9, r.Ra < 1e4 ? 'Ra unter 10⁴' : 'Ra über 10⁹, turbulent'), h);
      }
    },
    platte_oben: {
      ein: [E('a', 'Länge a', 'm', '0,5'), E('b', 'Breite b', 'm', '0,5'), mit(T_O, '50'), mit(T_L, '20')],
      kurve: ueberDT(groesse(['a', 'b'], function (w) { return mText(w.a).replace(' m', '') + ' × ' + mText(w.b); }, 'halbe Kantenlängen', 'doppelte Kantenlängen'), [UEBERSCHLAG],
                     [{ g: 'Ra', ab: 1e7, text: 'turbulent' }]),
      rechnen: function (w) { return platte(w, true); }
    },
    platte_unten: {
      ein: [E('a', 'Länge a', 'm', '0,5'), E('b', 'Breite b', 'm', '0,5'), mit(T_O, '50'), mit(T_L, '20')],
      kurve: ueberDT(groesse(['a', 'b'], function (w) { return mText(w.a).replace(' m', '') + ' × ' + mText(w.b); }, 'halbe Kantenlängen', 'doppelte Kantenlängen'), [UEBERSCHLAG]),
      rechnen: function (w) { return platte(w, false); }
    },
    kugel: {
      ein: [E('D', 'Durchmesser D', 'mm', '100'), mit(T_O, '50'), mit(T_L, '20')],
      mm: ['D'],
      kurve: ueberDT(DURCHMESSER),
      rechnen: function (w) {
        var r = frei(w.D, w.TO, w.TL, NU.kugel);
        if (r.fehler) return r;
        var h = r.Ra > 1e11 ? ['Ra über 10¹¹: Die Formel gilt hier nicht.'] : [];
        return ergebnis(r, stoffKacheln(r, 'Luft'), ['α genau', r.alpha], null, h);
      }
    },
    platte_laengs: {
      ein: [E('L', 'Länge L in Windrichtung', 'm', '1'), E('v', 'Wind v', 'm/s', '3'), mit(T_O, '30'), mit(T_L, '20')],
      kurve: ueberV('α über dem Wind, übrige Eingaben fest', 'Wind v in m/s', 5,
        groesse(['L'], function (w) { return 'L ' + mText(w.L); }, 'halbe Länge', 'doppelte Länge'), [UEBERSCHLAG],
        [{ g: 'Re', ab: 5e5, text: 'hinten turbulent' }]),
      rechnen: function (w) {
        var r = wind(w.L, w.v, w.TO, w.TL, NU.platteLaengs);
        if (r.fehler) return r;
        var lam = r.Re < 5e5, h = [];
        if (r.Re > 1e7) h.push('Re über 10⁷: Die genaue Formel gilt hier nicht.');
        var k = stoffKacheln(r, 'Luft');
        k.splice(2, 0, ['Strömung', lam ? 'laminar' : 'vorn laminar, hinten turbulent']);
        return ergebnis(r, k, ['α genau', r.alpha], ueberschlag(3.9 * Math.sqrt(w.v / w.L), lam, 'nicht mehr laminar'), h);
      }
    },
    rohr_quer: {
      ein: [E('D', 'Außendurchmesser D', 'mm', '70'), E('v', 'Wind v', 'm/s', '1'), mit(T_O, '25'), mit(T_L, '20')],
      mm: ['D'],
      kurve: ueberV('α über dem Wind, übrige Eingaben fest', 'Wind v in m/s', 5, DURCHMESSER,
        [{ wert: function (r, v) { return 4 + 4 * v; }, text: 'Norm 4 + 4 v für Gebäudewände (nur Konvektion)', marke: 'Norm' }]),
      rechnen: function (w) {
        var r = wind(w.D, w.v, w.TO, w.TL, NU.rohrQuer);
        if (r.fehler) return r;
        var h = r.Re * r.s.Pr > 0.2 ? [] : ['Re · Pr unter 0,2: Die Formel gilt hier nicht.'];
        return ergebnis(r, stoffKacheln(r, 'Luft'), ['α genau', r.alpha], null, h);
      }
    },
    rohr_innen: {
      ein: [E('D', 'Innendurchmesser D', 'mm', '21,7'), E('v', 'Geschwindigkeit v', 'm/s', '0,5'), E('TW', 'Wasser', '°C', '60', 'temp')],
      mm: ['D'],
      kurve: ueberV('α über der Geschwindigkeit, übrige Eingaben fest', 'Geschwindigkeit v in m/s', 1, DURCHMESSER,
        [{ wert: function (r) { return r.zahlen && r.zahlen.alphaDB ? r.zahlen.alphaDB.erwaermt : NaN; }, text: 'Dittus und Boelter, Wasser wird erwärmt (ab Re 10 000)', marke: 'D. und B.' }],
        [{ g: 'Re', ab: 2300, bis: 3000, text: 'Übergang' }]),
      rechnen: function (w) {
        if (w.TW < 10 || w.TW > 80) return { fehler: 'Die Stoffwerte für Wasser reichen von 10 bis 80 °C.' };
        var s = stoffwerte(WASSER, w.TW), Re = w.v * w.D / s.nu, r = { Tf: w.TW, s: s, Re: Re };
        var k = [['Wassertemperatur', de(w.TW, 1) + ' °C'], ['Reynolds-Zahl Re', zehner(Re)], ['Strömung', ''],
                 ['Prandtl-Zahl Pr', de(s.Pr, 2)], ['λ Wasser', de(s.lam, 3) + ' W/(m·K)']];
        var h = [];
        if (Re < 2300) {
          k[2][1] = 'laminar';
          r.alpha = 3.66 * s.lam / w.D;
          h.push('Gilt für voll ausgebildete Strömung, also nach der Einlaufstrecke.');
          return ergebnis(r, k, ['α bei fester Wandtemperatur', r.alpha],
            ['α bei festem Wärmestrom', alpha(4.36 * s.lam / w.D), 4.36 * s.lam / w.D, true], h);
        }
        if (Re <= 3000) {
          k[2][1] = 'Übergang';
          r.alpha = NaN;
          return { fehler: null, kacheln: k, haupt: null, neben: null, alpha: NaN, zahlen: r,
                   hinweise: ['Re zwischen 2300 und 3000: Übergang, dafür gibt es keine verlässliche Formel.'] };
        }
        k[2][1] = 'turbulent';
        if (Re > 5e6) h.push('Re über 5·10⁶: Gnielinski gilt hier nicht.');
        r.alpha = NU.gnielinski(Re, s.Pr) * s.lam / w.D;
        var neben = null;
        if (Re > 1e4) {
          var er = NU.dittusBoelter(Re, s.Pr, 0.4) * s.lam / w.D, ab = NU.dittusBoelter(Re, s.Pr, 0.3) * s.lam / w.D;
          neben = ['α nach Dittus und Boelter', alpha(er) + ' (Wasser wird erwärmt), ' + alpha(ab) + ' (abgekühlt)', er, true];
          r.alphaDB = { erwaermt: er, abgekuehlt: ab };
        } else {
          h.push('Dittus und Boelter erst ab Re 10 000.');
        }
        return ergebnis(r, k, ['α nach Gnielinski', r.alpha], neben, h);
      }
    }
  };

  function rechne(name, w) {
    for (var key in w) {
      if ((key === 'L' || key === 'D' || key === 'a' || key === 'b') && w[key] < 1e-6)
        return { fehler: 'Längen unter 1 µm (0,001 mm) sind hier nicht sinnvoll.' };
    }
    var r = FAELLE[name].rechnen(w);
    if (r.fehler) return r;
    var z = r.zahlen || {}, werte = [z.Ra, z.Re, r.haupt ? r.haupt[1] : undefined];
    for (var i = 0; i < werte.length; i++) {
      if (werte[i] !== undefined && !isFinite(werte[i]))
        return { fehler: 'Mit diesen Werten lässt sich nichts Sinnvolles rechnen. Bitte die Eingaben prüfen.' };
    }
    return r;
  }

  // ---- Darstellung ------------------------------------------------------------------------------------------------
  function div(klasse, text) { var d = document.createElement('div'); d.className = klasse; if (text) d.textContent = text; return d; }

  // ---- Diagramm: α über einer Eingabe, als SVG in Bildschirmpixeln (Schrift bleibt auch am Handy lesbar) ---------
  function rundSchritt(max) {                        // 1, 2, 2,5 oder 5 mal 10^n, etwa fünf Teilstriche
    var roh = max / 5, p = Math.pow(10, Math.floor(Math.log10(roh))), m = roh / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }
  function stellen(s) { return s >= 1 && s % 1 === 0 ? 0 : s >= 0.1 ? 1 : 2; }
  function zeichne(bild, name, w) {
    var kv = FAELLE[name].kurve, B = bild.clientWidth;
    bild._letzte = w;
    if (!B) return;                                  // im zugeklappten Kasten: zeichnen, sobald er sichtbar wird
    bild._breite = B;
    var x0 = kv.wert(w), bis = Math.max(kv.bisMindestens || 0, 2 * x0), sx = rundSchritt(bis), xmax = Math.ceil(bis / sx) * sx;
    var N = 160, xs = [];
    for (var i = 1; i <= N; i++) xs.push(xmax * i / N);
    function lauf(wb) { return xs.map(function (x) { return rechne(name, kv.setze(wb, x)); }); }
    function haupt(r) { return r.fehler || !r.haupt ? NaN : r.haupt[1]; }
    var eigen = lauf(w), g = kv.groesse, reihen = [];
    reihen.push({ k: 'ar-k-haupt', text: 'Eingabe: ' + g.text(w), marke: g.text(w), y: eigen.map(haupt) });
    [[0.5, g.halb], [2, g.doppelt]].forEach(function (f) {
      var wv = g.skaliere(w, f[0]);
      reihen.push({ k: 'ar-k-var', text: g.text(wv) + ' (' + f[1] + ')', marke: g.text(wv), y: lauf(wv).map(haupt) });
    });
    kv.vergleich.forEach(function (v) {
      var y = eigen.map(function (r, j) { return r.fehler ? NaN : v.wert(r, xs[j]); });
      var leer = !y.some(function (z) { return isFinite(z); });
      reihen.push({ k: 'ar-k-norm', text: v.text + (leer ? ': gilt hier nirgends' : ''), marke: v.marke, y: y });
    });
    var a0 = haupt(rechne(name, w)), ymaxRoh = isFinite(a0) ? a0 : 0;
    reihen.forEach(function (r) { r.y.forEach(function (y) { if (isFinite(y) && y > ymaxRoh) ymaxRoh = y; }); });
    if (!(ymaxRoh > 0)) { bild.hidden = true; return; }
    var sy = rundSchritt(ymaxRoh * 1.05), ymax = Math.ceil(ymaxRoh * 1.05 / sy) * sy;

    var schmal = B < 360, H = B < 480 ? 230 : 250, ml = 48, mr = schmal ? 12 : 78, mt = 26, mb = 36, pw = B - ml - mr, ph = H - mt - mb;
    function px(x) { return ml + x / xmax * pw; }
    function py(y) { return mt + ph - y / ymax * ph; }
    var s = '<svg class="ar-diagramm" width="' + B + '" height="' + H + '" viewBox="0 0 ' + B + ' ' + H + '" role="img" aria-label="' +
      kv.titel + '">';
    // Bereiche nach Ra oder Re hinterlegen (z. B. turbulent, Übergang), aus den Rechenergebnissen entlang der Achse
    kv.grenzen.forEach(function (gr) {
      var von = null, bisX = null;
      eigen.forEach(function (r, j) {
        var z = r.zahlen && r.zahlen[gr.g];
        if (z >= gr.ab && z < (gr.bis || Infinity)) { if (von === null) von = j === 0 ? 0 : (xs[j - 1] + xs[j]) / 2; bisX = j === N - 1 ? xmax : (xs[j] + xs[j + 1]) / 2; }
      });
      if (von === null) return;
      s += '<rect class="ar-k-zone" x="' + px(von) + '" y="' + mt + '" width="' + Math.max(px(bisX) - px(von), 1) + '" height="' + ph + '"/>';
      var tx = px(von) + 4, rechtsbuendig = tx > ml + pw - 70;
      s += '<text class="ar-k-zonetext" x="' + (rechtsbuendig ? px(bisX) - 4 : tx) + '" y="' + (mt + 13) + '" text-anchor="' + (rechtsbuendig ? 'end' : 'start') + '">' + gr.text + '</text>';
    });
    for (var y = 0; y <= ymax + 1e-9; y += sy) {
      s += '<line class="ar-k-gitter" x1="' + ml + '" x2="' + (ml + pw) + '" y1="' + py(y) + '" y2="' + py(y) + '"/>' +
           '<text class="ar-k-zahl" x="' + (ml - 6) + '" y="' + (py(y) + 4) + '" text-anchor="end">' + (sy >= 1000 ? gruppiert(y) : de(y, stellen(sy))) + '</text>';
    }
    for (var x = 0; x <= xmax + 1e-9; x += sx) {
      s += '<text class="ar-k-zahl" x="' + px(x) + '" y="' + (mt + ph + 16) + '" text-anchor="middle">' + de(x, stellen(sx)) + '</text>';
    }
    s += '<line class="ar-k-achse" x1="' + ml + '" x2="' + (ml + pw) + '" y1="' + py(0) + '" y2="' + py(0) + '"/>';
    s += '<text class="ar-k-zahl" x="' + ml + '" y="' + (mt - 10) + '" text-anchor="start">α in W/(m²·K)</text>';
    s += '<text class="ar-k-zahl" x="' + (ml + pw) + '" y="' + (H - 4) + '" text-anchor="end">' + kv.achse + '</text>';
    reihen.slice().reverse().forEach(function (r) {        // Eingabe zuletzt, liegt also oben
      var d = '', neu = true;
      r.y.forEach(function (y, j) {
        if (!isFinite(y) || y > ymax * 1.2) { neu = true; return; }
        d += (neu ? 'M' : 'L') + px(xs[j]).toFixed(1) + ' ' + py(y).toFixed(1);
        neu = false;
      });
      if (d) s += '<path class="' + r.k + '" d="' + d + '"/>';
    });
    // Namen an den Kurvenenden (am Handy nur die Legende), übereinanderliegende auseinandergeschoben
    var marken = reihen.map(function (r) {
      var j = r.y.length - 1;
      while (j >= 0 && !(isFinite(r.y[j]) && r.y[j] <= ymax)) j--;
      return !schmal && r.marke && j >= N * 0.85 ? { t: r.marke, k: r.k, y: py(r.y[j]) + 4 } : null;
    }).filter(Boolean).sort(function (a, b) { return a.y - b.y; });
    for (var m = 1; m < marken.length; m++) if (marken[m].y - marken[m - 1].y < 14) marken[m].y = marken[m - 1].y + 14;
    marken.forEach(function (mk) {
      s += '<text class="ar-k-marke ' + mk.k + '-t" x="' + (ml + pw + 6) + '" y="' + mk.y + '" text-anchor="start">' + mk.t + '</text>';
    });
    if (isFinite(a0) && x0 <= xmax) {
      var cx = px(x0), cy = py(a0), rechts = cx < ml + pw * 0.7;
      s += '<line class="ar-k-hilfe" x1="' + cx + '" x2="' + cx + '" y1="' + cy + '" y2="' + py(0) + '"/>' +
           '<line class="ar-k-hilfe" x1="' + ml + '" x2="' + cx + '" y1="' + cy + '" y2="' + cy + '"/>' +
           '<circle class="ar-k-punkt" cx="' + cx + '" cy="' + cy + '" r="5"/>' +
           '<text class="ar-k-wert" x="' + (cx + (rechts ? 9 : -9)) + '" y="' + (cy - 9) + '" text-anchor="' + (rechts ? 'start' : 'end') + '">α = ' +
           kurz(a0) + '</text>';
    }
    s += '</svg>';
    var leg = '<div class="ar-legende">' + reihen.map(function (r) {
      return '<span><svg width="22" height="8" aria-hidden="true"><line class="' + r.k + '" x1="1" x2="21" y1="4" y2="4"/></svg>' + r.text + '</span>';
    }).join('') + '</div>';
    bild.innerHTML = '<div class="ar-k-titel">' + kv.titel + '</div>' + s + leg;
  }

  function aufbauen(box) {
    var name = box.getAttribute('data-fall'), fall = FAELLE[name];
    if (!fall) { box.textContent = 'Rechner: unbekannter Fall „' + box.getAttribute('data-fall') + '“'; return; }
    var id = 'ar' + Math.random().toString(36).slice(2, 7), mm = fall.mm || [];
    box.innerHTML = '';
    box.appendChild(div('ar-kopf', 'Rechner: Werte eingeben, α wird sofort berechnet'));
    var form = div('ar-ein'), aus = div('ar-aus');
    aus.setAttribute('aria-live', 'polite');
    var felder = fall.ein.map(function (e) {
      var z = div('ar-feld');
      z.innerHTML = '<label for="' + id + e.k + '">' + e.name + '</label>' +
        '<span class="ar-eingabe"><input id="' + id + e.k + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false">' +
        '<span class="ar-einheit">' + e.einheit + '</span></span><small class="ar-fehler"></small>';
      var input = z.querySelector('input');
      input.value = e.start;
      form.appendChild(z);
      return { e: e, input: input, fehler: z.querySelector('.ar-fehler') };
    });
    box.appendChild(form);
    box.appendChild(aus);
    var bild = null;
    if (fall.kurve) {
      bild = div('ar-bild');
      box.appendChild(bild);
      // Bei geänderter Breite (Fenster, Kasten aufgeklappt) neu zeichnen; im nächsten Bild, nicht im Beobachter selbst
      var geplant = false;
      var neu = function () {
        if (geplant) return;
        geplant = true;
        requestAnimationFrame(function () {
          geplant = false;
          if (bild._letzte && !bild.hidden && bild.clientWidth && bild.clientWidth !== bild._breite) zeichne(bild, name, bild._letzte);
        });
      };
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(neu).observe(box);
      window.addEventListener('resize', neu);
    }

    function kachel(t, w, klasse) {
      var d = div('ar-kachel' + (klasse ? ' ' + klasse : ''));
      d.appendChild(Object.assign(document.createElement('span'), { textContent: t }));
      d.appendChild(Object.assign(document.createElement('b'), { textContent: w }));
      return d;
    }

    function rechnen() {
      var w = {}, ok = true;
      felder.forEach(function (f) {
        var x = zahl(f.input.value), text = '';
        if (isNaN(x)) text = 'Zahl eingeben, Komma oder Punkt';
        else if (f.e.art === 'pos' && x <= 0) text = 'größer als 0';
        else if (f.e.art === 'temp' && (x < -273.15 || x > 10000)) text = 'zwischen −273,15 und 10 000 °C';
        f.fehler.textContent = text;
        f.input.setAttribute('aria-invalid', text ? 'true' : 'false');
        if (text) ok = false;
        w[f.e.k] = mm.indexOf(f.e.k) >= 0 ? x / 1000 : x;
      });
      aus.innerHTML = '';
      if (bild) bild.hidden = true;
      if (!ok) { aus.appendChild(div('ar-hinweis', 'Bitte alle Felder richtig ausfüllen.')); return; }
      var r = rechne(name, w);
      if (r.fehler) { aus.appendChild(div('ar-hinweis', r.fehler)); return; }
      if (bild && r.haupt && isFinite(r.haupt[1])) { bild.hidden = false; zeichne(bild, name, w); }
      var raster = div('ar-kacheln');
      r.kacheln.forEach(function (k) { raster.appendChild(kachel(k[0], k[1])); });
      aus.appendChild(raster);
      if (r.haupt) aus.appendChild(kachel(r.haupt[0], alpha(r.haupt[1]), 'ar-haupt'));
      if (r.neben) aus.appendChild(kachel(r.neben[0], r.neben[1], r.neben[3] ? 'ar-neben' : 'ar-neben ar-ungueltig'));
      r.hinweise.forEach(function (t) { aus.appendChild(div('ar-hinweis', t)); });
    }
    form.addEventListener('input', rechnen);
    rechnen();
  }

  function init() {
    var boxen = document.querySelectorAll('.ar-rechner');
    for (var i = 0; i < boxen.length; i++) {
      var box = boxen[i];
      if (box.getAttribute('data-ar-fertig')) continue;
      if (box.tagName !== 'DIV') {                     // Platzhalter-Absatz aus Markdown ({: .ar-rechner data-fall="…" })
        var d = document.createElement('div');
        d.className = box.className;
        d.setAttribute('data-fall', box.getAttribute('data-fall'));
        box.parentNode.replaceChild(d, box);
        box = d;
      }
      box.setAttribute('data-ar-fertig', '1');
      aufbauen(box);
    }
  }

  var KERN = { G: G, LUFT: LUFT, WASSER: WASSER, stoffwerte: stoffwerte, NU: NU, FAELLE: FAELLE, rechne: rechne, zahl: zahl,
               zehner: zehner, alphaText: alpha };
  if (typeof module === 'object' && module.exports) module.exports = KERN;
  else root.AlphaRechner = KERN;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(init);
  }
})(typeof window !== 'undefined' ? window : this);
