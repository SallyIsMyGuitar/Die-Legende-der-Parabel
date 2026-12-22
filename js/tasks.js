// tasks.js: Aufgabenvorlagen mit Zahlenbereichen, die nur "schöne" Lösungen erzeugen
// Jeder Aufgabentyp ist ein eigener Abschnitt und liefert:
//   frage        Fragetext (eindeutig nach einer Form)
//   felder       strukturierte Eingabefelder, z. B. [{ key: 'd', label: 'd' }]
//   loesung      erwartete Werte in der Reihenfolge der Felder
//   loesungstext kurze Lösung für die Testseite und den dritten Fehler
//   hinweis      Hinweis nach dem zweiten Fehler
var Tasks = (function () {
  'use strict';

  // --- Zufall mit fester Reihenfolge, damit die Testseite wiederholbar ist ---
  function rngFrom(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  // --- Zahlen im deutschen Format (Komma, höchstens eine Nachkommastelle) ---
  function fmt(n) {
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    return (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
  }

  // Vorzeichen-Term, z. B. " - 3" oder " + 2"; bei 0 leer
  function signed(n) {
    if (Math.abs(n) < 1e-9) return '';
    return n > 0 ? ' + ' + fmt(n) : ' - ' + fmt(-n);
  }

  // --- y = a(x - xs)² + ys sauber formatiert ---
  function spfText(a, d, e) {
    var head;
    if (a === 1) head = '';
    else if (a === -1) head = '-';
    else head = fmt(a);
    var klammer = d === 0 ? 'x²' : '(x';
    if (d !== 0) {
      if (d > 0) klammer += ' - ' + fmt(d);
      else klammer += ' + ' + fmt(-d);
      klammer += ')²';
    }
    var rest = signed(e);
    if (!head && !rest && d === 0) return 'y = x²';
    if (!rest) rest = '';
    return 'y = ' + head + klammer + rest;
  }

  // --- y = ax² + bx + c sauber formatiert (Nullterme entfallen) ---
  function allgText(a, b, c) {
    var t = '';
    if (a === 1) t += 'x²';
    else if (a === -1) t += '-x²';
    else t += fmt(a) + 'x²';
    if (b !== 0) t += (b > 0 ? ' + ' : ' - ') + (Math.abs(b) === 1 ? '' : fmt(Math.abs(b))) + 'x';
    if (c !== 0) t += signed(c);
    return 'y = ' + t;
  }

  // --- Typ 1: Scheitel aus der Scheitelform ablesen ---
  // Schreibweise wie im Lehrbuch: y = a(x - xs)² + ys, Scheitel S(xs|ys)
  function scheitelAblesen(rng) {
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var xs = randInt(rng, -5, 5);
    var ys = randInt(rng, -5, 5);
    return {
      frage: 'Gib den Scheitel S der Parabel ' + spfText(a, xs, ys) + ' an.',
      felder: [{ key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [xs, ys],
      loesungstext: 'S(' + fmt(xs) + '|' + fmt(ys) + ')',
      hinweis: 'Bei y = a(x - xs)² + ys liegt der Scheitel bei S(xs|ys).'
    };
  }

  // --- Typ 2: Scheitel aus der allgemeinen Form ---
  // Nur ganze Koeffizienten: b = -2axs und c = axs² + ys
  function scheitelAllgemein(rng) {
    var a = pick(rng, [1, 2, -1, -2]);
    var xs = randInt(rng, -4, 4);
    var ys = randInt(rng, -6, 6);
    var b = -2 * a * xs;
    var c = a * xs * xs + ys;
    return {
      frage: 'Gib den Scheitel S der Parabel ' + allgText(a, b, c) + ' an.',
      felder: [{ key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [xs, ys],
      loesungstext: 'S(' + fmt(xs) + '|' + fmt(ys) + ')',
      hinweis: 'Es gilt xs = −b : (2a). Setze xs in die Gleichung ein, dann erhältst du ys.'
    };
  }

  // --- Typ 3: Scheitelform aus Scheitelpunkt und einem Punkt ---
  // Der zweite Punkt liegt auf der Parabel, alle Werte sind "schön".
  // Werte bleiben im sichtbaren Bereich des Koordinatensystems (Graph-Modus).
  function spfAufstellen(rng) {
    var a, xs, ys, abstand, yp;
    do {
      a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
      xs = randInt(rng, -2, 2);
      ys = randInt(rng, -2, 2);
      abstand = pick(rng, [-2, 2]);
      yp = a * abstand * abstand + ys;
    } while (Math.abs(yp) > 5);
    var xp = xs + abstand;
    return {
      // Graph-Modus: hoechstens zwei Zeilen (Formulierung wie beim Boss)
      frage: 'Stelle die Parabel mit S(' + fmt(xs) + '|' + fmt(ys) + ') ein, die durch P(' + fmt(xp) + '|' + fmt(yp) + ') geht.',
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [a, xs, ys],
      graph: true,
      graphFix: { xp: xp, yp: yp },
      S: [xs, ys], P: [xp, yp],
      loesungstext: spfText(a, xs, ys),
      hinweis: 'Bei y = a(x - xs)² + ys ist xs die x-Koordinate des Scheitels.'
    };
  }

  // --- Typ 4: Streckfaktor a aus Scheitel und einem Punkt ---
  // Passt zum Tipp des Foersters (a streckt oder staucht die Parabel).
  // Zahleneingabe: a soll gerechnet werden, nicht am Bildschirm eingepasst.
  function aBestimmen(rng) {
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var xs = randInt(rng, -4, 4);
    var ys = randInt(rng, -5, 5);
    var abstand = pick(rng, [-3, -2, 2, 3]);
    var xp = xs + abstand;
    var yp = a * abstand * abstand + ys;
    return {
      frage: 'Die Parabel hat den Scheitel S(' + fmt(xs) + '|' + fmt(ys) + ') und geht durch P(' + fmt(xp) + '|' + fmt(yp) + '). Gib den Streckfaktor a an.',
      felder: [{ key: 'a', label: 'a' }],
      loesung: [a],
      S: [xs, ys], P: [xp, yp],
      loesungstext: 'a = ' + fmt(a),
      hinweis: 'Setze P in y = a(x \u2212 xs)\u00b2 + ys ein und löse nach a auf.'
    };
  }

  // --- Typ 5 (Wiese, leicht): Punkt auf der Normalparabel ---
  // Passt zum Tipp der Wanderin: P(x|y) liegt auf y = x², wenn y = x² gilt.
  // Mal ist y gesucht, mal das (positive oder negative) x.
  function normalPunkt(rng) {
    var x = randInt(rng, 1, 6) * pick(rng, [1, -1]);
    var y = x * x;
    if (rng() < 0.5) {
      return {
        frage: 'Der Punkt P(' + fmt(x) + '|y) liegt auf der Normalparabel y = x². Gib y an.',
        felder: [{ key: 'y', label: 'y' }],
        loesung: [y],
        loesungstext: 'y = ' + (x < 0 ? '(' + fmt(x) + ')' : fmt(x)) + '² = ' + fmt(y),
        hinweis: 'Setze x in y = x² ein. Achtung: (−3)² = 9.'
      };
    }
    var vz = x > 0 ? 'positiv' : 'negativ';
    return {
      frage: 'Der Punkt P(x|' + fmt(y) + ') liegt auf der Normalparabel y = x². x ist ' + vz + '. Gib x an.',
      felder: [{ key: 'x', label: 'x' }],
      loesung: [x],
      loesungstext: 'x = ' + fmt(x) + ', denn (' + fmt(x) + ')² = ' + fmt(y),
      hinweis: 'Welche Zahl ergibt quadriert ' + fmt(y) + '? Beachte das Vorzeichen.'
    };
  }

  // --- Typ 6 (Wald, leicht bis mittel): a aus der Beschreibung ---
  // Passt zum Tipp des Foersters: gestreckt/gestaucht und Oeffnung.
  function aBeschreibung(rng) {
    var betrag = pick(rng, [0.5, 2, 3, 0.5, 1.5, 4]);
    var a = betrag * pick(rng, [1, -1]);
    var form = betrag > 1 ? 'mit dem Faktor ' + fmt(betrag) + ' gestreckt'
      : 'mit dem Faktor ' + fmt(betrag) + ' gestaucht';
    var oeffnung = a > 0 ? 'nach oben' : 'nach unten';
    return {
      frage: 'Die Parabel y = ax² ist ' + form + ' und ' + oeffnung + ' geöffnet. Gib a an.',
      felder: [{ key: 'a', label: 'a' }],
      loesung: [a],
      loesungstext: 'a = ' + fmt(a) + ', also ' + spfText(a, 0, 0),
      hinweis: '|a| ist der Faktor. Nach unten geöffnet heißt: a ist negativ.'
    };
  }

  // --- Typ 7 (Truhe, plus): verschobene Parabel in Scheitelform ---
  // Passt zum Tipp des Einsiedlers: Verschiebung ergibt S(xs|ys).
  function verschiebung(rng) {
    var a = pick(rng, [0.5, 2, -1, -2, 3, -0.5]);
    var xs, ys;
    do {
      xs = randInt(rng, -4, 4);
      ys = randInt(rng, -4, 4);
    } while (xs === 0 || ys === 0);
    var rl = xs > 0 ? 'um ' + xs + ' nach rechts' : 'um ' + (-xs) + ' nach links';
    var ou = ys > 0 ? 'um ' + ys + ' nach oben' : 'um ' + (-ys) + ' nach unten';
    return {
      frage: 'Die Parabel ' + spfText(a, 0, 0) + ' wird ' + rl + ' und ' + ou + ' verschoben. Gib die Scheitelform an.',
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [a, xs, ys],
      loesungstext: spfText(a, xs, ys),
      hinweis: 'Verschieben ändert a nicht. Rechts: xs > 0, unten: ys < 0.'
    };
  }

  // --- Typ 8 (Felder, leicht): a, xs und ys aus der Scheitelform ablesen ---
  // Passt zum Tipp der Gaertnerin: Die Gleichung steht da, gesucht sind
  // Streckfaktor und Scheitel (Vorzeichen in der Klammer beachten!).
  // Bei a = 1 steht kein Faktor vor der Klammer, bei a = -1 nur ein Minus -
  // auch das muss man erkennen.
  function spfAusS(rng) {
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var xs, ys;
    do {
      xs = randInt(rng, -5, 5);
      ys = randInt(rng, -5, 5);
    } while (xs === 0 && ys === 0);
    return {
      frage: 'Lies aus der Scheitelform a, xs und ys ab: ' + spfText(a, xs, ys),
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [a, xs, ys],
      loesungstext: 'a = ' + fmt(a) + ', S(' + fmt(xs) + '|' + fmt(ys) + '), also xs = ' + fmt(xs) + ' und ys = ' + fmt(ys),
      hinweis: 'a vor der Klammer (ohne Zahl: a = 1, nur Minus: a = \u22121). Vorzeichen: (x + 2)\u00b2 hei\u00dft xs = \u22122.'
    };
  }

  // --- Typ 9 (Klippen, mittel): Scheitelform aus Scheitel und Punkt ---
  // Rechnen statt Einstellen: a aus S und P bestimmen, dann die Form angeben.
  function spfAusSP(rng) {
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var xs = randInt(rng, -4, 4);
    var ys = randInt(rng, -4, 4);
    var abstand = pick(rng, [-3, -2, 2, 3]);
    var xp = xs + abstand;
    var yp = a * abstand * abstand + ys;
    return {
      frage: 'Die Parabel hat den Scheitel S(' + fmt(xs) + '|' + fmt(ys) + ') und geht durch P(' + fmt(xp) + '|' + fmt(yp) +
        '). Stelle die Scheitelform auf: Gib a, xs und ys an.',
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [a, xs, ys],
      S: [xs, ys], P: [xp, yp],
      loesungstext: 'a = ' + fmt(a) + ', also ' + spfText(a, xs, ys),
      hinweis: 'Setze P in y = a(x \u2212 xs)\u00b2 + ys ein und l\u00f6se nach a auf.'
    };
  }

  // --- Typ 10 (Kueste, schwer): Wertemenge am Scheitel ablesen ---
  // Passt zum Tipp des Turmwaerters: Der Scheitel ist der tiefste bzw.
  // hoechste Punkt, sein y-Wert grenzt die Wertemenge ein.
  function wertemenge(rng) {
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var xs = randInt(rng, -4, 4);
    var ys = randInt(rng, -4, 4);
    var auf = a > 0;
    var grenze = auf ? 'kleinste' : 'gr\u00f6\u00dfte';
    return {
      frage: 'Die Parabel ' + spfText(a, xs, ys) + ' ist nach ' + (auf ? 'oben' : 'unten') + ' geöffnet. Gib den ' + grenze +
        'n y-Wert und die zugehörige x-Koordinate an.',
      felder: [{ key: 'y', label: 'y' }, { key: 'x', label: 'x' }],
      loesung: [ys, xs],
      loesungstext: 'S(' + fmt(xs) + '|' + fmt(ys) + '), also ' + (auf ? 'kleinster' : 'gr\u00f6\u00dfter') +
        ' y-Wert ' + fmt(ys) + ' bei x = ' + fmt(xs),
      hinweis: 'Der Scheitel ist bei a > 0 der tiefste, bei a < 0 der h\u00f6chste Punkt der Parabel.'
    };
  }

  // --- Typ 11 (Turm, Auswahl): Wertemenge als Auswahl -------------------
  // Passt zur Alten Turmuhr: Der Scheitel grenzt die Wertemenge ein.
  // Auswahl A bis D statt Eingabe, damit die Mengenschreibweise ohne
  // Tippfehler geprueft wird. Richtige Loesung:
  //   a > 0 (nach oben geoeffnet) -> W = {y | y >= ys}
  //   a < 0 (nach unten geoeffnet) -> W = {y | y <= ys}
  function shuffle(rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function wertemengeAuswahl(rng) {
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var xs = randInt(rng, -4, 4);
    var ys = randInt(rng, -3, 3);
    var auf = a > 0;
    var richtig = auf
      ? 'W = {y | y \u2265 ' + fmt(ys) + '}'
      : 'W = {y | y \u2264 ' + fmt(ys) + '}';
    // typische Fehler: Oeffnung verkehrt, Grenze daneben, Begrenzung vergessen
    var verkehrt = auf
      ? 'W = {y | y \u2264 ' + fmt(ys) + '}'
      : 'W = {y | y \u2265 ' + fmt(ys) + '}';
    var daneben = auf
      ? 'W = {y | y \u2265 ' + fmt(ys + 1) + '}'
      : 'W = {y | y \u2264 ' + fmt(ys - 1) + '}';
    var optionen = shuffle(rng, [
      { t: richtig, ok: true },
      { t: verkehrt, ok: false, art: 'oeffnung' },
      { t: daneben, ok: false, art: 'grenze' },
      { t: 'W = \u211d', ok: false, art: 'alleWerte' }
    ]);
    var loesungIdx = 0;
    for (var i = 0; i < optionen.length; i++) if (optionen[i].ok) loesungIdx = i;
    return {
      frage: 'Wie lautet die Wertemenge der Parabel ' + spfText(a, xs, ys) + '?',
      auswahl: optionen.map(function (o) { return o.t; }),
      arten: optionen.map(function (o) { return o.art; }),
      felder: [],
      loesung: loesungIdx,
      loesungstext: richtig,
      hinweis: auf
        ? 'Nach oben ge\u00f6ffnet: Der Scheitel gibt den kleinsten y-Wert vor, also y \u2265 ys.'
        : 'Nach unten ge\u00f6ffnet: Der Scheitel gibt den gr\u00f6\u00dften y-Wert vor, also y \u2264 ys.'
    };
  }

  // --- Typ 12 (Wasserkraftwerk): Umformen in die Scheitelform -----------------
  // Passt zum Merksatz des Netzwebers: Vorgegeben ist die allgemeine Form
  // y = ax² + bx + c, gesucht sind a, xs und ys der Scheitelform.
  // Nur "sch\u00f6ne" Werte: ganze Zahlen oder genau eine Nachkommastelle
  // (bei a = ±0,5 bleibt xs gerade, damit alle Koeffizienten einfach sind).
  function umformen(rng) {
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var xs = randInt(rng, -4, 4);
    while (Math.abs(a) === 0.5 && xs % 2 !== 0) xs = randInt(rng, -4, 4);
    var ys = randInt(rng, -4, 4);
    var b = -2 * a * xs;
    var c = a * xs * xs + ys;
    return {
      frage: 'Forme in die Scheitelform um. Gib a, xs und ys an: ' + allgText(a, b, c),
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [a, xs, ys],
      loesungstext: spfText(a, xs, ys) + ' mit S(' + fmt(xs) + '|' + fmt(ys) + ')',
      hinweis: 'Es gilt xs = −b : (2a) und ys = c − a · xs².'
    };
  }

  // ---Wueste (Dungeon 4): quadratische Gleichungen -----------------------
  // Negative Werte in Rechenwegen in Klammern, z. B. (−6)² statt -6²
  function kl(n) { return n < 0 ? '(' + fmt(n) + ')' : fmt(n); }

  // Klammer (x − xs)² mit richtigem Vorzeichen (wie in der Scheitelform)
  function klammerX(xs) {
    if (xs === 0) return 'x\u00b2';
    return xs > 0 ? '(x \u2212 ' + fmt(xs) + ')\u00b2' : '(x + ' + fmt(-xs) + ')\u00b2';
  }

  // Gleichung ax\u00b2 + bx + c = 0 sauber formatiert (Nullterme entfallen)
  function glText(a, b, c) {
    var t = '';
    if (a === 1) t += 'x\u00b2';
    else if (a === -1) t += '-x\u00b2';
    else t += fmt(a) + 'x\u00b2';
    if (b !== 0) t += (b > 0 ? ' + ' : ' \u2212 ') + (Math.abs(b) === 1 ? '' : fmt(Math.abs(b))) + 'x';
    if (c !== 0) t += signed(c);
    return t + ' = 0';
  }

  // ---Typ 13 (Steppe, leicht): Diskriminante berechnen --------------------
  // Passt zum Merksatz der Karawanenfuehrerin: D = b\u00b2 \u2212 4ac.
  function diskriminante(rng) {
    var a = pick(rng, [1, -1, 2]);
    var b = randInt(rng, -6, 6);
    var c;
    do { c = randInt(rng, -6, 6); } while (c === 0);
    var d = b * b - 4 * a * c;
    return {
      frage: 'Berechne die Diskriminante D von ' + glText(a, b, c) + '.',
      felder: [{ key: 'D', label: 'D' }],
      loesung: [d],
      abc: [a, b, c],
      // mit Zwischenschritt, z. B. D = 3² − 4 · 1 · 4 = 9 − 16 = −7
      loesungstext: 'D = ' + kl(b) + '\u00b2 \u2212 4 \u00b7 ' + kl(a) + ' \u00b7 ' + kl(c) + ' = ' +
        fmt(b * b) + ' \u2212 ' + kl(4 * a * c) + ' = ' + fmt(d),
      hinweis: 'Setze in D = b\u00b2 \u2212 4ac ein: a = ' + fmt(a) + ', b = ' + fmt(b) + ', c = ' + fmt(c) + '.'
    };
  }

  // ---Typ 14 (Duenen, mittel): Anzahl der Loesungen als Auswahl -----------
  // Passt zum Merksatz des Sterndeuters: D > 0, D = 0, D < 0.
  // Die drei Faelle kommen gleich oft vor.
  function anzahlLoesungen(rng) {
    var fall = Math.floor(rng() * 999) % 3;   // 0 = zwei, 1 = genau eine, 2 = keine
    var a, b, c, d;
    if (fall === 0) {
      a = pick(rng, [1, -1, 2]);
      var x1 = randInt(rng, -4, 3);
      var x2 = randInt(rng, x1 + 1, 5);
      b = -a * (x1 + x2);
      c = a * x1 * x2;
    } else if (fall === 1) {
      // D = 0: a(x \u2212 r)\u00b2 = 0 ausmultipliziert
      a = pick(rng, [1, 2]);
      var r = randInt(rng, -4, 4);
      b = -2 * a * r;
      c = a * r * r;
    } else {
      // D < 0: Koeffizienten ziehen, bis die Diskriminante negativ ist
      a = pick(rng, [1, 2]);
      do {
        b = randInt(rng, -4, 4);
        c = randInt(rng, 1, 6) * pick(rng, [1, -1]);
      } while (b * b - 4 * a * c >= 0);
    }
    d = b * b - 4 * a * c;
    var worte = ['zwei Lösungen', 'genau eine Lösung', 'keine Lösung'];
    return {
      frage: 'Wie viele Lösungen hat die Gleichung ' + glText(a, b, c) + '?',
      auswahl: worte,
      felder: [],
      loesung: fall,
      loesungstext: 'D = ' + fmt(d) + ', also ' + worte[fall] + '.',
      hinweis: 'Berechne D = b\u00b2 \u2212 4ac. D > 0: zwei Lösungen, D = 0: genau eine, D < 0: keine.'
    };
  }

  // ---Typ 15 (Oase, schwer): Loesungsformel ------------------------------
  // Passt zum Merksatz der Brunnenhueterin: x1,2 = (\u2212b \u00b1 \u221aD) : (2a).
  // Erzeugung ueber zwei verschiedene ganze Loesungen x1 < x2 aus \u22126 ... 6,
  // alle Koeffizienten ganzzahlig.
  function loesungsformel(rng) {
    var a = pick(rng, [1, -1, 2]);
    var x1 = randInt(rng, -6, 4);
    var x2;
    do { x2 = randInt(rng, -6, 6); } while (x2 <= x1);
    var b = -a * (x1 + x2);
    var c = a * x1 * x2;
    var d = b * b - 4 * a * c;
    return {
      frage: 'Bestimme die Lösungsmenge L von ' + glText(a, b, c) + '. Gib x1 < x2 an.',
      felder: [{ key: 'x1', label: 'x1' }, { key: 'x2', label: 'x2' }],
      loesung: [x1, x2],
      abc: [a, b, c],
      loesungstext: 'D = ' + fmt(d) + ', also x1,2 = (' + fmt(-b) + ' \u00b1 ' + fmt(Math.sqrt(d)) + ') : ' + kl(2 * a) +
        '. L = {' + fmt(x1) + '; ' + fmt(x2) + '}',
      hinweis: 'Erst D = b\u00b2 \u2212 4ac berechnen, dann x1,2 = (\u2212b \u00b1 \u221aD) : (2a).'
    };
  }

  // ---Typ 16 (Truhe der Oase): Nullstellen aus der Scheitelform ----------
  // y = a(x \u2212 xs)\u00b2 + ys mit ys = \u2212a \u00b7 d\u00b2, Nullstellen xs \u00b1 d.
  function nullstellenSF(rng) {
    var xs = randInt(rng, -3, 3);
    var d = pick(rng, [1, 2, 3]);
    var a = pick(rng, [0.5, 1, 2, -0.5, -1, -2]);
    var ys = -a * d * d;
    var x1 = xs - d, x2 = xs + d;
    return {
      frage: 'Bestimme die Nullstellen von ' + spfText(a, xs, ys) + '. Gib x1 < x2 an.',
      felder: [{ key: 'x1', label: 'x1' }, { key: 'x2', label: 'x2' }],
      loesung: [x1, x2],
      // (x − xs)² = d², also x − xs = ±d (bei xs = 0: x² = d², also x = ±d)
      loesungstext: klammerX(xs) + ' = ' + fmt(d * d) + ', also ' +
        (xs === 0 ? 'x' : klammerX(xs).slice(1, -2)) + ' = \u00b1' + fmt(d) +
        '. L = {' + fmt(x1) + '; ' + fmt(x2) + '}',
      hinweis: 'Setze y = 0 und stelle nach ' + klammerX(xs) + ' um.'
    };
  }

  // ---Schule (Dungeon 5): Schnittpunkte und Anwendungen ---------------
  // Gerade y = mx + t sauber formatiert (Nullterme entfallen)
  function geradeText(m, t) {
    var s = '';
    if (m !== 0) {
      if (m === 1) s += 'x';
      else if (m === -1) s += '-x';
      else s += fmt(m) + 'x';
    }
    // Bei leerem s (m = 0) und t < 0 das Minus nicht verlieren
    if (t !== 0) {
      if (s && t > 0) s += ' + ' + fmt(t);
      else if (s) s += ' \u2212 ' + fmt(Math.abs(t));
      else if (t > 0) s += fmt(t);
      else s += '\u2212' + fmt(Math.abs(t));
    }
    if (!s) s = '0';
    return 'y = ' + s;
  }

  // ---Typ 17 (Klassenzimmer): Schnittpunkte Parabel/Gerade --------------
  // Passt zur Zerbrochenen Tafel: gleichsetzen und loesen. Erzeugung ueber
  // zwei ganze Schnittpunkte x1 < x2 aus \u22124 ... 4, m und t ganzzahlig.
  function schnittGerade(rng) {
    var x1 = randInt(rng, -4, 3);
    var x2;
    do { x2 = randInt(rng, -4, 4); } while (x2 <= x1);
    var m = randInt(rng, -3, 3);
    var t = randInt(rng, -3, 3);
    var b = m - (x1 + x2);
    var c = x1 * x2 + t;
    return {
      frage: 'Berechne die x-Werte x1 < x2 der Schnittpunkte von ' + allgText(1, b, c) +
        ' und ' + geradeText(m, t) + '.',
      felder: [{ key: 'x1', label: 'x1' }, { key: 'x2', label: 'x2' }],
      loesung: [x1, x2],
      abc: [1, b - m, c - t],
      loesungstext: 'Gleichsetzen: ' + glText(1, b - m, c - t) + ', also L = {' + fmt(x1) + '; ' + fmt(x2) + '}',
      hinweis: 'Setze beide Terme gleich, bringe alles auf eine Seite und löse mit der Lösungsformel.'
    };
  }

  // ---Typ 18 (Physiksaal): Wurfparabel -----------------------------------
  // Flugbahn y = a(x \u2212 d)\u00b2 + ys mit Start im Ursprung (xs = d = halbe
  // Wurfweite, ys = \u2212a \u00b7 d\u00b2). Gefragt wird zufaellig die maximale
  // Hoehe (= ys) oder die Wurfweite (= 2d). Bei der Wurfweite nennt die
  // Frage Start und Landung auf dem Boden (y = 0), sonst waere sie mehrdeutig.
  function wurfparabel(rng) {
    var a = pick(rng, [-0.5, -1, -2]);
    // bei a = -2 nur kurze Wuerfe, sonst wird die Bahn unrealistisch steil
    var d = randInt(rng, 1, a === -2 ? 3 : 5);
    var ys = -a * d * d;
    var Ding = pick(rng, ['Ball', 'Speer', 'Wasserstrahl']);
    var hoch = rng() < 0.5;
    if (hoch) {
      return {
        frage: 'Ein ' + Ding + ' fliegt auf der Bahn ' + spfText(a, d, ys) + ' (in m). Gib die maximale Höhe an.',
        felder: [{ key: 'y', label: 'y' }],
        loesung: [ys],
        d: d,
        loesungstext: 'Der Scheitel ist S(' + fmt(d) + '|' + fmt(ys) + '), also ymax = ' + fmt(ys) + ' m.',
        hinweis: 'Der höchste Punkt einer Wurfparabel ist ihr Scheitel S(xs|ys).'
      };
    }
    return {
      // kurz gehalten: mit dem Kontext des Gegners passt die Frage in drei Zeilen
      frage: 'Ein ' + Ding + ' fliegt vom Boden zum Boden, Bahn ' + spfText(a, d, ys) + ' (in\u00a0m). Gib die Wurfweite an.',
      felder: [{ key: 'x', label: 'x' }],
      loesung: [2 * d],
      d: d,
      loesungstext: 'Nullstellen x = 0 und x = ' + fmt(2 * d) + ', also Wurfweite ' + fmt(2 * d) + ' m',
      hinweis: 'Setze y = 0 und löse. Eine Nullstelle ist der Start bei x = 0, die andere ist die Landestelle.'
    };
  }

  // ---Typ 19 (Turnhalle): Groesstes Rechteck am Zaun --------------------
  // Klassisches Extremwertproblem: Rechteck mit Umfang U, groesster
  // Flaecheninhalt beim Quadrat: x = U : 4, A = x\u00b2. Die Frage bindet x an
  // die groesste Flaeche; die Loesung nennt den zulaessigen Bereich 0 < x < U : 2.
  function extremwert(rng) {
    var U = 4 * randInt(rng, 2, 10);   // 8, 12, 16 ... 40
    var x = U / 4;
    var A = x * x;
    return {
      frage: U + ' m Zaun um ein Rechteckbeet. Gib die Seite x (in m) für die größte Fläche und diese Fläche A (in m²) an.',
      felder: [{ key: 'x', label: 'x' }, { key: 'A', label: 'A' }],
      loesung: [x, A],
      loesungstext: 'A(x) = x(' + (U / 2) + ' \u2212 x), 0 < x < ' + (U / 2) + ', Scheitel x = ' + fmt(x) + ', A = ' + fmt(A) + ' m\u00b2',
      hinweis: 'Zweite Seite: ' + (U / 2) + ' \u2212 x, also A = x \u00b7 (' + (U / 2) + ' \u2212 x). Am Scheitel ist A am größten: x = U : 4.'
    };
  }

  // --- Themen der Statistik (Reihenfolge und Zuschnitt wie die fuenf Dungeons) ---
  // Jeder Aufgabentyp und jede Boss-Aufgabe nennt sein Thema als Kuerzel.
  var THEMEN = [
    { id: 'np', name: 'Normalparabel und a' },
    { id: 'sf', name: 'Scheitelform' },
    { id: 'af', name: 'Allgemeine Form' },
    { id: 'gl', name: 'Quadratische Gleichungen' },
    { id: 'an', name: 'Schnittpunkte, Anwendungen' }
  ];

  function themaOf(typeId) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === typeId) return TYPES[i].thema;
    return null;
  }

  // --- Liste aller Aufgabentypen (sp\u00e4ter kommen weitere Abschnitte dazu) ---
  // Reihenfolge wie im Spiel: Wiese, Wald, Ruine, Hoehle (Halle, Mitte),
  // Truhe, Felder, Klippen, Kueste (Weg zum zweiten Dungeon)
  var TYPES = [
    { id: 'normalPunkt', thema: 'np', name: 'Punkt auf der Normalparabel', make: normalPunkt },
    { id: 'aBeschreibung', thema: 'np', name: 'a aus der Beschreibung', make: aBeschreibung },
    { id: 'scheitelAblesen', thema: 'sf', name: 'Scheitel ablesen (Scheitelform)', make: scheitelAblesen },
    { id: 'scheitelAllgemein', thema: 'af', name: 'Scheitel (allg. Form)', make: scheitelAllgemein },
    { id: 'aBestimmen', thema: 'np', name: 'Streckfaktor a bestimmen', make: aBestimmen },
    { id: 'spfAufstellen', thema: 'sf', name: 'Scheitelform aufstellen', make: spfAufstellen },
    { id: 'verschiebung', thema: 'sf', name: 'Verschiebung (Truhe)', make: verschiebung },
    { id: 'spfAusS', thema: 'sf', name: 'a, xs, ys ablesen (Scheitelform)', make: spfAusS },
    { id: 'spfAusSP', thema: 'sf', name: 'Scheitelform aus S und P', make: spfAusSP },
    { id: 'wertemenge', thema: 'sf', name: 'Wertemenge am Scheitel', make: wertemenge },
    { id: 'wertemengeAuswahl', thema: 'sf', name: 'Wertemenge (Auswahl)', make: wertemengeAuswahl },
    { id: 'umformen', thema: 'af', name: 'Umformen (Scheitelform)', make: umformen },
    { id: 'diskriminante', thema: 'gl', name: 'Diskriminante', make: diskriminante },
    { id: 'anzahlLoesungen', thema: 'gl', name: 'Anzahl der Lösungen (Auswahl)', make: anzahlLoesungen },
    { id: 'loesungsformel', thema: 'gl', name: 'Lösungsmenge (Lösungsformel)', make: loesungsformel },
    { id: 'nullstellenSF', thema: 'gl', name: 'Nullstellen (Scheitelform)', make: nullstellenSF },
    { id: 'schnittGerade', thema: 'an', name: 'Schnittpunkte Parabel/Gerade', make: schnittGerade },
    { id: 'wurfparabel', thema: 'an', name: 'Wurfparabel', make: wurfparabel },
    { id: 'extremwert', thema: 'an', name: 'Größtes Rechteck (Zaun)', make: extremwert }
  ];

  // Eine Aufgabe erzeugen; gleicher Typ + gleicher Samen = gleiche Aufgabe.
  // kontext (optional) stellt den Bezug zur Umgebung her, z. B. zum Tipp
  // eines Erklaer-NPCs, und wird dem Fragetext vorangestellt.
  function make(typeId, seed, kontext) {
    var type = null;
    for (var i = 0; i < TYPES.length; i++) {
      if (TYPES[i].id === typeId) type = TYPES[i];
    }
    var task = type.make(rngFrom(seed * 2654435761 + 1));
    task.typ = typeId;   // fuer die Rueckmeldung zu typischen Fehlern (fehler.js)
    if (kontext) task.frage = kontext + ' ' + task.frage;
    return task;
  }

  // --- Boss der Hoehle der Parabeln: feste, von der Lehrkraft gepruefte Aufgaben
  // Thema des Dungeons: Normalparabel und Parameter.
  // Sie verbinden alles, was auf dem Weg geuebt wurde (freigegeben).
  var BOSS_HOEHLE = [
    {
      typ: 'scheitelAblesen',
      thema: 'sf',
      frage: 'Gib den Scheitel S der Parabel y = −0,5(x + 2)² + 3 an.',
      felder: [{ key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [-2, 3],
      loesungstext: 'S(−2|3)',
      hinweis: 'Bei (x + 2) ist xs = −2.'
    },
    {
      typ: 'aBestimmen', S: [1, -4], P: [3, 4],
      thema: 'np',
      frage: 'Die Parabel hat den Scheitel S(1|−4) und geht durch P(3|4). Gib den Streckfaktor a an.',
      felder: [{ key: 'a', label: 'a' }],
      loesung: [2],
      loesungstext: '4 = a(3 − 1)² − 4, also 8 = 4a, a = 2',
      hinweis: 'Setze P ein: 4 = a(3 − 1)² − 4.'
    },
    {
      typ: 'spfAufstellen', S: [-1, 3], P: [1, 1],
      thema: 'sf',
      frage: 'Stelle die Parabel mit S(−1|3) ein, die durch P(1|1) geht.',
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [-0.5, -1, 3],
      loesungstext: 'y = −0,5(x + 1)² + 3',
      hinweis: 'Setze P ein: 1 = a(1 + 1)² + 3, also a = −0,5.',
      graph: true,
      graphFix: { xp: 1, yp: 1 }
    }
  ];

  // --- Boss des Leuchtturms: feste, von der Lehrkraft gepruefte Aufgaben ---
  // Thema des Dungeons: Scheitelform. Sie verbinden alles, was auf dem Weg
  // und im Turm geuebt wurde (Scheitel ablesen, a bestimmen, aufstellen).
  var BOSS_TURM = [
    {
      typ: 'scheitelAblesen',
      thema: 'sf',
      frage: 'Gib den Scheitel S der Parabel y = 1,5(x − 2)² − 3 an.',
      felder: [{ key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [2, -3],
      loesungstext: 'S(2|−3)',
      hinweis: 'Bei (x − 2) ist xs = 2.'
    },
    {
      typ: 'aBestimmen', S: [2, -1], P: [4, 5],
      thema: 'np',
      frage: 'Die Parabel hat den Scheitel S(2|\u22121) und geht durch P(4|5). Gib den Streckfaktor a an.',
      felder: [{ key: 'a', label: 'a' }],
      loesung: [1.5],
      loesungstext: '5 = a(4 \u2212 2)\u00b2 \u2212 1, also 6 = 4a, a = 1,5',
      hinweis: 'Setze P ein: 5 = a(4 \u2212 2)\u00b2 \u2212 1.'
    },
    {
      typ: 'spfAufstellen', S: [-1, 4], P: [1, 0],
      thema: 'sf',
      frage: 'Stelle die Parabel mit S(−1|4) ein, die durch P(1|0) geht.',
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [-1, -1, 4],
      loesungstext: 'y = −(x + 1)² + 4',
      hinweis: 'Setze P ein: 0 = a(1 + 1)² + 4, also a = −1.',
      graph: true,
      graphFix: { xp: 1, yp: 0 }
    }
  ];

  // --- Boss des Wasserkraftwerks: feste, von der Lehrkraft gepruefte Aufgaben ---
  // Thema des Dungeons: Allgemeine Form. Die drei Aufgaben verbinden das
  // Umformen, den Streckfaktor und das Aufstellen aus drei Punkten.
  var BOSS_WASSER = [
    {
      typ: 'scheitelAllgemein',
      thema: 'af',
      frage: 'Gib den Scheitel S der Parabel y = x\u00b2 + 4x + 1 an.',
      felder: [{ key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [-2, -3],
      loesungstext: 'y = (x + 2)\u00b2 \u2212 3, also S(\u22122|\u22123)',
      hinweis: 'xs = \u2212b : (2a) = \u22124 : 2 = \u22122. Setze xs ein, um ys zu berechnen.'
    },
    {
      typ: 'aBestimmen', S: [-2, 5], P: [2, -3],
      thema: 'np',
      frage: 'Die Parabel hat den Scheitel S(\u22122|5) und geht durch P(2|\u22123). Gib den Streckfaktor a an.',
      felder: [{ key: 'a', label: 'a' }],
      loesung: [-0.5],
      loesungstext: '\u22123 = a(2 + 2)\u00b2 + 5, also \u22128 = 16a, a = \u22120,5',
      hinweis: 'Setze P ein: \u22123 = a(2 + 2)\u00b2 + 5.'
    },
    {
      typ: 'umformen',
      thema: 'af',
      frage: 'Stelle die Parabel durch P1(0|3), P2(\u22121|2) und P3(2|\u22121) ein.',
      felder: [{ key: 'a', label: 'a' }, { key: 'xs', label: 'xs' }, { key: 'ys', label: 'ys' }],
      loesung: [-1, 0, 3],
      loesungstext: 'y = \u2212x\u00b2 + 3 = \u2212(x \u2212 0)\u00b2 + 3',
      hinweis: 'Der Scheitel liegt auf der y-Achse: xs = 0, ys = 3. Setze P3 ein: \u22121 = a \u00b7 2\u00b2 + 3.',
      graph: true,
      graphFix: { xp: 2, yp: -1 }
    }
  ];

  // ---Boss des Sandtempels: feste, von der Lehrkraft gepruefte Aufgaben ---
  // Thema des Dungeons: Nullstellen und quadratische Gleichungen.
  var BOSS_SANDTEMPEL = [
    {
      typ: 'diskriminante', abc: [1, -6, 5],
      thema: 'gl',
      frage: 'Berechne die Diskriminante D der Gleichung x\u00b2 \u2212 6x + 5 = 0.',
      felder: [{ key: 'D', label: 'D' }],
      loesung: [16],
      loesungstext: 'D = (\u22126)\u00b2 \u2212 4 \u00b7 1 \u00b7 5 = 36 \u2212 20 = 16',
      hinweis: 'Setze a = 1, b = \u22126, c = 5 in D = b\u00b2 \u2212 4ac ein.'
    },
    {
      typ: 'anzahlLoesungen',
      thema: 'gl',
      frage: 'Wie viele Lösungen hat die Gleichung 2x\u00b2 + 4x + 2 = 0?',
      auswahl: ['zwei Lösungen', 'genau eine Lösung', 'keine Lösung'],
      felder: [],
      loesung: 1,
      loesungstext: 'D = 4\u00b2 \u2212 4 \u00b7 2 \u00b7 2 = 0, also genau eine Lösung',
      hinweis: 'Berechne D = b\u00b2 \u2212 4ac und schau, ob D gr\u00f6\u00dfer, gleich oder kleiner als 0 ist.'
    },
    {
      typ: 'loesungsformel', abc: [1, 2, -8],
      thema: 'gl',
      frage: 'Bestimme die Lösungsmenge L von x\u00b2 + 2x \u2212 8 = 0. Gib x1 < x2 an.',
      felder: [{ key: 'x1', label: 'x1' }, { key: 'x2', label: 'x2' }],
      loesung: [-4, 2],
      loesungstext: 'D = 36, x1,2 = (\u22122 \u00b1 6) : 2, also L = {\u22124; 2}',
      hinweis: 'Erst D = b\u00b2 \u2212 4ac, dann x1,2 = (\u2212b \u00b1 \u221aD) : (2a).'
    }
  ];

  // ---Graf Gerade (Endboss): feste, von der Lehrkraft gepruefte Aufgaben ---
  // Thema des Finales: Schnittpunkte und Anwendungen. Vier Fragen verbinden
  // alles Geuebte.
  var BOSS_GRAF = [
    {
      typ: 'schnittGerade', abc: [1, -1, -2],
      thema: 'an',
      frage: 'Bestimme die x-Koordinaten der Schnittpunkte der Parabel y = x\u00b2 \u2212 1 mit der Geraden y = x + 1. Gib x1 < x2 an.',
      felder: [{ key: 'x1', label: 'x1' }, { key: 'x2', label: 'x2' }],
      loesung: [-1, 2],
      loesungstext: 'x\u00b2 \u2212 1 = x + 1 gibt x\u00b2 \u2212 x \u2212 2 = 0, also L = {\u22121; 2}',
      hinweis: 'Setze gleich: x\u00b2 \u2212 1 = x + 1, bringe alles auf eine Seite und löse.'
    },
    {
      typ: 'wurfparabel', d: 3,
      thema: 'an',
      frage: 'Ein Ball fliegt auf der Bahn y = \u22120,5(x \u2212 3)\u00b2 + 4,5 (Angaben in m). Gib die Wurfweite in m an.',
      felder: [{ key: 'x', label: 'x' }],
      loesung: [6],
      loesungstext: '(x \u2212 3)\u00b2 = 9 gibt x = 0 und x = 6, Wurfweite 6 m',
      hinweis: 'Setze y = 0. Eine Nullstelle ist der Start bei x = 0, die andere die Landestelle.'
    },
    {
      typ: 'extremwert',
      thema: 'an',
      frage: '24 m Zaun ringsum um ein rechteckiges Beet: Gib die Seite x (in m) für die größte Fläche und diese Fläche A (in m²) an.',
      felder: [{ key: 'x', label: 'x' }, { key: 'A', label: 'A' }],
      loesung: [6, 36],
      loesungstext: 'A(x) = x \u00b7 (12 \u2212 x), Scheitel bei x = 6: A = 36 m\u00b2.',
      hinweis: 'Die zweite Seite ist 12 \u2212 x. Das größte Rechteck ist das Quadrat: x = 24 : 4.'
    },
    {
      typ: 'anzahlLoesungen',
      thema: 'an',
      frage: 'Wie viele gemeinsame Punkte haben die Parabel y = x\u00b2 und die Gerade y = 2x \u2212 1?',
      auswahl: ['zwei gemeinsame Punkte', 'genau ein gemeinsamer Punkt', 'kein gemeinsamer Punkt'],
      felder: [],
      loesung: 1,
      loesungstext: 'x\u00b2 \u2212 2x + 1 = 0 hat D = 0: genau ein Punkt, B(1|1)',
      hinweis: 'Setze gleich und berechne D von x\u00b2 \u2212 2x + 1 = 0.'
    }
  ];

  // Feste Boss-Aufgaben je Dungeon (Schluessel = Boss-Raum)
  var BOSS_FEST = { dboss: BOSS_HOEHLE, lboss: BOSS_TURM, wboss: BOSS_WASSER, sboss: BOSS_SANDTEMPEL, aula: BOSS_GRAF };

  function bossTasks(room) {
    return (BOSS_FEST[room] || []).slice();
  }

  // Revanche im Wiederholungsmodus: gleiche Themen wie beim ersten Kampf, aber
  // mit neuen Zahlen aus den Vorlagen
  var REVANCHE = {
    dboss: ['scheitelAblesen', 'aBestimmen', 'spfAufstellen'],
    lboss: ['wertemengeAuswahl', 'spfAusSP', 'spfAufstellen'],
    wboss: ['scheitelAllgemein', 'aBestimmen', 'umformen'],
    sboss: ['diskriminante', 'anzahlLoesungen', 'loesungsformel'],
    aula: ['schnittGerade', 'wurfparabel', 'extremwert', 'anzahlLoesungen']
  };
  function revancheTask(room, index, seed) {
    var typ = REVANCHE[room][index];
    // eigener Zahlenbereich je Boss, Aufgabe (100 Versuche) und Spielstand
    var nr = Object.keys(REVANCHE).indexOf(room) * 4 + index;
    var task = make(typ, seed + 5000 + nr * 100);
    task.thema = themaOf(typ);
    return task;
  }

  return { REVANCHE: REVANCHE, revancheTask: revancheTask, TYPES: TYPES, THEMEN: THEMEN, themaOf: themaOf, make: make, fmt: fmt, spfText: spfText, bossTasks: bossTasks };
})();
