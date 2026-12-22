// save.js: Spielstand im Local Storage des Geräts (kein Server, keine Übertragung)
// Gespeichert wird automatisch an Rastquellen, nach dem Boss und nach
// jedem Fortschritt (Gegner erlöst, Truhe, Merksatz). Beim Laden beginnt
// die Spielfigur immer an der zuletzt benutzten Rastquelle.
// Der Spielstand ist ein einfaches Objekt; später kann daraus der
// Spielstand-Code zum Kopieren erzeugt werden.
var Save = (function () {
  'use strict';

  var KEY = 'legende-der-parabel-v1';
  var BACKUP_KEY = 'legende-der-parabel-v1-sicherung';   // Stand vor dem letzten Code-Import

  // Speichern; liefert false, wenn der Browser das Schreiben blockiert
  // (z. B. privater Modus in Safari oder voller Speicher). main.js meldet das.
  function write(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  // Laden; liefert null, wenn kein (lesbarer) Spielstand da ist
  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      var state = JSON.parse(raw);
      return state && typeof state === 'object' ? state : null;
    } catch (e) {
      return null;
    }
  }

  // Sicherung: vor dem Uebernehmen eines Codes wird der bisherige Stand
  // (mit Merkbuch) unter einem eigenen Schluessel abgelegt.
  function backup() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return true;
      window.localStorage.setItem(BACKUP_KEY, raw);
      return true;
    } catch (e) {
      return false;
    }
  }

  function hasBackup() {
    try { return !!window.localStorage.getItem(BACKUP_KEY); } catch (e) { return false; }
  }

  // Sicherung zurueckholen: Sicherung und aktueller Stand tauschen die Plaetze,
  // damit auch das Zurueckholen rueckgaengig gemacht werden kann.
  function restoreBackup() {
    try {
      var bak = window.localStorage.getItem(BACKUP_KEY);
      if (!bak) return false;
      var cur = window.localStorage.getItem(KEY);
      window.localStorage.setItem(KEY, bak);
      if (cur) window.localStorage.setItem(BACKUP_KEY, cur);
      return true;
    } catch (e) {
      return false;
    }
  }

  function clear() {
    try { window.localStorage.removeItem(KEY); } catch (e) { /* egal */ }
  }

  // --- Spielstand-Code (Schritt 4, Feinschliff) ----------------------------
  // Kompakter Text ohne Pruefsumme zum Kopieren und Einfuegen. Er enthaelt
  // den Fortschritt inklusive Fehlerstatistik. Die Merkbuch-Eintraege bleiben
  // bewusst aus: Ihre Merksaetze lassen sich im Spiel wieder anhoeren, der
  // Code bleibt dadurch kurz. Ungueltige Codes lehnt parseCode still ab.
  function code(state) {
    var st = {};
    for (var k in state) if (state.hasOwnProperty(k) && k !== 'merk') st[k] = state[k];
    return 'LDP1-' + btoa(unescape(encodeURIComponent(JSON.stringify(st))));
  }

  // Form eines Spielstands pruefen, bevor er uebernommen wird. Fehlende
  // Felder sind erlaubt (aeltere Staende), falsche Typen nicht. Ob der
  // Rastort existiert, prueft main.js (screenOk), da nur dort die Welt bekannt ist.
  function valid(st, screenOk) {
    if (!st || typeof st !== 'object' || Array.isArray(st)) return false;
    function isObj(v) { return v === undefined || (v && typeof v === 'object' && !Array.isArray(v)); }
    function isNum(v) { return typeof v === 'number' && isFinite(v); }
    if (st.rest !== undefined) {
      var r = st.rest;
      if (!r || typeof r !== 'object' || typeof r.screen !== 'string') return false;
      if (!isNum(r.x) || !isNum(r.y)) return false;
      if (screenOk && !screenOk(r.screen, r.x, r.y)) return false;
    }
    if (!isObj(st.stats) || !isObj(st.bosses) || !isObj(st.chests) || !isObj(st.repeats)) return false;
    if (!isObj(st.revanche) || !isObj(st.versuche) || !isObj(st.bossStand)) return false;
    if (st.samen !== undefined && !isNum(st.samen)) return false;
    if (st.bossIntro !== undefined && typeof st.bossIntro !== 'boolean' && !isObj(st.bossIntro)) return false;
    if (st.defeated !== undefined && !Array.isArray(st.defeated)) return false;
    if (st.wappen !== undefined && !isNum(st.wappen)) return false;
    return true;
  }

  // Zusaetzliche Pruefung fuer eingefuegte Codes: Zahlen im sinnvollen
  // Bereich, Schalter als Wahrheitswerte und ein stimmiger Fortschritt.
  // (Eigene Staende laufen nur durch valid(), damit aeltere nicht verloren gehen.)
  function plausible(st) {
    function isCount(v, max) {
      return v === undefined || (typeof v === 'number' && Math.floor(v) === v && v >= 0 && v <= max);
    }
    function isFlag(v) { return v === undefined || typeof v === 'boolean'; }
    function flagsOf(o) {
      if (o === undefined) return true;
      for (var k in o) if (o.hasOwnProperty(k) && typeof o[k] !== 'boolean') return false;
      return true;
    }
    function countsOf(o, max) {
      if (o === undefined) return true;
      for (var k in o) if (o.hasOwnProperty(k) && !isCount(o[k], max)) return false;
      return true;
    }
    if (!isCount(st.wappen, 5) || !isCount(st.dietl, 99)) return false;
    if (st.stats && (!isCount(st.stats.right, 99999) || !isCount(st.stats.wrong, 99999))) return false;
    if (st.stats && (!isCount(st.stats.first, 99999) || !isCount(st.stats.tasks, 99999))) return false;
    if (st.stats && (st.stats.first || 0) > (st.stats.tasks || 0)) return false;
    if (!isCount(st.samen, 999999) || !countsOf(st.bossStand, 9) || !countsOf(st.versuche, 9999)) return false;
    if (st.stats && st.stats.themen !== undefined) {
      var th = st.stats.themen;
      if (!th || typeof th !== 'object') return false;
      for (var tk in th) {
        if (!th.hasOwnProperty(tk)) continue;
        if (!Array.isArray(th[tk]) || th[tk].length !== 2 ||
            !isCount(th[tk][0], 99999) || !isCount(th[tk][1], 99999)) return false;
      }
    }
    if (st.defeated && st.defeated.some(function (d) { return typeof d !== 'string'; })) return false;
    if (st.repeats) {
      for (var rk in st.repeats) if (st.repeats.hasOwnProperty(rk) && !isCount(st.repeats[rk], 9999)) return false;
    }
    var flags = ['chest', 'sword', 'boss', 'raetsel', 'spiegel', 'linse', 'schaltwarte', 'schaltwarte1',
      'platten', 'leuchtturm', 'sandsturm', 'schultor', 'finale', 'spaeth', 'abspann'];
    for (var i = 0; i < flags.length; i++) if (!isFlag(st[flags[i]])) return false;
    if (!flagsOf(st.bosses) || !flagsOf(st.chests) || !flagsOf(st.revanche)) return false;
    // Fortschritt muss zusammenpassen: Finale nur mit offenem Schultor,
    // Abspann nur nach dem Finale, nie mehr Wappen als besiegte Bosse
    if (st.finale && !st.schultor) return false;
    if (st.abspann && !st.finale) return false;
    if (st.bosses) {
      var besiegt = 0;
      for (var b in st.bosses) if (st.bosses.hasOwnProperty(b) && st.bosses[b]) besiegt++;
      if ((st.wappen || 0) > besiegt) return false;
    }
    return true;
  }

  function parseCode(text) {
    try {
      var t = String(text || '').replace(/\s+/g, '');
      if (t.indexOf('LDP1-') !== 0) return null;
      var json = decodeURIComponent(escape(atob(t.slice(5))));
      var st = JSON.parse(json);
      return st && typeof st === 'object' ? st : null;
    } catch (e) {
      return null;
    }
  }

  return {
    write: write, read: read, clear: clear, code: code, parseCode: parseCode,
    valid: valid, plausible: plausible,
    backup: backup, hasBackup: hasBackup, restoreBackup: restoreBackup
  };
})();
