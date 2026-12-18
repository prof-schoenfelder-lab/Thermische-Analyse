// Browser-FEM (früher Wandschnitt 2D), Rechenkern: stationäre Wärmeleitung in 2D, ohne DOM
// (läuft im Browser und in Node für die Tests in tools/wandschnitt/).
// Rechteckraster mit bilinearen Vierecken; Kreise (Rohre, Kabel) schneiden die Zellen in Dreiecke, die Schnittpunkte
// werden Knoten. Eben je Meter Tiefe oder rotationssymmetrisch um x = 0 (Gewicht 2πr, Ergebnisse für 360°).
// Ränder an Umgebungen: Konvektion, h → ∞ als Strafterm, Wärmestromdichte, Strahlung zur Umgebung (Newton).
// Knoten nach Reverse Cuthill-McKee nummeriert, Hüllen-Cholesky. Maße im Modell in mm, gerechnet wird in m.
(function (root) {
  'use strict';

  // Elementmatrix Q4 für ein Rechteck a x b: K = λ (b/(6a) KA + a/(6b) KB), Knoten ab unten links gegen den Uhrzeigersinn
  const KA = [2, -2, -1, 1, -2, 2, 1, -1, -1, 1, 2, -2, 1, -1, -2, 2];
  const KB = [2, 1, -1, -2, 1, 2, -2, -1, -1, -2, 2, 1, -2, -1, 1, 2];
  const H_UNENDLICH = 1e8;   // W/(m²·K): Oberfläche nimmt praktisch die Temperatur der Umgebung an
  const SIGMA = 5.670374419e-8, K0 = 273.15;
  const WACHSTUM = 0.34;     // Zellen werden zur Mitte hin je Schritt um rund den Faktor 1,4 größer
  const JE_RADIUS = [10, 20];// Zellen je Kreisradius bei grober und bei feiner Netzweite
  const KNOTEN_MAX = 25000;  // darüber wird das Netz vergröbert, damit der Browser nicht stehen bleibt
  const GROESSE_MAX = 1e6;   // größte Ausdehnung in mm
  const GAUSS = 1 / Math.sqrt(3);
  const jetzt = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const rund = v => Math.round(v * 1000) / 1000;
  const istKreis = r => r.form === 'kreis';

  // Gewünschte Zellweite an der Stelle v einer Achse: fein an Rechteckkanten und in Kreisen, dazwischen gröber
  // (kanten: [Lage, Zellweite dort], kreise: [Mitte, Radius, Zellweite darin])
  function weite(v, kanten, kreise, hMax) {
    let h = hMax;
    for (const [k, fein] of kanten) h = Math.min(h, fein + WACHSTUM * Math.abs(v - k));
    for (const [m, r, fein] of kreise) h = Math.min(h, fein + WACHSTUM * Math.max(0, Math.abs(v - m) - r));
    return h;
  }

  // Rasterlinien einer Achse: Rechteckkanten, Kreismitten und Kreisränder liegen auf Linien.
  // Dazwischen so viele Zellen, wie das Integral von 1/Zellweite verlangt, von beiden Enden aus summiert (symmetrisch).
  function linien(kanten, kreise, hMax) {
    const lagen = kanten.map(k => k[0]), lo = Math.min(...lagen), hi = Math.max(...lagen);
    const knicke = Array.from(new Set(lagen.concat(kreise.flatMap(([m, r]) => [m - r, m, m + r])).filter(v => v >= lo && v <= hi).map(rund))).sort((a, b) => a - b);
    const h = v => weite(v, kanten, kreise, hMax), xs = [knicke[0]];
    for (let i = 1; i < knicke.length; i++) {
      const a = knicke[i - 1], b = knicke[i], mitte = (a + b) / 2;
      const halb = (von, richtung) => {
        const weg = [0], summe = [0], ende = mitte - a;
        let s = 0, n = 0;
        while (ende - s > 1e-9) {
          const ds = Math.min(h(von + richtung * s) / 8, ende - s);
          n += ds / h(von + richtung * (s + ds / 2));
          s += ds;
          weg.push(s); summe.push(n);
        }
        return { weg, summe, n };
      };
      const links = halb(a, 1), rechts = halb(b, -1), gesamt = links.n + rechts.n, zahl = Math.max(1, Math.ceil(gesamt - 0.05));
      const stelle = (H, n) => {
        let u = 0, o = H.summe.length - 1;
        while (o - u > 1) { const m = (u + o) >> 1; if (H.summe[m] < n) u = m; else o = m; }
        return H.weg[u] + (H.weg[o] - H.weg[u]) * (n - H.summe[u]) / (H.summe[o] - H.summe[u]);
      };
      for (let j = 1; j < zahl; j++) {
        const n = j * gesamt / zahl;
        xs.push(n <= links.n ? a + stelle(links, n) : b - stelle(rechts, gesamt - n));
      }
      xs.push(b);
    }
    return xs;
  }

  // Index der Zelle, in der v liegt (xs aufsteigend), -1 außerhalb
  function zelleBei(xs, v) {
    if (!(v >= xs[0] && v <= xs[xs.length - 1])) return -1;
    let lo = 0, hi = xs.length - 2;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (xs[m] <= v) lo = m; else hi = m - 1; }
    return lo;
  }

  function stoffTabelle(modell, bibliothek) {
    const stoffe = new Map();
    for (const s of bibliothek || []) stoffe.set(s.id, s);
    for (const s of modell.eigeneStoffe || []) stoffe.set(s.id, Object.assign({ eigen: true }, s));
    return stoffe;
  }

  // Effektives h einer Umgebung in W/(m²·K)
  const hVon = b => (b.unendlich ? H_UNENDLICH : b.h);
  const strahlt = b => !b.unendlich && b.eps > 0;

  // Größte Ausdehnung der Rechtecke in mm
  const spanne = ecken => Math.max(...['x', 'y'].map(a => Math.max(...ecken.map(r => r[a + '1'])) - Math.min(...ecken.map(r => r[a + '0']))));

  function eingabeFehler(modell, formen, bereiche, stoffe) {
    const fehler = [], ids = new Set(bereiche.map(b => b.id));
    formen.forEach((r, k) => {
      if (r.art === 'luft' && !ids.has(r.bereich)) fehler.push(`Fläche ${k + 1}: Umgebung „${r.bereich}“ fehlt.`);
      if (r.art !== 'luft' && !(stoffe.get(r.stoff) && stoffe.get(r.stoff).lambda > 0)) fehler.push(`Fläche ${k + 1}: Material fehlt oder λ ist nicht größer als null.`);
    });
    for (const b of bereiche) {
      if (!b.unendlich && !(b.h > 0 || (b.h === 0 && b.eps > 0))) fehler.push(`Umgebung „${b.name}“: α muss größer als null sein.`);
      if (!Number.isFinite(b.T)) fehler.push(`Umgebung „${b.name}“: Temperatur fehlt.`);
      if (b.eps > 1) fehler.push(`Umgebung „${b.name}“: Der Emissionsgrad ε ist höchstens 1.`);
    }
    const ecken = formen.filter(r => !istKreis(r));
    if (!formen.some(r => r.art !== 'luft')) fehler.push('Es gibt noch keine Fläche mit Material.');
    else if (!ecken.length) fehler.push('Es gibt noch kein Rechteck. Kreise wirken nur dort, wo schon ein Rechteck liegt.');
    if (ecken.length && spanne(ecken) > GROESSE_MAX) fehler.push('Das Modell ist mehr als 1 km groß. Alle Maße sind in mm, bitte die Eingabe prüfen.');
    if (modell.form === 'rotation' && ecken.some(r => r.x0 < -1e-6)) fehler.push('Rotationssymmetrisch: Die Drehachse liegt bei x = 0, alle Rechtecke müssen rechts davon liegen (x ≥ 0).');
    return fehler;
  }

  // Raster und Flächenstücke: jede Zelle gehört zu höchstens einer Fläche (form), Zellen auf einem Kreis sind in Stücke geteilt.
  // beruehrt: Stellen [x, y, Zellweite], die ein feineres Netz brauchen (siehe beruehrungen).
  // null, wenn das Modell auch grob nicht unter die Knotengrenze passt
  function vernetzen(formen, netz, rotation, beruehrt) {
    const ecken = formen.filter(r => !istKreis(r)), kreise = formen.filter(istKreis), gross = spanne(ecken);
    // Zellen an Kanten: ein Viertel der Netzweite, rotationssymmetrisch höchstens ein Fünftel des Radius.
    // Passt das Netz nicht, wird es erst weit weg von Kanten und Kreisen gröber, dann überall (grob)
    let hMax = Math.max(netz, gross / 2000), grob = 1, xs, ys, hKreis;
    for (;;) {
      const hKante = Math.max(0.5, netz / 4) * grob, achse = a => ecken.flatMap(r => [r[a + '0'], r[a + '1']]).map(v => [v, a === 'x' && rotation && v > 0 ? Math.min(hKante, v / 5) : hKante])
        .concat(beruehrt.map(([x, y, h]) => [a === 'x' ? x : y, Math.min(hKante, h * grob)]));
      hKreis = kreise.map(k => k.d / 2).map(r => Math.min(r / 4, grob * Math.max(r / JE_RADIUS[1], Math.min(r / JE_RADIUS[0], netz / 4))));
      [xs, ys] = ['x', 'y'].map(a => linien(achse(a), kreise.map((k, i) => [k[a], k.d / 2, hKreis[i]]), hMax));
      if (xs.length * ys.length <= KNOTEN_MAX) break;
      if (grob > 20) return null;
      if (hMax > Math.min(8 * netz, gross / 8)) grob *= 1.25;
      hMax *= 1.25;
    }
    const NX = xs.length, NY = ys.length, EX = NX - 1, EY = NY - 1;
    const X = new Array(NX * NY), Y = new Array(NX * NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { X[i + j * NX] = xs[i]; Y[i + j * NX] = ys[j]; }
    const eckenVon = (i, j) => [i + j * NX, i + 1 + j * NX, i + 1 + (j + 1) * NX, i + (j + 1) * NX];

    // Lage eines Knotens zum Kreis k: −1 innen, 0 darauf, 1 außen
    const abstand = (k, x, y) => Math.hypot(x - kreise[k].x, y - kreise[k].y) - kreise[k].d / 2;
    const lage = (k, v) => { const d = abstand(k, X[v], Y[v]); return Math.abs(d) < Math.max(1e-3, 1e-4 * hKreis[k]) ? 0 : Math.sign(d); };
    // Liegt ein vom Kreis k nicht geschnittenes Stück im Kreis? Liegen alle Knoten auf dem Kreis, entscheidet die Mitte
    const istDrin = (k, n) => (n.map(v => lage(k, v)).find(v => v) || abstand(k, ...[X, Y].map(W => n.reduce((s, v) => s + W[v], 0) / n.length))) < 0;
    // Schnittpunkt der Kante a-b mit dem Kreis k, für beide Nachbarstücke derselbe Knoten
    const schnittKnoten = new Map();
    const schnitt = (a, b, k) => {
      if (a > b) [a, b] = [b, a];
      const key = `${a},${b},${k}`;
      if (!schnittKnoten.has(key)) {
        const c = kreise[k], dx = X[b] - X[a], dy = Y[b] - Y[a], ex = X[a] - c.x, ey = Y[a] - c.y;
        const A = dx * dx + dy * dy, B = dx * ex + dy * ey, C = ex * ex + ey * ey - c.d * c.d / 4, w = Math.sqrt(Math.max(0, B * B - A * C));
        const t = [(-B - w) / A, (-B + w) / A].sort((p, q) => Math.abs(p - 0.5) - Math.abs(q - 0.5))[0];
        X.push(X[a] + t * dx); Y.push(Y[a] + t * dy);
        schnittKnoten.set(key, X.length - 1);
      }
      return schnittKnoten.get(key);
    };
    // Konvexes Stück am Kreis k in einen inneren und einen äußeren Teil schneiden
    const schneiden = (st, k) => {
      const s = st.n.map(v => lage(k, v)), m = s.length, ohneNull = s.filter(v => v);
      const wechsel = ohneNull.filter((v, i) => v !== ohneNull[(i + 1) % ohneNull.length]).length;
      if (!wechsel) return [{ n: st.n, drin: istDrin(k, st.n) ? st.drin.concat(k) : st.drin }];
      if (wechsel > 2) return st.n.slice(2).flatMap((_, i) => schneiden({ n: [st.n[0], st.n[i + 1], st.n[i + 2]], drin: st.drin }, k));
      // Ein Knoten auf dem Kreis gehört nur dort zu beiden Teilen, wo die Seite wechselt, sonst zur Seite seiner Nachbarn
      const naechste = (i, r) => { do i = (i + r + m) % m; while (!s[i]); return s[i]; };
      const seite = s.map((v, i) => v || (naechste(i, -1) !== naechste(i, 1) && s[(i - 1 + m) % m] ? 0 : naechste(i, 1)));
      const innen = [], aussen = [];
      st.n.forEach((v, i) => {
        if (seite[i] <= 0) innen.push(v);
        if (seite[i] >= 0) aussen.push(v);
        if (seite[i] * seite[(i + 1) % m] < 0) { const p = schnitt(v, st.n[(i + 1) % m], k); innen.push(p); aussen.push(p); }
      });
      return [{ n: innen, drin: st.drin.concat(k) }, { n: aussen, drin: st.drin }];
    };
    const kasten = k => {
      const c = kreise[k], r = c.d / 2, i0 = xs.findIndex(v => v > c.x - r + 1e-6), j0 = ys.findIndex(v => v > c.y - r + 1e-6);
      let i1 = EX - 1, j1 = EY - 1;
      while (i1 >= 0 && xs[i1] >= c.x + r - 1e-6) i1--;
      while (j1 >= 0 && ys[j1] >= c.y + r - 1e-6) j1--;
      return i0 < 0 || j0 < 0 ? [0, -1, 0, -1] : [Math.max(0, i0 - 1), i1, Math.max(0, j0 - 1), j1];
    };
    const stuecke = new Map();       // Zelle → Stücke {n: Knoten, drin: Kreise, form}
    kreise.forEach((_, k) => {
      const [i0, i1, j0, j1] = kasten(k);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const c = i + j * EX, n = eckenVon(i, j);
        const neu = (stuecke.get(c) || [{ n, drin: [] }]).flatMap(st => schneiden(st, k));
        if (neu.length < 2) continue;
        if (!stuecke.has(c)) for (let q = 0; q < k; q++) if (istDrin(q, n)) for (const st of neu) st.drin = st.drin.concat(q);
        stuecke.set(c, neu);
      }
    });

    // Flächen in Listenreihenfolge zuweisen: spätere überdecken frühere, Kreise nur dort, wo schon ein Rechteck liegt
    const ix = new Map(xs.map((v, i) => [rund(v), i])), iy = new Map(ys.map((v, i) => [rund(v), i]));
    const formDer = new Int32Array(EX * EY).fill(-1);
    for (const teile of stuecke.values()) for (const st of teile) st.form = -1;
    let k = -1;
    formen.forEach((r, f) => {
      if (!istKreis(r)) {
        for (let j = iy.get(rund(r.y0)); j < iy.get(rund(r.y1)); j++) for (let i = ix.get(rund(r.x0)); i < ix.get(rund(r.x1)); i++) {
          formDer[i + j * EX] = f;
          for (const st of stuecke.get(i + j * EX) || []) st.form = f;
        }
        return;
      }
      k++;
      const nr = k, [i0, i1, j0, j1] = kasten(nr);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const c = i + j * EX, teile = stuecke.get(c);
        if (formDer[c] < 0) continue;
        if (teile) { for (const st of teile) if (st.drin.includes(nr)) st.form = f; }
        else if (istDrin(nr, eckenVon(i, j))) formDer[c] = f;
      }
    });
    return { xs, ys, NX, NY, EX, EY, X, Y, eckenVon, stuecke, formDer, hMax, grob };
  }

  // Konvexes Vieleck in Dreiecke teilen: Fächer von der Ecke aus, bei der der kleinste Winkel am größten wird
  function dreiecke(n, X, Y) {
    const winkel = (a, b, c) => {
      const ux = X[b] - X[a], uy = Y[b] - Y[a], vx = X[c] - X[a], vy = Y[c] - Y[a];
      return Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy);
    };
    let beste = null, guete = -1;
    for (let s = 0; s < (n.length > 3 ? n.length : 1); s++) {
      const d = [];
      for (let i = 1; i < n.length - 1; i++) d.push([n[s], n[(s + i) % n.length], n[(s + i + 1) % n.length]]);
      const g = Math.min(...d.flatMap(([a, b, c]) => [winkel(a, b, c), winkel(b, c, a), winkel(c, a, b)]));
      if (g > guete) { guete = g; beste = d; }
    }
    return beste;
  }

  // Cholesky K = L L^T zeilenweise in der Hülle, dann Vorwärts- und Rückwärtseinsetzen (E und x werden überschrieben)
  function cholesky(E, x, fst, off) {
    const n = x.length;
    for (let i = 0; i < n; i++) {
      const oi = off[i] - fst[i];
      for (let j = fst[i]; j < i; j++) {
        const oj = off[j] - fst[j];
        let s = E[oi + j];
        for (let k = Math.max(fst[i], fst[j]); k < j; k++) s -= E[oi + k] * E[oj + k];
        E[oi + j] = s / E[oj + j];
      }
      let s = E[oi + i];
      for (let k = fst[i]; k < i; k++) s -= E[oi + k] * E[oi + k];
      if (!(s > 0)) return false;
      E[oi + i] = Math.sqrt(s);
    }
    for (let i = 0; i < n; i++) { const oi = off[i] - fst[i]; let s = x[i]; for (let k = fst[i]; k < i; k++) s -= E[oi + k] * x[k]; x[i] = s / E[oi + i]; }
    for (let i = n - 1; i >= 0; i--) { const oi = off[i] - fst[i], xi = (x[i] /= E[oi + i]); for (let k = fst[i]; k < i; k++) x[k] -= E[oi + k] * xi; }
    return true;
  }

  // Wo sich zwei Umgebungen verschiedener Temperatur berühren, fließt Wärme auf kurzem Weg durch das Material, und die Temperatur
  // fällt auf einer Strecke der Größe λ/h ab (Dämmung an Außenluft: 1 mm). Das Netz muss dort feiner sein als diese Strecke.
  function beruehrungen(raender, el, bereiche, X, Y) {
    const dran = new Map(), stellen = [], h = b => hVon(b) + (strahlt(b) ? 4 * b.eps * SIGMA * 300 ** 3 : 0);
    for (const r of raender) for (const k of [r.a, r.b]) dran.set(k, (dran.get(k) || new Set()).add(r.z));
    for (const [k, nr] of dran) {
      const b = Array.from(nr, z => bereiche[z]);
      const leit = Math.max(0, ...b.flatMap(p => b.filter(q => p.T !== q.T && !(p.unendlich && q.unendlich)).map(q => 1 / (1 / h(p) + 1 / h(q)))));
      if (leit) stellen.push([X[k], Y[k], Math.max(0.05, 1000 * Math.min(...el.filter(e => e.n.includes(k)).map(e => e.l)) / (32 * leit))]);
    }
    return stellen;
  }

  const rechnen = (modell, bibliothek) => rechne(modell, bibliothek, jetzt(), null);
  function rechne(modell, bibliothek, t0, beruehrt) {
    const stoffe = stoffTabelle(modell, bibliothek), rotation = modell.form === 'rotation';
    const bereiche = (modell.bereiche || []).map(b => Object.assign({}, b));
    const formen = (modell.rechtecke || []).filter(r => (istKreis(r) ? r.d > 1e-6 : r.x1 - r.x0 > 1e-6 && r.y1 - r.y0 > 1e-6));
    const fehler = eingabeFehler(modell, formen, bereiche, stoffe);
    if (fehler.length) return { ok: false, fehler };

    const raster = vernetzen(formen, Math.min(200, Math.max(2, modell.netz || 20)), rotation, beruehrt || []);
    if (!raster) return { ok: false, fehler: ['Für so viele Flächen reicht das Netz nicht aus. Nehmen Sie weniger Kreise oder einen kleineren Ausschnitt.'] };
    const { xs, ys, NX, NY, EX, EY, X, Y, eckenVon, stuecke, formDer, hMax, grob } = raster;
    const bIndex = new Map(bereiche.map((b, i) => [b.id, i])), stoffListe = [], stoffNr = new Map();
    // Sorte je Fläche: art 1 Material mit Nummer in stoffListe, art 2 Umgebung mit Nummer in bereiche; ohne Fläche art 0
    const sorten = formen.map(r => {
      if (r.art === 'luft') return { art: 2, nr: bIndex.get(r.bereich) };
      if (!stoffNr.has(r.stoff)) { stoffNr.set(r.stoff, stoffListe.length); stoffListe.push(stoffe.get(r.stoff)); }
      return { art: 1, nr: stoffNr.get(r.stoff), quelle: r.quelle || 0 };
    });
    const LEER = { art: 0, nr: -1 }, sorte = f => (f < 0 ? LEER : sorten[f]);

    // Zellen für Bild und Sonden: art 0 leer, 1 Material, 2 Umgebung, 3 von einem Kreis geschnitten (Stücke)
    const art = new Uint8Array(EX * EY), stoffDer = new Int32Array(EX * EY).fill(-1), bereichDer = new Int32Array(EX * EY).fill(-1);
    const el = [];
    for (let j = 0; j < EY; j++) for (let i = 0; i < EX; i++) {
      const c = i + j * EX, teile = stuecke.get(c);
      if (teile) {
        art[c] = 3;
        for (const st of teile) {
          const z = sorte(st.form);
          st.art = z.art; st.nr = z.nr;
          st.dreiecke = dreiecke(st.n, X, Y);
          if (z.art === 1) for (const n of st.dreiecke) el.push({ n, l: stoffListe[z.nr].lambda, q: z.quelle });
        }
        continue;
      }
      const z = sorte(formDer[c]);
      art[c] = z.art;
      if (z.art === 2) bereichDer[c] = z.nr;
      if (z.art !== 1) continue;
      stoffDer[c] = z.nr;
      el.push({ n: eckenVon(i, j), l: stoffListe[z.nr].lambda, q: z.quelle });
    }

    // Kanten zwischen verschiedenen Sorten: fürs Bild [Knoten, Knoten, Art] mit Art = Nummer der Umgebung, −1 adiabat
    // oder −2 zwischen zwei Materialien, für die Rechnung nur die Ränder an Umgebungen
    const grenzen = [], raender = [];
    const kante = (a, b, p, q) => {
      if (p.art === q.art && p.nr === q.nr) return;
      if (p.art !== 1 && q.art !== 1) return;
      const u = p.art === 2 ? p : q.art === 2 ? q : null;
      grenzen.push([a, b, u ? u.nr : p.art === q.art ? -2 : -1]);
      if (u) raender.push({ a, b, z: u.nr, L: Math.hypot(X[b] - X[a], Y[b] - Y[a]) / 1000 });
    };
    const ganze = (i, j) => (i < 0 || j < 0 || i >= EX || j >= EY ? LEER : stuecke.has(i + j * EX) ? null : sorte(formDer[i + j * EX]));
    for (let j = 0; j < EY; j++) for (let i = 0; i <= EX; i++) {
      const p = ganze(i - 1, j), q = ganze(i, j);
      if (p && q) kante(i + j * NX, i + (j + 1) * NX, p, q);
    }
    for (let j = 0; j <= EY; j++) for (let i = 0; i < EX; i++) {
      const p = ganze(i, j - 1), q = ganze(i, j);
      if (p && q) kante(i + j * NX, i + 1 + j * NX, p, q);
    }
    const offen = new Map();
    for (const teile of stuecke.values()) for (const st of teile) st.n.forEach((v, i) => {
      const w = st.n[(i + 1) % st.n.length], a = Math.min(v, w), b = Math.max(v, w), key = a * X.length + b;
      const nachbar = offen.get(key);
      if (nachbar) { kante(a, b, nachbar.st, st); offen.delete(key); } else offen.set(key, { a, b, st });
    });
    for (const { a, b, st } of offen.values()) {       // Nachbar ist eine ungeteilte Zelle oder der Rand des Modells
      if (b >= NX * NY) { kante(a, b, LEER, st); continue; }
      const i = a % NX, j = (a / NX) | 0;
      const [p, q] = b === a + 1 ? [ganze(i, j - 1), ganze(i, j)] : [ganze(i - 1, j), ganze(i, j)];
      kante(a, b, p || q, st);
    }

    // Erst mit dem Netz steht fest, wo sich Umgebungen berühren. Dann noch einmal, dort feiner
    const stellen = beruehrt ? [] : beruehrungen(raender, el, bereiche, X, Y);
    if (stellen.length) return rechne(modell, bibliothek, t0, stellen);

    // Knoten des Materials nummerieren: Reverse Cuthill-McKee je zusammenhängendem Teil, jeder Teil braucht einen Rand
    const id = new Int32Array(X.length).fill(-1);
    let n = 0;
    for (const e of el) { e.g = e.n; e.n = e.n.map(k => (id[k] < 0 ? (id[k] = n++) : id[k])); }
    const nb = Array.from({ length: n }, () => new Set());
    for (const e of el) for (const a of e.n) for (const b of e.n) if (a !== b) nb[a].add(b);
    const adj = nb.map(s => Array.from(s));
    const amRand = new Uint8Array(n);
    for (const r of raender) { amRand[id[r.a]] = 1; amRand[id[r.b]] = 1; }
    const besucht = new Uint8Array(n), order = [];
    const bfs = s => {
      const seen = new Uint8Array(n), q = [s];
      seen[s] = 1;
      for (let k = 0; k < q.length; k++) for (const w of adj[q[k]]) if (!seen[w]) { seen[w] = 1; q.push(w); }
      return q;
    };
    for (let s0 = 0; s0 < n; s0++) {
      if (besucht[s0]) continue;
      const teil = bfs(s0);
      if (!teil.some(k => amRand[k])) {
        return { ok: false, fehler: ['Ein Materialbereich berührt keine Umgebung und hat damit keine Randbedingung. Legen Sie eine Umgebung an oder verbinden Sie das Material.'] };
      }
      const start = bfs(teil[teil.length - 1]).pop();
      const teilOrder = [start];
      besucht[start] = 1;
      for (let k = 0; k < teilOrder.length; k++) {
        const frei = adj[teilOrder[k]].filter(w => !besucht[w]).sort((a, b) => adj[a].length - adj[b].length);
        for (const w of frei) { besucht[w] = 1; teilOrder.push(w); }
      }
      for (const k of teilOrder) order.push(k);
    }
    const perm = new Int32Array(n);
    for (let k = 0; k < n; k++) perm[order[n - 1 - k]] = k;

    // Hülle: Zeile i speichert L[i][fst[i]..i]
    const fst = Int32Array.from({ length: n }, (_, i) => i);
    for (const e of el) {
      const q = e.n.map(k => perm[k]), lo = Math.min(...q);
      for (const r of q) if (lo < fst[r]) fst[r] = lo;
    }
    const off = new Int32Array(n + 1);
    for (let i = 0; i < n; i++) off[i + 1] = off[i] + i - fst[i] + 1;
    const E = new Float64Array(off[n]), f = new Float64Array(n);
    let quelle = 0;                                    // Wärmequellen insgesamt in W/m bzw. W
    const addiere = (M, a, b, v) => { if (a >= b) M[off[a] + b - fst[a]] += v; };
    for (const e of el) {
      const p = e.n.map(k => perm[k]), m = p.length, x = e.g.map(k => X[k] / 1000), y = e.g.map(k => Y[k] / 1000);
      const last = (k, v) => { f[p[k]] += e.q * v; quelle += e.q * v; };
      if (m === 3) {
        // Dreieck: grad T konstant; rotationssymmetrisch mit 2πr am Schwerpunkt, das ist hier exakt
        const A = ((x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])) / 2, s = (x[0] + x[1] + x[2]) / 3;
        if (!(A > 0)) continue;
        const gx = [y[1] - y[2], y[2] - y[0], y[0] - y[1]], gy = [x[2] - x[1], x[0] - x[2], x[1] - x[0]];
        const c = e.l / (4 * A) * (rotation ? 2 * Math.PI * s : 1);
        for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) addiere(E, p[r], p[q], c * (gx[r] * gx[q] + gy[r] * gy[q]));
        if (e.q) for (let r = 0; r < 3; r++) last(r, rotation ? 2 * Math.PI * A * (3 * s + x[r]) / 12 : A / 3);
        continue;
      }
      const a = x[1] - x[0], b = y[2] - y[1];
      if (!rotation) {
        const c1 = e.l * b / (6 * a), c2 = e.l * a / (6 * b);
        for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) addiere(E, p[r], p[q], c1 * KA[4 * r + q] + c2 * KB[4 * r + q]);
        if (e.q) for (let r = 0; r < 4; r++) last(r, a * b / 4);
        continue;
      }
      // Rechteck rotationssymmetrisch: 2 x 2 Gaußpunkte integrieren den Ansatz mit dem Gewicht 2πr exakt
      for (const s of [-GAUSS, GAUSS]) for (const t of [-GAUSS, GAUSS]) {
        const w = 2 * Math.PI * (x[0] + a * (1 + s) / 2) * a * b / 4;
        const N = [(1 - s) * (1 - t), (1 + s) * (1 - t), (1 + s) * (1 + t), (1 - s) * (1 + t)].map(v => v / 4);
        const gx = [-(1 - t), 1 - t, 1 + t, -(1 + t)].map(v => v / (2 * a)), gy = [-(1 - s), -(1 + s), 1 + s, 1 - s].map(v => v / (2 * b));
        for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) addiere(E, p[r], p[q], e.l * w * (gx[r] * gx[q] + gy[r] * gy[q]));
        if (e.q) for (let r = 0; r < 4; r++) last(r, N[r] * w);
      }
    }
    // Ränder mit zwei Gaußpunkten je Kante; g: Anteil des Knotens b am Gaußpunkt, w: Fläche in m² (eben je Meter Tiefe)
    for (const r of raender) {
      r.gp = [(1 - GAUSS) / 2, (1 + GAUSS) / 2].map(g => ({ g, w: r.L / 2 * (rotation ? 2 * Math.PI * (X[r.a] * (1 - g) + X[r.b] * g) / 1000 : 1) }));
    }
    // Randmatrix diagonalisiert: sonst schwingen die Temperaturen, wo heiße und kalte Umgebungen aneinanderstoßen
    const randEinbauen = (M, x, r, g, w, h, last) => {
      const a = perm[id[r.a]], b = perm[id[r.b]];
      addiere(M, a, a, h * w * (1 - g)); addiere(M, b, b, h * w * g);
      x[a] += last * w * (1 - g); x[b] += last * w * g;
    };
    for (const r of raender) {
      const b = bereiche[r.z], h = hVon(b);
      for (const { g, w } of r.gp) randEinbauen(E, f, r, g, w, h, h * b.T + (b.unendlich ? 0 : b.q || 0));
    }
    const t1 = jetzt();

    // Lösen; Strahlung εσ(T⁴ − Ts⁴) je Schritt um die letzte Temperatur linearisiert (Newton), Start bei Ts
    const strahler = raender.filter(r => strahlt(bereiche[r.z]));
    const tsVon = b => (Number.isFinite(b.Ts) ? b.Ts : b.T);
    for (const r of strahler) for (const p of r.gp) p.T = tsVon(bereiche[r.z]);
    let x = null, schritte = 0;
    for (let aenderung = Infinity; aenderung > 1e-7 && schritte < 40; schritte++) {
      const M = strahler.length ? E.slice() : E;
      x = strahler.length ? f.slice() : f;
      for (const r of strahler) {
        const b = bereiche[r.z], Ts = tsVon(b) + K0;
        for (const { g, w, T: Tg } of r.gp) {
          const h = 4 * b.eps * SIGMA * (Tg + K0) ** 3;
          randEinbauen(M, x, r, g, w, h, h * Tg + b.eps * SIGMA * (Ts ** 4 - (Tg + K0) ** 4));
        }
      }
      if (!cholesky(M, x, fst, off)) return { ok: false, fehler: ['Das Gleichungssystem ist nicht lösbar. Prüfen Sie Materialwerte und Randbedingungen.'] };
      aenderung = 0;
      for (const r of strahler) for (const p of r.gp) {
        const T = x[perm[id[r.a]]] * (1 - p.g) + x[perm[id[r.b]]] * p.g;
        aenderung = Math.max(aenderung, Math.abs(T - p.T));
        p.T = T;
      }
      if (schritte === 39 && aenderung > 1e-3) return { ok: false, fehler: ['Die Rechnung mit Strahlung findet kein Gleichgewicht. Prüfen Sie Temperaturen, Emissionsgrad und Wärmestromdichte.'] };
    }
    const t2 = jetzt();

    // Temperaturen je Knoten (NaN, wo kein Material ist); die ersten NX·NY Knoten sind das Raster
    const T = new Float64Array(X.length).fill(NaN);
    let tMin = Infinity, tMax = -Infinity;
    for (let k = 0; k < X.length; k++) if (id[k] >= 0) {
      const v = x[perm[id[k]]];
      T[k] = v;
      if (v < tMin) tMin = v;
      if (v > tMax) tMax = v;
    }

    // Je Umgebung: Wärmestrom in das Bauteil (W/m, rotationssymmetrisch W), davon Strahlung und eingetragene Wärmestromdichte,
    // Fläche, kleinste und größte Oberflächentemperatur
    const auswertung = bereiche.map(b => ({ id: b.id, name: b.name, rolle: b.rolle, T: b.T, strom: 0, strahlung: 0, eintrag: 0, laenge: 0, flaeche: 0, tMin: null, tMax: null, ortMin: null, ortMax: null, sprung: null }));
    for (const r of raender) {
      const b = bereiche[r.z], z = auswertung[r.z];
      for (const { g, w } of r.gp) {
        const Tg = T[r.a] * (1 - g) + T[r.b] * g;
        const s = strahlt(b) ? w * b.eps * SIGMA * ((tsVon(b) + K0) ** 4 - (Tg + K0) ** 4) : 0, q = b.unendlich ? 0 : w * (b.q || 0);
        z.strom += w * hVon(b) * (b.T - Tg) + q + s;
        z.strahlung += s;
        z.eintrag += q;
        z.flaeche += w;
      }
      z.laenge += r.L * 1000;
      for (const k of [r.a, r.b]) {
        if (z.tMin === null || T[k] < z.tMin) { z.tMin = T[k]; z.ortMin = [X[k], Y[k]]; }
        if (z.tMax === null || T[k] > z.tMax) { z.tMax = T[k]; z.ortMax = [X[k], Y[k]]; }
      }
    }
    // Stoßen zwei verschiedene feste Temperaturen aneinander, hat der Wärmestrom dort keinen endlichen Wert (er wächst mit jedem feineren Netz)
    const fest = new Map();
    for (const r of raender) if (bereiche[r.z].unendlich) for (const k of [r.a, r.b]) {
      const z = fest.get(k);
      if (z === undefined) fest.set(k, r.z);
      else if (bereiche[z].T !== bereiche[r.z].T) auswertung[z].sprung = auswertung[r.z].sprung = [X[k], Y[k]];
    }
    const beteiligt = auswertung.filter(z => z.laenge > 0);

    const erg = {
      ok: true, rotation, xs, ys, NX, NY, EX, EY, X, Y, art, stoffDer, bereichDer, stuecke, grenzen, stoffListe, bereiche, T, tMin, tMax,
      knoten: n, elemente: el.length, netzweite: hMax, grob, schritte, ms: { aufbau: t1 - t0, loesen: t2 - t1, gesamt: jetzt() - t0 },
      auswertung: beteiligt, quelle, bilanz: beteiligt.reduce((s, z) => s + z.strom, quelle),
    };

    // f_Rsi und ψ sind für genau zwei Temperaturen erklärt, innen und außen, ohne weitere Wärme im Spiel
    const benutzt = bereiche.filter((b, i) => auswertung[i].laenge > 0);
    const innen = benutzt.filter(b => b.rolle === 'innen'), aussen = benutzt.filter(b => b.rolle === 'aussen'), beide = innen.length > 0 && aussen.length > 0;
    const zwei = beide && innen.length + aussen.length === benutzt.length && innen.every(b => b.T === innen[0].T) && aussen.every(b => b.T === aussen[0].T) && innen[0].T !== aussen[0].T;
    const weitere = el.some(e => e.q) || benutzt.some(b => strahlt(b) || b.q);
    erg.frsi = [];
    erg.frsiFehlt = beide && (!zwei || weitere);
    if (zwei && !weitere) for (const z of beteiligt) if (z.rolle === 'innen' && !bereiche[bIndex.get(z.id)].unendlich) {
      const Te = aussen[0].T, warm = z.T > Te;             // ist es außen wärmer, liegt die ungünstigste Stelle bei der höchsten Temperatur
      erg.frsi.push({ id: z.id, name: z.name, wert: ((warm ? z.tMin : z.tMax) - Te) / (z.T - Te), tMin: z.tMin, ort: warm ? z.ortMin : z.ortMax, warm, Ti: z.T, Te });
    }
    if (rotation || stuecke.size || weitere || benutzt.some(b => b.unendlich)) erg.psi = { entfaellt: true, fehler: 'ψ gibt es nur für ebene Schnitte aus Rechtecken mit Konvektion innen und außen, ohne Wärmequellen, Strahlung und Wärmestromdichte.' };
    else if (!beide) erg.psi = { entfaellt: true, fehler: 'ψ braucht mindestens eine Umgebung innen und eine außen am Bauteil.' };
    else if (!zwei) erg.psi = { fehler: 'ψ braucht genau zwei Temperaturen: alle Umgebungen innen gleich warm, alle außen gleich warm, innen und außen verschieden und keine sonstigen am Bauteil.' };
    else erg.psi = psiWert(erg, innen[0].T, aussen[0].T);
    erg.ms.gesamt = jetzt() - t0;
    return erg;
  }

  // ψ nach DIN EN ISO 10211 für zwei Temperaturen: ψ = L2D − Σ U·l.
  // Der Rand des Materials wird rundum abgeschritten. Flankierende Bauteile sind die Schnitte: gerade adiabate Kanten, an denen die
  // Umgebung von außen nach innen wechselt. U kommt aus dem Schichtaufbau am Schnitt. Die Länge l reicht vom Schnitt bis zur
  // Außenebene (Außenmaß) oder Innenebene (Innenmaß) des Bauteils, zu dem die Oberfläche führt. Liegen zwei Schnitte einander
  // gegenüber (Wand über und unter einer Decke), teilen sie sich die Strecke dort, wo der Aufbau wechselt.
  // Beim Innenmaß zählen einbindende Decken und Innenwände nicht mit.
  function psiWert(erg, Ti, Te) {
    const { xs, ys, NX, EX, EY, art, stoffDer, bereichDer, stoffListe, bereiche, auswertung } = erg;
    const phi = auswertung.filter(z => z.rolle === 'innen').reduce((s, z) => s + z.strom, 0), L2D = phi / (Ti - Te);
    const RICHTUNG = [[1, 0], [0, 1], [-1, 0], [0, -1]], LAGE = ['unten', 'rechts', 'oben', 'links'];
    const zelle = (i, j) => (i < 0 || j < 0 || i >= EX || j >= EY ? -1 : i + j * EX);
    const stoffBei = (i, j) => { const c = zelle(i, j); return c >= 0 && art[c] === 1 ? stoffDer[c] : -1; };
    const luftBei = (i, j) => { const c = zelle(i, j); return c >= 0 && art[c] === 2 ? bereiche[bereichDer[c]] : null; };
    const rolle = b => (b ? b.rolle : '');

    // Randkanten mit dem Material links: r Richtung, (i, j) Zelle, p und q Anfang und Ende in mm
    const ab = new Map(), alle = [];
    for (let j = 0; j < EY; j++) for (let i = 0; i < EX; i++) if (stoffBei(i, j) >= 0) {
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], r) => {
        const [dx, dy] = RICHTUNG[r];
        if (stoffBei(i + dy, j - dx) >= 0) return;
        const von = i + a + (j + b) * NX, k = { r, i, j, luft: luftBei(i + dy, j - dx), nach: von + dx + dy * NX, p: [xs[i + a], ys[j + b]], q: [xs[i + a + dx], ys[j + b + dy]], frei: true };
        if (!ab.has(von)) ab.set(von, []);
        ab.get(von).push(k); alle.push(k);
      });
    }

    const ort = p => `x = ${rund(p[0])} mm, y = ${rund(p[1])} mm`.replace(/\./g, ',');
    const DAZWISCHEN = { fehler: 'Zwischen zwei Schnitten liegt ein weiteres Bauteil ohne eigenen Schnitt, dessen U·l fehlt. Teilen Sie das Modell so, dass es nur einen Anschluss enthält.' };
    const elemente = [];
    for (const erste of alle) {
      // Ein Umlauf, zerlegt in Läufe mit derselben Rolle der Umgebung ('' adiabat)
      const rand = [];
      for (let k = erste; k.frei;) {
        k.frei = false;
        rand.push(k);
        k = [1, 0, 3].map(d => ab.get(k.nach).find(q => q.r === (k.r + d) % 4)).find(q => q);      // links zuerst: an Ecken, die sich nur berühren, bei derselben Zelle bleiben
      }
      const anfang = rand.findIndex((k, i) => rolle(k.luft) !== rolle(rand[(i || rand.length) - 1].luft));
      if (anfang < 0) continue;
      const laeufe = [];
      for (const k of rand.slice(anfang).concat(rand.slice(0, anfang))) {
        const l = laeufe[laeufe.length - 1];
        if (l && rolle(l[0].luft) === rolle(k.luft)) l.push(k); else laeufe.push([k]);
      }
      // Übergänge zwischen außen und innen, dazwischen Schnitte durch einbindende Teile (Decke, Innenwand, Balkonplatte)
      const folge = [];
      for (let i = 0; i < laeufe.length; i++) {
        const lauf = laeufe[i], a = lauf[0], b = lauf[lauf.length - 1], davor = laeufe[(i || laeufe.length) - 1], vor = davor[davor.length - 1], nach = laeufe[(i + 1) % laeufe.length][0];
        if (a.luft) {
          if (nach.luft) folge.push({ wechsel: true, rolle: rolle(nach.luft), [rolle(a.luft)]: b.q, [rolle(nach.luft)]: b.q });
          continue;
        }
        const schnitt = rolle(vor.luft) !== rolle(nach.luft);
        if (nach.r !== (vor.r + 2) % 4 || (schnitt && lauf.some(k => k.r !== (vor.r + 1) % 4))) {
          return { fehler: `ψ geht nur, wenn jeder Schnitt gerade durch ein Bauteil läuft und die Umgebungen bis zum Schnitt reichen. Prüfen Sie die adiabate Kante von ${ort(a.p)} bis ${ort(b.q)}.` };
        }
        if (!schnitt) { folge.push({ p: a.p, q: b.q }); continue; }
        const vonAussen = rolle(vor.luft) === 'aussen', e = { lauf, r: a.r, zAussen: vonAussen ? vor.luft : nach.luft, zInnen: vonAussen ? nach.luft : vor.luft, l: {} };
        elemente.push(e);
        folge.push({ wechsel: true, rolle: rolle(nach.luft), [rolle(vor.luft)]: a.p, [rolle(nach.luft)]: b.q, e });
      }
      for (let i = 0; i < folge.length; i++) if (folge[i].wechsel) {
        // Strecke vom Übergang A zum nächsten Übergang B auf einer Seite (rolle), unterbrochen von einbindenden Teilen
        const A = folge[i], seite = A.rolle, strecken = [];
        let punkt = A[seite], k = (i + 1) % folge.length;
        for (; !folge[k].wechsel; k = (k + 1) % folge.length) { strecken.push([punkt, folge[k].p]); punkt = folge[k].q; }
        const B = folge[k];
        strecken.push([punkt, B[seite]]);
        for (const [C, G] of [[A, B], [B, A]]) if (C.e) {
          const n = (C.e.r + 1) % 4, achse = n % 2, tiefe = p => RICHTUNG[n][achse] * (p[achse] - C[seite][achse]);     // Abstand vom Schnitt ins Modell hinein
          let ende = tiefe(G[seite]);
          if (G.e && G.e.r === C.e.r) return DAZWISCHEN;
          if (G.e && G.e.r === (C.e.r + 2) % 4) {
            const dicke = e => e.lauf.reduce((s, q) => s + weg(q), 0), versatz = Math.abs(C.aussen[1 - achse] - G.aussen[1 - achse]);
            if (versatz > Math.max(dicke(C.e), dicke(G.e)) + 1e-6) return DAZWISCHEN;
            const c = gleich(C.e), g = gleich(G.e);
            ende = c + g > ende + 1e-6 ? ende / 2 : c + (ende - c - g) / 2;       // überall derselbe Aufbau: halbieren
          }
          C.e.l[seite] = seite === 'aussen' ? ende : strecken.reduce((s, [p, q]) => {
            const [u, o] = [tiefe(p), tiefe(q)].sort((v, w) => v - w);
            return s + Math.max(0, Math.min(ende, o) - Math.max(0, u));
          }, 0);
        }
      }
    }
    if (!elemente.length) return { fehler: 'Kein flankierendes Bauteil gefunden: Ein Schnitt am Rand des Modells muss durch Material von innen nach außen laufen.' };
    if (elemente.some(e => !(e.l.aussen > 0 && e.l.innen >= 0))) return DAZWISCHEN;

    // Länge einer Randkante, und wie weit der Schichtaufbau vom Schnitt aus gleich bleibt (mit Umgebung auf beiden Seiten), in mm
    function weg(k) { return Math.abs(k.q[0] - k.p[0]) + Math.abs(k.q[1] - k.p[1]); }
    function gleich({ lauf, r }) {
      const [ux, uy] = RICHTUNG[r], [nx, ny] = RICHTUNG[(r + 1) % 4], a = lauf[0], b = lauf[lauf.length - 1];
      const aussenDran = (k, v, s) => rolle(luftBei(k.i + v * ux + s * nx, k.j + v * uy + s * ny));
      let l = 0;
      for (let s = 0; lauf.every(k => stoffBei(k.i + s * nx, k.j + s * ny) === stoffBei(k.i, k.j)) && aussenDran(a, -1, s) === aussenDran(a, -1, 0) && aussenDran(b, 1, s) === aussenDran(b, 1, 0); s++) {
        l += nx ? xs[a.i + s * nx + 1] - xs[a.i + s * nx] : ys[a.j + s * ny + 1] - ys[a.j + s * ny];
      }
      return l;
    }
    const liste = elemente.map(({ lauf, r, zAussen, zInnen, l }) => {
      // Schichten von außen nach innen, gleiche Nachbarn zusammengefasst
      const schichten = [];
      for (const k of rolle(luftBei(lauf[0].i - RICHTUNG[r][0], lauf[0].j - RICHTUNG[r][1])) === 'aussen' ? lauf : lauf.slice().reverse()) {
        const st = stoffListe[stoffBei(k.i, k.j)], letzte = schichten[schichten.length - 1];
        if (letzte && letzte.stoff === st) letzte.d += weg(k); else schichten.push({ stoff: st, name: st.name, lambda: st.lambda, d: weg(k) });
      }
      const Rsi = 1 / zInnen.h, Rse = 1 / zAussen.h, R = schichten.reduce((s, q) => s + q.d / 1000 / q.lambda, 0);
      return { lage: LAGE[r], schichten: schichten.map(({ name, lambda, d }) => ({ name, lambda, d })), Rsi, Rse, R, U: 1 / (Rsi + R + Rse), lAussen: l.aussen, lInnen: l.innen };
    });
    const summe = key => liste.reduce((s, e) => s + e.U * e[key] / 1000, 0);
    return { L2D, phi, Ti, Te, elemente: liste, psiAussen: L2D - summe('lAussen'), psiInnen: L2D - summe('lInnen') };
  }

  // Gradient der Temperatur an einer Stelle in K/m: Ausgleichspolynom dritten Grades durch die Knoten ringsum, zwei Zellen in jede
  // Richtung, nur im zusammenhängenden Material. Der Gradient im einzelnen Element wäre an Oberflächen und Kreisen zu ungenau.
  function gradient(erg, px, py, i0, j0, nr, start) {
    const { xs, ys, NX, EX, EY, X, Y, art, stoffDer, T } = erg, hx = xs[i0 + 1] - xs[i0], hy = ys[j0 + 1] - ys[j0];
    let offen = [], vorher = -1;
    for (let j = Math.max(0, j0 - 2); j <= Math.min(EY - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(EX - 1, i0 + 2); i++) {
      const c = i + j * EX, k = i + j * NX;
      if (art[c] === 1 && stoffDer[c] === nr) offen.push([k, k + 1, k + NX + 1, k + NX]);
      if (art[c] === 3) for (const st of erg.stuecke.get(c)) if (st.art === 1 && st.nr === nr) offen.push(st.n);
    }
    const knoten = new Set(start);
    while (knoten.size !== vorher) {                       // Nachbarn über gemeinsame Kanten
      vorher = knoten.size;
      offen = offen.filter(n => { const dran = n.filter(v => knoten.has(v)).length > 1; if (dran) n.forEach(v => knoten.add(v)); return !dran; });
    }
    const N = 10, A = Array.from({ length: N }, () => new Array(N + 1).fill(0));
    for (const v of knoten) {
      const u = (X[v] - px) / hx, w = (Y[v] - py) / hy, g = 1 / (1 + u * u + w * w) ** 2;
      const p = [1, u, w, u * u, u * w, w * w, u ** 3, u * u * w, u * w * w, w ** 3, T[v]];
      for (let r = 0; r < N; r++) for (let q = 0; q <= N; q++) A[r][q] += g * p[r] * p[q];
    }
    for (let r = 3; r < N; r++) A[r][r] += (r < 6 ? 1e-9 : 1e-7) * A[0][0];      // zu wenige Knoten, z. B. in dünnen Schichten: niedrigerer Grad
    for (let r = 0; r < N; r++) {
      let m = r;
      for (let q = r + 1; q < N; q++) if (Math.abs(A[q][r]) > Math.abs(A[m][r])) m = q;
      [A[r], A[m]] = [A[m], A[r]];
      if (!(Math.abs(A[r][r]) > 1e-14)) return null;
      for (let q = 0; q < N; q++) if (q !== r) { const f = A[q][r] / A[r][r]; for (let s = r; s <= N; s++) A[q][s] -= f * A[r][s]; }
    }
    return [A[1][N] / A[1][1] / hx * 1000, A[2][N] / A[2][2] / hy * 1000];
  }

  // Temperatur und Wärmestromdichte q = −λ grad T an einer Stelle (mm); null außerhalb des Materials
  function sonde(erg, px, py) {
    const { xs, ys, NX, EX, X, Y, art, T, stoffListe } = erg;
    const i0 = zelleBei(xs, px), j0 = zelleBei(ys, py);
    if (i0 < 0 || j0 < 0) return null;
    const wert = (t, i, j, nr, n, [gx, gy]) => {
      const stoff = stoffListe[nr];
      [gx, gy] = gradient(erg, px, py, i, j, nr, n) || [gx, gy];
      return { T: t, qx: -stoff.lambda * gx, qy: -stoff.lambda * gy, q: stoff.lambda * Math.hypot(gx, gy), stoff };
    };
    // Liegt die Stelle auf einer Rasterlinie (z. B. eine Ecke an der Oberfläche), zählt auch die Nachbarzelle
    const is = Math.abs(px - xs[i0]) < 1e-6 && i0 > 0 ? [i0, i0 - 1] : [i0];
    const js = Math.abs(py - ys[j0]) < 1e-6 && j0 > 0 ? [j0, j0 - 1] : [j0];
    for (const i of is) for (const j of js) {
      const c = i + j * EX;
      if (art[c] === 1) {
        const k = i + j * NX, a = xs[i + 1] - xs[i], b = ys[j + 1] - ys[j], fx = (px - xs[i]) / a, fy = (py - ys[j]) / b;
        const t00 = T[k], t10 = T[k + 1], t01 = T[k + NX], t11 = T[k + NX + 1];
        return wert((1 - fy) * ((1 - fx) * t00 + fx * t10) + fy * ((1 - fx) * t01 + fx * t11), i, j, erg.stoffDer[c], [k, k + 1, k + NX + 1, k + NX],
          [((1 - fy) * (t10 - t00) + fy * (t11 - t01)) / (a / 1000), ((1 - fx) * (t01 - t00) + fx * (t11 - t10)) / (b / 1000)]);
      }
      if (art[c] !== 3) continue;
      for (const st of erg.stuecke.get(c)) if (st.art === 1) for (const [a, b, d] of st.dreiecke) {
        const D = (X[b] - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (Y[b] - Y[a]);
        if (!(D > 0)) continue;
        const u = ((px - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (py - Y[a])) / D, v = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / D;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const tb = T[b] - T[a], td = T[d] - T[a];
        return wert(T[a] + u * tb + v * td, i, j, st.nr, st.n, [(tb * (Y[d] - Y[a]) - td * (Y[b] - Y[a])) / D * 1000, (td * (X[b] - X[a]) - tb * (X[d] - X[a])) / D * 1000]);
      }
    }
    return null;
  }

  // Isotherme zum Wert w als Liste von Strecken [x1, y1, x2, y2] in mm (Marching Squares je Zelle, in geschnittenen Zellen je Dreieck)
  function isolinie(erg, w) {
    const { xs, ys, NX, EX, EY, X: PX, Y: PY, art, T } = erg, seg = [];
    for (let j = 0; j < EY; j++) for (let i = 0; i < EX; i++) {
      if (art[i + j * EX] !== 1) continue;
      const k = i + j * NX, v = [T[k], T[k + 1], T[k + NX + 1], T[k + NX]];
      const code = (v[0] > w) | ((v[1] > w) << 1) | ((v[2] > w) << 2) | ((v[3] > w) << 3);
      if (code === 0 || code === 15) continue;
      const X = [xs[i], xs[i + 1], xs[i + 1], xs[i]], Y = [ys[j], ys[j], ys[j + 1], ys[j + 1]];
      const p = (a, b) => { const f = (w - v[a]) / (v[b] - v[a]); return [X[a] + f * (X[b] - X[a]), Y[a] + f * (Y[b] - Y[a])]; };
      const kante = [[0, 1], [1, 2], [3, 2], [0, 3]].map(([a, b]) => ((v[a] > w) !== (v[b] > w) ? p(a, b) : null));
      let paare;
      if (code === 5 || code === 10) {
        const mitteHoch = (v[0] + v[1] + v[2] + v[3]) / 4 > w;
        paare = (code === 5) === mitteHoch ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
      } else {
        const k2 = [0, 1, 2, 3].filter(e => kante[e]);
        paare = [k2];
      }
      for (const [e1, e2] of paare) seg.push([kante[e1][0], kante[e1][1], kante[e2][0], kante[e2][1]]);
    }
    for (const teile of erg.stuecke.values()) for (const st of teile) if (st.art === 1) for (const n of st.dreiecke) {
      const p = [];
      for (let k = 0; k < 3; k++) {
        const a = n[k], b = n[(k + 1) % 3];
        if ((T[a] > w) === (T[b] > w)) continue;
        const f = (w - T[a]) / (T[b] - T[a]);
        p.push(PX[a] + f * (PX[b] - PX[a]), PY[a] + f * (PY[b] - PY[a]));
      }
      if (p.length === 4) seg.push(p);
    }
    return seg;
  }

  // Werte längs der Strecke A (x0, y0) bis B (x1, y1) an n + 1 gleich verteilten Stellen; s ist der Abstand von A in mm.
  // Wo kein Material liegt (Umgebung oder leer), sind T und q null: Das Diagramm hat dort eine Lücke.
  function pfad(erg, x0, y0, x1, y1, n) {
    const laenge = Math.hypot(x1 - x0, y1 - y0), punkte = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = x0 + t * (x1 - x0), y = y0 + t * (y1 - y0), w = sonde(erg, x, y);
      punkte.push({ s: t * laenge, x, y, T: w ? w.T : null, q: w ? w.q : null });
    }
    return punkte;
  }

  const api = { rechnen, sonde, pfad, isolinie, zelleBei, H_UNENDLICH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WandschnittLoeser = api;
})(typeof window !== 'undefined' ? window : this);
