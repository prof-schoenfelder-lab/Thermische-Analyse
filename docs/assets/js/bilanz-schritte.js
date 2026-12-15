// Schrittbild (P4, Zeitschritt und Netz): Warum ein zu großes Element schwingt, in sechs Schritten am äußersten Element
// (15 mm) der Betonwand nach einem Zeitschritt. Knöpfe Zurück und Weiter, das Bild baut sich auf, darunter je Schritt
// ein kurzer Text. Beim Weitergehen läuft die Änderung des Schritts als kurze Bewegung ab (Felix 15.12.2026: direkt sehen,
// welche Änderung was bewirkt), „Nochmal“ wiederholt sie. Daten aus unterschwingen-daten.js (klein = 0,6 s, gross = 140 s). Einbinden: <div class="bilanzschritte"></div>
(function () {
  'use strict';

  var X0 = 96, X1 = 580, YO = 30, Y20 = 214, YU = 262, GW0 = 318, GWH = 34;   // Element von X0 bis X1, 20 °C bei Y20

  var SCHRITTE = [
    ['Das äußerste Element',
     'Ein Element, 15 mm breit, mit drei Knoten: links, Mitte, Rand. Nur an den Knoten rechnet ANSYS die Temperatur aus. Am Anfang haben alle 20 °C. Die Sonne trifft die Außenfläche, also den Randknoten.'],
    ['Was wirklich passiert',
     'Nach einem Zeitschritt von 0,6 s ist erst etwa 1 mm der Wand erwärmt (dunkle Linie, an der Oberfläche 20,5 °C). Die übrigen 14 mm sind noch genau 20 °C warm.'],
    ['Was das Element darstellen kann',
     'Zwischen seinen drei Knoten kennt das Element nur eine Parabel. Stiege allein der Randknoten, sähe sie so aus (gestrichelt): schon weit vor dem Rand wärmer als 20 °C, obwohl dort noch keine Wärme ist.'],
    ['Die Bilanz des Mittelknotens',
     'Jeder Knoten bilanziert die Wärme in seinem Stück des Elements (graue Fläche unten: in der Mitte zählt es voll, an den Rändern gar nicht). Dort ist noch keine Wärme angekommen, im Mittel muss es also bei 20 °C bleiben. Die gestrichelte Parabel hat dort aber einen Überschuss (rot).'],
    ['Der Ausgleich: unter 20 °C',
     'Die Rechnung senkt deshalb den Mittelknoten auf 19,98 °C, bis sich in seiner Bilanz Plus (rot) und Minus (blau) aufheben; der linke Knoten steigt aus demselben Grund leicht. Das ist das Unterschwingen: kein Fehler in ANSYS, sondern die beste Parabel für einen Verlauf, den eine Parabel nicht darstellen kann.'],
    ['Mit großem Zeitschritt',
     'In 140 s reicht die Wärme über das ganze Element. Jetzt kommt an allen drei Knoten Wärme an, alle steigen, und die Parabel liegt nah am wirklichen Verlauf. Ein Ausgleich nach unten ist nicht nötig.']
  ];

  function komma(v, n) { return v.toFixed(n).replace('.', ','); }
  function X(s) { return X0 + s * (X1 - X0); }                    // s von 0 (links, 285 mm) bis 1 (Rand, 300 mm)
  function pfad(p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(''); }
  function parabel(k, s) { return k[0] * (1 - s) * (1 - 2 * s) + k[1] * 4 * s * (1 - s) + k[2] * s * (2 * s - 1); }

  function zeichnen(box) {
    var D = window.UNTERSCHWINGEN;
    if (!D || !D.klein) { box.textContent = 'Die Daten der Grafik fehlen.'; return; }
    var nr = 0;
    box.innerHTML = '<svg viewBox="0 0 720 362" role="img"></svg>' +
      '<p class="bs-text" aria-live="polite"></p>' +
      '<div class="bs-leiste"><button type="button" class="bs-zurueck">Zurück</button>' +
      '<span class="bs-mitte"><span class="bs-stand"></span><button type="button" class="bs-nochmal">Nochmal</button></span><button type="button" class="bs-weiter">Weiter</button></div>';
    var svg = box.querySelector('svg'), text = box.querySelector('.bs-text'), stand = box.querySelector('.bs-stand');
    var zurueck = box.querySelector('.bs-zurueck'), weiter = box.querySelector('.bs-weiter');

    var nochmal = box.querySelector('.bs-nochmal'), lauf = 0;
    var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function misch(a, b, u) { return a.map(function (v, j) { return v + (b[j] - v) * u; }); }

    // u von 0 bis 1: Fortschritt der Bewegung dieses Schritts (1 = fertiges Bild)
    function bild(u) {
      var gross = nr === 5, F = gross ? D.gross : D.klein, kEnde = F.knoten;
      var hypEnde = [20, 20, kEnde[2]];                            // nur der Randknoten steigt
      var hyp = nr === 2 ? misch([20, 20, 20], hypEnde, u) : hypEnde;
      var k = nr === 4 ? misch(hypEnde, kEnde, u) : gross ? misch([20, 20, 20], kEnde, u) : kEnde;
      var fein = nr === 1 || gross ? F.fein.map(function (T) { return 20 + (T - 20) * u; }) : F.fein;
      var blende = nr === 3 ? ' style="opacity:' + (u * 0.3).toFixed(3) + '"' : '';
      var R = gross ? F.fein[60] - 20 : 0.15;                      // K über 20 °C bis zum oberen Rand
      function Y(T) { return Y20 - (T - 20) / R * (Y20 - YO); }
      function kurve(kn) { var p = [], s; for (s = 0; s <= 1.0001; s += 0.02) p.push([X(s), Y(parabel(kn, s))]); return p; }
      function flaeche(kn, von, bis, klasse) {                     // Fläche zwischen Parabel und 20 °C
        var p = [[X(von), Y20]], s;
        for (s = von; s <= bis + 1e-9; s += 0.01) p.push([X(s), Y(parabel(kn, s))]);
        p.push([X(bis), Y20]);
        return '<path class="' + klasse + '"' + (klasse === 'bs-plus' ? blende : '') + ' d="' + pfad(p) + 'Z"/>';
      }
      var h = '<defs><clipPath id="bs-clip"><rect x="' + X0 + '" y="' + (YO - 4) + '" width="' + (X1 - X0 + 6) + '" height="' + (YU - YO + 4) + '"/></clipPath></defs>' +
        '<rect class="bs-element" x="' + X0 + '" y="' + YO + '" width="' + (X1 - X0) + '" height="' + (YU - YO) + '"/>' +
        '<rect class="bs-unter" x="' + X0 + '" y="' + Y20 + '" width="' + (X1 - X0) + '" height="' + (YU - Y20) + '"/>' +
        '<line class="bs-null" x1="' + X0 + '" y1="' + Y20 + '" x2="' + X1 + '" y2="' + Y20 + '"/>' +
        '<text x="' + (X0 - 8) + '" y="' + (Y20 + 4) + '" text-anchor="end">20 °C</text>' +
        '<text x="' + (X0 - 8) + '" y="' + (YO + 4) + '" text-anchor="end">' + komma(20 + R, gross ? 1 : 2) + ' °C</text>' +
        '<text class="bs-unter-t" x="' + (X0 + 10) + '" y="' + (YU - 8) + '">unter 20 °C</text>' +
        [['links', 0], ['Mitte', 0.5], ['Rand', 1]].map(function (n) {
          return '<text x="' + X(n[1]) + '" y="' + (YU + 17) + '" text-anchor="middle">' + n[0] + '</text>';
        }).join('') +
        '<text class="bs-klein" x="' + X(0.5) + '" y="' + (YO - 10) + '" text-anchor="middle">ein Element, 15 mm' +
        (nr >= 1 ? ', nach einem Zeitschritt von ' + komma(F.dt, gross ? 0 : 1) + ' s' : '') + '</text>' +
        [70, 105, 140].map(function (y) {
          return '<path class="bs-sonne" d="M' + (X1 + 46) + ' ' + y + 'L' + (X1 + 10) + ' ' + y + 'm8 -5l-8 5l8 5"/>';
        }).join('') +
        '<text class="bs-sonne-t" x="' + (X1 + 54) + '" y="101">Sonne</text><text class="bs-sonne-t" x="' + (X1 + 54) + '" y="117">700 W/m²</text>';
      if (nr === 3 || nr === 4) {                                  // Gewicht des Mittelknotens 4 s (1 - s)
        var g = [[X(0), GW0]], s;
        for (s = 0; s <= 1.0001; s += 0.02) g.push([X(s), GW0 - 4 * s * (1 - s) * GWH]);
        g.push([X(1), GW0]);
        h += '<path class="bs-gewicht" d="' + pfad(g) + 'Z"/>' +
          '<text class="bs-klein" x="' + X(0.5) + '" y="' + (GW0 + 16) + '" text-anchor="middle">das Stück des Mittelknotens: so stark zählt jede Stelle in seiner Bilanz</text>';
      }
      if (nr === 3) h += flaeche(hyp, 0.5, 1, 'bs-plus') + (u > 0.6 ? '<text class="bs-plus-t" x="' + X(0.74) + '" y="' + (Y20 - 10) + '" text-anchor="middle">Überschuss</text>' : '');
      if (nr === 4) {
        var s0 = -1, s1 = -1, t;                                   // Nullstellen der Parabel um 20 °C zwischen den Knoten
        for (t = 0; t < 0.5; t += 0.002) if (parabel(k, t) >= 20 && parabel(k, t + 0.002) < 20) s0 = t;
        for (t = 0.5; t < 1; t += 0.002) if (parabel(k, t) < 20 && parabel(k, t + 0.002) >= 20) s1 = t;
        if (s0 < 0 || s1 < 0) h += flaeche(k, 0.5, 1, 'bs-plus');  // noch nirgends unter 20 °C: nur Überschuss
        else h += flaeche(k, 0, s0, 'bs-plus') + flaeche(k, s0, s1, 'bs-minus') + flaeche(k, s1, 1, 'bs-plus');
        if (u >= 1) h += '<text class="bs-plus-t" x="' + X(0.955) + '" y="' + (Y20 - 12) + '" text-anchor="middle">Plus</text>' +
          '<text class="bs-minus-t" x="' + X(0.62) + '" y="' + (Y20 + 40) + '" text-anchor="middle">Minus</text>';
      }
      if (nr >= 1) h += '<path class="bs-wahr" clip-path="url(#bs-clip)" d="' + pfad(fein.map(function (T, j) { return [X(j / 60), Y(T)]; })) + '"/>' +
        (gross ? '' : '<text class="bs-wahr-t" x="' + (X1 - 34) + '" y="' + (YO + 16) + '" text-anchor="end">wirklich: bis 20,5 °C ↑</text>');
      if (nr === 2 || nr === 3) h += '<path class="bs-hyp" d="' + pfad(kurve(hyp)) + '"/>';
      if (nr >= 4) h += '<path class="bs-netz" d="' + pfad(kurve(k)) + '"/>';
      var kn = nr === 0 || nr === 1 ? [20, 20, 20] : nr < 4 ? hyp : k;
      h += kn.map(function (T, j) {
        return '<circle class="bs-knoten" cx="' + X(j / 2) + '" cy="' + Y(T) + '" r="6"/>' +
          (nr >= 4 ? '<text class="bs-wert" x="' + (X(j / 2) + (j === 2 ? 12 : 0)) + '" y="' + (Y(T) + (j === 2 ? 0 : j === 1 && !gross ? 24 : -12)) +
            '" text-anchor="' + (j === 1 ? 'middle' : 'start') + '">' + komma(T, gross ? 1 : 2) + ' °C</text>' : '');
      }).join('');
      svg.innerHTML = h;
    }
    function schritt(bewegt) {
      svg.setAttribute('aria-label', 'Schritt ' + (nr + 1) + ' von ' + SCHRITTE.length + ': ' + SCHRITTE[nr][0] + '. ' + SCHRITTE[nr][1]);
      text.innerHTML = '<b>' + (nr + 1) + '. ' + SCHRITTE[nr][0] + '.</b> ' + SCHRITTE[nr][1];
      stand.textContent = 'Schritt ' + (nr + 1) + ' von ' + SCHRITTE.length;
      zurueck.disabled = nr === 0; weiter.disabled = nr === SCHRITTE.length - 1;
      nochmal.hidden = nr === 0 || ruhig;
      var id = ++lauf, t0 = null, DAUER = nr === 3 ? 900 : 1600;
      if (!bewegt || ruhig || nr === 0) { bild(1); return; }
      bild(0);
      function tick(t) {
        if (id !== lauf) return;
        if (t0 === null) t0 = t;
        var v = Math.min(1, (t - t0) / DAUER);
        bild(v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v));     // sanft an und aus
        if (v < 1) window.requestAnimationFrame(tick); else lauf++;
      }
      window.requestAnimationFrame(tick);
      window.setTimeout(function () { if (id === lauf) { lauf++; bild(1); } }, DAUER + 600);   // Tab im Hintergrund: fertiges Bild
    }
    zurueck.addEventListener('click', function () { if (nr > 0) { nr--; schritt(false); } });
    weiter.addEventListener('click', function () { if (nr < SCHRITTE.length - 1) { nr++; schritt(true); } });
    nochmal.addEventListener('click', function () { schritt(true); });
    schritt(false);
  }

  function init() {
    var boxen = document.querySelectorAll('.bilanzschritte');
    for (var i = 0; i < boxen.length; i++) if (!boxen[i].firstChild) zeichnen(boxen[i]);
  }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
