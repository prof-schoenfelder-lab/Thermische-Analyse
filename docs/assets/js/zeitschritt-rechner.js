// Zeitschritt-Rechner (P4, Zeitschritt und Netz): Stoffwerte, Elementgröße und Zeitschritt eingeben, heraus kommen die
// Temperaturleitfähigkeit a = λ/(ρ·c), der kleinste passende Zeitschritt Δt_min = Δx²/(4·a) und die größte passende
// Elementgröße Δx_max = √(4·a·Δt). Vorbelegt mit dem Beton des Beispiels. Einbinden: <div class="zs-rechner"></div>
(function () {
  'use strict';

  var FELDER = [['rho', 'Dichte ρ', 'kg/m³', '2300'], ['lam', 'Wärmeleitfähigkeit λ', 'W/(m·K)', '0,72'],   // Reihenfolge wie in Engineering Data
                ['c', 'Wärmekapazität c', 'J/(kg·K)', '780'], ['dx', 'Elementgröße Δx', 'mm', '5'],
                ['dt', 'Zeitschritt Δt', 's', '20']];

  function zahl(s) {
    var t = String(s).replace(/\s/g, '').replace(',', '.');
    if (!/^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
    var x = parseFloat(t);
    return isFinite(x) && x > 0 ? x : NaN;
  }
  function de(x) {                                   // drei geltende Stellen, deutsch
    if (x >= 99.5) return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return x.toPrecision(x < 0.995 ? 2 : 3).replace('.', ',');
  }
  var HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function wiss(x) {
    var t = x.toExponential(2).split('e'), e = parseInt(t[1], 10);
    return t[0].replace('.', ',') + '·10' + (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map(function (z) { return HOCH[+z]; }).join('');
  }

  function bauen(box, nr) {
    box.innerHTML = '<div class="zs-kopf">Rechner: Passen Zeitschritt und Netz zusammen?</div><div class="zs-ein">' +
      FELDER.map(function (f) {
        var id = 'zs-' + nr + '-' + f[0];
        return '<div class="zs-feld"><label for="' + id + '">' + f[1] + '</label><div class="zs-eingabe">' +
          '<input id="' + id + '" data-n="' + f[0] + '" type="text" inputmode="decimal" value="' + f[3] + '">' +
          '<span class="zs-einheit">' + f[2] + '</span></div></div>';
      }).join('') + '</div><div class="zs-kacheln">' +
      '<div class="zs-kachel"><span>Temperaturleitfähigkeit a = λ / (ρ·c)</span><b class="zs-a"></b></div>' +
      '<div class="zs-kachel"><span>kleinster Zeitschritt Δt<sub>min</sub> = Δx² / (4·a)</span><b class="zs-tmin"></b></div>' +
      '<div class="zs-kachel"><span>größtes Element Δx<sub>max</sub> = √(4·a·Δt)</span><b class="zs-xmax"></b></div>' +
      '</div><p class="zs-urteil" aria-live="polite"></p>';
    function q(s) { return box.querySelector(s); }
    function rechnen() {
      var w = {}, ok = true;
      Array.prototype.forEach.call(box.querySelectorAll('input'), function (i) {
        w[i.getAttribute('data-n')] = zahl(i.value);
        var gut = !isNaN(w[i.getAttribute('data-n')]);
        i.setAttribute('aria-invalid', gut ? 'false' : 'true');
        ok = ok && gut;
      });
      var u = q('.zs-urteil');
      if (!ok) {
        q('.zs-a').textContent = q('.zs-tmin').textContent = q('.zs-xmax').textContent = '–';
        u.textContent = 'Bitte in jedes Feld eine Zahl größer als null eintragen.'; u.className = 'zs-urteil zs-schlecht';
        return;
      }
      var a = w.lam / (w.rho * w.c), tmin = w.dx * w.dx * 1e-6 / (4 * a), xmax = Math.sqrt(4 * a * w.dt) * 1000;
      q('.zs-a').textContent = wiss(a) + ' m²/s';
      q('.zs-tmin').textContent = de(tmin) + ' s';
      q('.zs-xmax').textContent = de(xmax) + ' mm';
      var passt = w.dt >= tmin * 0.999;
      u.innerHTML = passt
        ? 'Passt: Der Zeitschritt ' + de(w.dt) + ' s ist nicht kleiner als Δt<sub>min</sub> = ' + de(tmin) + ' s.'
        : 'Passt nicht: Der Zeitschritt ' + de(w.dt) + ' s ist kleiner als Δt<sub>min</sub> = ' + de(tmin) + ' s. Zeitschritt auf mindestens ' +
          de(tmin) + ' s vergrößern oder Elemente auf höchstens ' + de(xmax) + ' mm verkleinern.';
      u.className = 'zs-urteil ' + (passt ? 'zs-gut' : 'zs-schlecht');
    }
    box.addEventListener('input', rechnen);
    rechnen();
  }

  function init() {
    var boxen = document.querySelectorAll('.zs-rechner');
    for (var i = 0; i < boxen.length; i++) if (!boxen[i].firstChild) bauen(boxen[i], i);
  }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
