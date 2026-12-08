// Wandverlauf (P4 Theorie): der Weg zum stationären Zustand an der Betonwand in der Sonne. Links der Schnitt durch die
// Wand mit dem Temperaturverlauf zum gewählten Zeitpunkt, rechts die Temperatur der beiden Oberflächen über die Zeit.
// Regler und Knopf laufen von 0 bis 72 h. Daten aus wandverlauf-daten.js (tools/sollwerte/p4_wandverlauf_daten.py).
// Einbinden: <div class="wandverlauf"></div>
(function () {
  'use strict';

  var TMIN = 18, TMAX = 44, YO = 46, YU = 250, LX0 = 64, LX1 = 318, RX0 = 452, RX1 = 700, DAUER = 14000;

  function Y(T) { return YU - (T - TMIN) / (TMAX - TMIN) * (YU - YO); }
  function komma(v) { return v.toFixed(1).replace('.', ','); }
  function zeitText(s) {
    if (s < 60) return 'Start';
    var min = Math.round(s / 60);
    if (min < 60) return 'nach ' + min + ' min';
    var h = Math.floor(min / 60), m = min % 60;
    if (h >= 10) return 'nach ' + Math.round(s / 3600) + ' h';
    return 'nach ' + h + ' h' + (m ? ' ' + m + ' min' : '');
  }
  function pfad(punkte) {
    return punkte.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
  }

  // Zwei Fassungen mit Schalter: „Sonne bleibt stehen“ (Gedankenversuch, läuft in den stationären Zustand) und
  // „Sonne im Tagesverlauf“ (drei Tage, der stationäre Zustand wird nie erreicht).
  function aufbauen(box) {
    box.innerHTML = '<div class="wv-schalter" role="group" aria-label="Verlauf der Sonne">' +
      '<button type="button" data-art="fest" class="wv-an">Gedankenversuch: Sonne bleibt stehen</button>' +
      '<button type="button" data-art="tag">Wirklichkeit: Sonne im Tagesverlauf</button></div><div class="wv-inhalt"></div>';
    var inhalt = box.querySelector('.wv-inhalt'), knoepfe = box.querySelectorAll('.wv-schalter button'), stopp = null;
    function wahl(art) {
      if (stopp) stopp();
      for (var i = 0; i < knoepfe.length; i++) knoepfe[i].className = knoepfe[i].getAttribute('data-art') === art ? 'wv-an' : '';
      stopp = zeichnen(inhalt, art);
    }
    for (var i = 0; i < knoepfe.length; i++) {
      knoepfe[i].addEventListener('click', function () { wahl(this.getAttribute('data-art')); });
    }
    wahl('fest');
  }

  function zeichnen(box, art) {
    var tag = art === 'tag', D = tag ? window.WANDTAG : window.WANDVERLAUF;
    if (!D) { box.textContent = 'Die Daten der Animation fehlen.'; return null; }
    var n = D.t.length, ende = D.t[n - 1], nx = D.x.length, dicke = D.x[nx - 1], tmin = tag ? 10 : TMIN;
    function Y(T) { return YU - (T - tmin) / (TMAX - tmin) * (YU - YO); }   // Tagesverlauf ab 10 °C (kalte Nacht)
    function LX(x) { return LX0 + x / dicke * (LX1 - LX0); }
    // Zeitachse: beim Tagesverlauf gleichmäßig, sonst in der Wurzel der Zeit geteilt
    function RX(t) { return RX0 + (tag ? t / ende : Math.sqrt(t / ende)) * (RX1 - RX0); }
    var naechte = !tag ? '' : [12, 36, 60].map(function (h) {
      return '<rect class="wv-nacht" x="' + RX(h * 3600) + '" y="' + YO + '" width="' + (RX(12 * 3600) - RX0) + '" height="' + (YU - YO) + '"/>';
    }).join('');
    function achseT(x, anker) {
      return (tag ? [10, 20, 30, 40] : [20, 30, 40]).map(function (T) {
        return '<line class="wv-achse" x1="' + (x - 5) + '" y1="' + Y(T) + '" x2="' + x + '" y2="' + Y(T) + '"/>' +
          '<text x="' + (x - 9) + '" y="' + (Y(T) + 4) + '" text-anchor="' + anker + '">' + T + ' °C</text>';
      }).join('');
    }
    var statL = pfad([[LX(0), Y(D.stat[0])], [LX(dicke), Y(D.stat[nx - 1])]]);
    var aussen = D.T.map(function (T, i) { return [RX(D.t[i]), Y(T[nx - 1])]; });
    var innen = D.T.map(function (T, i) { return [RX(D.t[i]), Y(T[0])]; });
    var pfeile = '<g class="wv-sonnen">' + [80, 120, 160].map(function (y) {
      return '<path class="wv-sonne" d="M' + (LX1 + 44) + ' ' + y + 'L' + (LX1 + 8) + ' ' + y + 'm8 -5l-8 5l8 5"/>';
    }).join('') + '</g>';

    box.innerHTML =
      '<svg viewBox="0 0 720 300" role="img" aria-label="Betonwand in der Sonne: links der Temperaturverlauf über die ' +
      'Wanddicke zum gewählten Zeitpunkt, rechts die Temperatur der Außen- und der Innenoberfläche über 72 Stunden. ' +
      (tag ? 'Die Sonne scheint jeden Tag 12 Stunden, die Außenluft schwankt zwischen 12 Grad in der Nacht und 20 Grad ' +
        'am Mittag: Die Außenoberfläche schwankt zwischen 13 und 39 Grad, die Innenoberfläche zwischen 20 und 21 Grad ' +
        'mit rund 9 Stunden Verzug. Am Morgen ist die Wand außen 7 Grad kälter als innen. Der stationäre Zustand bei ' +
        'voller Sonne wird nie erreicht.">'
        : 'Die Sonne bleibt gedanklich stehen: Außen steigt die Temperatur in den ersten Stunden schnell, innen erst ' +
        'nach Stunden; nach rund drei Tagen ist der stationäre Zustand erreicht.">') +
      '<text class="wv-titel" x="' + LX0 + '" y="22">Schnitt durch die Wand</text>' +
      '<text class="wv-titel" x="' + RX0 + '" y="22">Oberflächen über die Zeit</text>' +
      '<rect class="wv-wand" x="' + LX0 + '" y="' + YO + '" width="' + (LX1 - LX0) + '" height="' + (YU - YO) + '"/>' +
      achseT(LX0, 'end') + pfeile +
      '<text class="wv-sonne-t" x="' + (LX1 + 26) + '" y="200" text-anchor="middle">Sonne</text>' +
      '<text x="' + (LX0 + 6) + '" y="' + (YU + 18) + '">innen</text>' +
      '<text x="' + (LX1 - 6) + '" y="' + (YU + 18) + '" text-anchor="end">außen</text>' +
      '<text x="' + ((LX0 + LX1) / 2) + '" y="' + (YU + 18) + '" text-anchor="middle">300 mm</text>' +
      '<path class="wv-stat" d="' + statL + '"/>' +
      '<text class="wv-stat-t" x="' + (LX0 + 70) + '" y="' + (Y(D.stat[0] + (D.stat[nx - 1] - D.stat[0]) * 70 / (LX1 - LX0)) - 22) +
      '" text-anchor="middle">stationär</text>' +
      '<path class="wv-profil"/>' +
      '<circle class="wv-pi" r="4.5" cx="' + LX0 + '"/><circle class="wv-pa" r="4.5" cx="' + LX1 + '"/>' +
      '<line class="wv-achse" x1="' + RX0 + '" y1="' + YO + '" x2="' + RX0 + '" y2="' + YU + '"/>' +
      '<line class="wv-achse" x1="' + RX0 + '" y1="' + YU + '" x2="' + RX1 + '" y2="' + YU + '"/>' +
      achseT(RX0, 'end') + naechte +
      (tag ? [0, 12, 24, 36, 48, 60, 72] : [0, 1, 4, 12, 24, 48, 72]).map(function (h) {
        var x = RX(h * 3600);
        return '<line class="wv-achse" x1="' + x + '" y1="' + YU + '" x2="' + x + '" y2="' + (YU + 5) + '"/>' +
          '<text x="' + x + '" y="' + (YU + 18) + '" text-anchor="middle">' + h + ' h</text>';
      }).join('') +
      '<path class="wv-stat" d="M' + RX0 + ' ' + Y(D.stat[nx - 1]) + 'H' + RX1 + '"/>' +
      '<path class="wv-stat" d="M' + RX0 + ' ' + Y(D.stat[0]) + 'H' + RX1 + '"/>' +
      (tag ? '<path class="wv-luft" d="' + pfad(D.luft.map(function (v, i) { return [RX(D.t[i]), Y(v)]; })) + '"/>' +
        '<text class="wv-luft-t" x="' + (RX(18 * 3600)) + '" y="' + (Y(12) + 14) + '" text-anchor="middle">Außenluft</text>' : '') +
      '<path class="wv-blass wv-aussen" d="' + pfad(aussen) + '"/><path class="wv-blass wv-innen" d="' + pfad(innen) + '"/>' +
      '<path class="wv-kurve wv-aussen wv-ka"/><path class="wv-kurve wv-innen wv-ki"/>' +
      '<line class="wv-jetzt" y1="' + YO + '" y2="' + YU + '"/>' +
      '<circle class="wv-pa wv-ra" r="4.5"/><circle class="wv-pi wv-ri" r="4.5"/>' +
      '<text class="wv-stat-t" x="' + RX1 + '" y="' + (Y(D.stat[nx - 1]) - 7) + '" text-anchor="end">' +
      (tag ? 'bei voller Sonne stationär: außen ' : 'außen, stationär ') + komma(D.stat[nx - 1]) + ' °C</text>' +
      '<text class="wv-stat-t" x="' + RX1 + '" y="' + (Y(D.stat[0]) - 7) + '" text-anchor="end">' +
      (tag ? 'innen ' : 'innen, stationär ') + komma(D.stat[0]) + ' °C</text>' +
      '</svg>' +
      '<div class="wv-regler"><button type="button" class="wv-knopf">Abspielen</button>' +
      '<button type="button" class="wv-zurueck">Zurücksetzen</button>' +
      '<input type="range" min="0" max="' + (n - 1) + '" step="0.01" value="0" aria-label="Zeitpunkt">' +
      '<b class="wv-zeit"></b></div>' +
      '<p class="wv-werte"><span class="wv-ta"></span><span class="wv-ti"></span></p>';

    function q(s) { return box.querySelector(s); }
    var profil = q('.wv-profil'), ka = q('.wv-ka'), ki = q('.wv-ki'), jetzt = q('.wv-jetzt');
    var pi = q('circle.wv-pi'), pa = q('circle.wv-pa'), ra = q('.wv-ra'), ri = q('.wv-ri');
    var ta = q('.wv-ta'), ti = q('.wv-ti'), regler = q('input'), knopf = q('.wv-knopf'), zeit = q('.wv-zeit');
    var sonnen = q('.wv-sonnen'), laeuft = false, start = 0, von = 0;

    function zeigen(s) {   // s = Bildnummer mit Bruchteil, zwischen zwei Zeitpunkten wird linear gemischt
      var i = Math.min(Math.floor(s), n - 2), a = s - i, T = [], k;
      for (k = 0; k < nx; k++) T.push(D.T[i][k] + a * (D.T[i + 1][k] - D.T[i][k]));
      var t = D.t[i] + a * (D.t[i + 1] - D.t[i]), x = RX(t), Ti = T[0], Ta = T[nx - 1];
      profil.setAttribute('d', pfad(T.map(function (v, j) { return [LX(D.x[j]), Y(v)]; })));
      pi.setAttribute('cy', Y(Ti)); pa.setAttribute('cy', Y(Ta));
      ka.setAttribute('d', pfad(aussen.slice(0, i + 1).concat([[x, Y(Ta)]])));
      ki.setAttribute('d', pfad(innen.slice(0, i + 1).concat([[x, Y(Ti)]])));
      jetzt.setAttribute('x1', x); jetzt.setAttribute('x2', x);
      ra.setAttribute('cx', x); ra.setAttribute('cy', Y(Ta)); ri.setAttribute('cx', x); ri.setAttribute('cy', Y(Ti));
      ta.textContent = 'außen ' + komma(Ta) + ' °C'; ti.textContent = 'innen ' + komma(Ti) + ' °C';
      if (tag) {   // Sonnenpfeile so kräftig, wie die Sonne gerade scheint
        var sonne = D.q[i] + a * (D.q[i + 1] - D.q[i]);
        sonnen.setAttribute('opacity', (0.08 + 0.92 * sonne / 700).toFixed(2));
        zeit.textContent = zeitText(t) + (sonne > 0 ? ' · Tag' : ' · Nacht');
      } else zeit.textContent = zeitText(t);
      regler.value = s;
    }
    function halt() { laeuft = false; knopf.textContent = 'Abspielen'; }
    function schritt(jetztMs) {
      if (!laeuft) return;
      var s = von + (jetztMs - start) / DAUER * (n - 1);
      if (s >= n - 1) { zeigen(n - 1); halt(); return; }
      zeigen(s); requestAnimationFrame(schritt);
    }
    knopf.addEventListener('click', function () {
      if (laeuft) { halt(); return; }
      von = parseFloat(regler.value) >= n - 1.001 ? 0 : parseFloat(regler.value);
      laeuft = true; knopf.textContent = 'Pause'; start = performance.now(); requestAnimationFrame(schritt);
    });
    regler.addEventListener('input', function () { halt(); zeigen(parseFloat(regler.value)); });
    q('.wv-zurueck').addEventListener('click', function () { halt(); zeigen(0); });

    var t0 = tag ? 6 * 3600 : 3600, k0 = 0;   // Startbild: 1 h, beim Tagesverlauf 6 h (Sonne am höchsten)
    while (k0 < n - 2 && D.t[k0 + 1] <= t0) k0++;
    zeigen(k0 + (t0 - D.t[k0]) / (D.t[k0 + 1] - D.t[k0]));
    return halt;
  }

  // Vergleich zweier Anfangszustände (data-art="start") im Tagesverlauf über drei Tage: links beide Verläufe in der
  // Wand, rechts die Innenoberfläche über die Zeit. a = Start überall 20 °C (rot), b = Start überall 12 °C (blau),
  // Daten in window.WANDSTART.
  function aufbauenStart(box) {
    var D = window.WANDSTART;
    if (!D) { box.textContent = 'Die Daten der Animation fehlen.'; return; }
    var n = D.t.length, ende = D.t[n - 1], nx = D.x.length, dicke = D.x[nx - 1];
    function LX(x) { return LX0 + x / dicke * (LX1 - LX0); }
    function RX(t) { return RX0 + t / ende * (RX1 - RX0); }
    function YL(T) { return YU - (T - 10) / 32 * (YU - YO); }       // links 10 bis 42 °C
    function YR(T) { return YU - (T - 11) / 12 * (YU - YO); }       // rechts 11 bis 23 °C
    function marken(x, werte, Yf) {
      return werte.map(function (T) {
        return '<line class="wv-achse" x1="' + (x - 5) + '" y1="' + Yf(T) + '" x2="' + x + '" y2="' + Yf(T) + '"/>' +
          '<text x="' + (x - 9) + '" y="' + (Yf(T) + 4) + '" text-anchor="end">' + T + ' °C</text>';
      }).join('');
    }
    function gerade(T, Yf) { return pfad([[LX(0), Yf(T[0])], [LX(dicke), Yf(T[nx - 1])]]); }
    function innen(reihe) { return reihe.map(function (T, i) { return [RX(D.t[i]), YR(T[0])]; }); }
    var ia = innen(D.a), ib = innen(D.b);
    var pfeile = '<g class="wv-sonnen">' + [80, 120, 160].map(function (y) {
      return '<path class="wv-sonne" d="M' + (LX1 + 44) + ' ' + y + 'L' + (LX1 + 8) + ' ' + y + 'm8 -5l-8 5l8 5"/>';
    }).join('') + '</g>';
    var naechte = [12, 36, 60].map(function (h) {
      return '<rect class="wv-nacht" x="' + RX(h * 3600) + '" y="' + YO + '" width="' + (RX(12 * 3600) - RX0) + '" height="' + (YU - YO) + '"/>';
    }).join('');

    box.innerHTML =
      '<svg viewBox="0 0 720 300" role="img" aria-label="Dieselbe Betonwand im selben Tagesverlauf über drei Tage, mit ' +
      'zwei Anfangszuständen: überall 20 Grad und überall 12 Grad. Links der Temperaturverlauf über die Wanddicke zum ' +
      'gewählten Zeitpunkt, rechts die Temperatur der Innenoberfläche über 72 Stunden. Am ersten Mittag liegen die ' +
      'beiden Rechnungen innen gut 3 Grad auseinander, nach einem Tag noch 0,7 Grad, nach zwei Tagen fallen sie ' +
      'zusammen.">' +
      '<text class="wv-titel" x="' + LX0 + '" y="22">Schnitt durch die Wand</text>' +
      '<text class="wv-titel" x="' + RX0 + '" y="22">Innenoberfläche über die Zeit</text>' +
      '<rect class="wv-wand" x="' + LX0 + '" y="' + YO + '" width="' + (LX1 - LX0) + '" height="' + (YU - YO) + '"/>' +
      marken(LX0, [10, 20, 30, 40], YL) + pfeile +
      '<text class="wv-sonne-t" x="' + (LX1 + 26) + '" y="200" text-anchor="middle">Sonne</text>' +
      '<text x="' + (LX0 + 6) + '" y="' + (YU + 18) + '">innen</text>' +
      '<text x="' + (LX1 - 6) + '" y="' + (YU + 18) + '" text-anchor="end">außen</text>' +
      '<path class="wv-start wv-aussen" d="' + gerade(D.a[0], YL) + '"/><path class="wv-start wv-innen" d="' + gerade(D.b[0], YL) + '"/>' +
      '<text class="wv-start-t" x="' + (LX0 + 8) + '" y="' + (YL(20) - 6) + '">Start 20 °C</text>' +
      '<text class="wv-start-t" x="' + (LX0 + 8) + '" y="' + (YL(12) - 6) + '">Start 12 °C</text>' +
      '<path class="wv-profil wv-pa2"/><path class="wv-profil wv-innen wv-pb2"/>' +
      '<line class="wv-achse" x1="' + RX0 + '" y1="' + YO + '" x2="' + RX0 + '" y2="' + YU + '"/>' +
      '<line class="wv-achse" x1="' + RX0 + '" y1="' + YU + '" x2="' + RX1 + '" y2="' + YU + '"/>' +
      marken(RX0, [12, 16, 20], YR) + naechte +
      [0, 12, 24, 36, 48, 60, 72].map(function (h) {
        var x = RX(h * 3600);
        return '<line class="wv-achse" x1="' + x + '" y1="' + YU + '" x2="' + x + '" y2="' + (YU + 5) + '"/>' +
          '<text x="' + x + '" y="' + (YU + 18) + '" text-anchor="middle">' + h + ' h</text>';
      }).join('') +
      '<path class="wv-blass wv-aussen" d="' + pfad(ia) + '"/><path class="wv-blass wv-innen" d="' + pfad(ib) + '"/>' +
      '<path class="wv-kurve wv-aussen wv-ka"/><path class="wv-kurve wv-innen wv-ki"/>' +
      '<line class="wv-jetzt" y1="' + YO + '" y2="' + YU + '"/>' +
      '<circle class="wv-pa wv-ra" r="4.5"/><circle class="wv-pi wv-ri" r="4.5"/>' +
      '</svg>' +
      '<div class="wv-regler"><button type="button" class="wv-knopf">Abspielen</button>' +
      '<button type="button" class="wv-zurueck">Zurücksetzen</button>' +
      '<input type="range" min="0" max="' + (n - 1) + '" step="0.01" value="0" aria-label="Zeitpunkt">' +
      '<b class="wv-zeit"></b></div>' +
      '<p class="wv-werte"><span class="wv-ta"></span><span class="wv-ti"></span><span class="wv-td"></span></p>';

    function q(s) { return box.querySelector(s); }
    var pa = q('.wv-pa2'), pb = q('.wv-pb2'), ka = q('.wv-ka'), ki = q('.wv-ki'), jetzt = q('.wv-jetzt');
    var ra = q('.wv-ra'), ri = q('.wv-ri'), ta = q('.wv-ta'), ti = q('.wv-ti'), td = q('.wv-td'), sonnen = q('.wv-sonnen');
    var regler = q('input'), knopf = q('.wv-knopf'), zeit = q('.wv-zeit'), laeuft = false, start = 0, von = 0;

    function misch(reihe, i, a) {
      var T = [];
      for (var k = 0; k < nx; k++) T.push(reihe[i][k] + a * (reihe[i + 1][k] - reihe[i][k]));
      return T;
    }
    function zeigen(s) {
      var i = Math.min(Math.floor(s), n - 2), a = s - i, Ta = misch(D.a, i, a), Tb = misch(D.b, i, a);
      var t = D.t[i] + a * (D.t[i + 1] - D.t[i]), x = RX(t), sonne = D.q[i] + a * (D.q[i + 1] - D.q[i]);
      pa.setAttribute('d', pfad(Ta.map(function (v, j) { return [LX(D.x[j]), YL(v)]; })));
      pb.setAttribute('d', pfad(Tb.map(function (v, j) { return [LX(D.x[j]), YL(v)]; })));
      ka.setAttribute('d', pfad(ia.slice(0, i + 1).concat([[x, YR(Ta[0])]])));
      ki.setAttribute('d', pfad(ib.slice(0, i + 1).concat([[x, YR(Tb[0])]])));
      jetzt.setAttribute('x1', x); jetzt.setAttribute('x2', x);
      ra.setAttribute('cx', x); ra.setAttribute('cy', YR(Ta[0])); ri.setAttribute('cx', x); ri.setAttribute('cy', YR(Tb[0]));
      sonnen.setAttribute('opacity', (0.08 + 0.92 * sonne / 700).toFixed(2));
      ta.textContent = 'Start 20 °C: innen ' + komma(Ta[0]) + ' °C';
      ti.textContent = 'Start 12 °C: innen ' + komma(Tb[0]) + ' °C';
      td.textContent = 'Unterschied ' + komma(Ta[0] - Tb[0]) + ' K';
      zeit.textContent = zeitText(t) + (sonne > 0 ? ' · Tag' : ' · Nacht');
      regler.value = s;
    }
    function halt() { laeuft = false; knopf.textContent = 'Abspielen'; }
    function schritt(jetztMs) {
      if (!laeuft) return;
      var s = von + (jetztMs - start) / DAUER * (n - 1);
      if (s >= n - 1) { zeigen(n - 1); halt(); return; }
      zeigen(s); requestAnimationFrame(schritt);
    }
    knopf.addEventListener('click', function () {
      if (laeuft) { halt(); return; }
      von = parseFloat(regler.value) >= n - 1.001 ? 0 : parseFloat(regler.value);
      laeuft = true; knopf.textContent = 'Pause'; start = performance.now(); requestAnimationFrame(schritt);
    });
    regler.addEventListener('input', function () { halt(); zeigen(parseFloat(regler.value)); });
    q('.wv-zurueck').addEventListener('click', function () { halt(); zeigen(0); });

    var k0 = 0;   // Startbild: 6 h, der erste Mittag
    while (k0 < n - 2 && D.t[k0 + 1] <= 21600) k0++;
    zeigen(k0 + (21600 - D.t[k0]) / (D.t[k0 + 1] - D.t[k0]));
  }

  function init() {
    var boxen = document.querySelectorAll('.wandverlauf');
    for (var i = 0; i < boxen.length; i++) {
      if (boxen[i].firstChild) continue;
      if (boxen[i].getAttribute('data-art') === 'start') aufbauenStart(boxen[i]); else aufbauen(boxen[i]);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
