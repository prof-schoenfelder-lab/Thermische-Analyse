// Unterschwingen (P4, Zeitschritt und Netz): Warum ein zu großes Element schwingt. Gezeigt sind die äußeren 30 mm der
// Betonwand (zwei Elemente je 15 mm) nach zehn Zeitschritten: dunkel der wirkliche Verlauf (sehr feines Netz), rot die
// Parabeln, die das Netz 15 mm daraus macht. Der Regler wählt den Zeitschritt.
// Daten aus unterschwingen-daten.js (tools/sollwerte/p4_unterschwingen_daten.py). Einbinden: <div class="unterschwingen"></div>
(function () {
  'use strict';

  var X0 = 70, X1 = 600, YO = 50, YU = 270, XA = 270, XE = 300;

  function komma(v, n) { return v.toFixed(n).replace('.', ','); }
  function X(x) { return X0 + (x - XA) / (XE - XA) * (X1 - X0); }
  function pfad(p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(''); }

  function zeichnen(box) {
    var D = window.UNTERSCHWINGEN;
    if (!D) { box.textContent = 'Die Daten der Grafik fehlen.'; return; }
    box.innerHTML =
      '<svg viewBox="0 0 720 320" role="img" aria-label="Äußere 30 mm der Betonwand nach zehn Zeitschritten, zwei Elemente ' +
      'je 15 mm. Bei kleinem Zeitschritt ist nur ein schmaler Streifen an der Außenfläche erwärmt; das Element kann ' +
      'daraus nur eine Parabel machen, und die hängt unter 20 Grad durch. Bei großem Zeitschritt reicht die Wärme ' +
      'über das ganze Element, die Parabel passt.">' +
      '<rect class="us-unter" x="' + X0 + '" width="' + (X1 - X0) + '"/>' +
      '<text class="us-unter-t" x="' + (X0 + 10) + '">unter 20 °C: unmöglich</text>' +
      '<rect class="us-tiefe" y="' + YO + '" height="' + (YU - YO) + '"/>' +
      [270, 285, 300].map(function (x) {
        return '<line class="us-element" x1="' + X(x) + '" y1="' + (YO - 6) + '" x2="' + X(x) + '" y2="' + YU + '"/>' +
          '<text x="' + X(x) + '" y="' + (YU + 18) + '" text-anchor="middle">' + x + (x === 300 ? ' mm' : '') + '</text>';
      }).join('') +
      '<text x="' + X(277.5) + '" y="' + (YO - 12) + '" text-anchor="middle">ein Element (15 mm)</text>' +
      '<text x="' + X(292.5) + '" y="' + (YO - 12) + '" text-anchor="middle">äußerstes Element</text>' +
      '<line class="us-achse" x1="' + X0 + '" y1="' + YO + '" x2="' + X0 + '" y2="' + YU + '"/>' +
      '<line class="us-achse" x1="' + X0 + '" y1="' + YU + '" x2="' + X1 + '" y2="' + YU + '"/>' +
      '<line class="us-null" x1="' + X0 + '" x2="' + X1 + '"/>' +
      '<text class="us-t20" x="' + (X0 - 8) + '" text-anchor="end">20 °C</text>' +
      '<text class="us-tmax" x="' + (X0 - 8) + '" text-anchor="end"></text>' +
      '<line class="us-tick" x1="' + (X0 - 5) + '" x2="' + X0 + '"/>' +
      '<path class="us-wahr"/><path class="us-netz"/><g class="us-knoten"></g>' +
      '<line class="us-mass" y1="' + (YU + 34) + '" y2="' + (YU + 34) + '" x2="' + X1 + '"/>' +
      '<text class="us-mass-t" y="' + (YU + 38) + '" text-anchor="end"></text>' +
      [90, 130, 170].map(function (y) {
        return '<path class="us-sonne" d="M' + (X1 + 44) + ' ' + y + 'L' + (X1 + 8) + ' ' + y + 'm8 -5l-8 5l8 5"/>';
      }).join('') +
      '<text class="us-sonne-t" x="' + (X1 + 52) + '" y="126">Sonne</text>' +
      '<text class="us-sonne-t" x="' + (X1 + 52) + '" y="142">700 W/m²</text>' +
      '<path class="us-wahr" d="M' + (X1 + 14) + ' 204h26"/><text x="' + (X1 + 46) + '" y="208">wirklich</text>' +
      '<path class="us-netz" d="M' + (X1 + 14) + ' 226h26"/><text x="' + (X1 + 46) + '" y="230">Netz 15 mm</text>' +
      '</svg>' +
      '<p class="us-werte"><span class="us-w1"></span><span class="us-w2"></span></p>' +
      '<div class="us-regler"><span>Zeitschritt</span>' +
      '<input type="range" min="0" max="' + (D.length - 1) + '" step="1" value="0" aria-label="Zeitschritt">' +
      '<span class="us-dt"></span></div>';

    function q(s) { return box.querySelector(s); }
    var regler = q('input');

    function zeigen(i) {
      var F = D[i], k = F.knoten, R = Math.max(F.fein[F.fein.length - 1], k[4]) - 20;
      function Y(T) { return YU - 44 - (T - 20) / R * (YU - 44 - YO - 14); }   // 20 °C liegt 44 px über der Achse
      var wahr = F.fein.map(function (T, j) { return [X(XA + 0.5 * j), Y(T)]; });
      var netz = [], tief = 99, s, e, T;
      for (e = 0; e < 2; e++) {
        for (s = 0; s <= 1.0001; s += 0.05) {
          T = k[2 * e] * (1 - s) * (1 - 2 * s) + k[2 * e + 1] * 4 * s * (1 - s) + k[2 * e + 2] * s * (2 * s - 1);
          tief = Math.min(tief, T);
          netz.push([X(XA + 15 * (e + s)), Y(T)]);
        }
      }
      var y20 = Y(20);
      q('.us-unter').setAttribute('y', y20); q('.us-unter').setAttribute('height', YU - y20);
      q('.us-unter-t').setAttribute('y', YU - 10);
      q('.us-null').setAttribute('y1', y20); q('.us-null').setAttribute('y2', y20);
      q('.us-t20').setAttribute('y', y20 + 4);
      var ymax = Y(20 + R);
      q('.us-tmax').setAttribute('y', ymax + 4); q('.us-tmax').textContent = komma(20 + R, 1) + ' °C';
      q('.us-tick').setAttribute('y1', ymax); q('.us-tick').setAttribute('y2', ymax);
      var xt = X(Math.max(XA, XE - F.tiefe));
      q('.us-tiefe').setAttribute('x', xt); q('.us-tiefe').setAttribute('width', X1 - xt);
      q('.us-mass').setAttribute('x1', xt);
      q('.us-mass-t').setAttribute('x', xt - 8);
      q('.us-mass-t').textContent = 'Wärme dringt je Zeitschritt ' + komma(F.tiefe, 1) + ' mm ein';
      q('path.us-wahr').setAttribute('d', pfad(wahr));
      q('path.us-netz').setAttribute('d', pfad(netz));
      q('.us-knoten').innerHTML = k.map(function (Tk, j) {
        return '<circle cx="' + X(XA + 7.5 * j) + '" cy="' + Y(Tk) + '" r="4.5"/>';
      }).join('');
      q('.us-dt').textContent = komma(F.dt, F.dt < 1 ? 1 : 0) + ' s';
      var schwingt = tief < 19.995;
      q('.us-w1').textContent = 'Eindringtiefe ' + komma(F.tiefe, 1) + ' mm, Element 15 mm';
      q('.us-w2').textContent = schwingt ? 'tiefster Wert im Element ' + komma(tief, 2) + ' °C: schwingt' : 'nichts unter 20 °C: passt';
      q('.us-w2').className = 'us-w2 ' + (schwingt ? 'us-schlecht' : 'us-gut');
    }
    regler.addEventListener('input', function () { zeigen(parseInt(regler.value, 10)); });
    zeigen(0);
  }

  function init() {
    var boxen = document.querySelectorAll('.unterschwingen');
    for (var i = 0; i < boxen.length; i++) if (!boxen[i].firstChild) zeichnen(boxen[i]);
  }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
