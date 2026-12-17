/* GhostRuta · pistas.js — los circuitos. Cada uno es una lista de tramos (rectas, curvas y cuestas) más el decorado.
 *   recta(n[, alto])           n segmentos rectos; alto = cuánto sube (+) o baja (-) en todo el tramo
 *   curva(n, fuerza[, alto])   fuerza: 2 suave, 4 media, 6 cerrada; positiva = derecha, negativa = izquierda
 *   cierra()                   vuelve a la altura de salida para que la vuelta encaje
 * Un Fantasma en el Sistema · https://unfantasmaenelsistema.com
 */
(function () {
  'use strict';
  var GR = window.GR, SP = GR.Sprites;
  var SEG = GR.SEG = 200;

  function facilEntrada(a, b, p) { return a + (b - a) * Math.pow(p, 2); }
  function suave(a, b, p) { return a + (b - a) * ((-Math.cos(p * Math.PI) / 2) + 0.5); }

  function Pista(def) {
    this.def = def; this.segs = [];
    var s = def.semilla || 7; this.rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }
  var P = Pista.prototype;
  P.ultimaY = function () { var n = this.segs.length; return n ? this.segs[n - 1].p2.mundo.y : 0; };
  P.nuevo = function (curva, y) {
    var n = this.segs.length, y0 = this.ultimaY();
    this.segs.push({ i: n, curva: curva, sprites: [], coches: [], claro: Math.floor(n / 3) % 2 === 0,
      p1: { mundo: { y: y0, z: n * SEG }, cam: {}, pant: {} }, p2: { mundo: { y: y, z: (n + 1) * SEG }, cam: {}, pant: {} } });
  };
  P.trozo = function (entrar, mantener, salir, curva, alto) {
    var y0 = this.ultimaY(), y1 = y0 + (alto || 0) * SEG, total = entrar + mantener + salir, n;
    for (n = 0; n < entrar; n++) { this.nuevo(facilEntrada(0, curva, n / entrar), suave(y0, y1, n / total)); }
    for (n = 0; n < mantener; n++) { this.nuevo(curva, suave(y0, y1, (entrar + n) / total)); }
    for (n = 0; n < salir; n++) { this.nuevo(suave(curva, 0, n / salir), suave(y0, y1, (entrar + mantener + n) / total)); }
    return this;
  };
  P.recta = function (n, alto) { return this.trozo(Math.floor(n / 4), Math.floor(n / 2), Math.floor(n / 4), 0, alto); };
  P.curva = function (n, fuerza, alto) { return this.trozo(Math.floor(n / 4), Math.floor(n / 2), Math.floor(n / 4), fuerza, alto); };
  P.cierra = function () { return this.trozo(30, 20, 30, 0, -this.ultimaY() / SEG); };
  P.pon = function (i, img, x, sw, choque) { var s = this.segs[i % this.segs.length]; if (s) { s.sprites.push({ img: img, x: x, sw: sw, choque: choque !== false }); } return this; };
  // señales de curva: antes de cada curva, en el lado de fuera
  P.senales = function () {
    for (var i = 1; i < this.segs.length; i++) {
      var c = this.segs[i].curva, a = this.segs[i - 1].curva;
      if (Math.abs(c) > 0.5 && Math.abs(a) <= 0.5) {
        var img = c > 0 ? SP.senalDer : SP.senalIzq, lado = c > 0 ? -1 : 1;
        for (var k = 1; k <= 3; k++) { this.pon(i - 30 + k * 8, img, lado * 1.25, 0.32); }
      }
    }
    return this;
  };
  P.fin = function () {
    var d = this.def;
    this.pon(0, SP.meta, 0, 2.7, false);
    return { id: d.id, nombre: d.nombre, desc: d.desc, tema: d.tema, musica: d.musica, rivales: d.rivales, vueltas: d.vueltas || 3,
      segs: this.segs, largo: this.segs.length * SEG };
  };
  function libre(p, i, x) { return !p.segs[i] || !p.segs[i].sprites.some(function (s) { return Math.abs(s.x - x) < 0.6; }); }

  /* ================= TEMAS ================= */
  var TEMAS = {
    costa: { cielo: ['#38bdf8', '#bae6fd'], sol: '#fef08a', lejos: 'mar', colLejos: '#0369a1', colCerca: '#4d7c0f',
      cesped: ['#e9cf94', '#dfc283'], arcen: ['#f8fafc', '#ef4444'], asfalto: ['#6b7280', '#656c79'], linea: '#f8fafc' },
    sierra: { cielo: ['#7c2d12', '#fb923c'], sol: '#fde68a', lejos: 'montes', colLejos: '#4c1d95', colCerca: '#14532d', nieve: true,
      cesped: ['#15803d', '#166534'], arcen: ['#f8fafc', '#b91c1c'], asfalto: ['#57534e', '#514c48'], linea: '#fde047' },
    ciudad: { cielo: ['#020617', '#1e1b4b'], sol: '#f1f5f9', noche: true, lejos: 'ciudad', colLejos: '#111827', colCerca: '#0f172a',
      cesped: ['#374151', '#323b49'], arcen: ['#e5e7eb', '#4b5563'], asfalto: ['#27272a', '#232326'], linea: '#fde047' },
    datos: { cielo: ['#1e0533', '#9d174d'], sol: '#f472b6', noche: true, lejos: 'rejilla', colLejos: '#3b0764', colCerca: '#1e1b4b',
      cesped: ['#120a26', '#1c1238'], arcen: ['#22d3ee', '#f472b6'], asfalto: ['#18181b', '#141417'], linea: '#22d3ee', rejilla: '#a21caf' }
  };

  /* ================= CIRCUITOS ================= */
  function costa() {
    var p = new Pista({ id: 'costa', nombre: 'Costa', desc: 'Paseo junto al mar: curvas suaves', tema: TEMAS.costa, musica: 'costa', semilla: 11,
      rivales: [0.80, 0.82, 0.84, 0.86, 0.89] });
    p.recta(60).curva(100, 2).recta(60, 10).curva(120, -3, -10).recta(80).curva(100, 2, 15).recta(60, -15)
      .curva(80, -4).curva(80, 3, 10).recta(100, -10).curva(120, -2).cierra();
    var n = p.segs.length, i, r = p.rnd;
    for (i = 10; i < n; i += 9) { p.pon(i, SP.palmera, -(1.5 + r() * 1.2), 0.6); }
    for (i = 14; i < n; i += 13) { var o = r(); p.pon(i, o < 0.45 ? SP.sombrillaA : o < 0.9 ? SP.sombrillaB : SP.roca, 1.5 + r() * 1.4, 0.42); }
    for (i = 90; i < n; i += 130) { p.pon(i, SP.vallas[(i / 130 | 0) % SP.vallas.length], (i / 130 | 0) % 2 ? 1.9 : -1.9, 1.3); }
    for (i = 40; i < n; i += 70) { if (libre(p, i, 3)) { p.pon(i, SP.edificiosDia[(i / 70 | 0) % 3], -3.4, 1.4); } }
    return p.senales().fin();
  }
  function sierra() {
    var p = new Pista({ id: 'sierra', nombre: 'Sierra', desc: 'Puerto de montaña: cuestas y curvas cerradas', tema: TEMAS.sierra, musica: 'sierra', semilla: 23,
      rivales: [0.82, 0.85, 0.87, 0.89, 0.92] });
    p.recta(50).curva(80, 4, 20).curva(80, -4, 20).recta(40, -10).curva(100, 6, 30).recta(60, -30).curva(60, -5)
      .curva(60, 5, -10).recta(80, 40).curva(120, -3, -20).curva(80, 6).recta(60, -20).curva(100, -6, 10).recta(60).curva(80, 3).cierra();
    var n = p.segs.length, i, r = p.rnd;
    for (i = 8; i < n; i += 5) { var lado = r() < 0.5 ? -1 : 1; p.pon(i, r() < 0.8 ? SP.pino : SP.roca, lado * (1.4 + r() * 2), r() < 0.8 ? 0.62 : 0.5); }
    for (i = 60; i < n; i += 150) { p.pon(i, SP.vallas[((i / 150 | 0) + 1) % SP.vallas.length], -1.9, 1.3); }
    return p.senales().fin();
  }
  function ciudad() {
    var p = new Pista({ id: 'ciudad', nombre: 'Ciudad de noche', desc: 'Calles con curvas de noventa grados', tema: TEMAS.ciudad, musica: 'ciudad', semilla: 37,
      rivales: [0.84, 0.86, 0.89, 0.91, 0.94] });
    p.recta(60).curva(50, 6).recta(80, 5).curva(50, -6).recta(60, -5).curva(60, 5).curva(60, -5).recta(120, 10)
      .curva(50, 6, -10).recta(60).curva(50, 6).recta(100).curva(70, -4).recta(60).curva(50, -6).cierra();
    var n = p.segs.length, i, r = p.rnd;
    for (i = 6; i < n; i += 8) { p.pon(i, SP.edificios[(i / 8 | 0) % 4], -(2.0 + r() * 0.6), 1.5); p.pon(i + 4, SP.edificios[((i / 8 | 0) + 2) % 4], 2.0 + r() * 0.6, 1.5); }
    for (i = 3; i < n; i += 8) { p.pon(i, SP.farolaNoche, -1.25, 0.22); p.pon(i, SP.farolaNoche, 1.25, 0.22); }
    for (i = 70; i < n; i += 110) { p.pon(i, SP.vallas[((i / 110 | 0) + 2) % SP.vallas.length], 1.45, 1.1); }
    return p.senales().fin();
  }
  function datos() {
    var p = new Pista({ id: 'datos', nombre: 'Autopista de datos', desc: 'Muy rápida: grandes saltos y rectas largas', tema: TEMAS.datos, musica: 'datos', semilla: 51,
      rivales: [0.86, 0.88, 0.91, 0.93, 0.96] });
    p.recta(80).curva(160, 3, 40).recta(100, -40).curva(160, -3, 30).recta(80, -30).curva(120, 5).recta(150, 60).recta(150, -60)
      .curva(160, -4, 20).curva(100, 4, -20).recta(100).cierra();
    var n = p.segs.length, i, r = p.rnd;
    for (i = 4; i < n; i += 6) { p.pon(i, (i / 6 | 0) % 2 ? SP.torreA : SP.torreB, -1.3, 0.3); p.pon(i, (i / 6 | 0) % 2 ? SP.torreB : SP.torreA, 1.3, 0.3); }
    for (i = 20; i < n; i += 24) { p.pon(i, SP.servidor, (r() < 0.5 ? -1 : 1) * (2.2 + r()), 0.7); }
    for (i = 100; i < n; i += 140) { p.pon(i, SP.vallas[(i / 140 | 0) % SP.vallas.length], (i / 140 | 0) % 2 ? -2.2 : 2.2, 1.3); }
    return p.senales().fin();
  }

  GR.PISTAS = [costa, sierra, ciudad, datos];
})();
