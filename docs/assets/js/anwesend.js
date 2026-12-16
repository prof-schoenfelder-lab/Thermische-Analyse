// Meldet dem Backend alle 20 s, welche Kursseite offen ist: Grundlage für „Wer ist gerade wo?“ im Dashboard.
// Dort stehen nur Zahlen je Seite; das Backend vergisst die Angabe nach 90 s. Bei mehreren offenen
// Kursseiten meldet sich nur die zuletzt angesehene. Ohne Backend passiert nichts.
(function () {
  'use strict';

  var BACKEND = (window.AC_BACKEND_URL || '').replace(/\/$/, '');
  if (!BACKEND || !window.fetch) return;

  var KEY = 'ac_anwesend', ich = String(Math.random());

  function zuletzt() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  function melden() {
    var z = zuletzt();
    if (z && z !== ich) return;
    var h = { 'Content-Type': 'application/json' };
    try { var t = localStorage.getItem('ac_backend_token'); if (t) h['Authorization'] = 'Bearer ' + t; } catch (e) { }
    fetch(BACKEND + '/api/anwesend', { method: 'POST', headers: h, body: JSON.stringify({ page: window.location.pathname }) })
      .catch(function () { });
  }

  function hier() {
    try { localStorage.setItem(KEY, ich); } catch (e) { }
    melden();
  }

  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') hier(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) hier(); });
  window.addEventListener('pagehide', function () { if (zuletzt() === ich) localStorage.removeItem(KEY); });

  if (document.visibilityState === 'visible') hier(); else melden();
  setInterval(melden, 20000);
})();
