// pause.js: Pausenmenü am PC (Esc beim freien Laufen)
// Zeigt die Tastenbelegung als Übersicht, dazu Ton und Merkbuch.
// K, L oder Esc schließen das Menü, O öffnet das Merkbuch (main.js),
// T schaltet den Ton (input.js). Solange es offen ist, steht das Spiel.
var Pause = (function () {
  'use strict';

  var active = false;
  var BOX = { x: 28, y: 18, w: 200, h: 188 };

  // Übersicht: Taste, Bedeutung
  var ROWS = [
    ['WASD', 'oder Pfeiltasten: laufen'],
    ['K', 'reden, öffnen, bestätigen'],
    ['L', 'zurück, abbrechen'],
    ['O', 'Merkbuch auf/zu'],
    ['P', 'Schwert einsetzen'],
    ['T', 'Ton an/aus'],
    ['Esc', 'Pausenmenü']
  ];

  function open() { active = true; }
  function close() { active = false; }

  function update(input) {
    if (!active) return;
    if (input.pressed('a') || input.pressed('b') || input.pressed('menu')) close();
  }

  function draw(r) {
    if (!active) return;
    var ctx = r.getCtx();
    var b = BOX;
    // Abblenden und Box mit Rahmen (wie Merkbuch und Aufgabenbox)
    r.px(0, 0, Render.WIDTH, Render.HEIGHT, 'rgba(10,8,16,0.55)');
    r.px(b.x + 2, b.y, b.w - 4, b.h, '#1c1828');
    r.px(b.x, b.y + 2, b.w, b.h - 4, '#1c1828');
    r.px(b.x + 1, b.y + 1, b.w - 2, b.h - 2, '#1c1828');
    r.px(b.x + 3, b.y + 1, b.w - 6, 1, '#efe4c4');
    r.px(b.x + 3, b.y + b.h - 2, b.w - 6, 1, '#efe4c4');
    r.px(b.x + 1, b.y + 3, 1, b.h - 6, '#efe4c4');
    r.px(b.x + b.w - 2, b.y + 3, 1, b.h - 6, '#efe4c4');

    Font.draw(ctx, 'Pause', b.x + 10, b.y + 8, '#f0c040');
    Font.draw(ctx, 'Steuerung', b.x + 10, b.y + 24, '#8a8496');

    // Tastenspalte rechtsbündig an einer gemeinsamen Kante, Text dahinter
    var col = b.x + 44;
    for (var i = 0; i < ROWS.length; i++) {
      var y = b.y + 38 + i * 15;
      var label = ROWS[i][0];
      var w = Math.max(9, Font.width(label) + 4);
      Hud.keyCap(r, col - w, y, label);
      var text = ROWS[i][1];
      if (label === 'T') text += ' (jetzt ' + (Ton.isOn() ? 'an' : 'aus') + ')';
      Font.draw(ctx, text, col + 5, y + 2, '#f6f0e2');
    }
    Font.draw(ctx, 'Geht auch: Enter, Leertaste, Rücktaste', b.x + 10, b.y + 146, '#8a8496');

    // Fußzeile: was jetzt geht
    var fy = b.y + b.h - 22;
    var x = b.x + 10;
    x += Hud.keyLabel(r, x, fy, 'K', 'weiterspielen') + 10;
    Hud.keyLabel(r, x, fy, 'O', 'Merkbuch');
  }

  return {
    open: open,
    close: close,
    update: update,
    draw: draw,
    isActive: function () { return active; }
  };
})();
