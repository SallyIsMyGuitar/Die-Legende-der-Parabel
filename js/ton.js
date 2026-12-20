// ton.js: kurze Soundeffekte per Web Audio (keine Dateien, keine Musik)
// Der Ton ist standardmaessig AUS. Ein- und ausschalten: Taste T, das
// Lautsprecher-Symbol auf dem Titelbild oder im Merkbuch. Die Wahl wird
// nur auf diesem Geraet gemerkt (eigener Local-Storage-Schluessel).
var Ton = (function () {
  'use strict';

  var KEY = 'legende-der-parabel-ton';
  var LAUT = 0.18;          // Gesamtlautstaerke
  var enabled = false;
  var ctx = null, master = null, noiseBuf = null;

  try { enabled = localStorage.getItem(KEY) === '1'; } catch (e) { enabled = false; }

  // AudioContext erst bei einer Nutzeraktion anlegen (Safari verlangt das)
  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = LAUT;
    master.connect(ctx.destination);
    // Rauschen fuer Splitter, Puff und Rumpeln (einmal erzeugt)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  // Ein Ton mit Huellkurve: Frequenz f (Hz), Start t0 (s ab jetzt), Dauer
  function tone(f, t0, dur, type, vol, fEnd) {
    var t = ctx.currentTime + t0;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // Gefiltertes Rauschen (Splitter, Puff, Rumpeln)
  function noise(t0, dur, freq, vol, q) {
    var t = ctx.currentTime + t0;
    var s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  // Die Effekte (kurz, freundlich, nicht schrill)
  var FX = {
    blip: function () { tone(660, 0, 0.03, 'square', 0.08); },
    richtig: function () { tone(784, 0, 0.09, 'square', 0.35); tone(1175, 0.09, 0.18, 'square', 0.35); },
    falsch: function () { tone(220, 0, 0.14, 'sawtooth', 0.3); tone(165, 0.13, 0.22, 'sawtooth', 0.3); },
    herz: function () { tone(440, 0, 0.08, 'triangle', 0.5, 220); noise(0.02, 0.12, 1800, 0.25); },
    besiegt: function () { noise(0, 0.25, 900, 0.5, 0.7); tone(523, 0.05, 0.08, 'square', 0.2); tone(784, 0.12, 0.1, 'square', 0.2); },
    treffer: function () { tone(330, 0, 0.12, 'square', 0.4, 110); noise(0, 0.15, 600, 0.4); },
    sieg: function () {
      var n = [523, 659, 784, 1047];
      for (var i = 0; i < n.length; i++) tone(n[i], i * 0.12, 0.14, 'square', 0.3);
      tone(1047, 0.5, 0.5, 'triangle', 0.4);
      tone(784, 0.5, 0.5, 'square', 0.15);
    },
    schwert: function () { tone(1568, 0, 0.25, 'triangle', 0.35, 2637); tone(2093, 0.06, 0.2, 'sine', 0.2); },
    zerbrechen: function () { noise(0, 0.3, 3000, 0.4, 2); tone(880, 0, 0.15, 'square', 0.15, 220); },
    truhe: function () { var n = [392, 494, 587, 784]; for (var i = 0; i < n.length; i++) tone(n[i], i * 0.09, 0.12, 'square', 0.25); },
    quelle: function () { var n = [523, 659, 784, 1047, 1319]; for (var i = 0; i < n.length; i++) tone(n[i], i * 0.06, 0.14, 'sine', 0.35); },
    tuer: function () { noise(0, 0.12, 400, 0.35, 3); tone(140, 0, 0.1, 'triangle', 0.25); },
    gitter: function () { noise(0, 0.6, 180, 0.6, 1.5); tone(98, 0, 0.5, 'sawtooth', 0.15); },
    merk: function () { tone(988, 0, 0.08, 'sine', 0.3); tone(1319, 0.08, 0.16, 'sine', 0.3); },
    siegel: function () {
      noise(0, 0.7, 2500, 0.6, 0.8);
      tone(1760, 0, 0.5, 'triangle', 0.25, 440);
      tone(110, 0.05, 0.6, 'sawtooth', 0.15, 55);
    },
    seite: function () { noise(0, 0.08, 2200, 0.15, 1); }
  };

  function play(name) {
    if (!enabled || !FX[name]) return;
    if (!ensure()) return;
    try { FX[name](); } catch (e) { /* Ton ist nur Beiwerk */ }
  }

  function setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch (e) { /* egal */ }
    if (enabled) { ensure(); play('merk'); }
  }

  // Lautsprecher-Symbol (11 x 9 Pixel), durchgestrichen wenn aus
  function drawIcon(r, x, y) {
    var c = enabled ? '#f6f0e2' : '#8a8496';
    r.px(x, y + 3, 2, 3, c);
    r.px(x + 2, y + 2, 1, 5, c);
    r.px(x + 3, y + 1, 1, 7, c);
    r.px(x + 4, y, 1, 9, c);
    if (enabled) {
      r.px(x + 6, y + 3, 1, 3, c);
      r.px(x + 8, y + 1, 1, 7, c);
      r.px(x + 7, y + 2, 1, 1, c);
      r.px(x + 7, y + 6, 1, 1, c);
    } else {
      for (var i = 0; i < 5; i++) {
        r.px(x + 6 + i, y + 2 + i, 1, 1, '#e8344a');
        r.px(x + 10 - i, y + 2 + i, 1, 1, '#e8344a');
      }
    }
  }

  return {
    play: play,
    isOn: function () { return enabled; },
    toggle: function () { setEnabled(!enabled); },
    drawIcon: drawIcon
  };
})();
