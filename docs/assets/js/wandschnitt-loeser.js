// Wandschnitt 2D, Rechenkern: stationäre Wärmeleitung in 2D, ohne DOM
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
  const JE_RADIUS = 10;      // Zellen je Kreisradius
  const KNOTEN_MAX = 25000;  // darüber wird die Netzweite vergröbert, damit der Browser nicht stehen bleibt
  const GAUSS = 1 / Math.sqrt(3);
  const jetzt = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const rund = v => Math.round(v * 1000) / 1000;
  const istKreis = r => r.form === 'kreis';

  // Gewünschte Zellweite an der Stelle v einer Achse: fein an Rechteckkanten und in Kreisen, dazwischen gröber
  function weite(v, kanten, kreise, hMax) {
    let h = hMax;
    const hMin = Math.max(0.5, hMax / 4);
    for (const k of kanten) h = Math.min(h, hMin + WACHSTUM * Math.abs(v - k));
    for (const [m, r] of kreise) h = Math.min(h, r / JE_RADIUS + WACHSTUM * Math.max(0, Math.abs(v - m) - r));
    return h;
  }

  // Rasterlinien einer Achse: Rechteckkanten, Kreismitten und Kreisränder liegen auf Linien.
  // Dazwischen so viele Zellen, wie das Integral von 1/Zellweite verlangt, von beiden Enden aus summiert (symmetrisch).
  function linien(kanten, kreise, hMax) {
    const lo = Math.min(...kanten), hi = Math.max(...kanten);
    const knicke = Array.from(new Set(kanten.concat(kreise.flatMap(([m, r]) => [m - r, m, m + r])).filter(v => v >= lo && v <= hi).map(rund))).sort((a, b) => a - b);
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
        let k = 1;
        while (k < H.summe.length - 1 && H.summe[k] < n) k++;
        return H.weg[k - 1] + (H.weg[k] - H.weg[k - 1]) * (n - H.summe[k - 1]) / (H.summe[k] - H.summe[k - 1]);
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
    if (modell.form === 'rotation' && ecken.some(r => r.x0 < -1e-6)) fehler.push('Rotationssymmetrisch: Die Drehachse liegt bei x = 0, alle Rechtecke müssen rechts davon liegen (x ≥ 0).');
    return fehler;
  }

  // Raster und Flächenstücke: jede Zelle gehört zu höchstens einer Fläche (form), Zellen auf einem Kreis sind in Stücke geteilt
  function vernetzen(formen, netzweite) {
    const ecken = formen.filter(r => !istKreis(r)), kreise = formen.filter(istKreis);
    let hMax = Math.min(200, Math.max(2, netzweite || 20)), xs, ys;
    for (;;) {
      xs = linien(ecken.flatMap(r => [r.x0, r.x1]), kreise.map(k => [k.x, k.d / 2]), hMax);
      ys = linien(ecken.flatMap(r => [r.y0, r.y1]), kreise.map(k => [k.y, k.d / 2]), hMax);
      if (xs.length * ys.length <= KNOTEN_MAX || hMax > 5000) break;
      hMax *= 1.25;
    }
    const NX = xs.length, NY = ys.length, EX = NX - 1, EY = NY - 1;
    const X = new Array(NX * NY), Y = new Array(NX * NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { X[i + j * NX] = xs[i]; Y[i + j * NX] = ys[j]; }
    const eckenVon = (i, j) => [i + j * NX, i + 1 + j * NX, i + 1 + (j + 1) * NX, i + (j + 1) * NX];

    // Lage eines Knotens zum Kreis k: −1 innen, 0 darauf, 1 außen
    const lage = (k, v) => {
      const r = kreise[k].d / 2, d = Math.hypot(X[v] - kreise[k].x, Y[v] - kreise[k].y) - r;
      return Math.abs(d) < 0.02 * Math.min(hMax, r / JE_RADIUS) ? 0 : Math.sign(d);
    };
    const istDrin = (k, n) => n.map(v => lage(k, v)).find(v => v) < 0;      // für ein vom Kreis k nicht geschnittenes Stück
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
      const s = st.n.map(v => lage(k, v)), ohneNull = s.filter(v => v);
      const wechsel = ohneNull.filter((v, i) => v !== ohneNull[(i + 1) % ohneNull.length]).length;
      if (!wechsel) return [{ n: st.n, drin: ohneNull[0] < 0 ? st.drin.concat(k) : st.drin }];
      if (wechsel > 2) return st.n.slice(2).flatMap((_, i) => schneiden({ n: [st.n[0], st.n[i + 1], st.n[i + 2]], drin: st.drin }, k));
      const innen = [], aussen = [];
      st.n.forEach((v, i) => {
        const w = st.n[(i + 1) % st.n.length], t = s[(i + 1) % s.length];
        if (s[i] <= 0) innen.push(v);
        if (s[i] >= 0) aussen.push(v);
        if (s[i] * t < 0) { const p = schnitt(v, w, k); innen.push(p); aussen.push(p); }
      });
      return [{ n: innen, drin: st.drin.concat(k) }, { n: aussen, drin: st.drin }].filter(q => q.n.length > 2);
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
    return { xs, ys, NX, NY, EX, EY, X, Y, eckenVon, stuecke, formDer, hMax };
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

  function rechnen(modell, bibliothek) {
    const t0 = jetzt();
    const stoffe = stoffTabelle(modell, bibliothek), rotation = modell.form === 'rotation';
    const bereiche = (modell.bereiche || []).map(b => Object.assign({}, b));
    const formen = (modell.rechtecke || []).filter(r => (istKreis(r) ? r.d > 1e-6 : r.x1 - r.x0 > 1e-6 && r.y1 - r.y0 > 1e-6));
    const fehler = eingabeFehler(modell, formen, bereiche, stoffe);
    if (fehler.length) return { ok: false, fehler };

    const { xs, ys, NX, NY, EX, EY, X, Y, eckenVon, stuecke, formDer, hMax } = vernetzen(formen, modell.netz);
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

    // Je Umgebung: Wärmestrom in das Bauteil (W/m, rotationssymmetrisch W), Fläche, kleinste und größte Oberflächentemperatur
    const auswertung = bereiche.map(b => ({ id: b.id, name: b.name, rolle: b.rolle, T: b.T, strom: 0, strahlung: 0, laenge: 0, flaeche: 0, tMin: null, tMax: null, ortMin: null, ortMax: null }));
    for (const r of raender) {
      const b = bereiche[r.z], z = auswertung[r.z];
      for (const { g, w } of r.gp) {
        const Tg = T[r.a] * (1 - g) + T[r.b] * g;
        const s = strahlt(b) ? w * b.eps * SIGMA * ((tsVon(b) + K0) ** 4 - (Tg + K0) ** 4) : 0;
        z.strom += w * (hVon(b) * (b.T - Tg) + (b.unendlich ? 0 : b.q || 0)) + s;
        z.strahlung += s;
        z.flaeche += w;
      }
      z.laenge += r.L * 1000;
      for (const k of [r.a, r.b]) {
        if (z.tMin === null || T[k] < z.tMin) { z.tMin = T[k]; z.ortMin = [X[k], Y[k]]; }
        if (z.tMax === null || T[k] > z.tMax) { z.tMax = T[k]; z.ortMax = [X[k], Y[k]]; }
      }
    }
    const beteiligt = auswertung.filter(z => z.laenge > 0);

    const erg = {
      ok: true, rotation, xs, ys, NX, NY, EX, EY, X, Y, art, stoffDer, bereichDer, stuecke, grenzen, stoffListe, bereiche, T, tMin, tMax,
      knoten: n, elemente: el.length, netzweite: hMax, schritte, ms: { aufbau: t1 - t0, loesen: t2 - t1, gesamt: jetzt() - t0 },
      auswertung: beteiligt, quelle, bilanz: beteiligt.reduce((s, z) => s + z.strom, quelle),
    };

    // f_Rsi je Innenbereich, wenn alle Außenbereiche dieselbe Temperatur haben
    const aussenT = Array.from(new Set(beteiligt.filter(z => z.rolle === 'aussen').map(z => z.T)));
    erg.frsi = [];
    if (aussenT.length === 1) {
      for (const z of beteiligt) if (z.rolle === 'innen' && z.T !== aussenT[0] && !bereiche[bIndex.get(z.id)].unendlich) {
        erg.frsi.push({ id: z.id, name: z.name, wert: (z.tMin - aussenT[0]) / (z.T - aussenT[0]), tMin: z.tMin, ort: z.ortMin, Ti: z.T, Te: aussenT[0] });
      }
    }
    const benutzt = bereiche.filter((b, i) => auswertung[i].laenge > 0);
    const ohnePsi = rotation || stuecke.size || quelle || benutzt.some(b => b.unendlich || strahlt(b) || b.q);
    erg.psi = ohnePsi ? { entfaellt: true, fehler: 'ψ gibt es nur für ebene Schnitte aus Rechtecken mit Konvektion innen und außen, ohne Wärmequellen, Strahlung und Wärmestromdichte.' } : psiWert(erg);
    erg.ms.gesamt = jetzt() - t0;
    return erg;
  }

  // ψ nach DIN EN ISO 10211 für zwei Umgebungen: ψ = L2D − Σ U·l.
  // Flankierende Bauteile sind Schnittränder am Rand des Rechenbereichs, die durch Material von einem Innen- zu einem
  // Außenbereich laufen. U aus dem Schichtaufbau am Schnitt, l durch Abschreiten der Oberfläche vom Schnitt aus.
  function psiWert(erg) {
    const { xs, ys, EX, EY, art, stoffDer, bereichDer, stoffListe, bereiche, auswertung } = erg;
    const rollen = r => auswertung.filter(z => z.rolle === r);
    const innen = rollen('innen'), aussen = rollen('aussen'), sonst = rollen('sonstige');
    const Ti = Array.from(new Set(innen.map(z => z.T))), Te = Array.from(new Set(aussen.map(z => z.T)));
    if (!innen.length || !aussen.length) return { entfaellt: true, fehler: 'ψ braucht mindestens eine Umgebung innen und eine außen am Bauteil.' };
    if (Ti.length > 1 || Te.length > 1 || sonst.length) {
      return { fehler: 'ψ braucht genau zwei Temperaturen: alle Umgebungen innen gleich warm, alle außen gleich warm und keine sonstigen am Bauteil.' };
    }
    if (Ti[0] === Te[0]) return { fehler: 'Innen- und Außentemperatur sind gleich, ψ ist dann nicht bestimmt.' };
    const phi = innen.reduce((s, z) => s + z.strom, 0), L2D = phi / (Ti[0] - Te[0]);

    // Zugriff je Rand: t läuft entlang des Rands (Schichten), s vom Rand ins Innere (Bauteilachse)
    const raender = [
      { lage: 'rechts', nT: EY, nS: EX, zelle: (t, s) => [EX - 1 - s, t], dS: s => xs[EX - s] - xs[EX - 1 - s], dT: t => ys[t + 1] - ys[t], linie: t => ys[t], quer: 'x' },
      { lage: 'links', nT: EY, nS: EX, zelle: (t, s) => [s, t], dS: s => xs[s + 1] - xs[s], dT: t => ys[t + 1] - ys[t], linie: t => ys[t], quer: 'x' },
      { lage: 'oben', nT: EX, nS: EY, zelle: (t, s) => [t, EY - 1 - s], dS: s => ys[EY - s] - ys[EY - 1 - s], dT: t => xs[t + 1] - xs[t], linie: t => xs[t], quer: 'y' },
      { lage: 'unten', nT: EX, nS: EY, zelle: (t, s) => [t, s], dS: s => ys[s + 1] - ys[s], dT: t => xs[t + 1] - xs[t], linie: t => xs[t], quer: 'y' },
    ];
    const zelle = (R, t, s) => { const [i, j] = R.zelle(t, s); return i + j * EX; };
    const rolleDer = c => (art[c] === 2 ? bereiche[bereichDer[c]].rolle : null);
    // Länge der Oberfläche zwischen Materialzeile tm und Luftzeile tl mit der Rolle rolle, vom Rand aus abgeschritten (mm)
    const abschreiten = (R, tm, tl, rolle) => {
      let l = 0;
      for (let s = 0; s < R.nS; s++) {
        if (art[zelle(R, tm, s)] !== 1 || rolleDer(zelle(R, tl, s)) !== rolle) break;
        l += R.dS(s);
      }
      return l;
    };

    const elemente = [];
    for (const R of raender) {
      for (let t = 0; t < R.nT; t++) {
        if (art[zelle(R, t, 0)] !== 1) continue;
        let tb = t;
        while (tb + 1 < R.nT && art[zelle(R, tb + 1, 0)] === 1) tb++;
        const ta = t;
        t = tb;
        if (ta === 0 || tb === R.nT - 1) continue;
        const rA = rolleDer(zelle(R, ta - 1, 0)), rB = rolleDer(zelle(R, tb + 1, 0));
        if (!((rA === 'aussen' && rB === 'innen') || (rA === 'innen' && rB === 'aussen'))) continue;
        const aussenUnten = rA === 'aussen';
        const zA = bereiche[bereichDer[zelle(R, ta - 1, 0)]], zB = bereiche[bereichDer[zelle(R, tb + 1, 0)]];
        const zAussen = aussenUnten ? zA : zB, zInnen = aussenUnten ? zB : zA;
        // Schichten von außen nach innen, gleiche Nachbarn zusammengefasst
        const folge = [];
        for (let k = ta; k <= tb; k++) folge.push(k);
        if (!aussenUnten) folge.reverse();
        const schichten = [];
        let Rw = 0;
        for (const k of folge) {
          const st = stoffListe[stoffDer[zelle(R, k, 0)]], d = R.dT(k);
          Rw += d / 1000 / st.lambda;
          const letzte = schichten[schichten.length - 1];
          if (letzte && letzte.stoff === st) letzte.d += d;
          else schichten.push({ stoff: st, name: st.name, lambda: st.lambda, d });
        }
        const Rsi = zInnen.unendlich ? 0 : 1 / zInnen.h, Rse = zAussen.unendlich ? 0 : 1 / zAussen.h;
        const U = 1 / (Rsi + Rw + Rse);
        const tInnen = aussenUnten ? tb : ta, tAussen = aussenUnten ? ta : tb;
        const lAussen = abschreiten(R, tAussen, aussenUnten ? ta - 1 : tb + 1, 'aussen');
        const lInnen = abschreiten(R, tInnen, aussenUnten ? tb + 1 : ta - 1, 'innen');
        elemente.push({
          lage: R.lage, quer: R.quer, schichten: schichten.map(({ name, lambda, d }) => ({ name, lambda, d })),
          Rsi, Rse, R: Rw, U, lAussen, lInnen, wegAussen: lAussen, wegInnen: lInnen,
          linieAussen: aussenUnten ? R.linie(ta) : R.linie(tb + 1), linieInnen: aussenUnten ? R.linie(tb + 1) : R.linie(ta),
          aussenSeite: aussenUnten ? -1 : 1, gesamt: R.quer === 'x' ? xs[xs.length - 1] - xs[0] : ys[ys.length - 1] - ys[0],
        });
      }
    }
    // Zwei flankierende Bauteile auf derselben Linie von gegenüberliegenden Rändern:
    // - Lücke dazwischen (z. B. Wand über und unter einer Balkonplatte): beim Außenmaß läuft die Außenfläche
    //   über den Anschluss durch, die Lücke wird hälftig aufgeteilt; das Innenmaß endet am Anschluss
    // - Überlappung (gerade Wand ohne Anschluss, oben und unten geschnitten): dieselbe Wand, die Länge wird geteilt
    for (let a = 0; a < elemente.length; a++) for (let b = a + 1; b < elemente.length; b++) {
      const A = elemente[a], B = elemente[b];
      if (A.quer !== B.quer || A.lage === B.lage || A.aussenSeite !== B.aussenSeite) continue;
      if (Math.abs(A.linieAussen - B.linieAussen) < 1e-6) {
        const luecke = A.gesamt - A.wegAussen - B.wegAussen;
        if (luecke > 0) { A.lAussen = A.wegAussen + luecke / 2; B.lAussen = B.wegAussen + luecke / 2; }
        else if (luecke < 0) { const f = A.gesamt / (A.wegAussen + B.wegAussen); A.lAussen = A.wegAussen * f; B.lAussen = B.wegAussen * f; }
      }
      if (Math.abs(A.linieInnen - B.linieInnen) < 1e-6 && A.wegInnen + B.wegInnen > A.gesamt) {
        const f = A.gesamt / (A.wegInnen + B.wegInnen);
        A.lInnen = A.wegInnen * f; B.lInnen = B.wegInnen * f;
      }
    }
    if (!elemente.length) return { fehler: 'Kein flankierendes Bauteil gefunden: Ein Schnittrand am Rand des Modells muss durch Material von innen nach außen laufen.' };
    const summe = key => elemente.reduce((s, e) => s + e.U * e[key] / 1000, 0);
    return {
      L2D, phi, Ti: Ti[0], Te: Te[0],
      elemente: elemente.map(({ lage, schichten, Rsi, Rse, R, U, lAussen, lInnen }) => ({ lage, schichten, Rsi, Rse, R, U, lAussen, lInnen })),
      psiAussen: L2D - summe('lAussen'), psiInnen: L2D - summe('lInnen'),
    };
  }

  // Temperatur und Wärmestromdichte q = −λ grad T an einer Stelle (mm); null außerhalb des Materials
  function sonde(erg, px, py) {
    const { xs, ys, NX, EX, X, Y, art, T, stoffListe } = erg;
    const i0 = zelleBei(xs, px), j0 = zelleBei(ys, py);
    if (i0 < 0 || j0 < 0) return null;
    const wert = (t, gx, gy, stoff) => ({ T: t, qx: -stoff.lambda * gx, qy: -stoff.lambda * gy, q: stoff.lambda * Math.hypot(gx, gy), stoff });
    // Liegt die Stelle auf einer Rasterlinie (z. B. eine Ecke an der Oberfläche), zählt auch die Nachbarzelle
    const is = Math.abs(px - xs[i0]) < 1e-6 && i0 > 0 ? [i0, i0 - 1] : [i0];
    const js = Math.abs(py - ys[j0]) < 1e-6 && j0 > 0 ? [j0, j0 - 1] : [j0];
    for (const i of is) for (const j of js) {
      const c = i + j * EX;
      if (art[c] === 1) {
        const k = i + j * NX, a = xs[i + 1] - xs[i], b = ys[j + 1] - ys[j], fx = (px - xs[i]) / a, fy = (py - ys[j]) / b;
        const t00 = T[k], t10 = T[k + 1], t01 = T[k + NX], t11 = T[k + NX + 1];
        return wert((1 - fy) * ((1 - fx) * t00 + fx * t10) + fy * ((1 - fx) * t01 + fx * t11),
          ((1 - fy) * (t10 - t00) + fy * (t11 - t01)) / (a / 1000), ((1 - fx) * (t01 - t00) + fx * (t11 - t10)) / (b / 1000), stoffListe[erg.stoffDer[c]]);
      }
      if (art[c] !== 3) continue;
      for (const st of erg.stuecke.get(c)) if (st.art === 1) for (const [a, b, d] of st.dreiecke) {
        const D = (X[b] - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (Y[b] - Y[a]);
        const u = ((px - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (py - Y[a])) / D, v = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / D;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const tb = T[b] - T[a], td = T[d] - T[a];
        return wert(T[a] + u * tb + v * td, (tb * (Y[d] - Y[a]) - td * (Y[b] - Y[a])) / D * 1000, (td * (X[b] - X[a]) - tb * (X[d] - X[a])) / D * 1000, stoffListe[st.nr]);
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

  const api = { rechnen, sonde, isolinie, zelleBei, H_UNENDLICH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WandschnittLoeser = api;
})(typeof window !== 'undefined' ? window : this);
