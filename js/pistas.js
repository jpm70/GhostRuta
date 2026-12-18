/* GhostRuta · pistas.js — los circuitos y las copas. Cada circuito es una lista de tramos más el decorado.
 *   recta(n[, alto])           n segmentos rectos; alto = cuánto sube (+) o baja (-) en todo el tramo
 *   curva(n, fuerza[, alto])   fuerza: 2 suave, 4 media, 6 cerrada; positiva = derecha, negativa = izquierda
 *   tunel(true|false)          lo que se construya entre medias va dentro de un túnel
 *   agua(true|false)           lo que se construya entre medias va sobre el agua (puente)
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
    this.def = def; this.segs = []; this.enTunel = false; this.enAgua = false;
    var s = def.semilla || 7; this.rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }
  var P = Pista.prototype;
  P.ultimaY = function () { var n = this.segs.length; return n ? this.segs[n - 1].p2.mundo.y : 0; };
  P.nuevo = function (curva, y) {
    var n = this.segs.length, y0 = this.ultimaY();
    this.segs.push({ i: n, curva: curva, sprites: [], coches: [], claro: Math.floor(n / 3) % 2 === 0, tunel: this.enTunel, agua: this.enAgua,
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
  P.tunel = function (si) { this.enTunel = si; return this; };
  P.agua = function (si) { this.enAgua = si; return this; };
  P.cierra = function () { this.enTunel = false; this.enAgua = false; return this.trozo(30, 20, 30, 0, -this.ultimaY() / SEG); };
  // pon un objeto junto a la carretera; dentro de túneles nunca, y sobre el agua solo lo que flota (permite = 'agua')
  P.pon = function (i, img, x, sw, choque, permite) {
    var s = this.segs[((i % this.segs.length) + this.segs.length) % this.segs.length];
    if (!s || s.tunel) { return this; }
    if (s.agua && permite !== 'agua' && Math.abs(x) > 1.05) { return this; }
    s.sprites.push({ img: img, x: x, sw: sw, choque: choque !== false });
    return this;
  };
  // pon objetos repartidos por toda la vuelta: cada `paso` segmentos, desde `desde`
  P.reparte = function (desde, paso, fn) { for (var i = desde; i < this.segs.length - 20; i += paso) { fn.call(this, i, this.rnd); } return this; };
  // señales de curva: antes de cada curva cerrada o media, en el lado de fuera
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
    var d = this.def, s0 = this.segs[0];
    s0.sprites.push({ img: SP.meta, x: 0, sw: 2.7, choque: false });
    return { id: d.id, nombre: d.nombre, desc: d.desc, tema: d.tema, musica: d.musica, rivales: d.rivales, vueltas: d.vueltas || 3,
      segs: this.segs, largo: this.segs.length * SEG };
  };
  function vallas(p, desde, paso) {
    var k = 0;
    return p.reparte(desde, paso, function (i) { this.pon(i, SP.vallas[(k + desde) % SP.vallas.length], k % 2 ? 1.9 : -1.9, 1.3); k++; });
  }

  /* ================= TEMAS =================
   * agarre: 1 normal, menos = resbala (lluvia, hielo). fuera: cuánto frena salirse. clima: lluvia | nieve | ceniza | bits.
   * faros: noche cerrada con el cono de luz del coche. polvo: color de lo que levanta el coche fuera del asfalto. */
  var TUNEL = { pared: ['#44403c', '#3c3835'], techo: '#292524', asfalto: ['#3f3f46', '#3a3a40'], arcen: ['#a8a29e', '#57534e'], luz: '#fde68a', portal: '#57534e', boca: '#1c1917' };
  var TEMAS = {
    costa: { cielo: ['#38bdf8', '#bae6fd'], sol: '#fef08a', nubes: 'rgba(255,255,255,0.85)', lejos: 'mar', colLejos: '#0369a1', colCerca: '#4d7c0f',
      cesped: ['#e9cf94', '#dfc283'], arcen: ['#f8fafc', '#ef4444'], asfalto: ['#6b7280', '#656c79'], linea: '#f8fafc', polvo: '#f5deb3' },
    sierra: { cielo: ['#7c2d12', '#fb923c'], sol: '#fde68a', nubes: 'rgba(254,215,170,0.5)', lejos: 'montes', colLejos: '#4c1d95', colCerca: '#14532d', nieve: true,
      cesped: ['#15803d', '#166534'], arcen: ['#f8fafc', '#b91c1c'], asfalto: ['#57534e', '#514c48'], linea: '#fde047', polvo: '#4ade80' },
    bosque: { cielo: ['#1e293b', '#475569'], lejos: 'bosque', colLejos: '#0f2a1d', colCerca: '#052e16', nubes: 'rgba(30,41,59,0.9)',
      cesped: ['#14532d', '#11472a'], arcen: ['#e2e8f0', '#334155'], asfalto: ['#3f3f46', '#3a3a40'], linea: '#f8fafc',
      clima: 'lluvia', rayos: true, faros: true, agarre: 0.88, polvo: '#94a3b8' },
    ciudad: { cielo: ['#020617', '#1e1b4b'], sol: '#f1f5f9', noche: true, lejos: 'ciudad', colLejos: '#111827', colCerca: '#0f172a',
      cesped: ['#374151', '#323b49'], arcen: ['#e5e7eb', '#4b5563'], asfalto: ['#27272a', '#232326'], linea: '#fde047', polvo: '#9ca3af' },
    desierto: { cielo: ['#f59e0b', '#fde68a'], sol: '#fffbeb', solY: 0.2, lejos: 'mesas', colLejos: '#b45309', colCerca: '#d97706',
      cesped: ['#f4c47a', '#ecb96a'], arcen: ['#f8fafc', '#ea580c'], asfalto: ['#78716c', '#716a65'], linea: '#f8fafc', fuera: 1.3, polvo: '#fcd9a0' },
    puerto: { cielo: ['#be185d', '#fdba74'], sol: '#fef3c7', solY: 0.4, nubes: 'rgba(253,186,116,0.55)', lejos: 'puerto', colLejos: '#1e3a8a', colCerca: '#334155',
      cesped: ['#64748b', '#5d6b80'], arcen: ['#fde047', '#1f2937'], asfalto: ['#52525b', '#4b4b53'], linea: '#f8fafc', agua: ['#1d4ed8', '#1e40af'], polvo: '#cbd5e1',
      tunel: { pared: ['#475569', '#3f4c5f'], techo: '#1e293b', asfalto: ['#3f3f46', '#3a3a40'], arcen: ['#fde047', '#334155'], luz: '#fef9c3', portal: '#64748b', boca: '#0f172a' } },
    canon: { cielo: ['#431407', '#c2410c'], sol: '#fde68a', solX: 0.25, solY: 0.36, lejos: 'canon', colLejos: '#7c2d12', colCerca: '#9a3412',
      cesped: ['#b45309', '#a64d08'], arcen: ['#f8fafc', '#7c2d12'], asfalto: ['#57534e', '#514c48'], linea: '#fde047', fuera: 1.2, polvo: '#fdba74',
      tunel: { pared: ['#7c2d12', '#6c2710'], techo: '#431407', asfalto: ['#44403c', '#3f3a37'], arcen: ['#fde047', '#57534e'], luz: '#fde68a', portal: '#9a3412', boca: '#1c0a03' } },
    datos: { cielo: ['#1e0533', '#9d174d'], sol: '#f472b6', noche: true, lejos: 'rejilla', colLejos: '#3b0764', colCerca: '#1e1b4b',
      cesped: ['#120a26', '#1c1238'], arcen: ['#22d3ee', '#f472b6'], asfalto: ['#18181b', '#141417'], linea: '#22d3ee', rejilla: '#a21caf', polvo: '#f472b6' },
    glaciar: { cielo: ['#0c4a6e', '#bae6fd'], sol: '#f0f9ff', nubes: 'rgba(240,249,255,0.7)', lejos: 'glaciar', colLejos: '#64748b', colCerca: '#cbd5e1', nieve: true,
      cesped: ['#f1f5f9', '#e2e8f0'], arcen: ['#0ea5e9', '#f8fafc'], asfalto: ['#64748b', '#5f6f84'], linea: '#f8fafc', clima: 'nieve', agarre: 0.72, fuera: 1.3, polvo: '#ffffff',
      tunel: { pared: ['#7dd3fc', '#6cc6f0'], techo: '#0369a1', asfalto: ['#94a3b8', '#8b9bb0'], arcen: ['#e0f2fe', '#38bdf8'], luz: '#f0f9ff', portal: '#e0f2fe', boca: '#0c4a6e' } },
    volcan: { cielo: ['#0c0a09', '#7f1d1d'], noche: true, lejos: 'volcan', colLejos: '#1c1917', colCerca: '#292524',
      cesped: ['#1c1917', '#292524'], arcen: ['#f97316', '#1c1917'], asfalto: ['#3f3f46', '#3a3a40'], linea: '#fb923c', clima: 'ceniza', polvo: '#78716c' },
    neon: { cielo: ['#0f0326', '#4c1d95'], noche: true, lejos: 'ciudad', colLejos: '#1e1b4b', ventanas: '#f472b6', colCerca: '#0f0326',
      cesped: ['#1e1b4b', '#1b1844'], arcen: ['#f472b6', '#22d3ee'], asfalto: ['#1f1f2e', '#1a1a28'], linea: '#f472b6', clima: 'lluvia', agarre: 0.88, polvo: '#c084fc',
      tunel: { pared: ['#312e81', '#2b2873'], techo: '#1e1b4b', asfalto: ['#1f1f2e', '#1a1a28'], arcen: ['#22d3ee', '#f472b6'], luz: '#22d3ee', portal: '#4c1d95', boca: '#0f0326' } },
    kernel: { cielo: ['#020617', '#064e3b'], sol: '#4ade80', noche: true, lejos: 'rejilla', colLejos: '#022c22', colCerca: '#021f18',
      cesped: ['#02140f', '#041c15'], arcen: ['#4ade80', '#0f172a'], asfalto: ['#111827', '#0e141f'], linea: '#4ade80', rejilla: '#065f46', clima: 'bits', polvo: '#4ade80',
      tunel: { pared: ['#064e3b', '#054434'], techo: '#022c22', asfalto: ['#111827', '#0e141f'], arcen: ['#4ade80', '#022c22'], luz: '#86efac', portal: '#065f46', boca: '#010a07' } }
  };
  Object.keys(TEMAS).forEach(function (k) {
    var t = TEMAS[k];
    t.tunel = t.tunel || TUNEL; t.agarre = t.agarre || 1; t.fuera = t.fuera || 1; t.agua = t.agua || ['#0369a1', '#075985'];
  });

  /* ================= CIRCUITOS ================= */
  function costa() {
    var p = new Pista({ id: 'costa', nombre: 'Costa', desc: 'Paseo junto al mar: curvas suaves', tema: TEMAS.costa, musica: 'costa', semilla: 11,
      rivales: [0.80, 0.82, 0.84, 0.86, 0.89] });
    p.recta(60).curva(100, 2).recta(60, 10).curva(120, -3, -10).recta(80).curva(100, 2, 15).recta(60, -15)
      .curva(80, -4).curva(80, 3, 10).recta(100, -10).curva(120, -2).cierra();
    p.reparte(10, 9, function (i, r) { this.pon(i, SP.palmera, -(1.5 + r() * 1.2), 0.6); })
      .reparte(14, 13, function (i, r) { var o = r(); this.pon(i, o < 0.45 ? SP.sombrillaA : o < 0.9 ? SP.sombrillaB : SP.roca, 1.5 + r() * 1.4, 0.42); })
      .reparte(40, 70, function (i, r) { this.pon(i, SP.edificiosDia[(i / 70 | 0) % 3], -3.4, 1.4); });
    return vallas(p, 90, 130).senales().fin();
  }
  function sierra() {
    var p = new Pista({ id: 'sierra', nombre: 'Sierra', desc: 'Puerto de montaña: cuestas y curvas cerradas', tema: TEMAS.sierra, musica: 'sierra', semilla: 23,
      rivales: [0.82, 0.85, 0.87, 0.89, 0.92] });
    p.recta(50).curva(80, 4, 20).curva(80, -4, 20).recta(40, -10).curva(100, 6, 30).recta(60, -30).curva(60, -5)
      .curva(60, 5, -10).recta(80, 40).curva(120, -3, -20).curva(80, 6).recta(60, -20).curva(100, -6, 10).recta(60).curva(80, 3).cierra();
    p.reparte(8, 5, function (i, r) { var lado = r() < 0.5 ? -1 : 1, o = r(); this.pon(i, o < 0.8 ? SP.pino : SP.roca, lado * (1.4 + r() * 2), o < 0.8 ? 0.62 : 0.5); });
    return vallas(p, 60, 150).senales().fin();
  }
  function bosque() {
    var p = new Pista({ id: 'bosque', nombre: 'Bosque en tormenta', desc: 'De noche y lloviendo: solo ves lo que alumbran los faros', tema: TEMAS.bosque, musica: 'bosque', semilla: 31,
      rivales: [0.81, 0.83, 0.86, 0.88, 0.91] });
    p.recta(60).curva(100, 3).curva(80, -4, 10).recta(60, -10).curva(120, 5).recta(80, 15).curva(100, -3, -15)
      .curva(60, 6).recta(60).curva(100, -4, 10).recta(80, -10).curva(80, 3).cierra();
    p.reparte(6, 4, function (i, r) { var lado = r() < 0.5 ? -1 : 1, o = r(); this.pon(i, o < 0.55 ? SP.arbolOscuro : o < 0.9 ? SP.pino : SP.tronco, lado * (1.35 + r() * 1.8), o < 0.9 ? 0.7 : 0.4); });
    return vallas(p, 100, 170).senales().fin();
  }
  function ciudad() {
    var p = new Pista({ id: 'ciudad', nombre: 'Ciudad de noche', desc: 'Calles con curvas de noventa grados', tema: TEMAS.ciudad, musica: 'ciudad', semilla: 37,
      rivales: [0.84, 0.86, 0.89, 0.91, 0.94] });
    p.recta(60).curva(50, 6).recta(80, 5).curva(50, -6).recta(60, -5).curva(60, 5).curva(60, -5).recta(120, 10)
      .curva(50, 6, -10).recta(60).curva(50, 6).recta(100).curva(70, -4).recta(60).curva(50, -6).cierra();
    p.reparte(6, 8, function (i, r) { this.pon(i, SP.edificios[(i / 8 | 0) % 4], -(2.0 + r() * 0.6), 1.5); this.pon(i + 4, SP.edificios[((i / 8 | 0) + 2) % 4], 2.0 + r() * 0.6, 1.5); })
      .reparte(3, 8, function (i) { this.pon(i, SP.farolaNoche, -1.25, 0.22); this.pon(i, SP.farolaNoche, 1.25, 0.22); });
    return vallas(p, 70, 110).senales().fin();
  }
  function desierto() {
    var p = new Pista({ id: 'desierto', nombre: 'Desierto', desc: 'Rectas larguísimas y dunas: la arena frena mucho', tema: TEMAS.desierto, musica: 'desierto', semilla: 41,
      rivales: [0.84, 0.86, 0.88, 0.90, 0.93] });
    p.recta(120).curva(140, 2, 20).recta(100, -20).curva(120, -3).recta(160, 30).recta(100, -30).curva(100, 4)
      .curva(100, -4).recta(120).curva(140, 2).cierra();
    p.reparte(8, 7, function (i, r) { var lado = r() < 0.5 ? -1 : 1, o = r(); this.pon(i, o < 0.5 ? SP.cactus : o < 0.8 ? SP.arbustoSeco : SP.rocaRoja, lado * (1.4 + r() * 2.4), o < 0.5 ? 0.45 : 0.4); })
      .reparte(30, 55, function (i, r) { this.pon(i, SP.mesa, (r() < 0.5 ? -1 : 1) * (4.5 + r() * 2), 3, false); });
    return vallas(p, 120, 160).senales().fin();
  }
  function puerto() {
    var p = new Pista({ id: 'puerto', nombre: 'Puerto', desc: 'Puentes sobre el agua y un túnel bajo los muelles', tema: TEMAS.puerto, musica: 'costa', semilla: 53,
      rivales: [0.85, 0.87, 0.89, 0.91, 0.94] });
    p.recta(60).curva(80, 3).agua(true).recta(120).agua(false).curva(80, -5).recta(30).tunel(true).recta(40).curva(80, 3).recta(40).tunel(false)
      .curva(80, -3, 10).recta(60, -10).curva(100, 4).agua(true).recta(100).curva(60, -2).agua(false).curva(80, -3).recta(40).cierra();
    p.reparte(5, 10, function (i, r) { var lado = r() < 0.5 ? -1 : 1; this.pon(i, SP.pilas[(i / 10 | 0) % SP.pilas.length], lado * (1.8 + r() * 1.2), 1.1); })
      .reparte(20, 45, function (i, r) { this.pon(i, SP.grua, (r() < 0.5 ? -1 : 1) * 3.2, 2.2); })
      .reparte(2, 6, function (i) { this.pon(i, SP.boya, (i / 6 | 0) % 2 ? 1.3 : -1.3, 0.18, false, 'agua'); })
      .reparte(4, 10, function (i) { this.pon(i, SP.farola, -1.25, 0.22); });
    return vallas(p, 50, 120).senales().fin();
  }
  function canon() {
    var p = new Pista({ id: 'canon', nombre: 'Cañón de los túneles', desc: 'Atardecer entre paredes de roca y tres túneles', tema: TEMAS.canon, musica: 'desierto', semilla: 61,
      rivales: [0.85, 0.87, 0.90, 0.92, 0.95] });
    p.recta(60).curva(80, 4, 10).recta(20).tunel(true).recta(60).curva(60, -3).tunel(false).curva(100, -5, -10).recta(60)
      .tunel(true).curva(120, 4).recta(40).tunel(false).curva(80, -6).recta(80, 20).recta(20).tunel(true).recta(50).tunel(false)
      .curva(100, 5, -20).recta(60).cierra();
    p.reparte(6, 6, function (i, r) { var lado = r() < 0.5 ? -1 : 1, o = r(); this.pon(i, o < 0.45 ? SP.columnaRoca : o < 0.8 ? SP.rocaRoja : SP.cactus, lado * (1.5 + r() * 1.8), o < 0.45 ? 1.0 : 0.45); });
    return vallas(p, 30, 140).senales().fin();
  }
  function datos() {
    var p = new Pista({ id: 'datos', nombre: 'Autopista de datos', desc: 'Muy rápida: grandes saltos y rectas largas', tema: TEMAS.datos, musica: 'datos', semilla: 51,
      rivales: [0.86, 0.88, 0.91, 0.93, 0.96] });
    p.recta(80).curva(160, 3, 40).recta(100, -40).curva(160, -3, 30).recta(80, -30).curva(120, 5).recta(150, 60).recta(150, -60)
      .curva(160, -4, 20).curva(100, 4, -20).recta(100).cierra();
    p.reparte(4, 6, function (i) { var k = (i / 6 | 0) % 2; this.pon(i, k ? SP.torreA : SP.torreB, -1.3, 0.3); this.pon(i, k ? SP.torreB : SP.torreA, 1.3, 0.3); })
      .reparte(20, 24, function (i, r) { this.pon(i, SP.servidor, (r() < 0.5 ? -1 : 1) * (2.2 + r()), 0.7); });
    return vallas(p, 100, 140).senales().fin();
  }
  function glaciar() {
    var p = new Pista({ id: 'glaciar', nombre: 'Glaciar', desc: 'Hielo y nieve: el coche resbala, frena antes de las curvas', tema: TEMAS.glaciar, musica: 'hielo', semilla: 71,
      rivales: [0.84, 0.86, 0.89, 0.91, 0.94] });
    p.recta(60).curva(100, 3, 20).curva(100, -4).recta(80, -20).curva(120, 5, 10).recta(60, -10).recta(20).tunel(true).recta(60).curva(40, 2).tunel(false)
      .curva(100, -5).curva(80, 3).recta(80).curva(100, -3).cierra();
    p.reparte(7, 5, function (i, r) { var lado = r() < 0.5 ? -1 : 1, o = r(); this.pon(i, o < 0.7 ? SP.pinoNieve : o < 0.85 ? SP.hielo : SP.munecoNieve, lado * (1.4 + r() * 2), o < 0.7 ? 0.62 : o < 0.85 ? 0.6 : 0.3); });
    return vallas(p, 90, 150).senales().fin();
  }
  function volcan() {
    var p = new Pista({ id: 'volcan', nombre: 'Volcán', desc: 'Lava a los lados y ceniza en el aire', tema: TEMAS.volcan, musica: 'volcan', semilla: 83,
      rivales: [0.87, 0.89, 0.92, 0.94, 0.97] });
    p.recta(50).curva(80, 5, 20).curva(80, -5, -10).recta(60, 30).recta(60, -30).curva(100, 6).curva(60, -3).recta(80, 10)
      .curva(120, -5, -10).curva(80, 4).recta(60).curva(60, -6).cierra();
    p.reparte(6, 5, function (i, r) { var lado = r() < 0.5 ? -1 : 1, o = r(); if (o < 0.6) { this.pon(i, SP.rocaVolcan, lado * (1.4 + r() * 2), 0.5); } else { this.pon(i, SP.charcoLava, lado * (1.6 + r() * 1.6), 0.8, false); } });
    return vallas(p, 80, 150).senales().fin();
  }
  function neon() {
    var p = new Pista({ id: 'neon', nombre: 'Distrito neón', desc: 'Calles mojadas, curvas de noventa grados y un paso subterráneo', tema: TEMAS.neon, musica: 'neon', semilla: 97,
      rivales: [0.87, 0.89, 0.92, 0.94, 0.97] });
    p.recta(60).curva(50, -6).recta(70).curva(50, 6, 5).recta(50, -5).curva(40, -6).curva(40, 6).recta(60).recta(20).tunel(true).recta(50).tunel(false)
      .curva(50, 6).recta(60, 10).curva(60, -5, -10).recta(80).curva(50, 6).recta(40).curva(50, -4).cierra();
    p.reparte(6, 8, function (i, r) { this.pon(i, SP.edificiosNeon[(i / 8 | 0) % 3], -(2.0 + r() * 0.5), 1.6); this.pon(i + 4, SP.edificiosNeon[((i / 8 | 0) + 1) % 3], 2.0 + r() * 0.5, 1.6); })
      .reparte(10, 16, function (i) { this.pon(i, SP.neones[(i / 16 | 0) % SP.neones.length], (i / 16 | 0) % 2 ? 1.35 : -1.35, 0.55); })
      .reparte(3, 8, function (i) { this.pon(i, SP.farolaNoche, (i / 8 | 0) % 2 ? -1.2 : 1.2, 0.22); });
    return vallas(p, 90, 130).senales().fin();
  }
  function kernel() {
    var p = new Pista({ id: 'kernel', nombre: 'Kernel', desc: 'El final: el corazón del sistema, rápido y con túneles', tema: TEMAS.kernel, musica: 'datos', semilla: 101,
      rivales: [0.88, 0.90, 0.93, 0.95, 0.98] });
    p.recta(80).curva(120, 4, 30).recta(20).tunel(true).recta(80, -30).curva(80, -3).tunel(false).recta(120, 40).recta(120, -40)
      .curva(100, -5).curva(100, 5).recta(20).tunel(true).recta(60).tunel(false).curva(140, -3, 20).recta(80, -20).curva(80, 6).recta(60).cierra();
    p.reparte(4, 6, function (i) { var k = (i / 6 | 0) % 2; this.pon(i, k ? SP.pilarA : SP.pilarB, -1.3, 0.3); this.pon(i, k ? SP.pilarB : SP.pilarA, 1.3, 0.3); })
      .reparte(16, 20, function (i, r) { this.pon(i, r() < 0.5 ? SP.chip : SP.servidor, (r() < 0.5 ? -1 : 1) * (2.2 + r()), 0.75); });
    return vallas(p, 110, 140).senales().fin();
  }

  GR.PISTAS = [costa, sierra, bosque, ciudad, desierto, puerto, canon, datos, glaciar, volcan, neon, kernel];
  GR.COPAS = [
    { id: 'antivirus', nombre: 'Copa Antivirus', desc: 'Para empezar', color: '#22c55e', pistas: [0, 1, 2, 3] },
    { id: 'cortafuegos', nombre: 'Copa Cortafuegos', desc: 'Más rápida y con túneles', color: '#f97316', pistas: [4, 5, 6, 7] },
    { id: 'nucleo', nombre: 'Copa Núcleo', desc: 'La más difícil', color: '#a855f7', pistas: [8, 9, 10, 11] }
  ];
})();
