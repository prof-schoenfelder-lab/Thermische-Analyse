// Browser-FEM (früher Wandschnitt 2D), Daten: Materialauswahl mit Fundstelle, Normwerte der Wärmeübergänge, Vorlagen und
// Modell im Link (komprimiertes JSON). Ohne DOM, läuft im Browser und in Node.
(function (root) {
  'use strict';

  // Startauswahl (Stufe 1). Alle Werte sind von Felix gegen die Normen zu prüfen (Aufgabe TD-22).
  // Keine vollständigen Normtabellen: die Seite ist öffentlich, daher nur einzelne Werte mit Fundstelle.
  const BIBLIOTHEK = [
    { id: 'ks1800', name: 'Kalksandstein 1800 kg/m³', gruppe: 'Mauerwerk', lambda: 0.99, quelle: 'DIN 4108-4, Tab. 1', farbe: '#d9dcde' },
    { id: 'vz1600', name: 'Vollziegel 1600 kg/m³', gruppe: 'Mauerwerk', lambda: 0.68, quelle: 'DIN 4108-4, Tab. 1', farbe: '#e8c9b8' },
    { id: 'stb1', name: 'Stahlbeton, 1 % Bewehrung', gruppe: 'Beton', lambda: 2.3, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#c4c9ce' },
    { id: 'stb2', name: 'Stahlbeton, 2 % Bewehrung', gruppe: 'Beton', lambda: 2.5, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#b9bfc5' },
    { id: 'zementestrich', name: 'Zementestrich 2000 kg/m³', gruppe: 'Estrich und Putz', lambda: 1.4, quelle: 'DIN 4108-4, Tab. 1', farbe: '#e4e0d8' },
    { id: 'kalkzementputz', name: 'Kalkzementputz 1800 kg/m³', gruppe: 'Estrich und Putz', lambda: 1.0, quelle: 'DIN 4108-4, Tab. 1', farbe: '#ece8e1' },
    { id: 'gipsplatte', name: 'Gipsplatte 900 kg/m³', gruppe: 'Estrich und Putz', lambda: 0.25, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#f1efea' },
    { id: 'eps035', name: 'EPS, WLS 035', gruppe: 'Dämmstoffe', lambda: 0.035, quelle: 'Produktwert (Wärmeleitfähigkeitsstufe 035)', farbe: '#e6f5fc' },
    { id: 'mw035', name: 'Mineralwolle, WLS 035', gruppe: 'Dämmstoffe', lambda: 0.035, quelle: 'Produktwert (Wärmeleitfähigkeitsstufe 035)', farbe: '#eef6e4' },
    { id: 'xps035', name: 'XPS, WLS 035', gruppe: 'Dämmstoffe', lambda: 0.035, quelle: 'Produktwert (Wärmeleitfähigkeitsstufe 035)', farbe: '#e3eefb' },
    { id: 'pur025', name: 'PUR/PIR, WLS 025', gruppe: 'Dämmstoffe', lambda: 0.025, quelle: 'Produktwert (Wärmeleitfähigkeitsstufe 025)', farbe: '#f3ecf8' },
    { id: 'holzfaser040', name: 'Holzfaserdämmplatte, WLS 040', gruppe: 'Dämmstoffe', lambda: 0.04, quelle: 'Produktwert (Wärmeleitfähigkeitsstufe 040)', farbe: '#efe6d6' },
    { id: 'kragplatte80', name: 'Kragplattenanschluss, Dämmkörper 80 mm (λ_eq)', gruppe: 'Dämmstoffe', lambda: 0.15, quelle: 'Schöck Isokorb T Typ KL, H 200 mm (Kennwerte Juli 2024): 0,077 bis 0,261 je nach Tragstufe', farbe: '#d8eedf' },
    { id: 'nadelholz', name: 'Nadelholz 500 kg/m³', gruppe: 'Holz', lambda: 0.13, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#ead9b5' },
    { id: 'osb', name: 'OSB-Platte 650 kg/m³', gruppe: 'Holz', lambda: 0.13, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#e3cfa3' },
    { id: 'stahl', name: 'Baustahl', gruppe: 'Metalle', lambda: 50, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#a9b4bd' },
    { id: 'edelstahl', name: 'Nichtrostender Stahl', gruppe: 'Metalle', lambda: 17, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#bcc5cc' },
    { id: 'aluminium', name: 'Aluminiumlegierung', gruppe: 'Metalle', lambda: 160, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#c9d0d6' },
    { id: 'glas', name: 'Natronkalkglas', gruppe: 'Glas und Kunststoffe', lambda: 1.0, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#d4ecf4' },
    { id: 'pehd', name: 'Polyethylen, hohe Dichte', gruppe: 'Glas und Kunststoffe', lambda: 0.5, quelle: 'DIN EN ISO 10456, Tab. 3', farbe: '#e0e4ea' },
    { id: 'ton', name: 'Erdreich: Ton oder Schluff', gruppe: 'Erdreich', lambda: 1.5, quelle: 'DIN EN ISO 13370', farbe: '#d8cdb8' },
    { id: 'sand', name: 'Erdreich: Sand oder Kies', gruppe: 'Erdreich', lambda: 2.0, quelle: 'DIN EN ISO 13370', farbe: '#e2d6bd' },
  ].map(s => Object.assign({ pruefen: true }, s));

  // Wärmeübergangswiderstände als Vorlagen für Umgebungen (α = 1/R); sie enthalten Konvektion und Strahlung
  const NORMWERTE = [
    { id: 'rsi013', name: 'innen, R_si 0,13 (U-Wert, ψ)', R: 0.13, quelle: 'DIN EN ISO 6946, Wärmestrom horizontal' },
    { id: 'rsi025', name: 'innen, R_si 0,25 (Schimmel, f_Rsi)', R: 0.25, quelle: 'DIN 4108-2, Mindestwärmeschutz an Wärmebrücken' },
    { id: 'rse004', name: 'außen, R_se 0,04', R: 0.04, quelle: 'DIN EN ISO 6946' },
  ];

  // Bausteine der Vorlagen. umg ohne α (h = 0): feste Temperatur; Kreise wirken nur, wo schon ein Rechteck liegt
  const luft = (bereich, x0, x1, y0, y1) => ({ art: 'luft', bereich, x0, x1, y0, y1 });
  const mat = (stoff, x0, x1, y0, y1) => ({ art: 'material', stoff, x0, x1, y0, y1 });
  const luftKreis = (bereich, x, y, d) => ({ form: 'kreis', art: 'luft', bereich, x, y, d });
  const matKreis = (stoff, x, y, d, quelle) => Object.assign({ form: 'kreis', art: 'material', stoff, x, y, d }, quelle ? { quelle } : {});
  const umg = (id, name, rolle, T, h, mehr) => Object.assign({ id, name, rolle, T, h: h || 10, vorlage: 'frei', unendlich: !h }, mehr);
  const eigen = (id, name, lambda) => ({ id, name, lambda });
  const sonde = (name, x, y) => ({ name, x, y });
  const aussenLuft = () => umg('aussen', 'Außenluft', 'aussen', -5, 25, { vorlage: 'rse004' });

  const balkon = trennung => ({
    netz: 25, grenze: 12.6,
    bereiche: [
      aussenLuft(),
      umg('oben', 'Raum oben', 'innen', 20, 1 / 0.13, { vorlage: 'rsi013' }),
      umg('unten', 'Raum unten', 'innen', 20, 1 / 0.13, { vorlage: 'rsi013' }),
    ],
    rechtecke: [
      luft('aussen', -1700, 0, 0, 2200), luft('unten', 315, 1315, 0, 1000), luft('oben', 315, 1315, 1200, 2200),
      mat('eps035', 0, 140, 0, 2200), mat('ks1800', 140, 315, 0, 2200), mat('stb1', -1500, 1315, 1000, 1200),
    ].concat(trennung ? [mat('kragplatte80', 60, 140, 1000, 1200)] : []),
    sonden: [sonde('Ecke Decke oben', 315, 1200), sonde('Ecke Decke unten', 315, 1000)],
  });

  // Wand aus Schichten [Stoff, Dicke] von innen (x = 0) nach außen wie in den Skizzen der Kursseite, Streifen 1 m hoch, oben und unten adiabat
  const wand = (schichten, bereiche, sonden) => {
    let x = 0;
    const teile = schichten.map(([stoff, d]) => mat(stoff, x, (x += d), 0, 1000));
    return { netz: 20, grenze: null, bereiche, rechtecke: [luft(bereiche[0].id, -200, 0, 0, 1000), luft(bereiche[1].id, x, x + 200, 0, 1000)].concat(teile), sonden: sonden.map(([n, px]) => sonde(n, px, 500)) };
  };

  const betonwand = aussen => ({
    netz: 20, grenze: null, eigeneStoffe: [eigen('beton', 'Beton (P4)', 0.72)],
    bereiche: [umg('raum', 'Raum', 'innen', 20, 8), aussen],
    rechtecke: [luft('raum', -150, 0, 0, 600), luft('aussen', 300, 450, 0, 600), mat('beton', 0, 300, 0, 600)],
    sonden: [sonde('innen', 0, 300), sonde('außen', 300, 300)],
  });

  const heizungsrohr = daemmung => ({
    netz: 5, grenze: null, eigeneStoffe: daemmung ? [eigen('daemmung', 'Dämmung', 0.035)] : [],
    bereiche: [umg('keller', 'Keller', 'sonstige', 15, 7, { eps: 0.9 }), umg('wasser', 'Wasser', 'sonstige', 60, 1000)],
    rechtecke: [luft('keller', -50, 50, -50, 50)].concat(daemmung ? [matKreis('daemmung', 0, 0, 66.9)] : [], [matKreis('stahl', 0, 0, 26.9), luftKreis('wasser', 0, 0, 21.7)]),
    sonden: [sonde('Oberfläche', 0, daemmung ? 33.45 : 13.45)],
  });

  const erdkabel = (name, lambda) => ({
    netz: 100, grenze: 90, eigeneStoffe: [eigen('boden', name, lambda), eigen('vpe', 'VPE (Isolierung)', 0.3), eigen('leiter', 'Aluminium (Leiter)', 230)],
    bereiche: [umg('luft', 'Luft', 'sonstige', 20, 10), umg('tief', 'Boden in 3 m Tiefe', 'sonstige', 10, 0)],
    rechtecke: [luft('luft', -2000, 2000, 0, 300), luft('tief', -2000, 2000, -3200, -3000), mat('boden', -2000, 2000, -3000, 0), matKreis('vpe', 0, -1000, 40), matKreis('leiter', 0, -1000, 17.5, 148100)],
    sonden: [sonde('Leiter', 0, -1000), sonde('Boden am Kabel', 0, -980)],
  });

  // KMR DN 100: nur die Dämmung (Ø 114,3 bis 193,6 mm), Achse 900 mm tief; rohre = [[Umgebung, Name, x, T]]
  const fernwaerme = (x0, rohre) => ({
    netz: 100, grenze: null, eigeneStoffe: [eigen('erdreich', 'Erdreich', 1), eigen('pur', 'PUR-Dämmung', 0.027)],
    bereiche: [umg('oben', 'Erdoberfläche', 'sonstige', 10, 0)].concat(rohre.map(([id, name, , T]) => umg(id, name, 'sonstige', T, 0))),
    rechtecke: [luft('oben', x0, 3000, 0, 250), mat('erdreich', x0, 3000, -3000, 0)].concat(rohre.flatMap(([id, , x]) => [matKreis('pur', x, -900, 193.6), luftKreis(id, x, -900, 114.3)])),
    sonden: [],
  });

  // Flansch DN 50 am gedämmten Heizungsrohr: x = Radius, y = 0 ist die Symmetrieebene zwischen den beiden Flanschen
  const flansch = kappe => ({
    form: 'rotation', netz: 10, grenze: null,
    bereiche: [umg('raum', 'Raumluft', 'sonstige', 20, 10), umg('wasser', 'Wasser', 'sonstige', 80, 0)],
    rechtecke: [
      luft('raum', 0, 200, 0, 1000), mat('mw035', 30.15, 80.15, 70, 1000),
    ].concat(kappe ? [mat('mw035', 30.15, 132.5, 0, 70)] : [], [mat('stahl', 27.25, 30.15, 0, 1000), mat('stahl', 30.15, 82.5, 0, 20), luft('wasser', 0, 27.25, 0, 1000)]),
    sonden: [sonde('Flanschrand', kappe ? 132.5 : 82.5, 0)],
  });

  // Aufgabenskizze der Kursseite: Bild unter docs/<Teil>/images/, Bildtext wie dort (gekürzt)
  const P1_ = 'P1_Einfuehrung', P2_ = 'P2_Randbedingungen', P3_ = 'P3_Abstraktionen_Vernetzung', P4_ = 'P4_Instationaer';
  const skizze = (teil, name, text) => ({ bild: `${teil}/images/${name}.excalidraw.png`, text });
  const P1 = 'P1 Einführung', P2 = 'P2 Randbedingungen', P3 = 'P3 Abstraktion und Vernetzung', P4 = 'P4 Instationär (nur stationäre Zustände)';
  const VORLAGEN = [
    {
      id: 'aussenwand-a', gruppe: P1, titel: 'Außenwand a) Oberflächentemperaturen', seite: 'P1_Einfuehrung/02_Vorzeigebeispiel/Aussenwand/',
      skizze: skizze(P1_, 'p1_aussenwand_a', 'Fall a: Oberflächentemperaturen'),
      text: 'Kalksandstein 175 mm mit 140 mm EPS, Oberflächen fest auf 20 °C und −10 °C. Das Feld ist eindimensional.',
      modell: () => wand([['ks1800', 175], ['eps035', 140]], [umg('raum', 'Oberfläche innen', 'innen', 20, 0), umg('aussen', 'Oberfläche außen', 'aussen', -10, 0)], [['Trennfuge', 175]]),
    },
    {
      id: 'aussenwand', gruppe: P1, titel: 'Außenwand b) Konvektion', seite: 'P1_Einfuehrung/02_Vorzeigebeispiel/Aussenwand/b-konvektion/',
      skizze: skizze(P1_, 'p1_aussenwand_b', 'Fall b: Konvektion'),
      text: 'Dieselbe Wand mit Konvektion: innen α 7,7 W/(m²·K) bei 20 °C, außen α 25 W/(m²·K) bei −10 °C.',
      modell: () => wand([['ks1800', 175], ['eps035', 140]], [umg('raum', 'Raum', 'innen', 20, 7.7), umg('aussen', 'Außenluft', 'aussen', -10, 25)], [['Oberfläche innen', 0], ['Trennfuge', 175]]),
    },
    {
      id: 'altbau', gruppe: P1, titel: 'Übung 1: Altbau sanieren', seite: 'P1_Einfuehrung/03_Selbsttests/Uebung-1/',
      skizze: skizze(P1_, 'p1_uebung1', 'Vollziegelwand mit 140 mm Dämmung'),
      text: 'Vollziegel 365 mm, außen mit 140 mm EPS gedämmt. Der U-Wert steht rechts mit den Widerständen der Schichten.',
      modell: () => wand([['vz1600', 365], ['eps035', 140]], [umg('raum', 'Raum', 'innen', 20, 7.7), umg('aussen', 'Außenluft', 'aussen', -10, 25)], [['Oberfläche innen', 0]]),
    },
    {
      id: 'aussenecke', gruppe: P1, titel: 'Übung 2: Außenecke', seite: 'P1_Einfuehrung/03_Selbsttests/Uebung-2/',
      skizze: skizze(P1_, 'p1_uebung2', 'Außenecke in der Draufsicht'),
      text: 'Geometrische Wärmebrücke: dieselbe Wand über Eck, Schenkel 1 m. Mindestwärmeschutz nach DIN 4108-2: innen R_si 0,25 bei 20 °C, außen R_se 0,04 bei −5 °C.',
      modell: () => ({
        netz: 20, grenze: 12.6,
        bereiche: [aussenLuft(), umg('raum', 'Raum', 'innen', 20, 4, { vorlage: 'rsi025' })],
        rechtecke: [
          luft('aussen', -150, 1000, -150, 0), luft('aussen', -150, 0, 0, 1000), luft('raum', 315, 1000, 315, 1000),
          mat('eps035', 0, 1000, 0, 140), mat('eps035', 0, 140, 140, 1000), mat('ks1800', 140, 1000, 140, 315), mat('ks1800', 140, 315, 315, 1000),
        ],
        sonden: [sonde('Ecke innen', 315, 315), sonde('Wand ungestört', 1000, 315)],
      }),
    },
    {
      id: 'fussbodenheizung', gruppe: P1, titel: 'Übung 3: Fußbodenheizung', seite: 'P1_Einfuehrung/03_Selbsttests/Uebung-3/',
      skizze: skizze(P1_, 'p1_uebung3', 'Schnitt durch die Fußbodenheizung'),
      text: 'Estrich 65 mm, ein Rohrabstand (150 mm) breit, Rohr Ø 16 mm mit Wasser 35 °C. Unten (Dämmung) und an den Seiten adiabat.',
      modell: () => ({
        netz: 5, grenze: 29,
        bereiche: [umg('raum', 'Raum', 'innen', 20, 10.8), umg('wasser', 'Wasser', 'sonstige', 35, 1000)],
        rechtecke: [luft('raum', -75, 75, 65, 85), mat('zementestrich', -75, 75, 0, 65), luftKreis('wasser', 0, 20, 16)],
        sonden: [sonde('über dem Rohr', 0, 65), sonde('zwischen den Rohren', -75, 65)],
        pfad: { x0: 0, y0: 0, x1: 0, y1: 65 },              // wie auf der Kursseite: senkrecht durch die Rohrmitte
      }),
    },
    {
      id: 'heizungsrohr', gruppe: P2, titel: 'Übung 1: Heizungsrohr im Keller', seite: 'P2_Randbedingungen/03_Selbsttests/Uebung-1/',
      skizze: skizze(P2_, 'p2_heizungsrohr', 'Heizungsrohr im Keller'),
      text: 'Stahlrohr DN 20 im Querschnitt, außen Konvektion (α 7) und Strahlung (ε 0,9) zum Keller mit 15 °C. Für Teil a) ε auf 0 setzen.',
      modell: () => heizungsrohr(false),
    },
    {
      id: 'heizungsrohr-daemmung', gruppe: P2, titel: 'Übung 1 d): Heizungsrohr gedämmt', seite: 'P2_Randbedingungen/03_Selbsttests/Uebung-1/',
      skizze: skizze(P2_, 'p2_heizungsrohr', 'Heizungsrohr im Keller'),
      text: 'Dasselbe Rohr mit 20 mm Dämmung (λ 0,035).',
      modell: () => heizungsrohr(true),
    },
    {
      id: 'erdkabel', gruppe: P2, titel: 'Übung 3 a): Erdkabel, feuchter Boden', seite: 'P2_Randbedingungen/03_Selbsttests/Uebung-3/',
      skizze: skizze(P2_, 'p2_erdkabel', 'Erdkabel im Boden'),
      text: 'Kabel 1 m tief im Boden, der Strom erwärmt den Leiter mit 148 100 W/m³. Oben Luft 20 °C (α 10), in 3 m Tiefe fest 10 °C. „Detail“ im Bild zoomt auf das Kabel.',
      modell: () => erdkabel('Boden, feucht', 1),
    },
    {
      id: 'erdkabel-sand', gruppe: P2, titel: 'Übung 3 b): Erdkabel, trockener Sand', seite: 'P2_Randbedingungen/03_Selbsttests/Uebung-3/',
      skizze: skizze(P2_, 'p2_erdkabel', 'Erdkabel im Boden'),
      text: 'Wie a), aber der trockene Sand leitet schlechter (λ 0,4). Die Grenzlinie zeigt 90 °C, die Grenze der Isolierung.',
      modell: () => erdkabel('Sand, trocken', 0.4),
    },
    {
      id: 'fernwaermerohr', ausschnitt: [-900, 900, -1500, 250], gruppe: P3, titel: 'Beispiel: Fernwärmerohr', seite: 'P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/',
      skizze: skizze(P3_, 'p3_fernwaermerohr', 'Bodenblock 6000 mm mal 3000 mm mit dem Fernwärmerohr 900 mm unter der Oberfläche'),
      text: 'Rohr DN 100 mit PUR-Dämmung 900 mm tief im Erdreich: 80 °C an der Innenseite der Dämmung, Erdoberfläche fest 10 °C. Entspricht dem 3D-Stück, je Meter Rohr. „Alles“ im Bild zeigt das ganze Modell, 6 m breit und 3 m tief.',
      modell: () => fernwaerme(-3000, [['vorlauf', 'Vorlauf', 0, 80]]),
    },
    {
      id: 'fernwaermerohr-halb', ausschnitt: [-100, 900, -1500, 250], gruppe: P3, titel: 'Beispiel: Fernwärmerohr, rechte Hälfte', seite: 'P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr_2D/',
      skizze: skizze(P3_, 'p3_halbmodell', 'Rechte Hälfte des Bodenblocks mit halbem Rohr, die Symmetrielinie ist adiabat'),
      text: 'Nur die rechte Hälfte, die Symmetrielinie links ist adiabat. Der Wärmestrom gilt für das halbe Rohr.',
      modell: () => fernwaerme(0, [['vorlauf', 'Vorlauf', 0, 80]]),
    },
    {
      id: 'pufferspeicher', gruppe: P3, titel: 'Beispiel: Pufferspeicher (Rotation)', seite: 'P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Pufferspeicher/',
      skizze: skizze(P3_, 'p3_pufferspeicher', 'Halbschnitt eines Pufferspeichers rechts der Drehachse'),
      text: 'Halbschnitt durch die Dämmung eines Speichers mit 800 l, Drehachse links. Wasser 65 °C, oben und rechts Raumluft (α 8), unten adiabat. Wärmeströme für den ganzen Umfang.',
      modell: () => ({
        form: 'rotation', netz: 20, grenze: null, eigeneStoffe: [eigen('vlies', 'Vlies', 0.038)],
        bereiche: [umg('raum', 'Raumluft', 'sonstige', 20, 8), umg('wasser', 'Wasser', 'sonstige', 65, 0)],
        rechtecke: [luft('raum', 0, 715, 0, 2032), mat('vlies', 0, 515, 0, 1832), luft('wasser', 0, 395, 100, 1732)],
        sonden: [],
      }),
    },
    {
      id: 'vor-ruecklauf', ausschnitt: [-900, 900, -1500, 250], gruppe: P3, titel: 'Übung 1: Vor- und Rücklauf', seite: 'P3_Abstraktionen_Vernetzung/03_Selbsttests/Uebung-1/',
      skizze: skizze(P3_, 'p3_vor_ruecklauf', 'Vorlauf und Rücklauf nebeneinander im Erdreich'),
      text: 'Zwei Fernwärmerohre mit 300 mm Achsabstand, 900 mm tief, Vorlauf 80 °C und Rücklauf 50 °C. „Alles“ im Bild zeigt das ganze Modell.',
      modell: () => fernwaerme(-3000, [['vorlauf', 'Vorlauf', -150, 80], ['ruecklauf', 'Rücklauf', 150, 50]]),
    },
    {
      id: 'balkonplatte', gruppe: P3, titel: 'Übung 2: Balkonplatte ohne Trennung', seite: 'P3_Abstraktionen_Vernetzung/03_Selbsttests/Uebung-2/',
      skizze: skizze(P3_, 'p3_balkonplatte', 'Schnitt durch Außenwand und Balkonplatte'),
      text: 'Stahlbetondecke 200 mm läuft durch die Außenwand (Kalksandstein 175 mm, EPS 140 mm) und kragt 1,50 m aus. Schnitte 1 m über und unter der Decke und 1 m im Raum. Innen R_si 0,13 bei 20 °C, außen R_se 0,04 bei −5 °C. Für d) und e) innen R_si 0,25 wählen.',
      modell: () => balkon(false),
    },
    {
      id: 'balkonplatte-trennung', gruppe: P3, titel: 'Übung 2 c): Balkonplatte mit Trennung', seite: 'P3_Abstraktionen_Vernetzung/03_Selbsttests/Uebung-2/',
      skizze: skizze(P3_, 'p3_balkonplatte', 'Schnitt durch Außenwand und Balkonplatte'),
      text: 'Wie die Balkonplatte, aber mit Kragplattenanschluss: Dämmkörper 80 mm in der Dämmebene mit äquivalentem λ_eq 0,15 W/(m·K), einem mittleren Wert für 200 mm Plattendicke (Schöck Isokorb T Typ KL: 0,077 bis 0,261 je nach Tragstufe).',
      modell: () => balkon(true),
    },
    {
      id: 'flansch', ausschnitt: [0, 200, -5, 145], gruppe: P3, titel: 'Übung 3 a): Flansch ohne Dämmkappe', seite: 'P3_Abstraktionen_Vernetzung/03_Selbsttests/Uebung-3/',
      skizze: skizze(P3_, 'p3_flansch', 'Längsschnitt durch ein Flanschpaar an einem gedämmten Heizungsrohr'),
      text: 'Halbschnitt eines Heizungsrohrs DN 50 mit einem Flansch, Drehachse links, unten die Symmetrieebene zwischen den Flanschen. Wasser 80 °C, Raumluft 20 °C (α 10). Wärmeströme für den ganzen Umfang und einen Flansch.',
      modell: () => flansch(false),
    },
    {
      id: 'flansch-kappe', ausschnitt: [0, 200, -5, 145], gruppe: P3, titel: 'Übung 3 b): Flansch mit Dämmkappe', seite: 'P3_Abstraktionen_Vernetzung/03_Selbsttests/Uebung-3/',
      skizze: skizze(P3_, 'p3_flansch', 'Längsschnitt durch ein Flanschpaar an einem gedämmten Heizungsrohr'),
      text: 'Wie a), aber mit 50 mm Mineralwolle um den Flansch und das blanke Rohrstück.',
      modell: () => flansch(true),
    },
    {
      id: 'betonwand-nacht', gruppe: P4, titel: 'Betonwand: Nacht (Anfangszustand)', seite: 'P4_Instationaer/02_Vorzeigebeispiel/Betonwand_Anfangszustand/',
      skizze: skizze(P4_, 'p4_betonwand_nacht', 'Betonwand 300 mm am Ende der Nacht, keine Sonne'),
      text: 'Betonwand 300 mm, innen 20 °C (α 8), außen 12 °C (α 30), keine Sonne. Das ist der Anfangszustand für den Tag. Den Zeitverlauf rechnet dieses Werkzeug nicht.',
      modell: () => betonwand(umg('aussen', 'Außenluft', 'aussen', 12, 30)),
    },
    {
      id: 'betonwand-sonne', gruppe: P4, titel: 'Betonwand: Sonne, stationärer Endzustand', seite: 'P4_Instationaer/02_Vorzeigebeispiel/Betonwand/',
      skizze: skizze(P4_, 'p4_betonwand', 'Betonwand 300 mm, außen Sonne'),
      text: 'Dieselbe Wand mit 700 W/m² Sonne außen und 20 °C auf beiden Seiten. So warm würde sie, wenn die Sonne dauernd schiene. Nach den 4 Stunden des Beispiels ist sie noch nicht so weit.',
      modell: () => betonwand(umg('aussen', 'Außenluft und Sonne', 'aussen', 20, 30, { q: 700 })),
    },
  ];

  // Modell aus Link, JSON oder Browserspeicher prüfen und in eine saubere Form bringen
  function normalisieren(m) {
    if (!m || typeof m !== 'object' || !Array.isArray(m.rechtecke) || !Array.isArray(m.bereiche)) throw new Error('Kein gültiges Modell.');
    const zahl = (v, d) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : d);
    const text = (v, d) => (typeof v === 'string' && v ? v.slice(0, 120) : d);
    // Nur gesetzte Zusatzwerte behalten, dann bleiben Links kurz
    const mitWerten = (o, werte) => { for (const k in werte) if (werte[k]) o[k] = werte[k]; return o; };
    const einmal = liste => liste.filter((q, i) => liste.findIndex(p => p.id === q.id) === i);      // doppelte Kennungen in Dateien von Hand
    return mitWerten({
      version: 1,
      netz: Math.min(200, Math.max(2, zahl(m.netz, 20))),
      grenze: zahl(m.grenze, null),
      bereiche: einmal(m.bereiche.map((b, i) => {
        const r = {
          id: text(b.id, 'b' + i), name: text(b.name, 'Umgebung ' + (i + 1)),
          rolle: ['innen', 'aussen', 'sonstige'].includes(b.rolle) ? b.rolle : 'sonstige',
          T: zahl(b.T, 20), h: zahl(b.h, 7.7), vorlage: text(b.vorlage, 'frei'), unendlich: !!b.unendlich,
        };
        const eps = Math.min(1, Math.max(0, zahl(b.eps, 0))), Ts = zahl(b.Ts, null);
        if (eps && Ts !== null) r.Ts = Ts;
        return mitWerten(r, { eps, q: zahl(b.q, 0) });
      })),
      rechtecke: m.rechtecke.map(r => {
        const fuellung = r.art === 'luft' ? { art: 'luft', bereich: text(r.bereich, '') } : mitWerten({ art: 'material', stoff: text(r.stoff, '') }, { quelle: zahl(r.quelle, 0) });
        if (r.form === 'kreis') return Object.assign({ form: 'kreis' }, fuellung, { x: zahl(r.x, 0), y: zahl(r.y, 0), d: Math.max(0, zahl(r.d, 0)) });
        const x0 = zahl(r.x0, 0), x1 = zahl(r.x1, 0), y0 = zahl(r.y0, 0), y1 = zahl(r.y1, 0);
        return Object.assign(fuellung, { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1) });
      }),
      sonden: (Array.isArray(m.sonden) ? m.sonden : []).map((s, i) => ({ name: text(s.name, 'S' + (i + 1)), x: zahl(s.x, 0), y: zahl(s.y, 0) })),
      eigeneStoffe: einmal((Array.isArray(m.eigeneStoffe) ? m.eigeneStoffe : []).map((s, i) => ({ id: text(s.id, 'eigen' + i), name: text(s.name, 'Eigenes Material'), lambda: zahl(s.lambda, 1) }))),
    }, { form: m.form === 'rotation' ? 'rotation' : '', pfad: pfadVon(m.pfad, zahl) });
  }
  // Pfad: eine Strecke von A (x0, y0) nach B (x1, y1); fehlt er oder ist er unbrauchbar, hat das Modell keinen
  function pfadVon(p, zahl) {
    if (!p || typeof p !== 'object') return null;
    const q = { x0: zahl(p.x0, NaN), y0: zahl(p.y0, NaN), x1: zahl(p.x1, NaN), y1: zahl(p.y1, NaN) };
    return Object.values(q).every(Number.isFinite) ? q : null;
  }

  // Modell im Link: JSON, mit deflate komprimiert (wo der Browser das kann), als base64url
  const zuB64 = bytes => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const ausB64 = t => {
    const s = atob(t.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(s, c => c.charCodeAt(0));
  };
  async function kodieren(modell) {
    const roh = new TextEncoder().encode(JSON.stringify(modell));
    if (typeof CompressionStream === 'undefined') return 'j' + zuB64(roh);
    const strom = new Blob([roh]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return 'z' + zuB64(new Uint8Array(await new Response(strom).arrayBuffer()));
  }
  async function dekodieren(t) {
    let bytes = ausB64(t.slice(1));
    if (t[0] === 'z') {
      const strom = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      bytes = new Uint8Array(await new Response(strom).arrayBuffer());
    } else if (t[0] !== 'j') throw new Error('Unbekanntes Linkformat.');
    return normalisieren(JSON.parse(new TextDecoder().decode(bytes)));
  }

  const api = { BIBLIOTHEK, NORMWERTE, VORLAGEN, normalisieren, kodieren, dekodieren };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WandschnittDaten = api;
})(typeof window !== 'undefined' ? window : this);
