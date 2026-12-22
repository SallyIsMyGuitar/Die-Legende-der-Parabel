// fehler.js: Rückmeldung zu typischen Fehlern in der Aufgabenbox
// Fehler.text(aufgabe, eingabe) vergleicht eine falsche Antwort mit den
// Werten, die bei bekannten Denkfehlern herauskommen. Nur wenn die Eingabe
// genau dazu passt, gibt es einen Text, sonst null (dann bleibt es beim Kreuz).
// eingabe: Zahlen in der Reihenfolge der Felder bzw. [Nummer der Option].
// Die Aufgaben (tasks.js) liefern dafür typ und je nach Typ
//   S, P   Scheitel und Punkt        abc   Koeffizienten der Gleichung
//   d      x-Wert des Scheitels      arten Art jeder Antwortoption
// Texte vom Nutzer freigegeben (22.12.2026), nur nach Go ändern.
var Fehler = (function () {
  'use strict';

  var T = {
    vertauscht: 'xs und ys sind vertauscht. Der Scheitel ist S(xs|ys).',
    vzXs: 'Vorzeichen von xs: In der Klammer steht x − xs. Bei (x + 2) ist xs = −2.',
    vzYs: 'Vorzeichen von ys: ys steht so in der Gleichung, wie es ist.',
    vzA: 'Vorzeichen von a: Ist die Parabel nach oben oder nach unten geöffnet?',
    aFalsch: 'Der Scheitel stimmt, aber a noch nicht. Setze P ein.',
    quadriert: 'Hast du die Klammer quadriert? Es gilt a = (y − ys) : (x − xs)².',
    quadratNegativ: 'Ein Quadrat ist nie negativ: (−3)² = 9.',
    vzX: 'Beachte das Vorzeichen von x in der Aufgabe.',
    oeffnung: 'Achte auf die Öffnung: Ist der Scheitel der tiefste oder der höchste Punkt?',
    grenze: 'Die Grenze der Wertemenge ist ys.',
    alleWerte: 'Nicht alle Werte kommen vor: Der Scheitel begrenzt die Wertemenge.',
    diskriminante: 'Vorzeichen: Es gilt D = b² − 4ac, nicht b² + 4ac.',
    anzahl: 'Prüfe das Vorzeichen von D: D > 0 zwei, D = 0 eine, D < 0 keine Lösung.',
    reihenfolge: 'x1 und x2 sind vertauscht. x1 ist die kleinere Zahl.',
    minusB: 'Beide Vorzeichen sind verkehrt. In der Formel steht −b.',
    geteilt: 'Am Ende durch 2a teilen, nicht nur durch 2 oder a.',
    halbeWeite: 'Das ist nur die Hälfte: Der Scheitel liegt in der Mitte der Flugbahn.',
    stelleStattHoehe: 'Das ist die Stelle des Scheitels. Gefragt ist die Höhe ys.',
    zweiSeiten: 'Das sind zwei Seiten zusammen. Beim Quadrat gilt x = U : 4.',
    flaeche: 'x stimmt. Berechne A = x · y mit beiden Seiten.'
  };

  function eq(a, b) { return Math.abs(a - b) < 1e-6; }
  // Vorzeichen verkehrt (bei 0 gibt es kein falsches Vorzeichen)
  function neg(v, soll) { return !eq(soll, 0) && eq(v, -soll); }

  // a falsch: Vorzeichen, Klammer nicht quadriert (braucht S und P)
  function pruefeA(t, a, soll) {
    if (neg(a, soll)) return T.vzA;
    if (t.S && t.P && eq(a, (t.P[1] - t.S[1]) / (t.P[0] - t.S[0]))) return T.quadriert;
    return null;
  }

  // Aufgaben mit xs und ys (mit oder ohne a). Gibt es mehrere Fehler auf
  // einmal, bleibt es beim Kreuz.
  // klammer/gleichung: Der Text zu xs bzw. ys passt zur Aufgabenstellung
  function pruefeScheitel(t, v, klammer, gleichung) {
    var i = t.felder.length === 3 ? 1 : 0;   // Feld 0 ist bei drei Feldern a
    var L = t.loesung;
    var aOk = i === 0 || eq(v[0], L[0]);
    var xOk = eq(v[i], L[i]), yOk = eq(v[i + 1], L[i + 1]);
    if (xOk && yOk) return pruefeA(t, v[0], L[0]) || (t.P ? T.aFalsch : null);
    if (!aOk) return null;
    if (eq(v[i], L[i + 1]) && eq(v[i + 1], L[i])) return T.vertauscht;
    if (klammer && yOk && neg(v[i], L[i])) return T.vzXs;
    if (gleichung && xOk && neg(v[i + 1], L[i + 1])) return T.vzYs;
    return null;
  }

  // Zwei Lösungen x1 < x2; formel: Die Aufgabe wird mit der Lösungsformel gelöst
  function pruefeLoesungen(t, v, formel) {
    var x1 = t.loesung[0], x2 = t.loesung[1];
    if (eq(v[0], x2) && eq(v[1], x1)) return T.reihenfolge;
    if (!formel) return null;
    var lo = Math.min(v[0], v[1]), hi = Math.max(v[0], v[1]);
    // Ergebnisse k · x1 und k · x2: nicht bzw. nur teilweise durch 2a geteilt
    function mal(k) { return eq(lo, Math.min(k * x1, k * x2)) && eq(hi, Math.max(k * x1, k * x2)); }
    var a = t.abc[0];
    // Bei a = −1 führen +b und das Teilen durch 2 zum selben Ergebnis: kein Text
    if (mal(-1)) return a === -1 ? null : T.minusB;
    if (mal(2 * a) || mal(2) || (a !== 1 && mal(a))) return T.geteilt;
    return null;
  }

  var PRUEFER = {
    normalPunkt: function (t, v) {
      if (!neg(v[0], t.loesung[0])) return null;
      return t.felder[0].key === 'y' ? T.quadratNegativ : T.vzX;
    },
    aBeschreibung: function (t, v) { return pruefeA(t, v[0], t.loesung[0]); },
    aBestimmen: function (t, v) { return pruefeA(t, v[0], t.loesung[0]); },
    scheitelAblesen: function (t, v) { return pruefeScheitel(t, v, true, true); },
    spfAusS: function (t, v) { return pruefeScheitel(t, v, true, true); },
    spfAufstellen: function (t, v) { return pruefeScheitel(t, v, true, false); },
    spfAusSP: function (t, v) { return pruefeScheitel(t, v, true, false); },
    verschiebung: function (t, v) { return pruefeScheitel(t, v, true, false); },
    scheitelAllgemein: function (t, v) { return pruefeScheitel(t, v, false, false); },
    umformen: function (t, v) { return pruefeScheitel(t, v, false, false); },
    // Felder y, x: für die gemeinsame Prüfung in die Reihenfolge xs, ys bringen
    wertemenge: function (t, v) {
      return pruefeScheitel({ felder: t.felder, loesung: [t.loesung[1], t.loesung[0]] }, [v[1], v[0]], true, true);
    },
    wertemengeAuswahl: function (t, v) { return T[t.arten[v[0]]] || null; },
    diskriminante: function (t, v) {
      return eq(v[0], t.abc[1] * t.abc[1] + 4 * t.abc[0] * t.abc[2]) ? T.diskriminante : null;
    },
    anzahlLoesungen: function () { return T.anzahl; },
    loesungsformel: function (t, v) { return pruefeLoesungen(t, v, true); },
    schnittGerade: function (t, v) { return pruefeLoesungen(t, v, true); },
    nullstellenSF: function (t, v) { return pruefeLoesungen(t, v, false); },
    wurfparabel: function (t, v) {
      if (!eq(v[0], t.d)) return null;
      return t.felder[0].key === 'x' ? T.halbeWeite : T.stelleStattHoehe;
    },
    extremwert: function (t, v) {
      if (eq(v[0], t.loesung[0])) return T.flaeche;
      return eq(v[0], 2 * t.loesung[0]) ? T.zweiSeiten : null;
    }
  };

  // Text zu einer falschen Antwort oder null
  function text(t, eingabe) {
    return PRUEFER[t.typ] ? PRUEFER[t.typ](t, eingabe) : null;
  }

  return { text: text, TEXTE: T };
})();
