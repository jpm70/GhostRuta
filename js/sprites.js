/* GhostRuta · sprites.js — coches, decorado y fondos, todo dibujado en código (pixel art).
 * Un Fantasma en el Sistema · https://unfantasmaenelsistema.com
 */
(function () {
  'use strict';
  var GR = window.GR = window.GR || {};

  function lienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function disco(x, cx, cy, r, col) {
    x.fillStyle = col;
    for (var j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++) {
      for (var i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++) {
        var dx = i + 0.5 - cx, dy = j + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) { x.fillRect(i, j, 1, 1); }
      }
    }
  }
  function R(x, col, a, b, w, h) { x.fillStyle = col; x.fillRect(a, b, w, h); }

  /* ---------- conductores (se ven por la luna trasera) ---------- */
  var CABEZAS = {
    fantasma: function (x, c) { disco(x, c, 8, 4.5, '#f4f6ff'); R(x, '#0d0b1e', c - 2, 7, 1, 2); R(x, '#0d0b1e', c + 1, 7, 1, 2); },
    gusano: function (x, c) { disco(x, c, 8, 4.5, '#4ade80'); R(x, '#fff', c, 6, 2, 2); R(x, '#0d0b1e', c + 1, 7, 1, 1); },
    virus: function (x, c) { R(x, '#fca5a5', c - 5, 7, 10, 1); R(x, '#fca5a5', c, 3, 1, 10); disco(x, c, 8, 3.8, '#ef4444'); R(x, '#fff', c - 2, 7, 1, 2); R(x, '#fff', c + 1, 7, 1, 2); },
    troyano: function (x, c) { R(x, '#7e22ce', c - 4, 4, 9, 8); R(x, '#facc15', c, 4, 1, 8); R(x, '#facc15', c - 4, 7, 9, 1); },
    spyware: function (x, c) { disco(x, c, 8, 4.5, '#e5e7eb'); disco(x, c, 8, 2.2, '#dc2626'); R(x, '#0d0b1e', c, 8, 1, 1); },
    ransomware: function (x, c) { R(x, '#9ca3af', c - 2, 3, 5, 1); R(x, '#9ca3af', c - 3, 3, 1, 4); R(x, '#9ca3af', c + 2, 3, 1, 4); R(x, '#dc2626', c - 4, 6, 9, 6); R(x, '#1c1917', c, 8, 1, 3); }
  };

  /* ---------- coche visto desde atrás: 48×30, giro -1 / 0 / 1 ---------- */
  function coche(col, osc, cla, cabeza, giro) {
    var c = lienzo(48, 30), x = c.getContext('2d'), s = giro * 2;
    R(x, 'rgba(0,0,0,0.35)', 3, 27, 42, 3);
    R(x, '#111', 2 - (giro < 0 ? 1 : 0), 19, 8, 10); R(x, '#111', 38 + (giro > 0 ? 1 : 0), 19, 8, 10);
    R(x, '#374151', 3, 21, 6, 1); R(x, '#374151', 39, 21, 6, 1); R(x, '#374151', 3, 24, 6, 1); R(x, '#374151', 39, 24, 6, 1);
    R(x, osc, 1, 12, 46, 13); R(x, col, 2, 12, 44, 11); R(x, cla, 2, 12, 44, 2);
    R(x, osc, 9 + s, 2, 30, 11); R(x, col, 10 + s, 2, 28, 2); R(x, '#1e293b', 12 + s, 4, 24, 8); R(x, '#334155', 13 + s, 4, 6, 1);
    CABEZAS[cabeza](x, 24 + s);
    R(x, osc, 0, 9, 48, 3); R(x, cla, 1, 9, 46, 1);
    R(x, '#ef4444', 3, 15, 8, 3); R(x, '#ef4444', 37, 15, 8, 3); R(x, '#fca5a5', 4, 15, 6, 1); R(x, '#fca5a5', 38, 15, 6, 1);
    R(x, '#f8fafc', 19, 17, 10, 4); R(x, '#94a3b8', 20, 18, 8, 1);
    R(x, '#1f2937', 2, 22, 44, 3); R(x, '#6b7280', 12, 24, 3, 2); R(x, '#6b7280', 33, 24, 3, 2);
    return c;
  }
  // el freno enciende más las luces
  function conFreno(c) {
    var d = lienzo(c.width, c.height), x = d.getContext('2d'); x.drawImage(c, 0, 0);
    R(x, '#fecaca', 3, 15, 8, 3); R(x, '#fecaca', 37, 15, 8, 3); R(x, 'rgba(248,113,113,0.5)', 1, 13, 12, 7); R(x, 'rgba(248,113,113,0.5)', 35, 13, 12, 7);
    return d;
  }
  var PILOTOS = [
    { id: 'fantasma', nombre: 'Fantasma', col: '#e0f2fe', osc: '#0e7490', cla: '#ffffff' },
    { id: 'gusano', nombre: 'Gusano', col: '#22c55e', osc: '#14532d', cla: '#86efac' },
    { id: 'virus', nombre: 'Virus', col: '#ef4444', osc: '#7f1d1d', cla: '#fca5a5' },
    { id: 'troyano', nombre: 'Troyano', col: '#a855f7', osc: '#3b0764', cla: '#d8b4fe' },
    { id: 'spyware', nombre: 'Spyware', col: '#64748b', osc: '#1e293b', cla: '#cbd5e1' },
    { id: 'ransomware', nombre: 'Ransomware', col: '#f97316', osc: '#7c2d12', cla: '#fdba74' }
  ];
  var COCHES = PILOTOS.map(function (p) {
    var f = [-1, 0, 1].map(function (g) { return coche(p.col, p.osc, p.cla, p.id, g); });
    return { izq: f[0], recto: f[1], der: f[2], freno: conFreno(f[1]) };
  });

  /* ---------- decorado ---------- */
  function palmera() {
    var c = lienzo(40, 70), x = c.getContext('2d'), i;
    for (i = 0; i < 52; i++) { var px = 18 + Math.round(Math.sin(i / 18) * 4); R(x, i % 6 < 3 ? '#92400e' : '#78350f', px, 18 + i, 5, 1); }
    var hojas = [[-1, -0.2], [1, -0.2], [-1, 0.5], [1, 0.5], [-0.4, -0.9], [0.4, -0.9]];
    hojas.forEach(function (h) {
      for (var k = 0; k < 16; k++) { var hx = 20 + h[0] * k, hy = 17 + h[1] * k + (k * k) * 0.04; R(x, k % 3 ? '#15803d' : '#22c55e', Math.round(hx), Math.round(hy), 3, 3); }
    });
    disco(x, 20, 17, 3, '#713f12');
    return c;
  }
  function pino() {
    var c = lienzo(32, 64), x = c.getContext('2d');
    R(x, '#78350f', 14, 50, 4, 14);
    for (var k = 0; k < 4; k++) {
      var y0 = 4 + k * 12, w = 10 + k * 5;
      for (var j = 0; j < 16; j++) { var ww = Math.round(w * j / 16); R(x, j % 4 === 0 ? '#166534' : '#14532d', 16 - ww, y0 + j, ww * 2, 1); }
    }
    return c;
  }
  function roca() { var c = lienzo(36, 22), x = c.getContext('2d'); disco(x, 18, 16, 14, '#57534e'); disco(x, 15, 13, 10, '#78716c'); disco(x, 12, 10, 4, '#a8a29e'); R(x, 'rgba(0,0,0,0)', 0, 0, 1, 1); return c; }
  function arbusto(col) { var c = lienzo(30, 16), x = c.getContext('2d'); disco(x, 9, 10, 7, col); disco(x, 20, 9, 8, col); disco(x, 15, 7, 6, '#4ade80'); return c; }
  function sombrilla(a, b) {
    var c = lienzo(30, 36), x = c.getContext('2d');
    R(x, '#e5e7eb', 14, 8, 2, 28);
    for (var j = 0; j < 8; j++) { var w = 4 + j * 1.6; for (var i = -w; i < w; i++) { R(x, Math.floor((i + 20) / 4) % 2 ? a : b, Math.round(15 + i), j + 2, 1, 1); } }
    return c;
  }
  function edificio(col, ventana, noche, alto) {
    var c = lienzo(56, alto), x = c.getContext('2d');
    R(x, col, 0, 0, 56, alto); R(x, 'rgba(0,0,0,0.25)', 46, 0, 10, alto);
    for (var j = 6; j < alto - 14; j += 10) { for (var i = 5; i < 44; i += 9) { R(x, noche ? ((i * 7 + j * 3) % 5 < 3 ? ventana : '#1f2937') : ventana, i, j, 5, 6); } }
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
    x.fillStyle = color; x.textBaseline = 'top'; x.font = 'bold 9px Verdana, sans-serif';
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

  /* ---------- fondos en tres capas (cielo fijo; lejos y cerca se desplazan con las curvas) ---------- */
  function fondo(tema, W, H) {
    var s = 11; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var cielo = lienzo(W, H), x = cielo.getContext('2d'), i;
    var g = x.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, tema.cielo[0]); g.addColorStop(1, tema.cielo[1]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (tema.noche) { for (i = 0; i < 70; i++) { R(x, rnd() < 0.3 ? '#fde68a' : '#e2e8f0', rnd() * W | 0, rnd() * H * 0.5 | 0, 1, 1); } }
    if (tema.sol) { disco(x, W * 0.7, H * 0.26, tema.noche ? 9 : 16, tema.sol); if (!tema.noche) { disco(x, W * 0.7, H * 0.26, 22, 'rgba(255,255,255,0.12)'); } }
    var lejos = lienzo(W * 2, H), y = lejos.getContext('2d'), cerca = lienzo(W * 2, H), z = cerca.getContext('2d'), base = Math.round(H * 0.52);
    if (tema.lejos === 'mar') {
      R(y, tema.colLejos, 0, base - 2, W * 2, H - base + 2); R(y, 'rgba(255,255,255,0.35)', 0, base - 2, W * 2, 1);
      for (i = 0; i < 40; i++) { R(y, 'rgba(255,255,255,0.25)', rnd() * W * 2 | 0, base + rnd() * 20 | 0, 6 + rnd() * 10 | 0, 1); }
    } else if (tema.lejos === 'ciudad') {
      for (i = 0; i < W * 2; i += 6 + (rnd() * 10 | 0)) {
        var hh = 14 + rnd() * 50 | 0, ww = 8 + rnd() * 16 | 0;
        R(y, tema.colLejos, i, base - hh, ww, hh + 40);
        for (var v = base - hh + 3; v < base - 2; v += 5) { for (var u = i + 2; u < i + ww - 2; u += 4) { if (rnd() < 0.4) { R(y, '#fde68a', u, v, 1, 2); } } }
      }
    } else if (tema.lejos === 'rejilla') {
      for (i = 0; i < W * 2; i++) { var mh = 30 + Math.sin(i / 40) * 16 + Math.sin(i / 13) * 6; R(y, tema.colLejos, i, base - mh, 1, mh); R(y, tema.sol || '#f0abfc', i, base - mh, 1, 1); }
    } else {
      for (i = 0; i < W * 2; i++) {
        var a = Math.PI * 2 * i / (W * 2);
        var mh2 = 34 + Math.sin(a * 3) * 16 + Math.sin(a * 7 + 1) * 8 + Math.sin(a * 13) * 3;
        R(y, tema.colLejos, i, base - mh2, 1, mh2 + 2);
        if (tema.nieve && mh2 > 46) { R(y, '#f1f5f9', i, base - mh2, 1, Math.min(4, mh2 - 46)); }
      }
    }
    for (i = 0; i < W * 2; i++) {
      var b = Math.PI * 2 * i / (W * 2), ch = 10 + Math.sin(b * 5 + 2) * 6 + Math.sin(b * 11) * 3;
      R(z, tema.colCerca, i, base - ch + 6, 1, ch + 2);
    }
    return { cielo: cielo, lejos: lejos, cerca: cerca, base: base };
  }

  GR.Sprites = {
    lienzo: lienzo, disco: disco, fondo: fondo,
    PILOTOS: PILOTOS, COCHES: COCHES,
    palmera: palmera(), pino: pino(), roca: roca(), arbusto: arbusto('#16a34a'), arbustoSeco: arbusto('#a16207'),
    sombrillaA: sombrilla('#ef4444', '#f8fafc'), sombrillaB: sombrilla('#2563eb', '#fde047'),
    edificios: [edificio('#334155', '#fde68a', true, 110), edificio('#3f3f46', '#fcd34d', true, 140), edificio('#1e3a5f', '#93c5fd', true, 96), edificio('#44403c', '#fde68a', true, 124)],
    edificiosDia: [edificio('#e7e5e4', '#7dd3fc', false, 90), edificio('#fde68a', '#38bdf8', false, 70), edificio('#fecaca', '#7dd3fc', false, 80)],
    farola: farola(false), farolaNoche: farola(true),
    senalIzq: senal(-1), senalDer: senal(1),
    vallas: [
      valla('UN FANTASMA', 'EN EL SISTEMA', '#0e7490', '#ffffff'),
      valla('ACTUALIZA', 'TU SISTEMA', '#14532d', '#bbf7d0'),
      valla('CONTRASEÑAS', 'LARGAS Y ÚNICAS', '#1e3a8a', '#fde68a'),
      valla('NO PAGUES', 'RESCATES', '#7f1d1d', '#fecaca'),
      valla('HAZ COPIAS', 'DE SEGURIDAD', '#3b0764', '#f5d0fe'),
      valla('ACTIVA EL', 'DOBLE FACTOR', '#7c2d12', '#ffedd5')
    ],
    torreA: torreNeon('#22d3ee', '#f472b6'), torreB: torreNeon('#a3e635', '#22d3ee'), servidor: servidor(),
    meta: meta()
  };
})();
