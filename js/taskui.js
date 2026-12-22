// taskui.js: Aufgabenbox - pausiert das Spiel und stellt eine Aufgabe
// Strukturierte Eingabefelder, Zahlenblock für Touch und Maus.
// Kampf und Rätsel-Truhe (mit Rückmeldung): Jede Antwort beendet die Aufgabe.
//   Richtig = Haken, Box blendet aus, danach Besiegt-Animation (main.js).
//   Falsch  = Kreuz, Box blendet aus, danach Herzverlust mit Blinken (main.js).
//   Ab dem 2. Versuch steht der Hinweis gleich dabei; ist der 3. Versuch
//   (oder das letzte Herz) falsch, wird vorher die Lösung gezeigt, bis man
//   sie mit A/OK (oder Tippen in die Box) bestätigt.
//   Passt die falsche Antwort zu einem typischen Fehler (fehler.js), steht
//   die Rückmeldung dazu ebenfalls bis zur Bestätigung da.
// Probeaufgabe (Testseite, ohne Rückmeldung): gestufte Fehler in der Box,
//   2. Fehler = Hinweis, 3. Fehler = Lösung.
// Richtig/falsch nie nur über Farbe: grüner Haken bzw. rotes Kreuz.
var TaskUi = (function () {
  'use strict';

  var BOX = { x: 6, y: 24, w: 244, h: 194 };
  var FEEDBACK_TIME = 1.2;    // Sekunden für Haken/Kreuz
  var SOLUTION_MIN = 0.6;     // Lösung steht mindestens so lange, dann weiter mit A/OK
  var TITLE_RED = '#ff7a85';  // Titel „Lösung:“ (Kontrast ca. 6,9 : 1 zum Box-Hintergrund)

  var active = false;
  var task = null;            // aktuelle Aufgabe (aus tasks.js)
  var values = [];            // Eingabe je Feld als Zeichenkette
  var fieldIndex = 0;         // aktives Eingabefeld
  var graphVals = { a: 1, xs: 0, ys: 0 }; // eingestellte Parabel (Graph-Modus)
  var graphSel = 0;           // gewählter Parameter im Graph-Modus
  var choiceSel = 0;          // gewählte Option im Auswahl-Modus (A bis D)
  var errors = 0;             // Fehlerzähler für die Stufen
  var hintShown = false;
  var formMsg = null;         // Hinweis bei unvollständiger Eingabe: { field, text } oder null
  var phase = 'input';        // 'input' | 'right' | 'wrong' | 'solution'
  var phaseTime = 0;
  var fehlerText = null;      // Rückmeldung zum typischen Fehler (Phase 'wrong') oder null
  var onResult = null;        // Rueckmeldung fuer den Kampf: (geloest, fehler, joker)
  var abortable = false;      // true = mit B abbrechbar (freiwilliges Raetsel)
  var bossMode = false;       // Bosskampf: das Schwert wirkt hier nicht
  var attempt = 1;            // wievielter Versuch an dieser Stelle (Kampf/Truhe)
  var heartsBefore = Hud.getHearts();   // Herzen vor der Probeaufgabe (werden danach wiederhergestellt)
  var closing = null;         // Ausblenden: { t, solved, joker } oder null
  var prevDirs = {};          // vorheriger Zustand der Richtungstasten

  // Links/Rechts wie A/B genau einmal pro Tastendruck auswerten
  function pressedDir(input, dir) {
    var now = input.isDown(dir);
    var once = now && !prevDirs[dir];
    prevDirs[dir] = now;
    return once;
  }

  // Zahlenblock: 4 Spalten, letzte Spalte mit Sondertasten
  var KEYS = [
    ['7', '8', '9', 'C'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', ','],
    ['0', '<', 'OK', '']
  ];
  var KEY_W = 30, KEY_H = 16, GAP = 2;
  var PAD_X = Math.floor((Render.WIDTH - (KEY_W * 4 + GAP * 3)) / 2);
  var PAD_Y = 128;

  function keyRect(row, col) {
    return {
      x: PAD_X + col * (KEY_W + GAP),
      y: PAD_Y + row * (KEY_H + GAP),
      w: KEY_W, h: KEY_H
    };
  }

  function fieldRect(i) {
    var n = task.felder.length;
    var w = 42, gap = 10;
    var total = n * w + (n - 1) * gap;
    var x = Math.floor((Render.WIDTH - total) / 2) + i * (w + gap);
    return { x: x, y: 84, w: w, h: 18 };
  }

  // --- Graph-Modus: Parabel mit Plus/Minus-Tasten einstellen ---------------
  // y = 76: Platz für zwei Fragezeilen plus die Zeile mit der Live-Formel.
  // Beide Achsen haben dieselbe Einheit (10 Pixel), damit die Parabel ihre
  // richtige Form hat; sichtbar sind x von -7 bis 7 und y von -5 bis 5.
  var GRAPH = { x: 14, y: 76, w: 148, h: 108, sx: 10, sy: 10 };
  var GRAPH_TEXT_Y = 187;   // Hinweis bzw. Lösung unter dem Koordinatensystem und der OK-Taste
  var BTN = { w: 18, h: 18 };   // Größe der Plus/Minus-Tasten

  // Tasten neben dem Koordinatensystem: eine Zeile je einstellbarem Parameter
  function graphBtnRect(row, plus) {
    return {
      x: plus ? 222 : 170,
      y: GRAPH.y + 2 + row * (BTN.h + 8),
      w: BTN.w, h: BTN.h
    };
  }

  function okRect() {
    return { x: 170, y: GRAPH.y + 86, w: 70, h: 20 };
  }

  // --- Auswahl-Modus: Option A bis D waehlen -------------------------------
  // Vier Zeilen im unteren Teil der Box (ueber dem Fuss der Box)
  var CHOICE_W = 200;

  function choiceRect(i) {
    return { x: Math.floor((Render.WIDTH - CHOICE_W) / 2), y: 78 + i * 20, w: CHOICE_W, h: 16 };
  }

  // Fester Wert aus der Aufgabe oder aktuelle Einstellung
  function graphVal(key) {
    return task.graphFix && task.graphFix[key] !== undefined ? task.graphFix[key] : graphVals[key];
  }

  // Schrittweiten und Bereiche: a in 0,5er-Schritten, xs/ys in 1er-Schritten
  function graphAdjust(key, dir) {
    var step = key === 'a' ? 0.5 : 1;
    var min = key === 'a' ? -3 : key === 'xs' ? -4 : -5;
    var max = key === 'a' ? 3 : key === 'xs' ? 4 : 5;
    var v = Math.round((graphVals[key] + dir * step) * 2) / 2;
    graphVals[key] = Math.max(min, Math.min(max, v));
  }

  // --- Aufgabe oeffnen -----------------------------------------------------
  function open(typeId, seed, resultCallback, kontext, opts) {
    // Ohne Kampf (Probeaufgabe): leere Herzen wie an einer Rastquelle auffuellen
    if (!resultCallback && Hud.getHearts() === 0) Hud.fill();
    // Herzen vor der Probeaufgabe merken: Sie zeigt den Herzverlust nur zur
    // Uebung, danach gilt wieder der Stand von vorher (siehe finish)
    heartsBefore = Hud.getHearts();
    task = Tasks.make(typeId, seed, kontext);
    values = task.felder.map(function () { return ''; });
    fieldIndex = 0;
    graphVals = { a: 1, xs: 0, ys: 0 };
    graphSel = 0;
    choiceSel = 0;
    errors = 0;
    formMsg = null;
    phase = 'input';
    phaseTime = 0;
    fehlerText = null;
    onResult = resultCallback || null;
    abortable = !!(opts && opts.abortable);
    bossMode = !!(opts && opts.boss);
    attempt = (opts && opts.attempt) || 1;
    // ab dem 2. Versuch steht der Hinweis gleich mit in der Aufgabe
    hintShown = !!onResult && attempt >= 2;
    closing = null;
    active = true;
  }

  // Feste Aufgabe (Boss): direkt oeffnen, ohne Vorlage und Zufallszahlen
  function openFixed(def, resultCallback, opts) {
    if (!resultCallback && Hud.getHearts() === 0) Hud.fill();
    heartsBefore = Hud.getHearts();   // wie bei open(): Stand vor einer Aufgabe ohne Kampf
    task = def;
    values = task.felder.map(function () { return ''; });
    fieldIndex = 0;
    graphVals = { a: 1, xs: 0, ys: 0 };
    graphSel = 0;
    choiceSel = 0;
    errors = 0;
    formMsg = null;
    phase = 'input';
    phaseTime = 0;
    fehlerText = null;
    onResult = resultCallback || null;
    abortable = !!(opts && opts.abortable);
    bossMode = !!(opts && opts.boss);
    attempt = (opts && opts.attempt) || 1;
    hintShown = !!onResult && attempt >= 2;
    closing = null;
    active = true;
  }

  // Sofort schliessen (Abbruch mit B)
  function finish(solved, joker) {
    active = false;
    task = null;
    closing = null;
    // Probeaufgabe (ohne Kampf): Die Herzen kommen auf den Stand von vor der
    // Probe zurueck – sie kostet im Spiel nichts (auch nie 0 Herzen danach)
    if (!onResult) Hud.setHearts(heartsBefore);
    if (onResult) onResult(solved, errors, !!joker);
  }

  // Box ausblenden lassen; die Rueckmeldung kommt erst danach
  function close(solved, joker) {
    closing = { t: 0, solved: solved, joker: !!joker };
  }

  // Schwert einsetzen: ueberspringt genau eine Aufgabe und zerbricht danach.
  // Nur im echten Kampf (nicht Probeaufgabe, nicht freiwilliges Raetsel).
  function useSword() {
    if (!onResult || abortable || bossMode || !Sword.has()) return;
    Sword.breakSword();
    close(true, true);
  }

  function allEmpty() {
    for (var i = 0; i < values.length; i++) if (values[i] !== '') return false;
    return true;
  }

  // --- Eingabe in das aktive Feld ------------------------------------------
  function typeChar(ch) {
    formMsg = null;
    var v = values[fieldIndex];
    if (ch === 'C') { values[fieldIndex] = ''; return; }
    if (ch === '<') { values[fieldIndex] = v.slice(0, -1); return; }
    if (ch === '-') {                          // Vorzeichen umschalten
      values[fieldIndex] = v.charAt(0) === '-' ? v.slice(1) : '-' + v;
      return;
    }
    if (ch === ',') {
      if (v.indexOf(',') < 0 && v.length > 0) values[fieldIndex] = v + ',';
      return;
    }
    if (v.replace('-', '').replace(',', '').length < 4) values[fieldIndex] = v + ch;
  }

  // Eingabe pruefen: Komma und Punkt gleichwertig; in den Sondermodi
  // (Auswahl bzw. Graph) wird direkt verglichen
  function checkAnswer() {
    if (task.auswahl) {
      if (choiceSel === task.loesung) {
        Ton.play('richtig');
        phase = 'right';
        phaseTime = 0;
      } else {
        onWrong([choiceSel]);
      }
      return;
    }
    if (task.graph) {
      for (var g = 0; g < task.felder.length; g++) {
        if (Math.abs(graphVals[task.felder[g].key] - task.loesung[g]) > 1e-6) {
          onWrong(task.felder.map(function (fe) { return graphVals[fe.key]; }));
          return;
        }
      }
      Ton.play('richtig');
      phase = 'right';
      phaseTime = 0;
      return;
    }
    for (var i = 0; i < values.length; i++) {
      // Unvollständige Zahlen zählen nicht als Antwort: Das Feld wird
      // ausgewählt und ein Hinweis erklärt, was fehlt (kein Herzverlust).
      if (!/^-?(?:[0-9]+(?:,[0-9])?|,[0-9])$/.test(values[i])) {
        fieldIndex = i;
        formMsg = { field: i, text: formText(task.felder[i].label, values[i]) };
        return;
      }
    }
    var eingabe = values.map(function (v) { return Number(v.replace(',', '.')); });
    for (var j = 0; j < eingabe.length; j++) {
      if (Math.abs(eingabe[j] - task.loesung[j]) > 1e-6) {
        onWrong(eingabe);
        return;
      }
    }
    Ton.play('richtig');
    phase = 'right';
    phaseTime = 0;
  }

  // Erklärt, warum eine Eingabe noch keine Zahl ist
  function formText(label, v) {
    var feld = 'Feld \u201e' + label + '\u201c';
    if (v === '') return feld + ' ist noch leer.';
    if (v === '-') return feld + ': Nach dem Minus fehlt die Zahl.';
    if (v.charAt(v.length - 1) === ',') return feld + ': Nach dem Komma fehlt eine Ziffer.';
    return feld + ': Höchstens eine Ziffer nach dem Komma.';
  }

  // eingabe: Zahlen je Feld bzw. [gewählte Option]
  function onWrong(eingabe) {
    errors++;
    fehlerText = Fehler.text(task, eingabe);
    Ton.play('falsch');
    phaseTime = 0;
    if (onResult) {
      // Kampf/Truhe: Herz geht erst nach dem Schliessen verloren (main.js).
      // 3. Versuch oder letztes Herz: vorher kurz die Lösung zeigen.
      phase = attempt >= 3 || Hud.getHearts() <= 1 ? 'solution' : 'wrong';
      return;
    }
    // Probeaufgabe: gestufte Fehler innerhalb der Box
    Hud.loseHeart();
    if (errors >= 3) {
      phase = 'solution';
    } else {
      phase = 'wrong';
      if (errors === 2) hintShown = true;
    }
  }

  // --- Tastatur (Ziffern direkt, A = pruefen, B = abbrechen) ---------------
  function onKeyDown(e) {
    if (!active || phase !== 'input' || task.graph || task.auswahl) return;
    // Liegt das Merkbuch über der Aufgabe, gehen Ziffern nicht in die verdeckte Box
    if (Merkbuch.isActive()) return;
    if (e.key >= '0' && e.key <= '9') { typeChar(e.key); e.preventDefault(); }
    else if (e.key === ',' || e.key === '.') { typeChar(','); e.preventDefault(); }
    else if (e.key === '-') { typeChar('-'); e.preventDefault(); }
  }

  // Tippen/klicken in die Box: Felder, Zahlenblock und Graph-Tasten treffen
  function onPointerDown(e) {
    if (!active) return;
    // Lösung bzw. Rückmeldung: Tippen in die Box bestätigt (nach einer kurzen Mindestzeit)
    if (isWaiting() && !Merkbuch.isActive()) {
      if (phaseTime >= SOLUTION_MIN) { confirm(); e.preventDefault(); }
      return;
    }
    if (phase !== 'input') return;
    // Liegt das Merkbuch über der Aufgabe, trifft Tippen nicht die verdeckten
    // Tasten (sonst würde z. B. OK ungesehen eine Antwort prüfen)
    if (Merkbuch.isActive()) return;
    var rect = Render.getCanvas().getBoundingClientRect();
    var lx = (e.clientX - rect.left) / rect.width * Render.WIDTH;
    var ly = (e.clientY - rect.top) / rect.height * Render.HEIGHT;
    // Schwert-Slot im HUD antippen setzt den Joker ein
    var sr = Sword.rect();
    if (lx >= sr.x && lx < sr.x + sr.w && ly >= sr.y && ly < sr.y + sr.h) {
      useSword();
      e.preventDefault();
      return;
    }
    if (task.auswahl) {
      // Auswahlmodus: Zeile antippen waehlt nur aus. Abgegeben wird immer
      // mit A (fuer alle Optionen gleich, damit ein Tipp kein Herz kostet).
      for (var c = 0; c < task.auswahl.length; c++) {
        var cr = choiceRect(c);
        if (lx >= cr.x && lx < cr.x + cr.w && ly >= cr.y && ly < cr.y + cr.h) {
          choiceSel = c;
          e.preventDefault();
          return;
        }
      }
      return;
    }
    if (task.graph) {
      for (var b = 0; b < task.felder.length; b++) {
        var minus = graphBtnRect(b, false);
        var plus = graphBtnRect(b, true);
        if (lx >= minus.x && lx < minus.x + minus.w && ly >= minus.y && ly < minus.y + minus.h) {
          graphAdjust(task.felder[b].key, -1);
          e.preventDefault();
          return;
        }
        if (lx >= plus.x && lx < plus.x + plus.w && ly >= plus.y && ly < plus.y + plus.h) {
          graphAdjust(task.felder[b].key, 1);
          e.preventDefault();
          return;
        }
      }
      var ok = okRect();
      if (lx >= ok.x && lx < ok.x + ok.w && ly >= ok.y && ly < ok.y + ok.h) {
        checkAnswer();
        e.preventDefault();
      }
      return;
    }
    for (var i = 0; i < task.felder.length; i++) {
      var f = fieldRect(i);
      if (lx >= f.x && lx < f.x + f.w && ly >= f.y && ly < f.y + f.h) { fieldIndex = i; formMsg = null; }
    }
    for (var row = 0; row < KEYS.length; row++) {
      for (var col = 0; col < KEYS[row].length; col++) {
        var k = KEYS[row][col];
        if (!k) continue;
        var r = keyRect(row, col);
        if (lx >= r.x && lx < r.x + r.w && ly >= r.y && ly < r.y + r.h) {
          pressKey(k);
          e.preventDefault();
          return;
        }
      }
    }
  }

  // Steht eine Lösung oder eine Rückmeldung da, die bestätigt werden muss?
  function isWaiting() {
    return active && !closing && (phase === 'solution' || (phase === 'wrong' && !!fehlerText));
  }

  // Lösung oder Rückmeldung bestätigen
  function confirm() {
    if (phase === 'solution') close(false);   // Die Aufgabe schließt ungelöst
    else endWrong();
  }

  // Nach einer falschen Antwort: Kampf/Truhe beendet die Aufgabe, die
  // Probeaufgabe lässt es noch einmal versuchen
  function endWrong() {
    if (onResult) { close(false); return; }
    phase = 'input';
    fehlerText = null;
    values = task.felder.map(function () { return ''; });
  }

  function pressKey(k) {
    if (k === 'OK') { checkAnswer(); return; }
    typeChar(k);
  }

  function init() {
    window.addEventListener('keydown', onKeyDown);
    Render.getCanvas().addEventListener('pointerdown', onPointerDown);
  }

  // --- Ablauf ---------------------------------------------------------------
  function update(dt, input) {
    if (!active) return;
    if (closing) {
      closing.t += dt;
      if (closing.t >= Config.TASK_CLOSE_TIME) finish(closing.solved, closing.joker);
      return;
    }
    if (phase === 'input') {
      // Ein Kampf laesst sich nicht abbrechen; nur die Probeaufgabe
      // auf der Testseite kann mit B abgebrochen werden.
      // Ruecktaste (Tastatur) loescht eine Ziffer; sind alle Felder leer,
      // bricht sie die Probeaufgabe ab wie B.
      if (task.auswahl) {
        // Auswahlmodus: hoch/runter waehlt, A prueft, Regeln wie sonst
        if (pressedDir(input, 'up')) choiceSel = (choiceSel + task.auswahl.length - 1) % task.auswahl.length;
        if (pressedDir(input, 'down')) choiceSel = (choiceSel + 1) % task.auswahl.length;
        if (input.pressed('sword')) { useSword(); return; }
        if (input.pressed('b') && (!onResult || abortable)) { finish(false); return; }
        if (input.pressed('a')) checkAnswer();
        return;
      }
      if (task.graph) {
        // Graph-Modus: links/rechts Parameter waehlen, hoch/runter einstellen
        if (pressedDir(input, 'left')) graphSel = (graphSel + task.felder.length - 1) % task.felder.length;
        if (pressedDir(input, 'right')) graphSel = (graphSel + 1) % task.felder.length;
        if (pressedDir(input, 'up')) graphAdjust(task.felder[graphSel].key, 1);
        if (pressedDir(input, 'down')) graphAdjust(task.felder[graphSel].key, -1);
        if (input.pressed('sword')) { useSword(); return; }
        if (input.pressed('b') && (!onResult || abortable)) { finish(false); return; }
        if (input.pressed('a')) checkAnswer();
        return;
      }
      var del = input.pressed('del');
      var b = input.pressed('b');
      if (input.pressed('sword')) { useSword(); return; }
      if (del) {
        if (!onResult && allEmpty()) { finish(false); return; }
        typeChar('<');
      } else if (b && (!onResult || abortable)) { finish(false); return; }
      if (input.pressed('a')) checkAnswer();
      if (pressedDir(input, 'left')) { fieldIndex = (fieldIndex + task.felder.length - 1) % task.felder.length; formMsg = null; }
      if (pressedDir(input, 'right')) { fieldIndex = (fieldIndex + 1) % task.felder.length; formMsg = null; }
      return;
    }
    phaseTime += dt;
    if (isWaiting()) {
      // Lösung und Rückmeldung bleiben stehen, bis sie mit A bestätigt werden
      // (Tippen in die Box siehe onPointerDown)
      if (input.pressed('a') && phaseTime >= SOLUTION_MIN) confirm();
      return;
    }
    if (phaseTime >= FEEDBACK_TIME) {
      if (phase === 'right') close(true);
      else endWrong();
    }
  }

  // --- Zeichnen ---------------------------------------------------------------
  function draw(r) {
    if (!active) return;
    var ctx = r.getCtx();
    // beim Schliessen blendet die ganze Box samt Abdunklung aus
    ctx.save();
    if (closing) ctx.globalAlpha = Math.max(0, 1 - closing.t / Config.TASK_CLOSE_TIME);
    drawBox(r, ctx);
    ctx.restore();
  }

  function drawBox(r, ctx) {

    // Abblenden und Box mit Rahmen (wie die Dialogbox)
    r.px(0, 0, Render.WIDTH, Render.HEIGHT, 'rgba(10,8,16,0.55)');
    r.px(BOX.x + 2, BOX.y, BOX.w - 4, BOX.h, '#1c1828');
    r.px(BOX.x, BOX.y + 2, BOX.w, BOX.h - 4, '#1c1828');
    r.px(BOX.x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2, '#1c1828');
    r.px(BOX.x + 3, BOX.y + 1, BOX.w - 6, 1, '#efe4c4');
    r.px(BOX.x + 3, BOX.y + BOX.h - 2, BOX.w - 6, 1, '#efe4c4');
    r.px(BOX.x + 1, BOX.y + 3, 1, BOX.h - 6, '#efe4c4');
    r.px(BOX.x + BOX.w - 2, BOX.y + 3, 1, BOX.h - 6, '#efe4c4');

    Font.draw(ctx, 'Aufgabe', BOX.x + 10, BOX.y + 7, '#f0c040');

    // Fragetext (maximal drei Zeilen, im Graph-Modus zwei)
    var lines = Font.wrap(task.frage, BOX.w - 20).slice(0, task.graph ? 2 : 3);
    for (var i = 0; i < lines.length; i++) {
      Font.draw(ctx, lines[i], BOX.x + 10, BOX.y + 20 + i * Font.LINE, '#f6f0e2');
    }

    // Auswahl-Modus: Optionen A bis D mit Rahmen, kein Zahlenblock
    if (task.auswahl) {
      for (var c = 0; c < task.auswahl.length; c++) {
        var cr = choiceRect(c);
        var mark = c === choiceSel && phase === 'input';
        var loes = phase !== 'input' && c === task.loesung;
        var ramen = loes ? '#7ec97e' : mark ? '#f0c040' : '#efe4c4';
        r.px(cr.x, cr.y, cr.w, cr.h, mark ? '#2a2642' : '#0e0c14');
        // Auswahl nicht nur über Farbe: doppelter Rahmen und Zeiger davor
        frame(r, cr, ramen, mark || loes ? 2 : 1);
        if (mark) drawPointer(r, cr.x - 7, cr.y + 4);
        Font.draw(ctx, String.fromCharCode(65 + c), cr.x + 6, cr.y + 5,
          mark ? '#f0c040' : '#8a8496');
        Font.draw(ctx, task.auswahl[c], cr.x + 18, cr.y + 5,
          loes ? '#7ec97e' : '#f6f0e2');
        // richtige Option nach der Antwort zusätzlich mit Haken
        if (loes) drawCheck(r, cr.x + cr.w - 16, cr.y + 3);
      }
      if (phase === 'right') drawCheck(r, 218, 152);
      if (phase === 'wrong') drawCross(r, 216, 150);
      if (showFehler()) drawFehler(ctx, 162, 180);
      else if (hintShown && phase !== 'solution') {
        var chl = Font.wrap(task.hinweis, 180);
        for (var ch = 0; ch < chl.length && ch < 2; ch++) {
          Font.draw(ctx, chl[ch], BOX.x + 10, 162 + ch * Font.LINE, '#f0c040');
        }
      }
      if (phase === 'solution') drawSolution(ctx, 162, 3);
      var ka = Input.key('a'), kb = Input.key('b');
      var cfuss = onResult ? ka + ': pr\u00fcfen' : ka + ': pr\u00fcfen  ' + kb + ': abbrechen';
      if (isWaiting()) cfuss = ka + ': weiter';
      if (onResult && !abortable && !bossMode && Sword.has()) cfuss += swordHint();
      Font.draw(ctx, cfuss, BOX.x + 10, BOX.y + BOX.h - 12, '#8a8496');
      return;
    }

    // Graph-Modus: Koordinatensystem, live gezeichnete Parabel, Tasten
    if (task.graph) {
      // a = 0 ergibt keine Parabel, sondern die Gerade y = ys (ohne Scheitel)
      var live = graphVals.a === 0
        ? 'a = 0: keine Parabel, sondern die Gerade y = ' + Tasks.fmt(graphVal('ys'))
        : Tasks.spfText(graphVals.a, graphVal('xs'), graphVal('ys'));
      Font.draw(ctx, live, BOX.x + 10, BOX.y + 20 + lines.length * Font.LINE, '#f0c040');
      drawGraph(r, ctx);
      // Haken/Kreuz unter der OK-Taste (rückt mit dem Koordinatensystem nach unten)
      if (phase === 'right') drawCheck(r, 200, GRAPH_TEXT_Y);
      if (phase === 'wrong') drawCross(r, 200, GRAPH_TEXT_Y);
      if (showFehler()) drawFehler(ctx, GRAPH_TEXT_Y, 180);
      else if (hintShown && phase !== 'solution') {
        var ghl = Font.wrap(task.hinweis, 180);
        for (var gh = 0; gh < ghl.length && gh < 2; gh++) {
          Font.draw(ctx, ghl[gh], BOX.x + 10, GRAPH_TEXT_Y + gh * Font.LINE, '#f0c040');
        }
      }
      if (phase === 'solution') drawGraphSolution(ctx);
      var gka = Input.key('a'), gkb = Input.key('b');
      var gfuss = onResult ? gka + '/OK: pr\u00fcfen' : gka + '/OK: pr\u00fcfen  ' + gkb + ': abbrechen';
      // Hinweis nur, wo das Schwert wirkt (nicht bei Truhe und Boss)
      if (onResult && !abortable && !bossMode && Sword.has()) gfuss += swordHint();
      if (isWaiting()) gfuss = gka + ': weiter';
      Font.draw(ctx, gfuss, BOX.x + 10, BOX.y + BOX.h - 12, '#8a8496');
      return;
    }

    // Eingabefelder mit Beschriftung
    for (var f = 0; f < task.felder.length; f++) {
      var fr = fieldRect(f);
      r.px(fr.x, fr.y, fr.w, fr.h, '#0e0c14');
      // aktives Feld: gelber, doppelter Rahmen (Form statt nur Farbe);
      // unvollständiges Feld nach dem Prüfen: roter Rahmen
      var aktiv = f === fieldIndex && phase === 'input';
      var ramen = formMsg && formMsg.field === f ? TITLE_RED : aktiv ? '#f0c040' : '#efe4c4';
      frame(r, fr, ramen, aktiv ? 2 : 1);
      Font.draw(ctx, task.felder[f].label, fr.x, fr.y - 10, '#8a8496');
      var text = values[f] || ' ';
      Font.draw(ctx, text, fr.x + 6, fr.y + 5, '#f6f0e2');
    }

    // Rueckmeldung: Haken, Kreuz, Hinweis oder Loesung
    if (phase === 'right') drawCheck(r, 212, 106);
    // mit Rückmeldung steht das Kreuz rechts neben den Feldern
    if (phase === 'wrong') drawCross(r, 212, showFehler() ? 88 : 106);
    if (formMsg && phase === 'input') {
      // unvollständige Eingabe: Hinweis statt Prüfung (steht über dem Tipp)
      var fl = Font.wrap(formMsg.text, BOX.w - 20);
      for (var m = 0; m < fl.length && m < 2; m++) {
        Font.draw(ctx, fl[m], BOX.x + 10, 108 + m * Font.LINE, TITLE_RED);
      }
    } else if (hintShown && phase !== 'solution' && !showFehler()) {
      var hl = Font.wrap(task.hinweis, BOX.w - 20);
      for (var h = 0; h < hl.length && h < 2; h++) {
        Font.draw(ctx, hl[h], BOX.x + 10, 108 + h * Font.LINE, '#f0c040');
      }
    }
    if (phase === 'solution' || showFehler()) {
      // Lösung bzw. Rückmeldung bis zur Bestätigung: der Zahlenblock macht dafür Platz
      if (phase === 'solution') drawSolution(ctx, 108, 7);
      else drawFehler(ctx, 108, BOX.w - 20);
      Font.draw(ctx, Input.key('a') + ': weiter', BOX.x + 10, BOX.y + BOX.h - 12, '#8a8496');
      return;
    }

    // Zahlenblock
    for (var row = 0; row < KEYS.length; row++) {
      for (var col = 0; col < KEYS[row].length; col++) {
        var k = KEYS[row][col];
        if (!k) continue;
        var kr = keyRect(row, col);
        var farbe = k === 'OK' ? '#3a6a3a' : k === 'C' || k === '<' ? '#4a3a5a' : '#2e2a3e';
        r.px(kr.x, kr.y, kr.w, kr.h, farbe);
        r.px(kr.x, kr.y, kr.w, 1, '#efe4c4');
        r.px(kr.x, kr.y + kr.h - 1, kr.w, 1, '#efe4c4');
        r.px(kr.x, kr.y, 1, kr.h, '#efe4c4');
        r.px(kr.x + kr.w - 1, kr.y, 1, kr.h, '#efe4c4');
        var label = k === 'OK' ? 'OK' : k === 'C' ? 'C' : k;
        Font.draw(ctx, label, kr.x + Math.floor((kr.w - Font.width(label)) / 2), kr.y + 5, '#f6f0e2');
      }
    }
    var fka = Input.key('a');
    var fuss = onResult ? fka + '/OK: prüfen  <: löschen' : fka + '/OK: prüfen  ' + Input.key('b') + ': abbrechen';
    // Hinweis nur, wo das Schwert wirkt (nicht bei Truhe und Boss)
    if (onResult && !abortable && !bossMode && Sword.has()) fuss += swordHint();
    Font.draw(ctx, fuss, BOX.x + 10, BOX.y + BOX.h - 12, '#8a8496');
  }

  // Beschriftung der Achsen: jede zweite Zahl, damit nichts überlappt
  function drawScale(r, ctx, cx, cy) {
    var col = '#a8a2b4';
    for (var x = -6; x <= 6; x += 2) {
      if (x === 0) continue;
      r.px(cx + x * GRAPH.sx, cy - 1, 1, 3, col);
      var tx = Tasks.fmt(x);
      // Zahl unter dem Strich, das Minuszeichen ragt nach links heraus
      Font.draw(ctx, tx, cx + x * GRAPH.sx + 3 - Font.width(tx), cy + 3, col);
    }
    for (var y = -4; y <= 4; y += 2) {
      if (y === 0) continue;
      r.px(cx - 1, cy - y * GRAPH.sy, 3, 1, col);
      var ty = Tasks.fmt(y);
      Font.draw(ctx, ty, cx - 3 - Font.width(ty), cy - y * GRAPH.sy - 3, col);
    }
    Font.draw(ctx, 'x', GRAPH.x + GRAPH.w - 8, cy - 10, col);
    Font.draw(ctx, 'y', cx + 4, GRAPH.y + 2, col);
  }

  // Koordinatensystem mit live gezeichneter Parabel und S/P-Marken
  // S ist ein kleines Quadrat, P ein Kreuz (Form statt nur Farbe)
  function drawGraph(r, ctx) {
    var cx = GRAPH.x + GRAPH.w / 2;
    var cy = GRAPH.y + GRAPH.h / 2;

    r.px(GRAPH.x, GRAPH.y, GRAPH.w, GRAPH.h, '#0e0c14');
    r.px(GRAPH.x, GRAPH.y, GRAPH.w, 1, '#efe4c4');
    r.px(GRAPH.x, GRAPH.y + GRAPH.h - 1, GRAPH.w, 1, '#efe4c4');
    r.px(GRAPH.x, GRAPH.y, 1, GRAPH.h, '#efe4c4');
    r.px(GRAPH.x + GRAPH.w - 1, GRAPH.y, 1, GRAPH.h, '#efe4c4');

    // Gitter (1 Einheit) und Achsen
    for (var g = -7; g <= 7; g++) {
      r.px(cx + g * GRAPH.sx, GRAPH.y + 1, 1, GRAPH.h - 2, '#221e30');
    }
    for (var h = -5; h <= 5; h++) {
      r.px(GRAPH.x + 1, cy + h * GRAPH.sy, GRAPH.w - 2, 1, '#221e30');
    }
    r.px(cx, GRAPH.y + 1, 1, GRAPH.h - 2, '#8a8496');
    r.px(GRAPH.x + 1, cy, GRAPH.w - 2, 1, '#8a8496');

    drawScale(r, ctx, cx, cy);

    // Parabel aus der aktuellen Einstellung, auf das Panel begrenzt
    var a = graphVals.a;
    var xs = graphVal('xs');
    var ys = graphVal('ys');
    ctx.save();
    ctx.beginPath();
    ctx.rect(GRAPH.x + 1, GRAPH.y + 1, GRAPH.w - 2, GRAPH.h - 2);
    ctx.clip();
    var prev = null;
    for (var col = 0; col < GRAPH.w; col++) {
      var wx = (col - GRAPH.w / 2) / GRAPH.sx;
      var wy = a * (wx - xs) * (wx - xs) + ys;
      var py = GRAPH.h / 2 - wy * GRAPH.sy;
      if (prev !== null) {
        var y0 = Math.min(py, prev);
        ctx.fillStyle = '#f0c040';
        ctx.fillRect(GRAPH.x + col, GRAPH.y + y0, 1, Math.abs(py - prev) + 1);
      }
      prev = py;
    }

    // Punkt S (folgt der Einstellung bzw. der Aufgabe), ebenfalls begrenzt.
    // Punkt P ist zunaechst versteckt: Ohne ihn laesst sich a nicht visuell
    // einpassen, sondern muss gerechnet werden. Nach dem ersten Fehler
    // (oder in der Loesung) erscheint P als visuelle Kontrolle.
    // Bei a = 0 gibt es keinen Scheitel: dann keine Marke S.
    // P bleibt ab dem 2. Versuch (Kampf/Truhe) beim Einstellen sichtbar.
    if (a !== 0) {
      var sxp = cx + xs * GRAPH.sx;
      var syp = cy - ys * GRAPH.sy;
      r.px(sxp - 2, syp - 2, 4, 4, '#f6f0e2');
      Font.draw(ctx, 'S', sxp + 4, syp - 3, '#f6f0e2');
    }
    if (errors > 0 || phase !== 'input' || (onResult && attempt >= 2)) {
      var pxp = cx + task.graphFix.xp * GRAPH.sx;
      var pyp = cy - task.graphFix.yp * GRAPH.sy;
      for (var c = -2; c <= 2; c++) {
        r.px(pxp + c, pyp + c, 1, 1, '#7ec97e');
        r.px(pxp + c, pyp - c, 1, 1, '#7ec97e');
      }
      Font.draw(ctx, 'P', pxp + 4, pyp - 3, '#7ec97e');
    }
    ctx.restore();

    // Eine Zeile je einstellbarem Parameter: Minus, Wert, Plus
    for (var f = 0; f < task.felder.length; f++) {
      var key = task.felder[f].key;
      var minus = graphBtnRect(f, false);
      var plus = graphBtnRect(f, true);
      var sel = f === graphSel && phase === 'input';
      var ramen = sel ? '#f0c040' : '#efe4c4';
      var farbe = sel ? '#3a3450' : '#2e2a3e';
      // gewählter Parameter: doppelter Rahmen (Form statt nur Farbe)
      r.px(minus.x, minus.y, minus.w, minus.h, farbe);
      frame(r, minus, ramen, sel ? 2 : 1);
      r.px(plus.x, plus.y, plus.w, plus.h, farbe);
      frame(r, plus, ramen, sel ? 2 : 1);
      Font.draw(ctx, '-', minus.x + Math.floor((minus.w - Font.width('-')) / 2), minus.y + 6, '#f6f0e2');
      Font.draw(ctx, '+', plus.x + Math.floor((plus.w - Font.width('+')) / 2), plus.y + 6, '#f6f0e2');
      var wert = key + '=' + Tasks.fmt(graphVals[key]);
      Font.draw(ctx, wert, 190 + Math.floor((30 - Font.width(wert)) / 2), minus.y + 6, sel ? '#f0c040' : '#f6f0e2');
    }

    // OK-Taste
    var ok = okRect();
    r.px(ok.x, ok.y, ok.w, ok.h, '#3a6a3a');
    r.px(ok.x, ok.y, ok.w, 1, '#efe4c4');
    r.px(ok.x, ok.y + ok.h - 1, ok.w, 1, '#efe4c4');
    r.px(ok.x, ok.y, 1, ok.h, '#efe4c4');
    r.px(ok.x + ok.w - 1, ok.y, 1, ok.h, '#efe4c4');
    Font.draw(ctx, 'OK', ok.x + Math.floor((ok.w - Font.width('OK')) / 2), ok.y + 7, '#f6f0e2');
  }

  // Lösung mit Titel, Text umgebrochen auf höchstens maxLines Zeilen
  // Im Graph-Modus steht die Lösung einzeilig unter dem Koordinatensystem
  function drawGraphSolution(ctx) {
    var kopf = 'L\u00f6sung: ';
    Font.draw(ctx, kopf, BOX.x + 10, GRAPH_TEXT_Y, TITLE_RED);
    Font.draw(ctx, task.loesungstext, BOX.x + 10 + Font.width(kopf) + 3, GRAPH_TEXT_Y, '#f6f0e2');
  }

  function drawSolution(ctx, y, maxLines) {
    Font.draw(ctx, 'L\u00f6sung:', BOX.x + 10, y, TITLE_RED);
    var sl = Font.wrap(task.loesungstext, BOX.w - 20);
    for (var i = 0; i < sl.length && i < maxLines; i++) {
      Font.draw(ctx, sl[i], BOX.x + 10, y + 12 + i * Font.LINE, task.auswahl ? '#7ec97e' : '#f6f0e2');
    }
  }

  // Rechteckiger Rahmen, dick = 1 oder 2 Pixel
  function frame(r, rc, farbe, dick) {
    for (var d = 0; d < dick; d++) {
      r.px(rc.x + d, rc.y + d, rc.w - 2 * d, 1, farbe);
      r.px(rc.x + d, rc.y + rc.h - 1 - d, rc.w - 2 * d, 1, farbe);
      r.px(rc.x + d, rc.y + d, 1, rc.h - 2 * d, farbe);
      r.px(rc.x + rc.w - 1 - d, rc.y + d, 1, rc.h - 2 * d, farbe);
    }
  }

  // Rückmeldung zum typischen Fehler (auch noch beim Ausblenden der Box)
  function showFehler() { return phase === 'wrong' && !!fehlerText; }
  function drawFehler(ctx, y, maxW) {
    var l = Font.wrap(fehlerText, maxW);
    for (var i = 0; i < l.length && i < 2; i++) {
      Font.draw(ctx, l[i], BOX.x + 10, y + i * Font.LINE, TITLE_RED);
    }
  }

  // Kleiner Zeiger (Dreieck nach rechts) vor der gewählten Option
  function drawPointer(r, x, y) {
    for (var i = 0; i < 4; i++) r.px(x + i, y + i, 1, 8 - 2 * i, '#f0c040');
  }

  // Hinweis auf das Schwert im Fuß der Box: am PC Taste P, auf dem iPad
  // die Taste „Schwert“ (bzw. der Schwert-Platz im HUD)
  function swordHint() {
    return Input.isTouch() ? '  Schwert-Taste' : '  P: Schwert';
  }

  // Kleiner grüner Haken (Form, nicht nur Farbe)
  function drawCheck(r, x, y) {
    for (var i = 0; i < 4; i++) r.px(x + i, y + 6 - i, 2, 2, '#7ec97e');
    for (var j = 0; j < 5; j++) r.px(x + 4 + j, y + 2 + j, 2, 2, '#7ec97e');
  }

  // Kleines rotes Kreuz (Form, nicht nur Farbe)
  function drawCross(r, x, y) {
    for (var i = 0; i < 9; i++) {
      r.px(x + i, y + i, 2, 2, '#e8344a');
      r.px(x + 8 - i, y + i, 2, 2, '#e8344a');
    }
  }

  return {
    init: init,
    open: open,
    openFixed: openFixed,
    update: update,
    draw: draw,
    isActive: function () { return active; },
    // Lösung oder Rückmeldung steht und wartet auf Bestätigung (A = weiter)
    isWaiting: isWaiting,
    // mit B abbrechbar? (nur freiwillige Rätsel und die Probeaufgabe)
    isAbortable: function () { return active && (abortable || !onResult); }
  };
})();
