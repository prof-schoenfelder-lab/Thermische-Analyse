// Unterschwingen (P4, Zeitschritt und Netz): Warum ein zu großes Element schwingt. Gezeigt sind die äußeren 30 mm der
// Betonwand in den ersten zehn Zeitschritten: dunkel der wirkliche Verlauf (sehr feines Netz), rot die Parabeln des
// gewählten Netzes. Regler für Elementgröße und Zeitschritt, Knopf zum Abspielen der zehn Schritte. Darunter die Regel
// als Balkenvergleich: Elementgröße Δx gegen Eindringtiefe √(4·a·Δt).
// Daten aus unterschwingen-daten.js (tools/sollwerte/p4_unterschwingen_daten.py). Einbinden: <div class="unterschwingen"></div>
(function () {
  'use strict';

  var X0 = 70, X1 = 600, YO = 34, YU = 240, XA = 270, XE = 300, YB1 = 284, YB2 = 312;

  function komma(v, n) { return v.toFixed(n).replace('.', ','); }
  function zahl(v) { return komma(v, v < 10 ? 1 : 0); }
  function X(x) { return X0 + (x - XA) / (XE - XA) * (X1 - X0); }
  function pfad(p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(''); }

  function zeichnen(box) {
    var D = window.UNTERSCHWINGEN;
    if (!D) { box.textContent = 'Die Daten der Grafik fehlen.'; return; }
    box.innerHTML =
      '<svg viewBox="0 0 720 336" role="img" aria-label="Äußere 30 mm der Betonwand in den ersten zehn Zeitschritten. ' +
      'Ist die Eindringtiefe der Wärme je Zeitschritt viel kleiner als das Element, kann das Element den steilen ' +
      'Verlauf nur als Parabel darstellen, und die hängt unter 20 Grad durch. Ist die Eindringtiefe mindestens so ' +
      'groß wie das Element, passt die Parabel.">' +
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
      '<path class="us-wahr us-k"/><path class="us-netz us-k"/><g class="us-knoten"></g>' +
      [80, 115, 150].map(function (y) {
        return '<path class="us-sonne" d="M' + (X1 + 44) + ' ' + y + 'L' + (X1 + 8) + ' ' + y + 'm8 -5l-8 5l8 5"/>';
      }).join('') +
      '<text class="us-sonne-t" x="' + (X1 + 52) + '" y="111">Sonne</text>' +
      '<text class="us-sonne-t" x="' + (X1 + 52) + '" y="127">700 W/m²</text>' +
      '<path class="us-wahr" d="M' + (X1 + 14) + ' 190h26"/><text x="' + (X1 + 46) + '" y="194">wirklich</text>' +
      '<path class="us-netz" d="M' + (X1 + 14) + ' 212h26"/><text class="us-legende" x="' + (X1 + 46) + '" y="216"></text>' +
      // die Regel als Balken im Maßstab der Achse darüber, beide beginnen an der Außenfläche
      '<rect class="us-b-el" y="' + (YB1 - 9) + '" height="14"/>' +
      '<text class="us-b-el-t" y="' + (YB1 + 3) + '" text-anchor="end"></text>' +
      '<rect class="us-b-tiefe" y="' + (YB2 - 9) + '" height="14"/>' +
      '<text class="us-b-tiefe-t" y="' + (YB2 + 3) + '" text-anchor="end"></text>' +
      '<text class="us-b-rest" x="' + (X1 + 8) + '" y="' + (YB2 + 3) + '"></text>' +
      '</svg>' +
      '<p class="us-formel"></p>' +
      '<p class="us-werte"><span class="us-w0"></span><span class="us-w2"></span></p>' +
      '<div class="us-regler"><span class="us-name">Elementgröße Δx</span>' +
      '<input type="range" class="us-rh" min="0" max="' + (D.h.length - 1) + '" step="1" value="2" aria-label="Elementgröße">' +
      '<span class="us-zahl us-zh"></span></div>' +
      '<div class="us-regler"><span class="us-name">Zeitschritt Δt</span>' +
      '<input type="range" class="us-rt" min="0" max="' + (D.dt.length - 1) + '" step="1" value="0" aria-label="Zeitschritt">' +
      '<span class="us-zahl us-zt"></span></div>' +
      '<div class="us-regler"><button type="button" class="us-knopf">Abspielen</button>' +
      '<input type="range" class="us-rk" min="1" max="' + D.n + '" step="1" value="' + D.n + '" aria-label="Zahl der Zeitschritte">' +
      '<span class="us-zahl us-zk"></span></div>';

    function q(s) { return box.querySelector(s); }
    var rh = q('.us-rh'), rt = q('.us-rt'), rk = q('.us-rk'), knopf = q('.us-knopf'), uhr = null;

    function zeigen() {
      var ih = +rh.value, it = +rt.value, k = +rk.value, h = D.h[ih], dt = D.dt[it];
      var kn = D.grob[ih][it][k - 1], fein = D.fein[it][k - 1], ne = 30 / h;
      var letzte = D.grob[ih][it][D.n - 1], R = Math.max(D.fein[it][D.n - 1][60], letzte[letzte.length - 1]) - 20;
      var y20 = YU - 50;                                           // 20 °C liegt 50 px über der Achse
      function Y(T) { return y20 - (T - 20) / R * (y20 - YO - 14); }
      var netz = [], tief = 99, e, s, T;
      for (e = 0; e < ne; e++) {
        for (s = 0; s <= 1.0001; s += 0.05) {
          T = kn[2 * e] * (1 - s) * (1 - 2 * s) + kn[2 * e + 1] * 4 * s * (1 - s) + kn[2 * e + 2] * s * (2 * s - 1);
          tief = Math.min(tief, T);
          netz.push([X(XA + h * (e + s)), Y(T)]);
        }
      }
      q('.us-unter').setAttribute('y', y20); q('.us-unter').setAttribute('height', YU - y20);
      q('.us-null').setAttribute('y1', y20); q('.us-null').setAttribute('y2', y20);
      q('.us-t20').setAttribute('y', y20 + 4);
      q('.us-tmax').textContent = komma(20 + R, 1) + ' °C';
      var el = '';
      for (e = 0; e <= ne; e++) el += '<line class="us-element" x1="' + X(XA + e * h) + '" y1="' + YO + '" x2="' + X(XA + e * h) + '" y2="' + YU + '"/>';
      q('.us-elemente').innerHTML = el;
      q('path.us-wahr.us-k').setAttribute('d', pfad(fein.map(function (Tf, j) { return [X(XA + 0.5 * j), Y(Tf)]; })));
      q('path.us-netz.us-k').setAttribute('d', pfad(netz));
      q('.us-knoten').innerHTML = kn.map(function (Tk, j) {
        return '<circle cx="' + X(XA + h / 2 * j) + '" cy="' + Y(Tk) + '" r="' + (h < 10 ? 3.5 : 4.5) + '"/>';
      }).join('');
      q('.us-legende').textContent = 'Netz ' + h + ' mm';

      // die Regel: Eindringtiefe je Zeitschritt gegen Elementgröße
      var tiefe = Math.sqrt(4 * D.a * dt) * 1000, dtmin = h * h * 1e-6 / (4 * D.a), ok = tiefe >= h * 0.999;
      var xe = X(XE - h), xt = X(Math.max(XA, XE - tiefe));
      q('.us-b-el').setAttribute('x', xe); q('.us-b-el').setAttribute('width', X1 - xe);
      setzen(q('.us-b-el-t'), xe, 170); q('.us-b-el-t').textContent = 'Element Δx = ' + h + ' mm';
      q('.us-b-tiefe').setAttribute('x', xt); q('.us-b-tiefe').setAttribute('width', Math.max(2, X1 - xt));
      setzen(q('.us-b-tiefe-t'), xt, 340);
      q('.us-b-tiefe-t').textContent = 'Wärme dringt je Zeitschritt √(4·a·Δt) = ' + zahl(tiefe) + ' mm ein';
      q('.us-b-rest').textContent = tiefe > 30 ? 'reicht weiter' : '';
      q('.us-formel').innerHTML = 'Δt<sub>min</sub> = Δx² / (4·a) = (' + h + ' mm)² / (4 · 0,40 mm²/s) = <b>' + zahl(dtmin) +
        ' s</b>, gewählt Δt = <b>' + zahl(dt) + ' s</b>: <span class="' + (ok ? 'us-gut' : 'us-schlecht') + '">' +
        (ok ? 'Regel erfüllt' : 'Zeitschritt zu klein für dieses Netz') + '</span>';
      var schwingt = tief < 19.995;
      q('.us-w0').textContent = 'nach ' + k + (k === 1 ? ' Zeitschritt' : ' Zeitschritten') + ' (' + zahl(k * dt) + ' s)';
      q('.us-w2').textContent = schwingt ? 'tiefster Wert im Netz ' + komma(tief, 2) + ' °C: schwingt' : 'nichts unter 20 °C';
      q('.us-w2').className = 'us-w2 ' + (schwingt ? 'us-schlecht' : 'us-gut');
      q('.us-zh').textContent = h + ' mm'; q('.us-zt').textContent = zahl(dt) + ' s'; q('.us-zk').textContent = 'Schritt ' + k;
    }
    // Beschriftung links neben dem Balken; ist dort kein Platz, weiß in den Balken
    function setzen(t, x, platz) {
      var innen = x - 8 < platz;
      t.setAttribute('x', innen ? x + 8 : x - 8); t.setAttribute('text-anchor', innen ? 'start' : 'end');
      t.classList.toggle('us-innen', innen);
    }
    function halt() { if (uhr) { clearInterval(uhr); uhr = null; knopf.textContent = 'Abspielen'; } }
    knopf.addEventListener('click', function () {
      if (uhr) { halt(); return; }
      rk.value = 1; zeigen(); knopf.textContent = 'Anhalten';
      uhr = setInterval(function () {
        if (+rk.value >= D.n) { halt(); return; }
        rk.value = +rk.value + 1; zeigen();
      }, 600);
    });
    rk.addEventListener('input', function () { halt(); zeigen(); });
    rh.addEventListener('input', zeigen);
    rt.addEventListener('input', zeigen);
    zeigen();
  }

  function init() {
    var boxen = document.querySelectorAll('.unterschwingen');
    for (var i = 0; i < boxen.length; i++) if (!boxen[i].firstChild) zeichnen(boxen[i]);
  }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
