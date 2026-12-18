/* GhostRuta · sprites.js — coches, decorado y fondos, todo dibujado en código (pixel art).
 * Todo se pinta UNA vez al cargar en lienzos fuera de pantalla: durante la carrera solo se copian (barato en la tele).
 * Un Fantasma en el Sistema · https://unfantasmaenelsistema.com
 */
(function () {
  'use strict';
  var GR = window.GR = window.GR || {};

  function lienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function disco(x, cx, cy, r, col) {
    x.fillStyle = col;
    for (var j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++) {
      var dy = j + 0.5 - cy, m = r * r - dy * dy;
      if (m < 0) { continue; }
      var a = Math.sqrt(m);
      x.fillRect(Math.round(cx - a), j, Math.round(cx + a) - Math.round(cx - a), 1);
    }
  }
  function elipse(x, cx, cy, rx, ry, col) {
    x.fillStyle = col;
    for (var j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
      var dy = (j + 0.5 - cy) / ry, m = 1 - dy * dy;
      if (m < 0) { continue; }
      var a = rx * Math.sqrt(m);
      x.fillRect(Math.round(cx - a), j, Math.round(cx + a) - Math.round(cx - a), 1);
    }
  }
  function R(x, col, a, b, w, h) { x.fillStyle = col; x.fillRect(a, b, w, h); }
  // mezcla un color #rrggbb con blanco (f>0) o negro (f<0)
  function tono(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = f > 0 ? 255 : 0, k = Math.abs(f);
    r = Math.round(r + (t - r) * k); g = Math.round(g + (t - g) * k); b = Math.round(b + (t - b) * k);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function semilla(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  /* ---------- conductores (se ven por la luna trasera) ---------- */
  var CABEZAS = {
    fantasma: function (x, c) { disco(x, c, 7, 5, '#f4f6ff'); R(x, '#f4f6ff', c - 5, 7, 10, 4); R(x, '#0d0b1e', c - 2, 6, 1, 3); R(x, '#0d0b1e', c + 2, 6, 1, 3); },
    gusano: function (x, c) { disco(x, c, 7, 5, '#4ade80'); disco(x, c - 1, 5, 2, '#86efac'); R(x, '#fff', c + 1, 5, 2, 2); R(x, '#0d0b1e', c + 2, 6, 1, 1); },
    virus: function (x, c) { R(x, '#fca5a5', c - 6, 7, 12, 1); R(x, '#fca5a5', c, 1, 1, 12); R(x, '#fca5a5', c - 4, 3, 1, 1); R(x, '#fca5a5', c + 4, 3, 1, 1); disco(x, c, 7, 4, '#ef4444'); R(x, '#fff', c - 2, 6, 1, 2); R(x, '#fff', c + 2, 6, 1, 2); },
    troyano: function (x, c) { R(x, '#7e22ce', c - 5, 3, 11, 9); R(x, '#a855f7', c - 5, 3, 11, 1); R(x, '#facc15', c, 3, 1, 9); R(x, '#facc15', c - 5, 7, 11, 1); disco(x, c - 2, 2, 1.5, '#facc15'); disco(x, c + 2, 2, 1.5, '#facc15'); },
    spyware: function (x, c) { disco(x, c, 7, 5, '#e5e7eb'); disco(x, c, 7, 2.6, '#dc2626'); R(x, '#0d0b1e', c, 7, 1, 1); R(x, '#fff', c - 1, 5, 1, 1); },
    ransomware: function (x, c) { R(x, '#9ca3af', c - 2, 1, 5, 1); R(x, '#9ca3af', c - 3, 1, 1, 5); R(x, '#9ca3af', c + 2, 1, 1, 5); R(x, '#dc2626', c - 5, 5, 11, 7); R(x, '#fca5a5', c - 5, 5, 11, 1); R(x, '#1c1917', c, 7, 1, 3); }
  };

  /* ---------- coche visto desde atrás: 64×40; giro -1/0/1, rueda 0/1 (dibujo de la banda), freno ---------- */
  function coche(p, giro, rueda, freno) {
    var c = lienzo(64, 40), x = c.getContext('2d'), s = giro * 3, i, j, hw;
    elipse(x, 32, 37, 31, 3, 'rgba(0,0,0,0.4)');
    // neumáticos (el del lado hacia el que gira asoma más)
    function neum(x0, w) {
      R(x, '#0b0f19', x0, 22, w, 16);
      for (i = 0; i < 4; i++) { R(x, '#374151', x0 + 1, 23 + ((i * 4 + rueda * 2) % 15), w - 2, 1); }
      R(x, '#1f2937', x0, 22, w, 1);
    }
    neum(giro < 0 ? 0 : 1, giro < 0 ? 12 : 10); neum(giro > 0 ? 52 : 53, giro > 0 ? 12 : 10);
    // carrocería
    R(x, p.osc, 2, 15, 60, 19);
    R(x, p.col, 3, 15, 58, 16);
    R(x, p.cla, 3, 15, 58, 2);
    R(x, tono(p.col, -0.25), 3, 26, 58, 5);
    R(x, p.col, 0, 19, 5, 10); R(x, p.col, 59, 19, 5, 10);           // aletas
    R(x, p.cla, 0, 19, 5, 1); R(x, p.cla, 59, 19, 5, 1);
    R(x, p.osc, 0, 28, 5, 1); R(x, p.osc, 59, 28, 5, 1);
    R(x, p.acento, 28, 15, 8, 16); R(x, tono(p.acento, 0.35), 28, 15, 8, 1);   // franja
    // pilotos traseros
    R(x, '#450a0a', 5, 18, 17, 6); R(x, '#450a0a', 42, 18, 17, 6);
    R(x, freno ? '#fee2e2' : '#dc2626', 6, 19, 15, 4); R(x, freno ? '#fee2e2' : '#dc2626', 43, 19, 15, 4);
    R(x, freno ? '#ffffff' : '#fca5a5', 6, 19, 15, 1); R(x, freno ? '#ffffff' : '#fca5a5', 43, 19, 15, 1);
    if (freno) { R(x, 'rgba(248,113,113,0.55)', 3, 16, 21, 10); R(x, 'rgba(248,113,113,0.55)', 40, 16, 21, 10); }
    // matrícula de la casa
    R(x, '#f8fafc', 25, 23, 14, 6); R(x, '#0e7490', 25, 23, 2, 6);
    R(x, '#1e293b', 28, 25, 9, 1); R(x, '#1e293b', 28, 27, 9, 1);
    // difusor y escapes
    R(x, '#0f172a', 6, 30, 52, 4); R(x, '#1e293b', 6, 30, 52, 1);
    for (i = 0; i < 6; i++) { R(x, '#334155', 12 + i * 8, 31, 1, 3); }
    disco(x, 21, 32, 2, '#9ca3af'); disco(x, 21, 32, 1, '#111827');
    disco(x, 43, 32, 2, '#9ca3af'); disco(x, 43, 32, 1, '#111827');
    // cabina (trapecio) con la luna trasera y el piloto
    for (j = 0; j < 15; j++) {
      hw = 12 + j * 0.55;
      R(x, p.osc, Math.round(32 + s - hw - 1), j, Math.round(hw * 2 + 2), 1);
      R(x, p.col, Math.round(32 + s - hw), j, Math.round(hw * 2), 1);
    }
    for (j = 2; j < 12; j++) {
      hw = 9 + j * 0.5;
      R(x, j < 4 ? '#334155' : '#0f172a', Math.round(32 + s - hw), j, Math.round(hw * 2), 1);
    }
    CABEZAS[p.id](x, 32 + s);
    R(x, 'rgba(148,163,184,0.35)', Math.round(32 + s - 9), 3, 4, 1);
    R(x, p.cla, Math.round(32 + s - 12), 0, 24, 1);
    // alerón
    var a = Math.round(s / 2);
    R(x, p.osc, 15 + a, 12, 3, 4); R(x, p.osc, 46 + a, 12, 3, 4);
    R(x, p.osc, 3 + a, 9, 58, 4); R(x, p.acento, 4 + a, 10, 56, 2); R(x, tono(p.acento, 0.4), 4 + a, 10, 56, 1);
    R(x, p.osc, 2 + a, 7, 3, 8); R(x, p.osc, 59 + a, 7, 3, 8);
    return c;
  }
  var PILOTOS = [
    { id: 'fantasma', nombre: 'Fantasma', col: '#e0f2fe', osc: '#0c4a6e', cla: '#ffffff', acento: '#0891b2' },
    { id: 'gusano', nombre: 'Gusano', col: '#22c55e', osc: '#14532d', cla: '#86efac', acento: '#facc15' },
    { id: 'virus', nombre: 'Virus', col: '#ef4444', osc: '#7f1d1d', cla: '#fca5a5', acento: '#f8fafc' },
    { id: 'troyano', nombre: 'Troyano', col: '#a855f7', osc: '#3b0764', cla: '#d8b4fe', acento: '#facc15' },
    { id: 'spyware', nombre: 'Spyware', col: '#64748b', osc: '#1e293b', cla: '#cbd5e1', acento: '#dc2626' },
    { id: 'ransomware', nombre: 'Ransomware', col: '#f97316', osc: '#7c2d12', cla: '#fdba74', acento: '#1c1917' }
  ];
  var COCHES = PILOTOS.map(function (p) {
    var set = { giro: [[], [], []], freno: [] };
    for (var r = 0; r < 2; r++) {
      for (var g = -1; g <= 1; g++) { set.giro[g + 1][r] = coche(p, g, r, false); }
      set.freno[r] = coche(p, 0, r, true);
    }
    return set;
  });
  function llama(f) {
    var c = lienzo(8, 12), x = c.getContext('2d');
    elipse(x, 4, f ? 4 : 5, 3.5, f ? 4 : 5, 'rgba(56,189,248,0.8)');
    elipse(x, 4, f ? 3 : 4, 2, f ? 3 : 4, '#e0f2fe');
    return c;
  }

  /* ---------- decorado (cada uno con su tamaño de dibujo; el tamaño en el mundo lo fija la pista) ---------- */
  function palmera() {
    var c = lienzo(40, 70), x = c.getContext('2d'), i;
    for (i = 0; i < 52; i++) { var px = 18 + Math.round(Math.sin(i / 18) * 4); R(x, i % 6 < 3 ? '#92400e' : '#78350f', px, 18 + i, 5, 1); }
    [[-1, -0.2], [1, -0.2], [-1, 0.5], [1, 0.5], [-0.4, -0.9], [0.4, -0.9]].forEach(function (h) {
      for (var k = 0; k < 16; k++) { R(x, k % 3 ? '#15803d' : '#22c55e', Math.round(20 + h[0] * k), Math.round(17 + h[1] * k + k * k * 0.04), 3, 3); }
    });
    disco(x, 20, 17, 3, '#713f12');
    return c;
  }
  function pino(nieve) {
    var c = lienzo(32, 64), x = c.getContext('2d');
    R(x, '#78350f', 14, 50, 4, 14);
    for (var k = 0; k < 4; k++) {
      var y0 = 4 + k * 12, w = 10 + k * 5;
      for (var j = 0; j < 16; j++) {
        var ww = Math.round(w * j / 16);
        R(x, j % 4 === 0 ? '#166534' : '#14532d', 16 - ww, y0 + j, ww * 2, 1);
        if (nieve && j < 5) { R(x, '#f1f5f9', 16 - ww, y0 + j, ww * 2, 1); }
        else if (nieve && j === 15) { R(x, '#e2e8f0', 16 - ww, y0 + j, Math.max(2, ww - 3), 1); }
      }
    }
    return c;
  }
  function arbol(a, b) {
    var c = lienzo(40, 60), x = c.getContext('2d');
    R(x, '#451a03', 18, 34, 5, 26); R(x, '#713f12', 18, 34, 2, 26);
    disco(x, 20, 22, 15, a); disco(x, 11, 30, 9, a); disco(x, 29, 30, 9, a);
    disco(x, 16, 16, 7, b); disco(x, 26, 24, 6, b);
    return c;
  }
  function roca(a, b, cc) { var c = lienzo(36, 22), x = c.getContext('2d'); disco(x, 18, 16, 14, a); disco(x, 15, 13, 10, b); disco(x, 12, 10, 4, cc); return c; }
  function arbusto(col) { var c = lienzo(30, 16), x = c.getContext('2d'); disco(x, 9, 10, 7, col); disco(x, 20, 9, 8, col); disco(x, 15, 7, 6, tono(col, 0.3)); return c; }
  function sombrilla(a, b) {
    var c = lienzo(30, 36), x = c.getContext('2d');
    R(x, '#e5e7eb', 14, 8, 2, 28);
    for (var j = 0; j < 8; j++) { var w = 4 + j * 1.6; for (var i = -w; i < w; i++) { R(x, Math.floor((i + 20) / 4) % 2 ? a : b, Math.round(15 + i), j + 2, 1, 1); } }
    return c;
  }
  function edificio(col, ventana, noche, alto, sem) {
    var c = lienzo(56, alto), x = c.getContext('2d'), r = semilla(sem || 3);
    R(x, col, 0, 0, 56, alto); R(x, 'rgba(0,0,0,0.25)', 46, 0, 10, alto); R(x, tono(col.charAt(0) === '#' ? col : '#444444', 0.15), 0, 0, 56, 2);
    for (var j = 6; j < alto - 14; j += 10) { for (var i = 5; i < 44; i += 9) { R(x, noche ? (r() < 0.6 ? ventana : '#1f2937') : ventana, i, j, 5, 6); } }
    R(x, '#111827', 22, alto - 12, 12, 12);
    return c;
  }
  function farola(noche) {
    var c = lienzo(24, 72), x = c.getContext('2d');
    if (noche) { disco(x, 12, 6, 10, 'rgba(253,230,138,0.25)'); }
    R(x, '#6b7280', 11, 6, 2, 66); R(x, '#4b5563', 9, 68, 6, 4); R(x, '#4b5563', 6, 3, 12, 4); R(x, noche ? '#fef3c7' : '#d1d5db', 7, 6, 10, 2);
    return c;
  }
  function senal(dir) {
    var c = lienzo(28, 34), x = c.getContext('2d');
    R(x, '#9ca3af', 13, 18, 2, 16); R(x, '#111827', 0, 0, 28, 20); R(x, '#facc15', 1, 1, 26, 18);
    for (var k = 0; k < 2; k++) {
      var ox = 7 + k * 8;
      for (var j = 0; j < 6; j++) { var d = dir > 0 ? j : 5 - j; R(x, '#111827', ox + d, 4 + j, 3, 1); R(x, '#111827', ox + d, 15 - j, 3, 1); }
    }
    return c;
  }
  // vallas con consejos de seguridad (la casa es una web de ciberseguridad)
  function valla(l1, l2, fondo, color) {
    var c = lienzo(112, 60), x = c.getContext('2d');
    R(x, '#4b5563', 18, 40, 4, 20); R(x, '#4b5563', 90, 40, 4, 20);
    R(x, '#111827', 0, 0, 112, 42); R(x, fondo, 2, 2, 108, 38);
    disco(x, 16, 16, 8, '#f4f6ff'); R(x, '#f4f6ff', 8, 16, 17, 10); R(x, '#0d0b1e', 13, 13, 2, 3); R(x, '#0d0b1e', 18, 13, 2, 3);
    for (var i = 0; i < 4; i++) { R(x, fondo, 9 + i * 4, 24, 2, 2); }
    x.fillStyle = color; x.textBaseline = 'top';
    var t = 9; x.font = 'bold 9px Verdana, sans-serif';   // reduce la letra si la frase no cabe
    while (t > 6 && Math.max(x.measureText(l1).width, x.measureText(l2).width) > 78) { t -= 0.5; x.font = 'bold ' + t + 'px Verdana, sans-serif'; }
    x.fillText(l1, 30, 9); x.fillText(l2, 30, 22);
    return c;
  }
  function torreNeon(a, b) {
    var c = lienzo(20, 84), x = c.getContext('2d');
    R(x, '#0f172a', 4, 0, 12, 84); R(x, a, 5, 2, 2, 80); R(x, b, 13, 2, 2, 80);
    for (var j = 6; j < 80; j += 12) { R(x, b, 7, j, 6, 2); }
    return c;
  }
  function servidor() {
    var c = lienzo(36, 64), x = c.getContext('2d');
    R(x, '#111827', 0, 0, 36, 64); R(x, '#1f2937', 2, 2, 32, 60);
    for (var j = 5; j < 58; j += 7) { R(x, '#374151', 4, j, 28, 5); R(x, (j * 3) % 4 ? '#22d3ee' : '#f472b6', 27, j + 2, 2, 1); R(x, '#4ade80', 24, j + 2, 1, 1); }
    return c;
  }
  function meta() {
    var c = lienzo(200, 52), x = c.getContext('2d');
    R(x, '#e5e7eb', 4, 6, 6, 46); R(x, '#e5e7eb', 190, 6, 6, 46);
    R(x, '#111827', 0, 0, 200, 22);
    for (var i = 0; i < 50; i++) { for (var j = 0; j < 5; j++) { if ((i + j) % 2) { R(x, '#f8fafc', i * 4, 1 + j * 4, 4, 4); } } }
    R(x, '#0e7490', 70, 3, 60, 16); x.fillStyle = '#fff'; x.font = 'bold 12px Verdana, sans-serif'; x.textBaseline = 'top'; x.fillText('META', 84, 5);
    return c;
  }
  function cactus() {
    var c = lienzo(28, 48), x = c.getContext('2d');
    R(x, '#166534', 11, 4, 7, 44); R(x, '#22c55e', 12, 4, 2, 44); disco(x, 14.5, 5, 3.5, '#166534');
    R(x, '#166534', 3, 18, 4, 14); R(x, '#166534', 3, 30, 10, 4); disco(x, 5, 18, 2, '#166534');
    R(x, '#166534', 21, 12, 4, 14); R(x, '#166534', 16, 24, 9, 4); disco(x, 23, 12, 2, '#166534');
    R(x, '#4ade80', 4, 18, 1, 12); R(x, '#4ade80', 22, 12, 1, 12);
    return c;
  }
  function mesa(a, b) {
    var c = lienzo(80, 50), x = c.getContext('2d');
    for (var j = 0; j < 50; j++) { var w = 26 + j * 0.55 + (j > 40 ? (j - 40) * 2 : 0); R(x, j % 9 < 2 ? b : a, Math.round(40 - w), j, Math.round(w * 2), 1); }
    R(x, tono(a, 0.25), 14, 0, 52, 2);
    return c;
  }
  function contenedor(col) {
    var c = lienzo(60, 26), x = c.getContext('2d');
    R(x, tono(col, -0.4), 0, 0, 60, 26); R(x, col, 1, 1, 58, 24);
    for (var i = 4; i < 58; i += 4) { R(x, tono(col, -0.2), i, 2, 1, 22); }
    R(x, tono(col, 0.3), 1, 1, 58, 1);
    return c;
  }
  function pila(cols) {
    var c = lienzo(60, 26 * cols.length), x = c.getContext('2d');
    cols.forEach(function (col, k) { x.drawImage(contenedor(col), 0, (cols.length - 1 - k) * 26); });
    return c;
  }
  function grua() {
    var c = lienzo(70, 120), x = c.getContext('2d'), j;
    R(x, '#f59e0b', 30, 20, 8, 100);
    for (j = 22; j < 118; j += 8) { R(x, '#b45309', 31, j, 6, 1); }
    R(x, '#f59e0b', 0, 16, 70, 6); for (j = 2; j < 68; j += 6) { R(x, '#b45309', j, 17, 1, 4); }
    R(x, '#374151', 50, 22, 1, 40); R(x, '#111827', 46, 60, 9, 6);
    R(x, '#1f2937', 26, 6, 16, 10); R(x, '#93c5fd', 29, 8, 10, 4);
    return c;
  }
  function munecoNieve() {
    var c = lienzo(26, 36), x = c.getContext('2d');
    disco(x, 13, 26, 9, '#f8fafc'); disco(x, 13, 12, 6.5, '#f8fafc'); disco(x, 11, 10, 2.5, '#ffffff');
    R(x, '#0f172a', 11, 10, 1, 1); R(x, '#0f172a', 15, 10, 1, 1); R(x, '#f97316', 13, 12, 4, 1);
    R(x, '#dc2626', 7, 16, 12, 2); R(x, '#dc2626', 15, 18, 3, 5);
    R(x, '#1e293b', 8, 4, 10, 2); R(x, '#1e293b', 10, 0, 6, 4);
    return c;
  }
  function hielo() {
    var c = lienzo(40, 34), x = c.getContext('2d');
    for (var j = 0; j < 34; j++) { var w = 6 + j * 0.55; R(x, j % 5 ? '#bae6fd' : '#e0f2fe', Math.round(20 - w + Math.sin(j / 3) * 2), j, Math.round(w * 2), 1); }
    R(x, '#7dd3fc', 22, 4, 3, 28); R(x, '#f0f9ff', 14, 8, 2, 14);
    return c;
  }
  function rocaVolcan() {
    var c = lienzo(40, 26), x = c.getContext('2d');
    disco(x, 20, 18, 15, '#1c1917'); disco(x, 16, 15, 10, '#292524');
    R(x, '#f97316', 10, 18, 6, 1); R(x, '#fb923c', 24, 13, 1, 6); R(x, '#f97316', 22, 20, 8, 1);
    return c;
  }
  function charcoLava() {
    var c = lienzo(60, 12), x = c.getContext('2d');
    elipse(x, 30, 6, 30, 6, '#7c2d12'); elipse(x, 30, 6, 26, 4.5, '#ea580c'); elipse(x, 28, 5, 16, 2.5, '#fdba74');
    return c;
  }
  function neon(txt, col) {
    var c = lienzo(70, 64), x = c.getContext('2d');
    R(x, '#374151', 33, 30, 4, 34);
    R(x, '#020617', 0, 0, 70, 32); R(x, col, 0, 0, 70, 2); R(x, col, 0, 30, 70, 2); R(x, col, 0, 0, 2, 32); R(x, col, 68, 0, 2, 32);
    x.fillStyle = col; x.font = 'bold 15px Verdana, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(txt, 35, 17);
    return c;
  }
  function pilar(col) {
    var c = lienzo(24, 90), x = c.getContext('2d');
    R(x, '#0f172a', 2, 0, 20, 90); R(x, tono(col, -0.5), 4, 2, 16, 86);
    for (var j = 4; j < 86; j += 6) { R(x, (j / 6) % 3 ? col : '#f8fafc', 6, j, 12, 2); }
    return c;
  }
  function chip() {
    var c = lienzo(48, 30), x = c.getContext('2d');
    for (var i = 4; i < 44; i += 5) { R(x, '#cbd5e1', i, 0, 2, 4); R(x, '#cbd5e1', i, 26, 2, 4); }
    R(x, '#0f172a', 0, 4, 48, 22); R(x, '#1e293b', 2, 6, 44, 18); R(x, '#22d3ee', 6, 10, 8, 1);
    x.fillStyle = '#94a3b8'; x.font = 'bold 8px Verdana, sans-serif'; x.textBaseline = 'top'; x.fillText('GR-64', 12, 12);
    return c;
  }
  function boya() {
    var c = lienzo(16, 22), x = c.getContext('2d');
    R(x, '#dc2626', 4, 6, 8, 12); R(x, '#f8fafc', 4, 10, 8, 3); R(x, '#374151', 7, 0, 2, 6); disco(x, 8, 1.5, 1.5, '#fde047');
    elipse(x, 8, 19, 8, 3, 'rgba(255,255,255,0.35)');
    return c;
  }
  function tronco() { var c = lienzo(40, 14), x = c.getContext('2d'); R(x, '#57301a', 2, 3, 36, 10); R(x, '#78350f', 2, 3, 36, 2); disco(x, 38, 8, 5, '#a16207'); disco(x, 38, 8, 2, '#713f12'); return c; }
  function columnaRoca(a, b) {
    var c = lienzo(40, 110), x = c.getContext('2d');
    for (var j = 0; j < 110; j++) { var w = 13 + Math.sin(j / 7) * 3 + (j > 95 ? (j - 95) : 0); R(x, (j >> 3) % 2 ? a : b, Math.round(20 - w), j, Math.round(w * 2), 1); }
    return c;
  }

  /* ---------- fondos en capas: cielo fijo; nubes, lejos y cerca se desplazan con las curvas ---------- */
  function fondo(tema, W, H) {
    var rnd = semilla(11), i, a;
    var cielo = lienzo(W, H), x = cielo.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, tema.cielo[0]); g.addColorStop(1, tema.cielo[1]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (tema.noche) { for (i = 0; i < 80; i++) { R(x, rnd() < 0.3 ? '#fde68a' : '#e2e8f0', rnd() * W | 0, rnd() * H * 0.45 | 0, 1, 1); } }
    if (tema.sol) {
      var sx = W * (tema.solX || 0.7), sy = H * (tema.solY || 0.26), sr = tema.noche ? 9 : 16;
      disco(x, sx, sy, sr * 2.4, 'rgba(255,255,255,0.06)'); disco(x, sx, sy, sr * 1.6, 'rgba(255,255,255,0.10)');
      disco(x, sx, sy, sr, tema.sol);
    }
    var base = Math.round(H * 0.52), DW = W * 2;
    var nubes = null;
    if (tema.nubes) {
      nubes = lienzo(DW, H); var z = nubes.getContext('2d');
      for (i = 0; i < 9; i++) {
        var nx = rnd() * DW, ny = 14 + rnd() * H * 0.25, nw = 30 + rnd() * 40;
        elipse(z, nx, ny, nw, 6 + rnd() * 3, tema.nubes);
        elipse(z, nx - nw * 0.35, ny - 4, nw * 0.45, 5, tema.nubes);
        elipse(z, nx + nw * 0.3, ny - 3, nw * 0.4, 5, tema.nubes);
      }
    }
    var lejos = lienzo(DW, H), y = lejos.getContext('2d'), cerca = lienzo(DW, H), zc = cerca.getContext('2d');
    var t = tema.lejos;
    if (t === 'mar' || t === 'puerto') {
      R(y, tema.colLejos, 0, base - 2, DW, H - base + 2); R(y, 'rgba(255,255,255,0.35)', 0, base - 2, DW, 1);
      for (i = 0; i < 40; i++) { R(y, 'rgba(255,255,255,0.25)', rnd() * DW | 0, base + rnd() * 20 | 0, 6 + rnd() * 10 | 0, 1); }
      if (t === 'puerto') {
        for (i = 0; i < 6; i++) {
          var gx = 30 + i * DW / 6 + rnd() * 30 | 0;
          R(y, '#1f2937', gx, base - 46, 3, 44); R(y, '#1f2937', gx - 18, base - 46, 34, 3); R(y, '#1f2937', gx + 12, base - 44, 1, 14);
          R(y, ['#b91c1c', '#1d4ed8', '#047857'][i % 3], gx - 30, base - 8, 24, 6);
        }
      }
    } else if (t === 'ciudad') {
      for (i = 0; i < DW; i += 6 + (rnd() * 10 | 0)) {
        var hh = 14 + rnd() * 50 | 0, ww = 8 + rnd() * 16 | 0;
        R(y, tema.colLejos, i, base - hh, ww, hh + 40);
        for (var v = base - hh + 3; v < base - 2; v += 5) { for (var u = i + 2; u < i + ww - 2; u += 4) { if (rnd() < 0.4) { R(y, tema.ventanas || '#fde68a', u, v, 1, 2); } } }
      }
    } else if (t === 'rejilla') {
      for (i = 0; i < DW; i++) { var mh = 30 + Math.sin(i / 40) * 16 + Math.sin(i / 13) * 6; R(y, tema.colLejos, i, base - mh, 1, mh); R(y, tema.sol || '#f0abfc', i, base - mh, 1, 1); }
    } else if (t === 'mesas') {
      for (i = 0; i < 7; i++) {
        var mx = rnd() * DW | 0, mw = 30 + rnd() * 50 | 0, mh2 = 20 + rnd() * 30 | 0;
        for (var k = 0; k < mh2; k++) { var e = k > mh2 - 8 ? (k - mh2 + 8) * 2 : 0; R(y, k % 7 < 2 ? tono(tema.colLejos, -0.15) : tema.colLejos, mx - e, base - mh2 + k, mw + e * 2, 1); }
      }
    } else if (t === 'volcan') {
      for (i = 0; i < DW; i++) {
        a = Math.PI * 2 * i / DW;
        var vh = 26 + Math.sin(a * 3) * 10 + Math.sin(a * 9) * 4, cx = ((i % (DW / 2)) - DW / 4) / (DW / 4);
        var cono = Math.max(0, 70 - Math.abs(cx) * 140);
        var h2 = Math.max(vh, cono > 62 ? 62 : cono);
        R(y, tema.colLejos, i, base - h2, 1, h2 + 2);
        if (cono > 40 && (i * 7) % 11 < 2) { R(y, '#f97316', i, base - h2 + 2, 1, 10 + (i % 9)); }
        if (cono >= 62) { R(y, '#fb923c', i, base - 63, 1, 2); }
      }
    } else if (t === 'bosque') {
      for (i = 0; i < DW; i += 3) { var th = 26 + Math.sin(i / 23) * 8 + (rnd() * 10 | 0); for (var q = 0; q < th; q++) { R(y, tema.colLejos, i - Math.round(q / 4), base - q, 3 + Math.round(q / 2), 1); } }
    } else if (t === 'canon') {
      for (i = 0; i < DW; i++) {
        a = Math.PI * 2 * i / DW;
        var ch2 = 50 + Math.sin(a * 4) * 18 + Math.sin(a * 11 + 2) * 7 + ((i >> 4) % 2) * 4;
        R(y, tema.colLejos, i, base - ch2, 1, ch2 + 2);
        if ((i >> 2) % 6 === 0) { R(y, tono(tema.colLejos, -0.2), i, base - ch2 + 4, 1, ch2 - 4); }
      }
    } else {
      for (i = 0; i < DW; i++) {
        a = Math.PI * 2 * i / DW;
        var mh3 = 34 + Math.sin(a * 3) * 16 + Math.sin(a * 7 + 1) * 8 + Math.sin(a * 13) * 3 + (t === 'glaciar' ? Math.abs(Math.sin(a * 23)) * 10 : 0);
        R(y, tema.colLejos, i, base - mh3, 1, mh3 + 2);
        if (tema.nieve && mh3 > 42) { R(y, '#f1f5f9', i, base - mh3, 1, Math.min(t === 'glaciar' ? 14 : 4, mh3 - 42)); }
      }
    }
    for (i = 0; i < DW; i++) {
      a = Math.PI * 2 * i / DW;
      var hc = 10 + Math.sin(a * 5 + 2) * 6 + Math.sin(a * 11) * 3;
      R(zc, tema.colCerca, i, base - hc + 6, 1, hc + 2);
    }
    return { cielo: cielo, nubes: nubes, lejos: lejos, cerca: cerca, base: base };
  }

  /* ---------- efectos a pantalla completa precalculados ---------- */
  // noche con faros: oscurece todo menos el cono de luz delante del coche
  function faros(W, H) {
    var c = lienzo(W, H), x = c.getContext('2d');
    x.fillStyle = 'rgba(2,6,23,0.55)'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'destination-out';
    var g = x.createRadialGradient(W / 2, H * 0.78, 10, W / 2, H * 0.62, W * 0.5);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(W / 2 - 40, H); x.lineTo(W / 2 - W * 0.42, H * 0.5); x.lineTo(W / 2 + W * 0.42, H * 0.5); x.lineTo(W / 2 + 40, H); x.closePath(); x.fill();
    x.globalCompositeOperation = 'source-over';
    return c;
  }

  GR.Sprites = {
    lienzo: lienzo, disco: disco, elipse: elipse, tono: tono, fondo: fondo, faros: faros,
    PILOTOS: PILOTOS, COCHES: COCHES, llamas: [llama(0), llama(1)],
    palmera: palmera(), pino: pino(false), pinoNieve: pino(true), roca: roca('#57534e', '#78716c', '#a8a29e'),
    rocaRoja: roca('#7c2d12', '#9a3412', '#c2410c'), arbusto: arbusto('#16a34a'), arbustoSeco: arbusto('#a16207'),
    arbol: arbol('#14532d', '#166534'), arbolOscuro: arbol('#052e16', '#14532d'), tronco: tronco(),
    sombrillaA: sombrilla('#ef4444', '#f8fafc'), sombrillaB: sombrilla('#2563eb', '#fde047'),
    edificios: [edificio('#334155', '#fde68a', true, 110, 3), edificio('#3f3f46', '#fcd34d', true, 140, 5), edificio('#1e3a5f', '#93c5fd', true, 96, 7), edificio('#44403c', '#fde68a', true, 124, 9)],
    edificiosNeon: [edificio('#1e1b4b', '#f472b6', true, 130, 4), edificio('#0f172a', '#22d3ee', true, 150, 6), edificio('#2e1065', '#a3e635', true, 120, 8)],
    edificiosDia: [edificio('#e7e5e4', '#7dd3fc', false, 90), edificio('#fde68a', '#38bdf8', false, 70), edificio('#fecaca', '#7dd3fc', false, 80)],
    farola: farola(false), farolaNoche: farola(true),
    senalIzq: senal(-1), senalDer: senal(1),
    vallas: [
      valla('UN FANTASMA', 'EN EL SISTEMA', '#0e7490', '#ffffff'),
      valla('ACTUALIZA', 'TU SISTEMA', '#14532d', '#bbf7d0'),
      valla('CONTRASEÑAS', 'LARGAS Y ÚNICAS', '#1e3a8a', '#fde68a'),
      valla('NO PAGUES', 'RESCATES', '#7f1d1d', '#fecaca'),
      valla('HAZ COPIAS', 'DE SEGURIDAD', '#3b0764', '#f5d0fe'),
      valla('ACTIVA EL', 'DOBLE FACTOR', '#7c2d12', '#ffedd5'),
      valla('NO ABRAS', 'ADJUNTOS RAROS', '#134e4a', '#ccfbf1'),
      valla('CIFRA TUS', 'DISCOS', '#312e81', '#e0e7ff')
    ],
    torreA: torreNeon('#22d3ee', '#f472b6'), torreB: torreNeon('#a3e635', '#22d3ee'), servidor: servidor(),
    cactus: cactus(), mesa: mesa('#c2410c', '#9a3412'),
    pilas: [pila(['#b91c1c', '#1d4ed8']), pila(['#047857', '#ca8a04', '#b91c1c']), pila(['#1d4ed8']), pila(['#7c3aed', '#047857'])],
    grua: grua(), boya: boya(), munecoNieve: munecoNieve(), hielo: hielo(),
    rocaVolcan: rocaVolcan(), charcoLava: charcoLava(),
    neones: [neon('ROOT', '#f472b6'), neon('404', '#22d3ee'), neon('LOGS', '#a3e635'), neon('PING', '#fde047'), neon('SSH', '#c084fc')],
    pilarA: pilar('#22d3ee'), pilarB: pilar('#f472b6'), chip: chip(),
    columnaRoca: columnaRoca('#9a3412', '#7c2d12'),
    meta: meta()
  };
})();
