/* GhostRuta · entrada.js — mando (Gamepad API), teclado y mando de la tele, unificados en acciones.
 * Carrera: gas, freno, turbo y dirección (con el stick, proporcional). Menús: arriba/abajo/izq/der, ok, atras.
 * Si está el traductor de GhostJuegos (/GhostJuegos/js/mando.js), cualquier mando USB configurado allí funciona igual.
 * Un Fantasma en el Sistema · https://unfantasmaenelsistema.com
 */
(function () {
  'use strict';
  var GR = window.GR = window.GR || {};
  var ACCIONES = ['izq', 'der', 'arriba', 'abajo', 'gas', 'freno', 'turbo', 'ok', 'atras', 'pausa', 'salir'];
  var POR_TECLA = {
    ArrowLeft: ['izq'], a: ['izq'], A: ['izq'], ArrowRight: ['der'], d: ['der'], D: ['der'],
    ArrowUp: ['arriba', 'gas'], w: ['arriba', 'gas'], W: ['arriba', 'gas'],
    ArrowDown: ['abajo', 'freno'], s: ['abajo', 'freno'], S: ['abajo', 'freno'],
    ' ': ['ok', 'gas'], z: ['ok', 'gas'], Z: ['ok', 'gas'], Enter: ['ok', 'turbo'],
    x: ['freno', 'atras'], X: ['freno', 'atras'], Shift: ['turbo'], c: ['turbo'], C: ['turbo'],
    p: ['pausa'], P: ['pausa'], Escape: ['pausa', 'atras'], Backspace: ['salir', 'atras']
  };
  // mando de la tele LG: flechas, OK (13), Atrás (461), botón rojo (403)
  var POR_CODIGO = { 37: ['izq'], 38: ['arriba', 'gas'], 39: ['der'], 40: ['abajo', 'freno'], 13: ['ok', 'turbo'], 461: ['pausa', 'atras'], 403: ['turbo'], 27: ['pausa', 'atras'] };

  var teclas = {}, actual = {}, previo = {}, giro = 0;
  if (window.GJMando) { window.GJMando.instala(window); }

  function accionesDe(e) { return POR_TECLA[e.key] || POR_CODIGO[e.keyCode]; }
  window.addEventListener('keydown', function (e) {
    var l = accionesDe(e);
    if (GR.Sonido) { GR.Sonido.desbloquea(); }
    if (l) { l.forEach(function (a) { teclas[a] = true; }); e.preventDefault(); }
  });
  window.addEventListener('keyup', function (e) {
    var l = accionesDe(e);
    if (l) { l.forEach(function (a) { teclas[a] = false; }); e.preventDefault(); }
  });
  window.addEventListener('blur', function () { teclas = {}; });
  window.addEventListener('pointerdown', function () { if (GR.Sonido) { GR.Sonido.desbloquea(); } });

  function leePad() {
    var l = navigator.getGamepads ? navigator.getGamepads() : [], e = { eje: 0 };
    for (var i = 0; i < l.length; i++) {
      var p = l[i];
      if (!p) { continue; }
      var b = function (n) { var x = p.buttons[n]; return !!(x && (x.pressed || x.value > 0.4)); };
      var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (Math.abs(ax) > 0.2) { e.eje = ax; }
      e.izq = e.izq || b(14) || ax < -0.5;
      e.der = e.der || b(15) || ax > 0.5;
      e.arriba = e.arriba || b(12) || ay < -0.5;
      e.abajo = e.abajo || b(13) || ay > 0.5;
      e.gas = e.gas || b(0) || b(7) || b(12);
      e.freno = e.freno || b(1) || b(6) || b(13);
      e.turbo = e.turbo || b(2) || b(3) || b(5);
      e.ok = e.ok || b(0) || b(9);
      e.atras = e.atras || b(1);
      e.pausa = e.pausa || b(9);
      e.salir = e.salir || b(8);
    }
    return e;
  }

  function actualiza() {
    previo = actual;
    var p = leePad(), algo = false;
    actual = {};
    ACCIONES.forEach(function (k) {
      actual[k] = !!(teclas[k] || p[k]);
      if (p[k]) { algo = true; }
    });
    // dirección: el stick es proporcional; flechas o cruceta, todo o nada
    giro = Math.abs(p.eje) > 0.2 ? Math.max(-1, Math.min(1, (p.eje - (p.eje > 0 ? 0.2 : -0.2)) / 0.7)) : (actual.izq ? -1 : 0) + (actual.der ? 1 : 0);
    if (algo && GR.Sonido) { GR.Sonido.desbloquea(); }
  }

  GR.Entrada = {
    actualiza: actualiza,
    pulsa: function (k) { return !!actual[k]; },
    recien: function (k) { return !!actual[k] && !previo[k]; },
    giro: function () { return giro; }
  };
})();
