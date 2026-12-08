// codepanel.js: Spielstand-Code zum Kopieren und Einfuegen (Schritt 4)
// Ein DOM-Panel ueber dem Canvas: Der Code laesst sich markieren und
// kopieren oder ein fremder Code einfuegen und uebernehmen. Kein Server,
// keine Datenuebertragung: Alles bleibt auf dem Geraet (save.js).
// Waehrend das Panel offen ist, hoert das Spiel auf Tasten (Input.setSuspended).
var CodePanel = (function () {
  'use strict';

  var el, out, inp, msg, warn, restoreRow;
  var screenOk = null;   // Pruefung des Rastorts (von main.js uebergeben)
  var pending = null;    // Code, dessen Uebernahme noch bestaetigt werden muss

  function init() {
    el = document.getElementById('code-panel');
    out = document.getElementById('code-out');
    inp = document.getElementById('code-in');
    msg = document.getElementById('code-msg');
    warn = document.getElementById('code-warn');
    restoreRow = document.getElementById('code-restore-row');
    document.getElementById('code-close').addEventListener('click', close);
    document.getElementById('code-copy').addEventListener('click', copy);
    document.getElementById('code-apply').addEventListener('click', apply);
    document.getElementById('code-restore').addEventListener('click', restore);
    // Neuer Text im Feld: eine angefangene Rueckfrage gilt nicht mehr
    inp.addEventListener('input', function () { pending = null; });
  }

  // saveFailed = true: Das automatische Speichern ist gescheitert. Dann
  // erscheint oben eine Warnung und der Code ist gleich zum Kopieren markiert.
  function open(state, check, saveFailed) {
    screenOk = check || null;
    out.value = Save.code(state);
    inp.value = '';
    inp.classList.remove('error');
    pending = null;
    setMsg('');
    warn.hidden = !saveFailed;
    restoreRow.hidden = !Save.hasBackup();
    el.hidden = false;
    Input.setSuspended(true);
  }

  function close() {
    el.hidden = true;
    Input.setSuspended(false);
  }

  // ok = true: Erfolgsmeldung (gruen), sonst Fehler bzw. Rueckfrage (rot)
  function setMsg(text, ok) {
    msg.textContent = text || '';
    msg.className = ok ? 'ok' : '';
  }

  // Code in die Zwischenablage legen; Fallback: Text markieren zum Kopieren
  function copy() {
    out.focus();
    out.select();
    setMsg('');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(out.value).then(function () {
        setMsg('Code kopiert.', true);
      }).catch(function () {
        setMsg('Code ist markiert: bitte selbst kopieren.');
      });
    } else {
      setMsg('Code ist markiert: bitte selbst kopieren.');
    }
  }

  // Eingefuegten Code uebernehmen: pruefen, nachfragen, alten Stand sichern,
  // speichern, Seite neu laden
  function apply() {
    var st = Save.parseCode(inp.value);
    if (!st) {
      setMsg('Das ist kein gueltiger Spielstand-Code.');
      inp.classList.add('error');
      return;
    }
    // Form und Rastort pruefen; der vorhandene Stand bleibt sonst unveraendert
    if (!Save.valid(st, screenOk || function (n) { return n === 'schulhof' || World.hasScreen(n); }) ||
        !Save.plausible(st)) {
      setMsg('Der Code ist unvollstaendig oder passt nicht zu diesem Spiel.');
      inp.classList.add('error');
      return;
    }
    inp.classList.remove('error');
    // Rueckfrage: Ein vorhandener Stand wird ersetzt, das Merkbuch steht
    // nicht im Code. Erst ein zweites Tippen auf Übernehmen ersetzt ihn.
    var text = inp.value.replace(/\s+/g, '');
    if (Save.read() && pending !== text) {
      pending = text;
      setMsg('Dein bisheriger Spielstand wird ersetzt, die Merkbuch-Einträge gehen dabei verloren. ' +
        'Er bleibt als Sicherung erhalten. Zum Bestätigen noch einmal Übernehmen tippen.');
      return;
    }
    pending = null;
    if (!Save.backup()) {
      setMsg('Speichern nicht möglich (der Browser blockiert den Speicher). Der alte Stand bleibt.');
      inp.classList.add('error');
      return;
    }
    if (!Save.write(st)) {
      setMsg('Speichern nicht moeglich (der Browser blockiert den Speicher). Der alte Stand bleibt.');
      inp.classList.add('error');
      return;
    }
    location.reload();
  }

  // Stand vor dem letzten Code-Import zurueckholen (tauscht mit dem aktuellen)
  function restore() {
    if (!Save.restoreBackup()) {
      setMsg('Zurückholen nicht möglich (keine Sicherung oder Speicher blockiert).');
      return;
    }
    location.reload();
  }

  init();
  return { init: init, open: open };
})();
