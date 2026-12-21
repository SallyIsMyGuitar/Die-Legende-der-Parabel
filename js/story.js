// story.js: Erzaehlung rund um das Spiel
//  - Bilderbuch-Szenen (Dorf mit Schule bei Tag, Nacht, als Ruine, im Morgenrot)
//  - Titelbild mit Nachtszene
//  - Prolog vor einem neuen Spiel (vier Bildseiten, A weiter, B ueberspringen)
//  - Ortsnamen-Einblendung beim Betreten einer neuen Gegend
//  - Siegel-Zwischenszene: Nach jedem Waechter bricht im Dorf ein Siegel
//  - "Deine Reise" im Merkbuch: naechstes Ziel und bisherige Geschichte
var Story = (function () {
  'use strict';

  var W = Render.WIDTH, H = Render.HEIGHT, TILE = Render.TILE;
  var hash = Render.hash;
  var GOLD = '#f0c040', TEXT = '#f6f0e2', DIM = '#8a8496';
  var GROUND_Y = 128;      // Bodenlinie der Szenen

  // =========================================================================
  // Bilderbuch-Szenen
  // =========================================================================
  var MOODS = {
    tag:    { sky: ['#6ab8ec', '#cfeefa'], hill: ['#6aa858', '#4e8a46'], grass: '#5a9a48', dark: 0 },
    nacht:  { sky: ['#0a0818', '#2a2252'], hill: ['#1e2a3a', '#16202e'], grass: '#1c2a28', dark: 0.55, stars: true },
    ruine:  { sky: ['#2a2440', '#8a7488'], hill: ['#3a3a4a', '#2c2c3a'], grass: '#3a4a3a', dark: 0.3, stars: true },
    morgen: { sky: ['#f39a6a', '#fde4a8'], hill: ['#7a8a5a', '#5a7048'], grass: '#5a8a46', dark: 0.08 }
  };
  // Gebaeude der Szene (Kachelkoordinaten wie in der Oberwelt)
  var HOUSE = { x: 1, y: 6, w: 4, h: 2, door: 2, style: 'red', windows: [3] };
  var SCHOOL = { x: 8, y: 4, w: 6, h: 5, door: 2, doorFrame: true };
  var cache = {};          // vorberechnete Hintergruende je Stimmung

  // Senkrechter Farbverlauf (Himmel)
  function gradient(r, y0, y1, c0, c1) {
    for (var y = y0; y < y1; y++) r.px(0, y, W, 1, Render.mix(c0, c1, (y - y0) / (y1 - y0)));
  }

  // Huegelkette als Silhouette
  function hills(r, base, amp, freq, phase, color) {
    for (var x = 0; x < W; x++) {
      var h = Math.round(amp * (0.6 * Math.sin(x * freq + phase) + 0.4 * Math.sin(x * freq * 2.3 + phase * 1.7)));
      r.px(x, base - h, 1, GROUND_Y - base + h, color);
    }
  }

  // Statischer Teil einer Szene (einmal je Stimmung gezeichnet)
  function bakeScene(mood, intact) {
    var key = mood + (intact ? '-heil' : '-ruine');
    if (cache[key]) return cache[key];
    var m = MOODS[mood];
    var layer = Render.createLayer(W, H);
    Render.setTarget(layer.ctx);
    gradient(Render, 0, GROUND_Y, m.sky[0], m.sky[1]);
    if (mood === 'morgen') {
      // Morgensonne knapp ueber den Huegeln (hinter den Huegeln gezeichnet)
      layer.ctx.globalAlpha = 0.35;
      Render.ellipse(44, 98, 22, 22, '#fff0c0');
      layer.ctx.globalAlpha = 1;
      Render.ellipse(44, 98, 14, 14, '#ffe6a8');
    }
    hills(Render, 104, 8, 0.03, 1.3, m.hill[0]);
    hills(Render, 116, 5, 0.05, 4.1, m.hill[1]);
    Render.px(0, GROUND_Y, W, H - GROUND_Y, m.grass);
    // ein paar Grashalme und Steine am Weg
    for (var i = 0; i < 40; i++) {
      var gx = Math.floor(hash(i, 21) * W), gy = GROUND_Y + 2 + Math.floor(hash(21, i) * 18);
      Render.px(gx, gy, 1, 2, Render.mix(m.grass, '#000000', 0.25));
    }
    Render.px(0, GROUND_Y + 8, W, 6, Render.mix(m.grass, '#d8c090', 0.45));   // Dorfweg
    Buildings.house(Render, HOUSE);
    if (intact) Buildings.schoolIntact(Render, SCHOOL);
    else Buildings.school(Render, SCHOOL, false);
    // Stimmung: Nacht/Daemmerung legt sich ueber alles
    if (m.dark > 0) {
      layer.ctx.globalAlpha = m.dark;
      Render.px(0, 0, W, H, '#0c0a24');
      layer.ctx.globalAlpha = 1;
    }
    Render.setTarget(null);
    cache[key] = layer.canvas;
    return layer.canvas;
  }

  function stars(r, now, maxY) {
    for (var i = 0; i < 34; i++) {
      var sx = Math.floor(hash(i, 7) * W);
      var sy = Math.floor(hash(7, i) * maxY);
      if (Math.floor((now / 450 + i * 1.7) % 7) > 0) {
        r.px(sx, sy, 1, 1, 'rgba(246,240,226,' + (0.3 + 0.6 * hash(i, 3)) + ')');
      }
    }
  }

  // Starre, gerade Lichtlinien des Grafen ueber der Schule
  // (fall = 0..1: Linien fahren von oben herab; 1 = ganz unten)
  function lines(r, now, fall) {
    var ctx = r.getCtx();
    var x0 = SCHOOL.x * TILE, w = SCHOOL.w * TILE;
    for (var i = 0; i < 7; i++) {
      var x = x0 - 24 + i * 22;
      var len = Math.round((GROUND_Y - 10) * fall);
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(now / 160 + i * 1.3);
      r.px(x, 0, 1, len, '#c8a8ff');
      ctx.globalAlpha = 0.2;
      r.px(x - 1, 0, 3, len, '#9a7aff');
    }
    // waagrechte Querstriche wie mit dem Lineal gezogen
    ctx.globalAlpha = 0.45 + 0.2 * Math.sin(now / 200);
    r.px(x0 - 30, Math.round(30 * fall), w + 60, 1, '#d8c8ff');
    r.px(x0 - 20, Math.round(52 * fall), w + 40, 1, '#d8c8ff');
    ctx.globalAlpha = 1;
  }

  // Erleuchtete Fenster bei Nacht (warm flackernd)
  function nightWindows(r, now) {
    var ctx = r.getCtx();
    ctx.globalAlpha = 0.7 + 0.15 * Math.sin(now / 300);
    r.px(HOUSE.x * TILE + 10, HOUSE.y * TILE + 20, 8, 6, '#f8d070');
    ctx.globalAlpha = 1;
  }

  // Ein Siegel (5 x 5) – auch fuer die Zwischenszene im Dorf
  function seal(r, x, y, glow) {
    if (glow) {
      var ctx = r.getCtx();
      ctx.globalAlpha = 0.35 * glow;
      r.px(x - 2, y - 2, 9, 9, '#f8e090');
      ctx.globalAlpha = 1;
    }
    r.px(x, y, 5, 5, '#8a6a1a');
    r.px(x + 1, y + 1, 3, 3, GOLD);
    r.px(x + 2, y + 1, 1, 3, '#8a6a1a');
  }

  // Vier Siegel vor der Schultuer der Szene
  function sceneSeals(r, now) {
    var dx = (SCHOOL.x + SCHOOL.door) * TILE - 6;
    for (var i = 0; i < 4; i++) {
      seal(r, dx + i * 8, GROUND_Y - 22, 0.5 + 0.5 * Math.sin(now / 300 + i));
    }
  }

  // Rauch aus dem Schornstein
  function smoke(r, now) {
    var cx = (HOUSE.x + HOUSE.w) * TILE - 16, cy = HOUSE.y * TILE - 16;
    var ctx = r.getCtx();
    for (var i = 0; i < 5; i++) {
      var p = (now / 2200 + i / 5) % 1;
      ctx.globalAlpha = 0.45 * (1 - p);
      r.ellipse(cx + Math.round(Math.sin(p * 5 + i) * 3 + p * 8), cy - Math.round(p * 34), 2 + Math.round(p * 3), 2 + Math.round(p * 2), '#e8e4f0');
    }
    ctx.globalAlpha = 1;
  }

  // Szene zeichnen: mood = tag | nacht | ruine | morgen | titel
  function drawScene(r, now, mood, t) {
    var base = mood === 'titel' ? 'nacht' : mood;
    var intact = mood === 'tag' || mood === 'nacht';
    r.image(bakeScene(base, intact), 0, 0);
    if (MOODS[base].stars) stars(r, now, 90);
    if (mood === 'tag') {
      r.ellipse(214, 28, 10, 10, '#fff4c0');   // Sonne
      smoke(r, now);
    } else if (mood === 'nacht') {
      r.ellipse(40, 26, 7, 7, '#f0ecd8');      // Mond
      nightWindows(r, now);
      lines(r, now, Math.min(1, t / 2.2));    // Linien senken sich herab
    } else if (mood === 'ruine') {
      lines(r, now, 1);
      sceneSeals(r, now);
    } else if (mood === 'morgen') {
      smoke(r, now);
      lines(r, now, 1);
    } else if (mood === 'titel') {
      r.ellipse(40, 26, 7, 7, '#f0ecd8');
      nightWindows(r, now);
      lines(r, now, 1);
    }
  }

  // =========================================================================
  // Graf Gerade im Prolog (gleiche Formensprache wie der Endboss in boss.js:
  // Lineal-Mantel aus Treppenstufen, eckiges Gesicht, Zackenkrone, keine Kurve)
  // =========================================================================
  function stepLine(r, x0, y0, dx, dy, col) {
    var n = Math.max(Math.abs(dx), Math.abs(dy));
    for (var i = 0; i <= n; i++) r.px(x0 + Math.round(dx * i / n), y0 + Math.round(dy * i / n), 1, 1, col);
  }

  // Figur 24 x 27 Pixel (vor dem Skalieren), arme = true: Arme erhoben
  function graf(r, x, y, arme) {
    var mantel = '#2e3a5a';
    stepLine(r, x + 2, y + 10, 6, 14, mantel);
    stepLine(r, x + 20, y + 10, -6, 14, mantel);
    r.px(x + 8, y + 9, 8, 16, mantel);
    r.px(x + 3, y + 11, 18, 13, mantel);
    r.px(x + 2, y + 24, 20, 1, '#3e4a6c');
    r.px(x + 11, y + 10, 2, 14, '#1c2438');
    for (var s = 0; s < 5; s++) { r.px(x + 4, y + 12 + s * 3, 2, 1, '#8a94b4'); r.px(x + 18, y + 12 + s * 3, 2, 1, '#8a94b4'); }
    r.px(x + 7, y + 2, 10, 8, '#e0d8c8');
    r.px(x + 7, y + 2, 10, 1, '#f0eadc');
    r.px(x + 8, y + 4, 2, 2, '#e8443a');
    r.px(x + 14, y + 4, 2, 2, '#e8443a');
    r.px(x + 9, y + 8, 6, 1, '#8a8072');
    r.px(x + 5, y + 1, 14, 1, GOLD);
    r.px(x + 6, y, 2, 1, GOLD);
    r.px(x + 10, y - 1, 2, 2, GOLD);
    r.px(x + 14, y, 2, 1, GOLD);
    if (arme) {
      // Arme gerade nach oben gestreckt, wie zwei Lineale
      r.px(x + 1, y + 2, 3, 10, mantel);
      r.px(x + 20, y + 2, 3, 10, mantel);
      r.px(x + 1, y - 1, 3, 3, '#1c2438');
      r.px(x + 20, y - 1, 3, 3, '#1c2438');
    } else {
      r.px(x, y + 11, 7, 3, mantel);
      r.px(x - 3, y + 13, 3, 2, '#1c2438');
      r.px(x + 15, y + 11, 7, 3, mantel);
      r.px(x + 19, y + 13, 3, 2, '#1c2438');
    }
  }

  // Kleiner Lineal-Soldat (5 x 12): ein stehendes Lineal mit Skala und Augen
  function linealSoldat(r, x, y, step) {
    r.px(x, y, 5, 12, '#d8c890');
    r.px(x + 4, y, 1, 12, '#a89860');
    for (var k = 0; k < 5; k++) r.px(x, y + 2 + k * 2, k % 2 ? 1 : 2, 1, '#5a4a2a');
    r.px(x + 1, y + 1, 1, 1, '#1c1828');
    r.px(x + 3, y + 1, 1, 1, '#1c1828');
    r.px(x + (step ? 0 : 3), y + 12, 2, 2, '#5a4a2a');   // Schrittbeine
  }

  function drawGrafScene(r, now, art, t) {
    var ctx = r.getCtx();
    if (art === 'kommt') {
      // Heer aus Linealen marschiert auf dem Dorfweg nach rechts zur Schule
      for (var i = 0; i < 7; i++) {
        var sx = Math.round(-30 + t * 26 + i * 14) % 300 - 20;
        linealSoldat(r, sx, GROUND_Y + 2 + (i % 2) * 2, Math.floor(now / 200 + i) % 2);
      }
      // der Graf schwebt von links oben heran und bleibt ueber dem Dach
      var p = Math.min(1, t / 2.4);
      var gx = Math.round(10 + p * 50), gy = Math.round(4 + p * 4 + Math.sin(now / 500) * 1.5);
      ctx.save();
      ctx.scale(2, 2);
      graf(r, gx, gy, false);
      ctx.restore();
    } else {
      // Bann: Arme hoch, gerade Strahlen schiessen nach allen Seiten
      var gx2 = 52, gy2 = 14 + Math.round(Math.sin(now / 400));
      var cx = gx2 * 2 + 24, cy = gy2 * 2 + 10;
      var puls = Math.min(1, t / 1.2);
      for (var k = 0; k < 12; k++) {
        var ang = k / 12 * Math.PI * 2;
        var len = Math.round(30 + 90 * puls);
        ctx.globalAlpha = 0.25 + 0.25 * Math.sin(now / 120 + k);
        for (var d = 14; d < len; d += 2) r.px(cx + Math.round(Math.cos(ang) * d), cy + Math.round(Math.sin(ang) * d), 1, 1, '#d8c8ff');
      }
      ctx.globalAlpha = 0.35 * puls;
      r.ellipse(cx, cy, 20, 20, '#b8a8ff');
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.scale(2, 2);
      graf(r, gx2, gy2, true);
      ctx.restore();
      // vier Siegel steigen auf und ziehen in die vier Himmelsrichtungen davon
      if (t > 1.2) {
        var q = Math.min(1, (t - 1.2) / 2);
        var ziele = [[-90, 20], [90, 20], [-70, 60], [70, 60]];
        for (var s = 0; s < 4; s++) {
          seal(r, Math.round(cx - 2 + ziele[s][0] * q), Math.round(cy + 30 - 40 * q + ziele[s][1] * q * q), 1 - q * 0.5);
        }
      }
    }
  }

  // =========================================================================
  // Titelbild
  // =========================================================================
  // Goldener Parabelbogen ueber den Himmel, der sich langsam zeichnet
  function titleArc(r, now) {
    var ctx = r.getCtx();
    var reveal = Math.min(1, now / 2500);
    for (var x = -100; x <= 100; x++) {
      if ((x + 100) / 200 > reveal) break;
      var y = 126 - Math.round((10000 - x * x) / 10000 * 50);
      ctx.globalAlpha = 0.25;
      r.px(W / 2 + x, y - 1, 1, 3, GOLD);
      ctx.globalAlpha = 1;
      r.px(W / 2 + x, y, 1, 1, '#fff0b0');
    }
    // Funken am Scheitel
    var k = Math.floor(now / 140) % 4;
    ctx.globalAlpha = reveal;
    r.px(W / 2 - 1, 75, 3, 3, GOLD);
    r.px(W / 2, 72 - k, 1, 2, '#ffffff');
    r.px(W / 2, 79 + k, 1, 2, '#ffffff');
    r.px(W / 2 - 4 - k, 76, 2, 1, '#ffffff');
    r.px(W / 2 + 3 + k, 76, 2, 1, '#ffffff');
    ctx.globalAlpha = 1;
  }

  function drawTitleBackdrop(r, now) {
    drawScene(r, now, 'titel', 10);
    titleArc(r, now);
    // Abdunklung unten fuer die Schrift
    var ctx = r.getCtx();
    ctx.globalAlpha = 0.55;
    r.px(0, 150, W, H - 150, '#0a0816');
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // Prolog (neues Spiel): vier Bildseiten mit Erzaehltext
  // =========================================================================
  // graf: 'kommt' = Graf Gerade schwebt mit seinem Lineal-Heer heran,
  //       'bann'  = er spricht seinen Bann (Arme erhoben, Lichtstrahlen)
  var PROLOG = [
    { mood: 'tag', text: 'Es war einmal ein kleines Dorf am Waldrand. In seiner Schule lernten die Kinder, wie Parabeln die Welt formen: den Bogen eines Balls, den Strahl eines Brunnens, das Licht im Leuchtturm.' },
    { mood: 'nacht', graf: 'kommt', text: 'Doch eines Nachts zogen starre, gerade Lichtlinien über den Himmel. Mit ihnen kam Graf Gerade, eine hagere Gestalt aus lauter Kanten, und hinter ihm marschierte ein Heer aus Linealen.' },
    { mood: 'nacht', graf: 'bann', text: '„Nichts in diesem Land soll sich je wieder krümmen!“, rief er. Sein Bann fuhr in die Wesen des Landes, und vier Wächter mussten fortan je eines seiner Siegel tragen.' },
    { mood: 'ruine', text: 'Am Morgen lag die Schule in Trümmern. Vom Grafen fehlte jede Spur, die Lehrerinnen und Lehrer waren verschwunden, und am Schultor hingen vier Siegel aus geraden Linien.' },
    { mood: 'morgen', text: 'Seitdem ist es still im Dorf. Keine Schulglocke, kein Kreidequietschen. Doch heute wachst du auf – und spürst, dass sich etwas ändern wird.' }
  ];
  var prolog = null;   // { page, t, shown, fade, done }
  var TYPE_SPEED = 40; // Zeichen pro Sekunde
  var TEXT_BOX = { x: 6, y: 152, w: 244, h: 66 };

  function startProlog(done) {
    prolog = { page: 0, t: 0, shown: 0, fadeIn: 0, out: -1, done: done };
  }

  function endProlog() {
    var cb = prolog.done;
    prolog = null;
    if (cb) cb();
  }

  function updateProlog(dt, input) {
    var p = prolog;
    p.t += dt;
    p.fadeIn = Math.min(1, p.fadeIn + dt * 2.5);
    if (p.out >= 0) {
      // Uebergang zur naechsten Seite: kurz abblenden
      p.out += dt * 3;
      if (p.out >= 1) {
        if (p.page >= PROLOG.length - 1) { endProlog(); return; }
        p.page++; p.t = 0; p.shown = 0; p.fadeIn = 0; p.out = -1;
      }
      return;
    }
    var len = PROLOG[p.page].text.length;
    var before = Math.floor(p.shown);
    if (p.shown < len) p.shown = Math.min(len, p.shown + TYPE_SPEED * dt);
    if (Math.floor(p.shown) !== before && Math.floor(p.shown) % 3 === 0) Ton.play('blip');
    if (input.pressed('b')) { p.page = PROLOG.length - 1; p.out = 0.99; return; }
    if (input.pressed('a')) {
      if (p.shown < len) p.shown = len;
      else { p.out = 0; Ton.play('seite'); }
    }
  }

  function textBox(r, x, y, w, h) {
    r.px(x + 2, y, w - 4, h, '#1c1828');
    r.px(x, y + 2, w, h - 4, '#1c1828');
    r.px(x + 1, y + 1, w - 2, h - 2, '#1c1828');
    r.px(x + 3, y + 1, w - 6, 1, '#efe4c4');
    r.px(x + 3, y + h - 2, w - 6, 1, '#efe4c4');
    r.px(x + 1, y + 3, 1, h - 6, '#efe4c4');
    r.px(x + w - 2, y + 3, 1, h - 6, '#efe4c4');
  }

  function drawProlog(r, now) {
    var p = prolog;
    var ctx = r.getCtx();
    var pg = PROLOG[p.page];
    drawScene(r, now, pg.mood, p.t);
    if (pg.graf) drawGrafScene(r, now, pg.graf, p.t);
    textBox(r, TEXT_BOX.x, TEXT_BOX.y, TEXT_BOX.w, TEXT_BOX.h);
    // Text Buchstabe fuer Buchstabe (gleicher Umbruch wie im fertigen Text)
    var lines = Font.wrap(pg.text, TEXT_BOX.w - 18);
    var left = Math.floor(p.shown);
    for (var i = 0; i < lines.length && left > 0; i++) {
      var part = lines[i].slice(0, left);
      left -= lines[i].length;
      Font.draw(ctx, part, TEXT_BOX.x + 9, TEXT_BOX.y + 8 + i * Font.LINE, TEXT);
    }
    // Seitenpunkte und Bedienung
    for (var k = 0; k < PROLOG.length; k++) {
      r.px(W / 2 - (PROLOG.length * 8 - 4) / 2 + k * 8, TEXT_BOX.y + TEXT_BOX.h - 8, 4, 2, k === p.page ? GOLD : '#4a4656');
    }
    if (p.shown >= pg.text.length && Math.floor(now / 400) % 2 === 0) {
      r.px(TEXT_BOX.x + TEXT_BOX.w - 14, TEXT_BOX.y + TEXT_BOX.h - 10, 5, 1, GOLD);
      r.px(TEXT_BOX.x + TEXT_BOX.w - 13, TEXT_BOX.y + TEXT_BOX.h - 9, 3, 1, GOLD);
      r.px(TEXT_BOX.x + TEXT_BOX.w - 12, TEXT_BOX.y + TEXT_BOX.h - 8, 1, 1, GOLD);
    }
    if (!Input.isTouch()) Font.draw(ctx, Input.key('b') + ': Überspringen', 6, 4, 'rgba(246,240,226,0.7)');
    // Ein- und Ausblenden
    var a = p.out >= 0 ? p.out : 1 - p.fadeIn;
    if (a > 0) r.px(0, 0, W, H, 'rgba(0,0,0,' + Math.min(1, a) + ')');
  }

  // =========================================================================
  // Ortsnamen-Einblendung
  // =========================================================================
  var AREAS = [
    { name: 'Das Dorf', sub: 'Daheim', screens: ['start', 'ost', 'eltern', 'nachbarin', 'freund', 'laden'] },
    { name: 'Wiesen und Wälder', sub: 'Östlich des Dorfes', screens: ['wiese', 'wald', 'ruine', 'dietl'] },
    { name: 'Die Südküste', sub: 'Südlich des Dorfes', screens: ['felder', 'klippen', 'kueste'] },
    { name: 'Der Stausee', sub: 'Östlich der Küste', screens: ['lagune'] },
    { name: 'Die Wüste', sub: 'Westlich des Dorfes', screens: ['steppe', 'duenen', 'oase'] },
    { name: 'Höhle der Parabeln', sub: 'Das erste Siegel', screens: ['dhalle', 'dmittel', 'draetsel', 'dboss'] },
    { name: 'Der Leuchtturm', sub: 'Das zweite Siegel', screens: ['leingang', 'lmitte', 'llinse', 'lraetsel', 'lboss'] },
    { name: 'Das Wasserkraftwerk', sub: 'Das dritte Siegel', screens: ['weingang', 'wmitte', 'wraetsel', 'wboss'] },
    { name: 'Der Sandtempel', sub: 'Das vierte Siegel', screens: ['seingang', 'smitte', 'splatten', 'sboss'] },
    { name: 'Die zerstörte Schule', sub: 'Graf Gerades Festung', screens: ['klassenzimmer', 'physiksaal', 'turnhalle', 'aula'],
      after: { name: 'Die Schule', sub: 'Frei von jedem Bann' } }
  ];

  function areaOf(screen) {
    for (var i = 0; i < AREAS.length; i++) {
      if (AREAS[i].screens.indexOf(screen) >= 0) return AREAS[i];
    }
    return null;
  }

  var banner = null;       // { name, sub, t }
  var BANNER_TIME = 3.0;

  function showBanner(area, finale) {
    var a = finale && area.after ? area.after : area;
    banner = { name: a.name, sub: a.sub, t: 0 };
  }

  function updateBanner(dt) {
    if (!banner) return;
    banner.t += dt;
    if (banner.t > BANNER_TIME) banner = null;
  }

  function drawBanner(r) {
    if (!banner) return;
    var ctx = r.getCtx();
    var t = banner.t;
    var a = t < 0.4 ? t / 0.4 : (t > BANNER_TIME - 0.6 ? (BANNER_TIME - t) / 0.6 : 1);
    var nameW = Font.width(banner.name) * 2;
    var w = Math.max(nameW, Font.width(banner.sub)) + 40;
    var x = Math.round((W - w) / 2), y = 34;
    ctx.globalAlpha = 0.72 * a;
    r.px(x, y, w, 42, '#0e0c1a');
    ctx.globalAlpha = a;
    // goldene Zierlinien, unten mit kleinem Parabelbogen in der Mitte
    r.px(x + 6, y + 3, w - 12, 1, GOLD);
    r.px(x + 6, y + 38, w / 2 - 16, 1, GOLD);
    r.px(W / 2 + 10, y + 38, w / 2 - 16, 1, GOLD);
    for (var k = -8; k <= 8; k++) r.px(W / 2 + k, y + 38 - Math.round((64 - k * k) / 16), 1, 1, GOLD);
    ctx.save();
    ctx.scale(2, 2);
    Font.draw(ctx, banner.name, Math.round((W / 2 - nameW / 2) / 2), Math.round((y + 7) / 2), TEXT);
    ctx.restore();
    Font.draw(ctx, banner.sub, Math.round((W - Font.width(banner.sub)) / 2), y + 26, GOLD);
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // Siegel-Zwischenszene im Dorf
  // =========================================================================
  // Position der Siegel am Schultor (wie world.js: siegel)
  function sealPos(i) { return { x: 11 * TILE + 3 + i * 7, y: 11 * TILE }; }
  var ORD = ['erste', 'zweite', 'dritte', 'vierte'];
  var REST = ['Noch drei Siegel halten das Tor.', 'Noch zwei Siegel halten das Tor.',
              'Nur noch ein Siegel hält das Tor.', 'Das Schultor ist frei!'];

  // phase: 'glow' (p 0..1, Siegel zittert und gluehet), 'burst' (p 0..1, Splitter)
  function drawSealBreak(r, now, i, phase, p) {
    var pos = sealPos(i);
    var ctx = r.getCtx();
    if (phase === 'glow') {
      var jx = Math.round((hash(Math.floor(now / 40), 3) - 0.5) * 2 * p);
      // pulsierender Lichtschein lenkt den Blick auf das Siegel
      var puls = 0.5 + 0.5 * Math.sin(now / 90);
      ctx.globalAlpha = 0.18 + 0.25 * p * puls;
      r.ellipse(pos.x + 2, pos.y + 2, 9 + Math.round(5 * p), 9 + Math.round(5 * p), '#fff0a0');
      ctx.globalAlpha = 0.3 + 0.3 * p;
      r.ellipse(pos.x + 2, pos.y + 2, 5, 5, '#ffffff');
      ctx.globalAlpha = 1;
      seal(r, pos.x + jx, pos.y, 0.4 + 0.6 * p);
    } else if (phase === 'burst') {
      // Lichtblitz
      if (p < 0.25) {
        ctx.globalAlpha = (0.25 - p) * 3;
        r.px(0, 0, W, H, '#ffffff');
        ctx.globalAlpha = 1;
      }
      // gerade Splitter fliegen auseinander und fallen
      for (var k = 0; k < 14; k++) {
        var ang = hash(k, i + 5) * Math.PI * 2;
        var sp = 18 + hash(i + 5, k) * 30;
        var sx = pos.x + 2 + Math.cos(ang) * sp * p;
        var sy = pos.y + 2 + Math.sin(ang) * sp * p + 40 * p * p;
        ctx.globalAlpha = 1 - p;
        r.px(sx, sy, k % 3 === 0 ? 3 : 1, k % 3 === 0 ? 1 : 3, k % 2 ? GOLD : '#c8a8ff');
      }
      // Ring
      ctx.globalAlpha = Math.max(0, 0.8 - p);
      var rad = Math.round(4 + p * 26);
      for (var a = 0; a < 32; a++) {
        var aa = a / 32 * Math.PI * 2;
        r.px(pos.x + 2 + Math.cos(aa) * rad, pos.y + 2 + Math.sin(aa) * rad * 0.6, 1, 1, '#fff0b0');
      }
      ctx.globalAlpha = 1;
    }
  }

  // Beschriftung oben (wie ein Buch-Untertitel)
  function drawSealCaption(r, i, a) {
    var ctx = r.getCtx();
    var t1 = 'Im Dorf zerbricht das ' + ORD[i] + ' Siegel.';
    var t2 = REST[i];
    ctx.globalAlpha = 0.75 * a;
    r.px(0, 30, W, 30, '#0e0c1a');
    ctx.globalAlpha = a;
    r.px(0, 30, W, 1, GOLD);
    r.px(0, 59, W, 1, GOLD);
    Font.draw(ctx, t1, Math.round((W - Font.width(t1)) / 2), 36, TEXT);
    Font.draw(ctx, t2, Math.round((W - Font.width(t2)) / 2), 47, GOLD);
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // Deine Reise (Merkbuch): Ziel und bisherige Geschichte
  // =========================================================================
  // p = { bosses: { dboss: true, ... }, finale: bool }
  function goal(p) {
    var b = p.bosses || {};
    if (p.finale) return 'Das Land ist frei. An den Steintafeln vor den Dungeons kannst du jederzeit mit neuen Zahlen üben.';
    if (b.sboss) return 'Das Schultor im Dorf steht offen. Betritt die Schule, befreie die Lehrkräfte und stelle Graf Gerade.';
    if (b.wboss) return 'Der Sandsturm westlich des Dorfes hat sich gelegt. Durchquere die Wüste bis zum Sandtempel.';
    if (b.lboss) return 'Das Tor des Wasserkraftwerks ist offen. Folge der Küste nach Osten zum Stausee.';
    if (b.dboss) return 'Der Felsen am Dorfplatz ist fort. Geh nach Süden bis zum Leuchtturm an der Küste.';
    return 'Folge dem Weg vom Dorfplatz nach Osten. Hinter dem Wald liegt an der Ruine die Höhle der Parabeln.';
  }

  var CHRONIK = [
    { key: null, text: 'Graf Gerade hat die Schule zerstört, die Lehrkräfte sind verschwunden. Vier Siegel verschließen das Schultor.' },
    { key: 'dboss', text: 'Höhle: Der Wächter verriet, warum Graf Gerade die Schule zerstörte: Er hasst Parabeln. Das erste Siegel ist gebrochen.' },
    { key: 'lboss', text: 'Leuchtturm: Das Licht brennt wieder. Das zweite Siegel ist gebrochen.' },
    { key: 'wboss', text: 'Kraftwerk: Die Turbinen drehen sich wieder. Das dritte Siegel ist gebrochen.' },
    { key: 'sboss', text: 'Sandtempel: Das letzte Siegel ist gebrochen, das Schultor steht offen.' },
    { key: 'aula', text: 'Schule: Graf Gerade war das alte Tafellineal. Die Lehrerinnen und Lehrer sind frei.' }
  ];

  function chronik(p) {
    var b = p.bosses || {};
    return CHRONIK.filter(function (c) { return !c.key || b[c.key]; }).map(function (c) { return c.text; });
  }

  return {
    drawTitleBackdrop: drawTitleBackdrop,
    startProlog: startProlog,
    updateProlog: updateProlog,
    drawProlog: drawProlog,
    isPrologActive: function () { return !!prolog; },
    areaOf: areaOf,
    showBanner: showBanner,
    updateBanner: updateBanner,
    drawBanner: drawBanner,
    hideBanner: function () { banner = null; },
    drawSealBreak: drawSealBreak,
    drawSealCaption: drawSealCaption,
    goal: goal,
    chronik: chronik
  };
})();
