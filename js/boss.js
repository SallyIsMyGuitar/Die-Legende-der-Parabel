// boss.js: Bosse der Dungeons - je Boss-Raum eine feste Instanz
// Boss.register(raum, def) meldet einen Boss mit Herzpunkten, Position und
// Zeichnung an (raum = Boss-Raum, z. B. 'dboss'). Boss.of(raum) liefert die
// Instanz mit den bekannten Methoden (startFight, damage, die, draw ...).
// Jede richtige Antwort kostet den Boss ein Herz, das Schwert wirkt bei
// Bossen nicht. Nach dem Sieg oeffnet sich das Tor.
var Boss = (function () {
  'use strict';

  var byRoom = {};   // Raum -> Instanz

  // Kleines Herz: gefuellt oder leer (Form, nicht nur Farbe)
  function heart(r, cx, cy, full) {
    var col = full ? '#e8344a' : '#55506a';
    r.px(cx - 2, cy, 2, 2, col);
    r.px(cx + 1, cy, 2, 2, col);
    r.px(cx - 2, cy + 2, 5, 1, col);
    r.px(cx - 1, cy + 3, 3, 1, col);
    r.px(cx, cy + 4, 1, 1, col);
  }

  // Eine Instanz: Herzpunkte, Besiegt-Animation und Zeichnung aus def.
  // def = { maxHp, x, y, cx, cy, hearts: {x, y}, drawLiving(r, def, inst, now, alpha),
  //         drawDying(r, def, inst, now) }
  //   x, y   = linke obere Ecke der Zeichnung
  //   cx, cy = Mittelpunkt fuer Beruehrung und Rueckstoss
  function create(def) {
    var hp = def.maxHp;
    var defeated = false;
    var revanche = false;    // Schattenbild im Wiederholungsmodus (defeated bleibt true)
    var fighting = false;
    var dieT = 0;            // Startzeit der Besiegt-Animation

    var inst = {
      def: def,

      startFight: function () { fighting = true; },
      // Richtige Antwort: ein Herz weg, Restherz bleibt
      damage: function () { hp = Math.max(0, hp - 1); fighting = hp > 0; return hp; },
      // Wievielte Aufgabe ist dran (0 bis maxHp - 1)
      index: function () { return def.maxHp - hp; },
      die: function () { fighting = false; revanche = false; defeated = true; dieT = performance.now(); },
      isFighting: function () { return fighting; },
      // Schon einmal besiegt? (Tore, Raum und Geschichte haengen daran)
      isDefeated: function () { return defeated; },
      // Steht der Boss gerade zum Kampf bereit (erster Kampf oder Revanche)?
      isActive: function () { return !defeated || revanche; },
      isRevanche: function () { return revanche; },
      // Wiederholung: ein Schattenbild mit vollen Herzen erscheint
      startRevanche: function () { revanche = true; hp = def.maxHp; fighting = false; },
      // Startzeit der Besiegt-Animation (fuer die Zeichnung der Instanz)
      dieStart: function () { return dieT; },
      // Spielstand laden: n Aufgaben dieses Bosses sind schon richtig beantwortet
      setIndex: function (n) { if (inst.isActive() && n > 0 && n < def.maxHp) hp = def.maxHp - n; },
      // Spielstand laden: Boss ist schon besiegt (ohne Animation)
      setDefeated: function () { hp = 0; defeated = true; revanche = false; fighting = false; dieT = 0; },

      // Herzleiste unter dem Boss (Position aus def.hearts)
      drawHearts: function (r, alpha) {
        var ctx = r.getCtx();
        if (alpha !== undefined) ctx.globalAlpha = alpha;
        for (var i = 0; i < def.maxHp; i++) {
          heart(r, def.hearts.x + i * 7, def.hearts.y, i < hp);
        }
        if (alpha !== undefined) ctx.globalAlpha = 1;
      },

      // Alles zusammen: lebend, im Kampf mit Herzen, oder beim Zerfallen
      draw: function (r, now) {
        if (!inst.isActive()) {
          if (now - dieT < 1500) def.drawDying(r, def, inst, now);
          return;
        }
        def.drawLiving(r, def, inst, now, revanche ? 0.7 : undefined);
        inst.drawHearts(r);
      }
    };
    return inst;
  }

  function register(room, def) {
    byRoom[room] = create(def);
    return byRoom[room];
  }

  // Instanz im Boss-Raum (null, wenn der Raum keinen Boss hat)
  function of(room) {
    return byRoom[room] || null;
  }

  // Alle Instanzen durchgehen (fuer das Speichern)
  function each(fn) {
    var rooms = Object.keys(byRoom);
    for (var i = 0; i < rooms.length; i++) fn(rooms[i], byRoom[rooms[i]]);
  }

  return { register: register, of: of, each: each };
})();

// --- Waechter der Hoehle der Parabeln (Dungeon 1, Raum 'dboss') ------------
// Schwebende Statue: dunkler Stein, leuchtende Augen, Parabel auf der Brust.
// Zeichnung und Werte entsprechen dem urspruenglichen Boss der Hoehle.
(function () {
  'use strict';

  var X = 102, Y = 60;     // linke obere Ecke; Bildmitte (112, 72), Mitte (112, 74)

  // Schwebe-Statue (hp = restliche Herzen, alpha = Abblenden beim Zerfallen)
  function drawLiving(r, def, inst, now, alpha) {
    var ctx = r.getCtx();
    var hp = def.maxHp - inst.index();
    var bob = Math.round(Math.sin(now / 500) * 2);
    var x = X, y = Y + bob;
    if (alpha !== undefined) ctx.globalAlpha = alpha;

    // Schatten auf dem Hoehlenboden
    ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * 0.35;
    r.ellipse(112, 90, 12, 3, '#000000');
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;

    // Arme aus Stein
    r.px(x - 3, y + 8, 5, 13, '#3a3546');
    r.px(x + 18, y + 8, 5, 13, '#3a3546');
    r.px(x - 3, y + 8, 5, 1, '#524c60');
    r.px(x + 18, y + 8, 5, 1, '#524c60');

    // Kopf mit leuchtenden Augen
    r.px(x + 5, y, 10, 8, '#5a5468');
    r.px(x + 5, y, 10, 1, '#6e6880');
    r.px(x + 6, y + 7, 8, 1, '#3e3a4a');
    var eye = hp > 1 ? '#6ae0f0' : hp === 1 ? '#e8443a' : '#55506a';
    r.px(x + 6, y + 3, 2, 2, eye);
    r.px(x + 12, y + 3, 2, 2, eye);
    r.px(x + 6, y + 3, 1, 1, '#d8f8ff');
    r.px(x + 12, y + 3, 1, 1, '#d8f8ff');

    // Rumpf
    r.px(x + 2, y + 8, 16, 13, '#4a4456');
    r.px(x + 2, y + 8, 16, 1, '#5e5870');
    r.px(x + 3, y + 9, 2, 4, '#5e5870');

    // Parabel-Glyphe auf der Brust (goldene Kurve)
    for (var i = -3; i <= 3; i++) {
      r.px(x + 10 + i, y + 17 - Math.round(i * i * 0.5), 1, 1, '#f0c040');
    }

    // Risse je nach erlittenem Schaden
    if (hp <= 2) {
      r.px(x + 13, y + 10, 1, 4, '#2c2838');
      r.px(x + 14, y + 13, 1, 3, '#2c2838');
    }
    if (hp === 1) {
      r.px(x + 5, y + 12, 3, 1, '#2c2838');
      r.px(x + 7, y + 13, 1, 4, '#2c2838');
      r.px(x + 11, y + 17, 4, 1, '#2c2838');
    }

    // Schwebender Unterbau, nach unten schmaler werdend
    r.px(x + 4, y + 21, 12, 3, '#3e3a4a');
    r.px(x + 6, y + 24, 8, 2, '#332f40');
    r.px(x + 8, y + 26, 4, 1, '#332f40');

    ctx.globalAlpha = 1;
  }

  // Besiegt-Animation: Statue sackt ab und zerfaellt in Staub und Stein
  function drawDying(r, def, inst, now) {
    var t = (now - inst.dieStart()) / 1000;
    if (t > 1.4) return;
    var ctx = r.getCtx();
    var p = Math.min(1, t / 1.2);
    drawLiving(r, def, inst, inst.dieStart() + 1, Math.max(0, 1 - p));   // einfrieren, abblenden
    // Staubwolke, die nach oben zieht
    ctx.globalAlpha = Math.max(0, 0.7 - p * 0.7);
    for (var i = 0; i < 5; i++) {
      var wx = 96 + i * 8 + Math.sin(i * 2) * 3;
      var wy = 78 - p * 24 + Math.cos(i * 3) * 4;
      r.ellipse(wx, wy, 4 + p * 3, 3 + p * 2, '#cfc8d8');
    }
    ctx.globalAlpha = 1;
  }

  Boss.register('dboss', {
    maxHp: 3,          // eine feste Aufgabe = ein Herz
    x: X, y: Y,        // linke obere Ecke der Zeichnung (Rueckstoss)
    cx: 112, cy: 74,   // Bildmitte fuer die Beruehrung
    hearts: { x: 100, y: 94 },
    drawLiving: drawLiving,
    drawDying: drawDying
  });
})();

// --- Waechter des Turms, die Laterne des Leuchtturms (Dungeon 2, 'lboss') ---
// Schwebende Laterne: dunkles Gestell, warmes Glas, im Kern die Flamme,
// die nach dem Sieg in den Spiegel zurueckkehrt und den Turm wieder entzuendet.
(function () {
  'use strict';

  var X = 102, Y = 60;     // linke obere Ecke; Bildmitte (112, 72), Punkte (112, 74)

  function drawLiving(r, def, inst, now, alpha) {
    var ctx = r.getCtx();
    var hp = def.maxHp - inst.index();
    var bob = Math.round(Math.sin(now / 500) * 2);
    var x = X, y = Y + bob;
    if (alpha !== undefined) ctx.globalAlpha = alpha;

    // warmer Lichtschein auf den Boden unter der Laterne
    ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * (0.16 + 0.04 * (Math.floor(now / 200) % 2));
    r.ellipse(112, 92, 16, 5, '#f0b050');
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;

    // Aufhaengung und Ring
    r.px(x + 10, y - 4, 1, 6, '#3a3644');
    r.px(x + 8, y, 8, 2, '#4a4456');

    // Laternenkoerper: dunkles Gestell mit warmem Glas (dunkelt bei Schaden)
    r.px(x + 5, y + 2, 14, 18, '#3a3644');
    var glas = hp > 1 ? '#f6c04a' : '#e08a3a';
    var kern = hp > 1 ? '#f8e88a' : '#f0b050';
    r.px(x + 7, y + 4, 10, 14, glas);
    r.px(x + 9, y + 7, 6, 8, kern);
    // flackernde Flamme im Kern
    var fl = Math.floor(now / 120) % 3;
    r.px(x + 11 + Math.floor(fl / 2), y + 9, 2, 4, '#ffffff');
    // Stege des Gestells
    r.px(x + 5, y + 8, 14, 1, '#3a3644');
    r.px(x + 5, y + 14, 14, 1, '#3a3644');
    r.px(x + 11, y + 2, 1, 18, '#3a3644');
    // Dach und Fuss
    r.px(x + 6, y + 1, 12, 1, '#4a4456');
    r.px(x + 6, y + 20, 12, 1, '#4a4456');

    // Risse im Glas je nach erlittenem Schaden
    if (hp <= 2) {
      r.px(x + 8, y + 5, 1, 5, '#2c2838');
      r.px(x + 9, y + 9, 2, 1, '#2c2838');
    }
    if (hp === 1) {
      r.px(x + 14, y + 12, 1, 4, '#2c2838');
      r.px(x + 12, y + 16, 3, 1, '#2c2838');
    }

    ctx.globalAlpha = 1;
  }

  // Besiegt-Animation: Das Licht loest sich, Funken regnen nach unten
  function drawDying(r, def, inst, now) {
    var t = (now - inst.dieStart()) / 1000;
    if (t > 1.4) return;
    var ctx = r.getCtx();
    var p = Math.min(1, t / 1.2);
    drawLiving(r, def, inst, inst.dieStart() + 1, Math.max(0, 1 - p));   // einfrieren, abblenden
    // goldene Funken, die nach unten ziehen
    ctx.globalAlpha = Math.max(0, 0.8 - p * 0.8);
    for (var i = 0; i < 7; i++) {
      var fx = 96 + i * 6 + (i % 2) * 3;
      var fy = 66 + p * 30 + Math.sin(i * 3 + p * 4) * 3;
      r.px(fx, fy, 1, 1, '#fff2a0');
      r.px(fx - 1, fy, 1, 1, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  Boss.register('lboss', {
    maxHp: 3,          // eine feste Aufgabe = ein Herz
    x: X, y: Y,        // linke obere Ecke der Zeichnung (Rueckstoss)
    cx: 112, cy: 74,   // Bildmitte fuer die Beruehrung
    hearts: { x: 100, y: 94 },
    drawLiving: drawLiving,
    drawDying: drawDying
  });
})();

// --- Waechter des Kraftwerks, das Turbinenrad (Dungeon 3, 'wboss') --------
// Schwebendes Turbinenrad mit gebogenen Schaufeln. Im Bann des Grafen ruckelt
// es nur stockend; nach dem Sieg dreht es frei und loest sich in Gischt auf.
(function () {
  'use strict';

  var X = 100, Y = 58;     // linke obere Ecke; Bildmitte (112, 72), Punkte (112, 74)
  var CX = 112, CY = 72;   // Nabe

  // Ein Pixelpunkt (ganzzahlig, damit die Pixel scharf bleiben)
  function dot(r, x, y, w, col) { r.px(Math.round(x), Math.round(y), w, w, col); }

  // Rad zeichnen: Drehwinkel ang, hp fuer Risse und Augenfarbe
  function wheel(r, ang, hp, bob) {
    var cy = CY + bob, i, k;
    // Gehaeusering (Stahl)
    for (k = 0; k < 48; k++) {
      var a = k / 48 * Math.PI * 2;
      dot(r, CX + Math.cos(a) * 12, cy + Math.sin(a) * 12, 2, '#4a5260');
      dot(r, CX + Math.cos(a) * 11, cy + Math.sin(a) * 11, 1, '#8a94a4');
    }
    // sechs gebogene Schaufeln (wie Parabelboegen)
    for (i = 0; i < 6; i++) {
      var base = ang + i / 6 * Math.PI * 2;
      for (k = 0; k <= 8; k++) {
        var rad = 3 + k;
        var a2 = base + k * k * 0.012;   // Kruemmung nimmt nach aussen zu
        dot(r, CX + Math.cos(a2) * rad, cy + Math.sin(a2) * rad, 2, k > 6 ? '#c8d4e0' : '#9aa8b8');
      }
    }
    // Nabe mit Augen
    r.ellipse(CX, cy, 4, 4, '#3a4250');
    r.ellipse(CX, cy, 3, 3, '#6a7888');
    var eye = hp > 1 ? '#6ae0f0' : '#e8443a';
    r.px(CX - 2, cy - 1, 1, 2, eye);
    r.px(CX + 1, cy - 1, 1, 2, eye);
    // Risse bei Schaden
    if (hp <= 2) { r.px(CX + 6, cy - 9, 1, 4, '#2a2e36'); r.px(CX + 7, cy - 6, 2, 1, '#2a2e36'); }
    if (hp === 1) { r.px(CX - 9, cy + 4, 4, 1, '#2a2e36'); r.px(CX - 6, cy + 5, 1, 3, '#2a2e36'); }
  }

  function drawLiving(r, def, inst, now, alpha) {
    var ctx = r.getCtx();
    var hp = def.maxHp - inst.index();
    var bob = Math.round(Math.sin(now / 500) * 2);
    var a0 = alpha === undefined ? 1 : alpha;
    // Wasserschein auf dem Boden
    ctx.globalAlpha = a0 * (0.2 + 0.05 * (Math.floor(now / 250) % 2));
    r.ellipse(112, 92, 16, 5, '#8ad8e8');
    ctx.globalAlpha = a0;
    // stockende Drehung: ein kurzer Ruck alle 0,8 s (der Bann haelt das Rad fest)
    var step = Math.floor(now / 800);
    var ang = step * 0.35 + Math.min(1, (now % 800) / 120) * 0.35;
    wheel(r, ang, hp, bob);
    ctx.globalAlpha = 1;
  }

  // Besiegt-Animation: Das Rad dreht frei immer schneller, blendet aus,
  // Wassertropfen spruehen in Boegen davon
  function drawDying(r, def, inst, now) {
    var t = (now - inst.dieStart()) / 1000;
    if (t > 1.4) return;
    var ctx = r.getCtx();
    var p = Math.min(1, t / 1.2);
    ctx.globalAlpha = Math.max(0, 1 - p);
    wheel(r, t * t * 12, 1, 0);
    ctx.globalAlpha = Math.max(0, 0.8 - p * 0.8);
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2;
      var d = 6 + p * 20;
      r.ellipse(CX + Math.cos(a) * d, CY + Math.sin(a) * d + p * p * 10, 1, 1, '#b8e0f0');
    }
    ctx.globalAlpha = 1;
  }

  Boss.register('wboss', {
    maxHp: 3,          // eine feste Aufgabe = ein Herz
    x: X, y: Y,        // linke obere Ecke der Zeichnung (Rueckstoss)
    cx: 112, cy: 74,   // Bildmitte fuer die Beruehrung
    hearts: { x: 100, y: 94 },
    drawLiving: drawLiving,
    drawDying: drawDying
  });
})();

// ---Waechter des Sandtempels, die goldene Sanduhr (Dungeon 4, 'sboss') -------
// Schwebende Sanduhr aus Gold: im oberen Glas der gerade Sand, unten waechst
// der Bannhaufe. Nach dem Sieg rieselt der Sand in sanften Boegen.
(function () {
  'use strict';

  var X = 102, Y = 60;     // linke obere Ecke; Bildmitte (112, 72), Punkte (112, 74)

  function drawLiving(r, def, inst, now, alpha) {
    var ctx = r.getCtx();
    var hp = def.maxHp - inst.index();
    var bob = Math.round(Math.sin(now / 500) * 2);
    var x = X, y = Y + bob;
    if (alpha !== undefined) ctx.globalAlpha = alpha;

    // warmer Lichtschein auf dem Tempelboden
    ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * (0.16 + 0.04 * (Math.floor(now / 250) % 2));
    r.ellipse(112, 92, 16, 5, '#f0b050');
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;

    // Augen ueber dem oberen Glas
    var eye = hp > 1 ? '#6ae0f0' : '#e8443a';
    r.px(x + 6, y + 1, 2, 2, eye);
    r.px(x + 16, y + 1, 2, 2, eye);

    // Rahmen der Sanduhr: zwei Kegelstummel aus Gold
    var gold = hp > 1 ? '#e8c04a' : '#c89838';
    var hell = hp > 1 ? '#f8e088' : '#e0b858';
    // oberes Glas
    r.px(x + 4, y + 3, 16, 2, gold);
    r.px(x + 5, y + 5, 14, 2, hell);
    r.px(x + 7, y + 7, 10, 2, gold);
    r.px(x + 9, y + 9, 6, 1, hell);
    // Hals
    r.px(x + 11, y + 10, 2, 3, gold);
    // unteres Glas (mehr Sand je nach restlichen Herzen)
    r.px(x + 9, y + 13, 6, 1, hell);
    r.px(x + 7, y + 14, 10, 2, gold);
    r.px(x + 5, y + 16, 14, 3, hell);
    r.px(x + 4, y + 19, 16, 3, gold);
    // Sand: oben weniger, unten mehr (Sand fliesst pro verlorener Aufgabe)
    var oben = hp, unten = def.maxHp - hp + 2;
    for (var i = 0; i < oben; i++) r.px(x + 6 + i * 2, y + 5, 1, 1, '#f6e8c0');
    for (var j = 0; j < unten; j++) r.px(x + 6 + j * 2, y + 16, 1, 2, '#f6e8c0');
    // fallender Sandfaden im Hals
    var fl = Math.floor(now / 150) % 2;
    r.px(x + 11, y + 12 + fl, 2, 1, '#f6e8c0');
    // Risse im Gold bei Schaden
    if (hp <= 2) r.px(x + 7, y + 8, 1, 4, '#8a6434');
    if (hp === 1) r.px(x + 15, y + 15, 1, 5, '#8a6434');

    ctx.globalAlpha = 1;
  }

  // Besiegt-Animation: Die Sanduhr dreht sich, der Sand rieselt in Boegen davon
  function drawDying(r, def, inst, now) {
    var t = (now - inst.dieStart()) / 1000;
    if (t > 1.4) return;
    var ctx = r.getCtx();
    var p = Math.min(1, t / 1.2);
    drawLiving(r, def, inst, inst.dieStart() + 1, Math.max(0, 1 - p));   // einfrieren, abblenden
    // Sandkoerner ziehen in sanften Boegen davon
    ctx.globalAlpha = Math.max(0, 0.8 - p * 0.8);
    for (var i = 0; i < 8; i++) {
      var sx = 100 + i * 4;
      var sy = 66 + p * 28 + Math.sin(i + p * 5) * 5 * p;
      r.px(sx, sy, 1, 1, '#f6e8c0');
      r.px(sx + 1, sy + 1, 1, 1, '#e8c04a');
    }
    ctx.globalAlpha = 1;
  }

  Boss.register('sboss', {
    maxHp: 3,          // eine feste Aufgabe = ein Herz
    x: X, y: Y,        // linke obere Ecke der Zeichnung (Rueckstoss)
    cx: 112, cy: 74,   // Bildmitte fuer die Beruehrung
    hearts: { x: 100, y: 94 },
    drawLiving: drawLiving,
    drawDying: drawDying
  });
})();

// ---Graf Gerade, der Endboss der zerstoerten Schule (Dungeon 5, 'aula') -----
// Hagerer Graf aus kantigen, geraden Linien: Lineal-Mantel, eckige Krone.
// Kein Kreis, keine Kurve - nur Stufen und Kanten. Vier Herzen, vier Fragen.
// Im Bann zeichnet er gerade Lichtlinien in den Raum; beim Sieg biegen sich
// seine Linien zu Parabeln und der Graf zersplittert.
(function () {
  'use strict';

  var X = 102, Y = 60;     // linke obere Ecke; Bildmitte (112, 72), Punkte (112, 74)

  // Gehrock aus geraden Trapezen per Treppenstufen (keine schwingende Kurve)
  function stepLine(r, x0, y0, dx, dy, col) {
    var n = Math.max(Math.abs(dx), Math.abs(dy));
    for (var i = 0; i <= n; i++) {
      r.px(x0 + Math.round(dx * i / n), y0 + Math.round(dy * i / n), 1, 1, col);
    }
  }

  function drawLiving(r, def, inst, now, alpha) {
    var ctx = r.getCtx();
    var hp = def.maxHp - inst.index();
    var bob = Math.round(Math.sin(now / 500) * 2);
    var x = X, y = Y + bob;
    if (alpha !== undefined) ctx.globalAlpha = alpha;

    // kalter Lichtschein auf dem Fussboden der Aula
    ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * (0.14 + 0.04 * (Math.floor(now / 220) % 2));
    r.ellipse(112, 92, 16, 5, '#b8c8f8');
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;

    // Lineal-Mantel: zwei gerade Trapeze
    var mantel = hp > 2 ? '#2e3a5a' : '#26304c';
    stepLine(r, x + 2, y + 10, 6, 14, mantel);       // linke Mantelkante
    stepLine(r, x + 20, y + 10, -6, 14, mantel);     // rechte Mantelkante
    r.px(x + 8, y + 9, 8, 16, mantel);
    r.px(x + 8, y + 24, 1, 2, mantel);
    r.px(x + 15, y + 24, 1, 2, mantel);
    r.px(x + 2, y + 24, 20, 1, '#3e4a6c');          // Mantelsaum
    r.px(x + 11, y + 10, 2, 14, '#1c2438');         // Mantelmitte
    // Lineal-Skala auf dem Mantel (Striche wie auf einem Lineal)
    for (var s = 0; s < 5; s++) r.px(x + 4, y + 12 + s * 3, 2, 1, '#8a94b4');
    for (var s2 = 0; s2 < 5; s2++) r.px(x + 18, y + 12 + s2 * 3, 2, 1, '#8a94b4');

    // Kopf: eckiges Gesicht
    r.px(x + 7, y + 2, 10, 8, '#e0d8c8');
    r.px(x + 7, y + 2, 10, 1, '#f0eadc');
    r.px(x + 8, y + 4, 2, 2, hp > 1 ? '#3a4a74' : '#e8443a');   // Augen
    r.px(x + 14, y + 4, 2, 2, hp > 1 ? '#3a4a74' : '#e8443a');
    r.px(x + 9, y + 8, 6, 1, '#8a8072');            // strenger Mund, gerade

    // eckige Krone aus Zacken
    r.px(x + 5, y + 1, 14, 1, '#f0c040');
    r.px(x + 6, y, 2, 1, '#f0c040');
    r.px(x + 10, y - 1, 2, 2, '#f0c040');
    r.px(x + 14, y, 2, 1, '#f0c040');
    r.px(x + 6, y, 1, 1, '#f8e088');
    r.px(x + 10, y - 1, 1, 1, '#f8e088');
    r.px(x + 14, y, 1, 1, '#f8e088');

    // Arme: gestreckte, winklig abgesetzte Aermel
    r.px(x, y + 11, 7, 3, mantel);
    r.px(x - 3, y + 13, 3, 2, '#1c2438');           // linke Hand
    r.px(x + 15, y + 11, 7, 3, mantel);
    r.px(x + 19, y + 13, 3, 2, '#1c2438');           // rechte Hand

    // Risse im Bann: je verlorener Frage mehr gerade Lichtlinien am Koerper
    var risse = def.maxHp - hp;
    for (var l = 0; l < risse; l++) {
      stepLine(r, x + 3 + l * 5, y + 24, 3, -5, '#b8c8f8');
    }

    ctx.globalAlpha = 1;
  }

  // Besiegt-Animation: Die geraden Linien biegen sich zu Parabeln, der Graf
  // zersplittert in Splitter, die in Bogen davonziehen
  function drawDying(r, def, inst, now) {
    var t = (now - inst.dieStart()) / 1000;
    if (t > 1.4) return;
    var ctx = r.getCtx();
    var p = Math.min(1, t / 1.2);
    drawLiving(r, def, inst, inst.dieStart() + 1, Math.max(0, 1 - p));   // einfrieren, abblenden
    ctx.globalAlpha = Math.max(0, 0.85 - p * 0.85);
    // Seine Linien werden zu Parabeln: leuchtende Boegen ueber der Stelle
    for (var b = 0; b < 3; b++) {
      for (var o = -10; o <= 10; o++) {
        var oyy = 70 - b * 6 - p * 10 - Math.round(o * o / 10);
        r.px(112 + o + b * 2, oyy, 1, 1, b === 0 ? '#f8e0a0' : '#b8c8f8');
      }
    }
    // Splitter: gerade Stuecke fliegen in Bogen davon
    for (var i = 0; i < 7; i++) {
      var sx = 100 + i * 6 + Math.sin(i * 2 + p * 6) * 4 * p;
      var sy = 62 + p * 34 - Math.sin(p * 3 + i) * 6;
      r.px(Math.round(sx), Math.round(sy), 2, 1, '#d8d8e8');
    }
    ctx.globalAlpha = 1;
  }

  Boss.register('aula', {
    maxHp: 4,          // eine feste Aufgabe = ein Herz (vier Fragen des Grafen)
    x: X, y: Y,        // linke obere Ecke der Zeichnung (Rueckstoss)
    cx: 112, cy: 74,   // Bildmitte fuer die Beruehrung
    hearts: { x: 96, y: 94 },
    drawLiving: drawLiving,
    drawDying: drawDying
  });
})();
