// Unterschwingen (P4, Zeitschritt und Netz): Warum ein zu großes Element schwingt. Gezeigt sind die äußeren 30 mm der
// Betonwand nach zehn Zeitschritten: dunkel der wirkliche Verlauf (sehr feines Netz), rot die Parabeln des
// gewählten Netzes. Im Diagramm selbst steht die Regel (Felix 15.12.2026): getönter Streifen = so weit dringt die Wärme in einem
// Zeitschritt ein, √(4·a·Δt); das äußerste Element ist grün umrandet, wenn der Streifen es ganz überdeckt, sonst rot.
// Regler für Elementgröße und Zeitschritt (Felix 15.12.2026: kein Abspielen, es geht um den Zusammenhang;
// beim Verstellen gleitet das Bild in den neuen Stand, und der geänderte Balken blinkt kurz). Darunter die Regel
// als Formelzeile mit Zahlen.
// Daten aus unterschwingen-daten.js (tools/sollwerte/p4_unterschwingen_daten.py). Einbinden: <div class="unterschwingen"></div>
(function () {
  'use strict';

  var X0 = 70, X1 = 600, YO = 34, YU = 240, XA = 270, XE = 300, YS = YO - 7, YE = YU + 30;

  function komma(v, n) { return v.toFixed(n).replace('.', ','); }
  function zahl(v) { return komma(v, v < 10 ? 1 : 0); }
  function X(x) { return X0 + (x - XA) / (XE - XA) * (X1 - X0); }
  function pfad(p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(''); }

  function zeichnen(box) {
    var D = window.UNTERSCHWINGEN;
    if (!D) { box.textContent = 'Die Daten der Grafik fehlen.'; return; }
    box.innerHTML =
      '<svg viewBox="0 0 720 296" role="img" aria-label="Äußere 30 mm der Betonwand nach zehn Zeitschritten. ' +
      'Ist die Eindringtiefe der Wärme je Zeitschritt viel kleiner als das Element, kann das Element den steilen ' +
      'Verlauf nur als Parabel darstellen, und die hängt unter 20 Grad durch. Ist die Eindringtiefe mindestens so ' +
      'groß wie das Element, passt die Parabel.">' +
      '<rect class="us-streifen" y="' + YO + '" height="' + (YU - YO) + '"/>' +
      '<rect class="us-unter" x="' + X0 + '" width="' + (X1 - X0) + '"/>' +
      '<text class="us-unter-t" x="' + (X0 + 10) + '" y="' + (YU - 9) + '">unter 20 °C: unmöglich</text>' +
      '<g class="us-elemente"></g>' +
      [270, 280, 290, 300].map(function (x) {
        return '<text x="' + X(x) + '" y="' + (YU + 17) + '" text-anchor="middle">' + x + (x === 300 ? ' mm' : '') + '</text>';
      }).join('') +
      '<line class="us-achse" x1="' + X0 + '" y1="' + YO + '" x2="' + X0 + '" y2="' + YU + '"/>' +
      '<line class="us-achse" x1="' + X0 + '" y1="' + YU + '" x2="' + X1 + '" y2="' + YU + '"/>' +
      '<line class="us-null" x1="' + X0 + '" x2="' + X1 + '"/>' +
      '<text class="us-t20" x="' + (X0 - 8) + '" text-anchor="end">20 °C</text>' +
      '<text class="us-tmax" x="' + (X0 - 8) + '" y="' + (YO + 18) + '" text-anchor="end"></text>' +
      '<line class="us-tick" x1="' + (X0 - 5) + '" x2="' + X0 + '" y1="' + (YO + 14) + '" y2="' + (YO + 14) + '"/>' +
      '<path class="us-wahr us-k"/><path class="us-netz us-k"/><g class="us-knoten us-kk"></g>' +
      [80, 115, 150].map(function (y) {
        return '<path class="us-sonne" d="M' + (X1 + 44) + ' ' + y + 'L' + (X1 + 8) + ' ' + y + 'm8 -5l-8 5l8 5"/>';
      }).join('') +
      '<text class="us-sonne-t" x="' + (X1 + 52) + '" y="111">Sonne</text>' +
      '<text class="us-sonne-t" x="' + (X1 + 52) + '" y="127">700 W/m²</text>' +
      '<path class="us-wahr" d="M' + (X1 + 14) + ' 190h26"/><text x="' + (X1 + 46) + '" y="194">wirklich</text>' +
      '<path class="us-netz" d="M' + (X1 + 14) + ' 212h26"/><text class="us-legende" x="' + (X1 + 46) + '" y="216"></text>' +
      '<g class="us-knoten"><circle cx="' + (X1 + 27) + '" cy="234" r="4.5"/></g><text x="' + (X1 + 46) + '" y="238">Knoten</text>' +
      // die Regel im Diagramm: Streifen der Eindringtiefe (oben beschriftet) und das äußerste Element (unten beschriftet)
      '<rect class="us-aussen" y="' + YO + '" height="' + (YU - YO) + '"/>' +
      '<line class="us-b-tiefe" y1="' + YS + '" y2="' + YS + '" x2="' + X1 + '"/>' +
      '<text class="us-b-tiefe-t" x="' + X1 + '" y="' + (YS - 8) + '" text-anchor="end"></text>' +
      '<line class="us-b-el" y1="' + YE + '" y2="' + YE + '" x2="' + X1 + '"/>' +
      '<text class="us-b-el-t" x="' + X1 + '" y="' + (YE + 17) + '" text-anchor="end"></text>' +
      '</svg>' +
      '<p class="us-formel"></p>' +
      '<p class="us-werte"><span class="us-w0"></span><span class="us-w2"></span></p>' +
      '<div class="us-regler"><span class="us-name">Elementgröße Δx</span>' +
      '<input type="range" class="us-rh" min="0" max="' + (D.h.length - 1) + '" step="1" value="2" aria-label="Elementgröße">' +
      '<span class="us-zahl us-zh"></span></div>' +
      '<div class="us-regler"><span class="us-name">Zeitschritt Δt</span>' +
      '<input type="range" class="us-rt" min="0" max="' + (D.dt.length - 1) + '" step="1" value="0" aria-label="Zeitschritt">' +
      '<span class="us-zahl us-zt"></span></div>';

    function q(s) { return box.querySelector(s); }
    var rh = q('.us-rh'), rt = q('.us-rt');

    function zeigen() {
      var ih = +rh.value, it = +rt.value, k = D.n, h = D.h[ih], dt = D.dt[it];   // Stand nach zehn Zeitschritten
      var kn = D.grob[ih][it][k - 1], fein = D.fein[it][k - 1], ne = 30 / h;
      var letzte = D.grob[ih][it][D.n - 1], R = Math.max(D.fein[it][D.n - 1][60], letzte[letzte.length - 1]) - 20;
      var y20 = YU - 50;                                           // 20 °C liegt 50 px über der Achse
      function Y(T) { return y20 - (T - 20) / R * (y20 - YO - 14); }
      var netzY = [], tief = 99, e, s, T, j;                      // rote Kurve auf festem Raster (0,25 mm), damit sie gleiten kann
      for (j = 0; j <= 120; j++) {
        e = Math.min(ne - 1, Math.floor(j * 0.25 / h + 1e-9)); s = (j * 0.25 - e * h) / h;
        T = kn[2 * e] * (1 - s) * (1 - 2 * s) + kn[2 * e + 1] * 4 * s * (1 - s) + kn[2 * e + 2] * s * (2 * s - 1);
        tief = Math.min(tief, T);
        netzY.push(Y(T));
      }
      q('.us-unter').setAttribute('y', y20); q('.us-unter').setAttribute('height', YU - y20);
      q('.us-null').setAttribute('y1', y20); q('.us-null').setAttribute('y2', y20);
      q('.us-t20').setAttribute('y', y20 + 4);
      q('.us-tmax').textContent = komma(20 + R, 1) + ' °C';
      var el = '';
      for (e = 0; e <= ne; e++) el += '<line class="us-element" x1="' + X(XA + e * h) + '" y1="' + YO + '" x2="' + X(XA + e * h) + '" y2="' + YU + '"/>';
      q('.us-elemente').innerHTML = el;
      q('.us-legende').textContent = 'Netz ' + h + ' mm';

      // die Regel: Eindringtiefe je Zeitschritt gegen Elementgröße
      var tiefe = Math.sqrt(4 * D.a * dt) * 1000, dtmin = h * h * 1e-6 / (4 * D.a), ok = tiefe >= h * 0.999;
      var xe = X(XE - h), xt = X(Math.max(XA, XE - tiefe));
      q('.us-b-tiefe-t').textContent = 'In einem Zeitschritt dringt die Wärme √(4·a·Δt) = ' + zahl(tiefe) + ' mm ein';
      q('.us-b-el-t').textContent = 'äußerstes Element, ' + h + ' mm: ' + (ok ? 'ganz erwärmt' : 'nur zum Teil erwärmt');
      q('.us-b-el-t').setAttribute('class', 'us-b-el-t ' + (ok ? 'us-f-gut' : 'us-f-schlecht'));
      q('.us-aussen').setAttribute('class', 'us-aussen ' + (ok ? 'us-el-gut' : 'us-el-schlecht'));
      q('.us-b-el').setAttribute('class', 'us-b-el ' + (ok ? 'us-el-gut' : 'us-el-schlecht'));
      q('.us-formel').innerHTML = 'Δt<sub>min</sub> = Δx² / (4·a) = (' + h + ' mm)² / (4 · 0,40 mm²/s) = <b>' + zahl(dtmin) +
        ' s</b>, gewählt Δt = <b>' + zahl(dt) + ' s</b>: <span class="' + (ok ? 'us-gut' : 'us-schlecht') + '">' +
        (ok ? 'Zeitschritt und Netz passen zusammen' : 'Zeitschritt und Netz passen nicht zusammen') + '</span>' +
        (ok ? '' : '<br>Ausweg: Zeitschritt ab <b>' + zahl(dtmin) + ' s</b> oder Elemente bis <b>' + zahl(tiefe) + ' mm</b>');
      var schwingt = tief < 19.995;
      q('.us-w0').textContent = 'nach ' + k + ' Zeitschritten (' + zahl(k * dt) + ' s)';
      q('.us-w2').textContent = schwingt ? 'tiefster Wert im Netz ' + komma(tief, 2) + ' °C: schwingt' : 'nichts unter 20 °C';
      q('.us-w2').className = 'us-w2 ' + (schwingt ? 'us-schlecht' : 'us-gut');
      q('.us-zh').textContent = h + ' mm'; q('.us-zt').textContent = zahl(dt) + ' s';

      // Kurven und Balken gleiten vom alten in den neuen Stand
      var ziel = { netz: netzY, fein: fein.map(Y), bal: [xe, xt] }, von = stand || ziel, id = ++lauf, t0 = null, DAUER = 450;
      function malen(u) {
        function m(a, b) { return a + (b - a) * u; }
        var ny = ziel.netz.map(function (y, i) { return m(von.netz[i], y); });
        var a = m(von.bal[0], xe), b = m(von.bal[1], xt);
        q('path.us-wahr.us-k').setAttribute('d', pfad(ziel.fein.map(function (y, i) { return [X(XA + 0.5 * i), m(von.fein[i], y)]; })));
        q('path.us-netz.us-k').setAttribute('d', pfad(ny.map(function (y, i) { return [X(XA + 0.25 * i), y]; })));
        q('.us-kk').innerHTML = kn.map(function (Tk, i) {          // Knoten des neuen Netzes, sie fahren mit der Kurve mit
          return '<circle cx="' + X(XA + h / 2 * i) + '" cy="' + ny[Math.round(h * 2 * i)].toFixed(1) + '" r="' + (h < 10 ? 3.5 : 4.5) + '"/>';
        }).join('');
        q('.us-b-el').setAttribute('x1', a); q('.us-aussen').setAttribute('x', a); q('.us-aussen').setAttribute('width', X1 - a);
        q('.us-b-tiefe').setAttribute('x1', b); q('.us-streifen').setAttribute('x', b); q('.us-streifen').setAttribute('width', X1 - b);
        stand = { netz: ny, fein: ziel.fein.map(function (y, i) { return m(von.fein[i], y); }), bal: [a, b] };
      }
      if (ruhig || von === ziel) { malen(1); return; }
      function tick(t) {
        if (id !== lauf) return;
        if (t0 === null) t0 = t;
        var v = Math.min(1, (t - t0) / DAUER);
        malen(1 - (1 - v) * (1 - v));
        if (v < 1) window.requestAnimationFrame(tick); else lauf++;
      }
      window.requestAnimationFrame(tick);
      window.setTimeout(function () { if (id === lauf) { lauf++; malen(1); } }, DAUER + 400);   // Tab im Hintergrund: fertiges Bild
    }
    var stand = null, lauf = 0, ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function blinken(sel) {                                        // zeigt, was sich durch den Regler ändert
      var b = q(sel); b.classList.remove('us-blink'); void b.getBoundingClientRect(); b.classList.add('us-blink');
    }
    rh.addEventListener('input', function () { zeigen(); blinken('.us-aussen'); });
    rt.addEventListener('input', function () { zeigen(); blinken('.us-streifen'); });
    zeigen();
  }

  function init() {
    var boxen = document.querySelectorAll('.unterschwingen');
    for (var i = 0; i < boxen.length; i++) if (!boxen[i].firstChild) zeichnen(boxen[i]);
  }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
