/* GhostRuta · juego.js — carretera en falsa perspectiva, física, rivales, modos de juego y pantallas.
 * Pensado para la tele (Chrome 53, GPU modesta): lienzo pequeño (384×216) que el navegador amplía,
 * todo el pixel art precalculado y un control automático de calidad que recorta distancia y efectos si va lento.
 * Un Fantasma en el Sistema · https://unfantasmaenelsistema.com
 */
(function () {
  'use strict';
  var GR = window.GR, E = GR.Entrada, S = GR.Sonido, SP = GR.Sprites, SEG = GR.SEG;
  var W = 384, H = 216;
  var ANCHO = 2000, CAM_ALTO = 1000, PROF = 1 / Math.tan((100 / 2) * Math.PI / 180), Z_JUG = CAM_ALTO * PROF;
  var VMAX = 11000, ACEL = VMAX / 5, FRENO = -VMAX, DECEL = -VMAX / 5, FUERA_DECEL = -VMAX / 2, FUERA_LIMITE = VMAX / 4, CENTRIF = 0.24;
  var ANCHO_COCHE = 0.25, DT = 1 / 60, ALTO_TUNEL = 3200;
  var PUNTOS = [10, 6, 4, 3, 2, 1], DIFS = ['Fácil', 'Normal', 'Difícil'], DIF_FAC = [0.93, 1, 1.05], CALIDADES = ['Automática', 'Alta', 'Baja'];
  var params = new URLSearchParams(location.search);

  var lienzo = document.getElementById('juego'), ctx = lienzo.getContext('2d');
  var capaUI = document.getElementById('ui'), ui = capaUI.getContext('2d');
  var uiEsc = 2;
  var logo = new Image(); logo.src = 'img/logo.png';

  /* ---------- guardado (v2; recoge los récords de la v1) ---------- */
  var CLAVE = 'ghostruta_v2';
  var guardado = (function () {
    var g = null;
    try { g = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) {}
    if (!g || !g.mejores) {
      g = { copas: 1, mejores: {}, podios: {}, op: { dif: 1, calidad: 0 } };
      try { var v1 = JSON.parse(localStorage.getItem('ghostruta_v1')); if (v1 && v1.mejores) { g.mejores = v1.mejores; } } catch (e2) {}
    }
    g.op = g.op || { dif: 1, calidad: 0 }; g.podios = g.podios || {};
    return g;
  })();
  if (params.get('todo') === '1') { guardado.copas = GR.COPAS.length; }
  function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) {} }
  function leeFantasma(id) { try { return JSON.parse(localStorage.getItem('ghostruta_f_' + id)); } catch (e) { return null; } }
  function guardaFantasma(id, f) { try { localStorage.setItem('ghostruta_f_' + id, JSON.stringify(f)); } catch (e) {} }

  /* ---------- calidad: distancia de visión y efectos ---------- */
  var DIST = 150, EFECTOS = 2;
  function aplicaCalidad() {
    var c = params.get('calidad') === 'baja' ? 2 : guardado.op.calidad;
    if (c === 2) { DIST = 90; EFECTOS = 0; } else { DIST = 150; EFECTOS = 2; }
  }
  aplicaCalidad();

  /* ---------- pantalla ---------- */
  function ajusta() {
    var e = Math.min(window.innerWidth / W, window.innerHeight / H);
    var w = Math.floor(W * e), h = Math.floor(H * e);
    [lienzo, capaUI].forEach(function (c) { c.style.width = w + 'px'; c.style.height = h + 'px'; });
    uiEsc = Math.max(1, Math.min(5, Math.round(e * (window.devicePixelRatio || 1))));
    capaUI.width = W * uiEsc; capaUI.height = H * uiEsc;
  }
  window.addEventListener('resize', ajusta);
  ajusta();
  ctx.imageSmoothingEnabled = false;

  function texto(s, x, y, o) {
    o = o || {};
    ui.font = (o.negrita ? 'bold ' : '') + (o.tam || 8) + 'px "Trebuchet MS", Verdana, sans-serif';
    ui.textAlign = o.alin || 'left'; ui.textBaseline = 'top';
    if (o.sombra !== false) { ui.fillStyle = 'rgba(0,0,0,0.8)'; ui.fillText(s, x + 0.7, y + 0.7); }
    ui.fillStyle = o.color || '#fff'; ui.fillText(s, x, y);
  }
  function caja(x, y, w, h, fondo, borde) {
    ui.fillStyle = fondo || 'rgba(7,10,25,0.85)'; ui.fillRect(x, y, w, h);
    if (borde) { ui.strokeStyle = borde; ui.lineWidth = 1; ui.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  }
  function reloj2(seg) {
    if (seg === null || seg === undefined || !isFinite(seg)) { return '--:--.--'; }
    var m = Math.floor(seg / 60), s = seg - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
  }

  /* ---------- estado ---------- */
  var pantalla = 'titulo', reloj = 0, menuSel = 0, pistaSel = 0, copaSel = 0, idxPista = 0, modo = 'demo';
  var pista = null, segs = null, L = 0, fondo = null, fondoLejos = 0, fondoCerca = 0, fondoNubes = 0, tema = null;
  var jug = null, rivales = [], fase = 'cuenta', faseT = 0, tiempo = 0, aviso = null, avisoT = 0, sacude = 0, resultado = null;
  var camp = null, fantasma = null, grabacion = null, record = null, parts = [], flash = 0, previa = -1, previaT = 0, posAntes = 0;
  var imgFaros = null;

  function segEn(z) { return segs[Math.floor(z / SEG) % segs.length]; }
  function suma(a, b, max) { var r = a + b; while (r >= max) { r -= max; } while (r < 0) { r += max; } return r; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function solapa(x1, w1, x2, w2, k) { return Math.abs(x1 - x2) < (w1 + w2) / 2 * (k || 1); }
  function copaDe(i) { for (var c = 0; c < GR.COPAS.length; c++) { if (GR.COPAS[c].pistas.indexOf(i) >= 0) { return c; } } return 0; }
  function abierta(i) { return copaDe(i) < guardado.copas; }

  function cargaPista(i) {
    idxPista = i;
    pista = GR.PISTAS[i](); segs = pista.segs; L = pista.largo; tema = pista.tema;
    fondo = SP.fondo(tema, W, H); fondoLejos = 0; fondoCerca = 0; fondoNubes = 0;
    parts = []; flash = 0;
  }
  // parrilla detrás de la meta: 6 huecos; el jugador sale cuarto
  function preparaCoches(conJugador) {
    var huecos = [], k;
    for (k = 0; k < 6; k++) { huecos.push({ z: L - SEG * (4 + k * 5), x: k % 2 ? 0.45 : -0.45 }); }
    var h = huecos[3];
    jug = { pos: h.z - Z_JUG, x: h.x, v: 0, vuelta: 0, turbos: 3, turboT: 0, tVuelta: 0, mejor: null, fin: null, giro: 0, bote: 0, freno: false, vueltas: [], rebufo: false };
    rivales = [];
    if (modo === 'crono') { return; }
    var orden = [0, 1, 2, 4, 5], dif = DIF_FAC[guardado.op.dif];
    orden.forEach(function (hi, n) {
      var p = SP.PILOTOS[n + 1];
      rivales.push({ piloto: n + 1, nombre: p.nombre, z: huecos[hi].z, x: huecos[hi].x, carril: huecos[hi].x, v: 0, fac: pista.rivales[4 - n] * (modo === 'demo' ? 1 : dif * (0.985 + Math.random() * 0.03)), vuelta: 0, fin: null, seg: null, cambio: 200 + n * 60 });
    });
    rivales.forEach(colocaCoche);
  }
  function empiezaCarrera(i) {
    if (i !== idxPista || !pista || modo === 'demo') { cargaPista(i); }
    else { segs.forEach(function (s) { s.coches.length = 0; }); parts = []; }
    preparaCoches(true);
    fantasma = null; grabacion = null; record = null;
    if (modo === 'crono') {
      record = leeFantasma(pista.id);
      if (record && record.d && record.d.length > 4) { fantasma = { piloto: 0, fantasma: true, z: 0, x: 0, seg: null, v: 0 }; }
    }
    fase = 'cuenta'; faseT = 0; tiempo = 0; sacude = 0; aviso = null; avisoT = 0; posAntes = 4;
    pantalla = 'carrera';
    S.para();
  }
  function empiezaDemo(i) {
    modo = 'demo';
    cargaPista(i);
    preparaCoches(false);
    jug.v = VMAX * 0.5; fase = 'corre';
    // la demo empieza ya pasada la meta, para que el arco no tape los menús
    jug.pos = suma(jug.pos, SEG * 45, L);
    rivales.forEach(function (c) { c.v = VMAX * 0.5; c.z = suma(c.z, SEG * 45, L); colocaCoche(c); });
  }
  function colocaCoche(c) {
    var s = segEn(c.z);
    if (c.seg !== s) {
      if (c.seg) { var i = c.seg.coches.indexOf(c); if (i >= 0) { c.seg.coches.splice(i, 1); } }
      s.coches.push(c); c.seg = s;
    }
  }
  function ponAviso(t, dur) { aviso = t; avisoT = dur || 120; }
  function zJug() { return suma(jug.pos, Z_JUG, L); }
  function progresoJug() { return jug.vuelta * L + zJug(); }
  function progresoRival(c) { return c.vuelta * L + c.z; }
  function posicionJug() {
    var p = progresoJug(), n = 1;
    rivales.forEach(function (c) {
      if (jug.fin !== null) { if (c.fin !== null && c.fin < jug.fin) { n++; } }
      else if (c.fin !== null || progresoRival(c) > p) { n++; }
    });
    return n;
  }

  /* ---------- partículas (pocas y en píxeles: baratas) ---------- */
  function particula(x, y, vx, vy, vida, col, t) {
    if (parts.length >= (EFECTOS ? 90 : 30)) { return; }
    parts.push({ x: x, y: y, vx: vx, vy: vy, v: vida, col: col, t: t || 2 });
  }
  function chispas(x, y, n) { for (var i = 0; i < n; i++) { particula(x, y, (Math.random() - 0.5) * 5, -Math.random() * 3, 18 + Math.random() * 10, i % 2 ? '#fde047' : '#fb923c', 1); } }
  function pasoParticulas() {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.v--;
      if (p.v <= 0) { parts.splice(i, 1); }
    }
  }
  function pintaParticulas() {
    for (var i = 0; i < parts.length; i++) { var p = parts[i]; ctx.fillStyle = p.col; ctx.fillRect(p.x | 0, p.y | 0, p.t, p.t); }
  }

  /* ---------- física del jugador ---------- */
  // conducción automática (demo y tras la meta): compensa la curva y levanta el pie si no llega
  function pilotoAuto(j, seg) {
    var pv = j.v / VMAX, g = tema.agarre, necesita = pv * seg.curva * CENTRIF * (2 - g) / g;
    var giro = Math.max(-1, Math.min(1, necesita - j.x * 1.5));
    return { giro: giro, gas: Math.abs(necesita) < 0.85 };
  }
  function pasoJugador(auto) {
    var j = jug, seg = segEn(j.pos + Z_JUG), pv = j.v / VMAX, dx = DT * 2 * pv, g = tema.agarre, gas, fre, giro, i;
    if (auto) { var a = pilotoAuto(j, seg); gas = a.gas; fre = false; giro = a.giro; }
    else { gas = E.pulsa('gas'); fre = E.pulsa('freno'); giro = E.giro(); }
    if (!auto && E.recien('turbo') && j.turbos > 0 && j.turboT === 0) { j.turbos--; j.turboT = 150; S.sfx('turbo'); ponAviso('¡Turbo fantasma!', 60); }
    // rebufo: pegado detrás de un rival vas un poco más rápido
    j.rebufo = false;
    if (pv > 0.6) {
      for (i = 1; i < 10 && !j.rebufo; i++) {
        var s2 = segs[(seg.i + i) % segs.length];
        for (var q = 0; q < s2.coches.length; q++) { if (!s2.coches[q].fantasma && Math.abs(s2.coches[q].x - j.x) < 0.22) { j.rebufo = true; break; } }
      }
    }
    var tope = VMAX * (j.turboT > 0 ? 1.3 : 1) * (j.rebufo ? 1.05 : 1);
    if (j.turboT > 0) { j.turboT--; }
    var antes = zJug();
    j.pos = suma(j.pos, DT * j.v, L);
    if (modo !== 'demo' && zJug() < antes - L / 2) { cruzaMeta(); }
    j.giro = giro;
    j.x += dx * giro * g;
    j.x -= dx * pv * seg.curva * CENTRIF * (2 - g);
    if (gas) { j.v += ACEL * (j.turboT > 0 ? 2 : 1) * (j.rebufo ? 1.3 : 1) * DT; }
    else if (fre) { j.v += FRENO * DT; }
    else { j.v += DECEL * DT; }
    if (j.v > tope) { j.v = Math.max(tope, j.v - VMAX * DT); }
    j.freno = fre;
    // barandillas: en los puentes y dentro de los túneles no se puede salir de la carretera
    var limite = seg.tunel ? 1.15 : seg.agua ? 1.05 : 0;
    if (limite && Math.abs(j.x) > limite) {
      j.x = (j.x > 0 ? 1 : -1) * (limite - 0.05);
      if (j.v > VMAX * 0.3) { j.v *= 0.75; sacude = 6; S.sfx('choque'); chispas(j.x > 0 ? W / 2 + 46 : W / 2 - 46, H - 20, 10); }
    }
    // fuera del asfalto: frena, levanta polvo y puede chocar con el decorado
    if (j.x < -1 || j.x > 1) {
      if (j.v > FUERA_LIMITE / tema.fuera) { j.v += FUERA_DECEL * tema.fuera * DT; }
      j.bote = (reloj >> 1) % 2;
      if (reloj % 12 === 0 && j.v > 1000 && !auto) { S.sfx('roce'); }
      if (j.v > 1500 && EFECTOS) { particula(W / 2 - 40 + Math.random() * 80, H - 8, (Math.random() - 0.5) * 2, -1 - Math.random() * 1.5, 20, tema.polvo, 2); }
      for (var n = 0; n < seg.sprites.length; n++) {
        var s = seg.sprites[n];
        if (s.choque && solapa(j.x, ANCHO_COCHE, s.x, s.sw, 0.8)) {
          j.v = VMAX / 6; j.pos = suma(seg.p1.mundo.z, -Z_JUG, L); sacude = 12; S.sfx('choque'); chispas(W / 2, H - 30, 16);
          break;
        }
      }
    } else { j.bote = 0; }
    // agua levantada por las ruedas cuando llueve
    if (tema.clima === 'lluvia' && EFECTOS === 2 && j.v > 4000 && !seg.tunel && reloj % 2 === 0) {
      particula(W / 2 - 34 + Math.random() * 10, H - 10, -0.6 - Math.random(), -0.8 - Math.random(), 14, 'rgba(203,213,225,0.7)', 2);
      particula(W / 2 + 24 + Math.random() * 10, H - 10, 0.6 + Math.random(), -0.8 - Math.random(), 14, 'rgba(203,213,225,0.7)', 2);
    }
    // choques con los rivales (el coche fantasma de la contrarreloj no choca)
    for (var k = 0; k < seg.coches.length; k++) {
      var c = seg.coches[k];
      if (!c.fantasma && j.v > c.v && solapa(j.x, ANCHO_COCHE, c.x, ANCHO_COCHE, 0.8)) {
        j.v = c.v * (c.v / j.v); j.pos = suma(c.z, -Z_JUG - 30, L); sacude = 6; S.sfx('choque'); chispas(W / 2, H - 50, 10);
        break;
      }
    }
    j.x = Math.max(-3, Math.min(3, j.x));
    j.v = Math.max(0, Math.min(j.v, VMAX * 1.4));
    fondoLejos += seg.curva * pv * 0.5; fondoCerca += seg.curva * pv * 1.1; fondoNubes += seg.curva * pv * 0.2;
    // grabación de la vuelta para el coche fantasma (contrarreloj)
    if (grabacion && reloj % 4 === 0) { grabacion.push(Math.round(zJug()), Math.round(j.x * 100) / 100); }
  }
  function cruzaMeta() {
    var j = jug;
    j.vuelta++;
    if (j.vuelta >= 2) {
      var t = j.tVuelta;
      j.vueltas.push(t);
      if (j.mejor === null || t < j.mejor) { j.mejor = t; if (j.vuelta > 2) { ponAviso('¡Vuelta rápida! ' + reloj2(t), 120); } }
      if (modo === 'crono' && grabacion) {
        if (!record || t < record.t) {
          record = { t: t, d: grabacion }; guardaFantasma(pista.id, record);
          fantasma = fantasma || { piloto: 0, fantasma: true, z: 0, x: 0, seg: null, v: 0 };
          ponAviso('¡Récord! Tu fantasma correrá esta vuelta', 150);
        }
      }
      if (modo !== 'crono' && j.turbos < 3 && j.vuelta <= pista.vueltas) { j.turbos++; }
    }
    j.tVuelta = 0;
    grabacion = modo === 'crono' ? [] : null;
    if (j.vuelta > pista.vueltas) { j.fin = tiempo; fase = 'meta'; faseT = 0; grabacion = null; S.toca('podio'); ponAviso('¡META!', 200); }
    else if (j.vuelta === pista.vueltas) { ponAviso('¡Última vuelta!', 120); S.sfx('vuelta'); }
    else if (j.vuelta > 1) { S.sfx('vuelta'); }
  }
  // coche fantasma: repite tu mejor vuelta guardada al mismo ritmo que la tuya
  function pasoFantasma() {
    if (!fantasma || !record) { return; }
    if (jug.vuelta < 1 || jug.fin !== null) { if (fantasma.seg) { var i0 = fantasma.seg.coches.indexOf(fantasma); if (i0 >= 0) { fantasma.seg.coches.splice(i0, 1); } fantasma.seg = null; } return; }
    var d = record.d, k = jug.tVuelta * 15, i = Math.floor(k), f = k - i, n = d.length / 2 - 1;
    if (i >= n) { i = n; f = 0; }
    var z1 = d[i * 2], z2 = d[Math.min(i + 1, n) * 2];
    if (z2 < z1 - L / 2) { z2 += L; }
    fantasma.z = suma(lerp(z1, z2, f), 0, L); fantasma.x = lerp(d[i * 2 + 1], d[Math.min(i + 1, n) * 2 + 1], f);
    colocaCoche(fantasma);
  }
  // diferencia con el récord en el mismo punto de la vuelta (negativo = vas mejor)
  function diferencia() {
    if (!record || jug.vuelta < 1 || jug.fin !== null) { return null; }
    var d = record.d, z = zJug(), n = d.length / 2;
    if (z > L * 0.97) { return null; }
    for (var i = 0; i < n; i++) { if (d[i * 2] >= z && d[i * 2] < L * 0.98) { return jug.tVuelta - i / 15; } }
    return null;
  }

  /* ---------- rivales ---------- */
  function pasoRivales() {
    var pj = progresoJug(), sj = segEn(jug.pos + Z_JUG), g = tema.agarre;
    rivales.forEach(function (c) {
      var seg = segEn(c.z), dif = progresoRival(c) - pj;
      var goma = modo === 'demo' ? 1 : dif > L * 0.2 ? 0.9 : dif < -L * 0.2 ? 1.07 : 1;
      var objetivo = VMAX * c.fac * goma * (1 - Math.min(0.3, Math.abs(seg.curva) * 0.035 / g));
      if (fase === 'cuenta') { objetivo = 0; }
      c.v += (objetivo - c.v) * (c.v < objetivo ? 0.007 : 0.05);
      if (--c.cambio <= 0) { c.carril = [-0.55, 0, 0.55][Math.floor(Math.random() * 3)]; c.cambio = 180 + Math.random() * 240; }
      var meta = c.carril;
      for (var n = 1; n < 14; n++) {
        var s = segs[(seg.i + n) % segs.length], obst = [];
        for (var q = 0; q < s.coches.length; q++) { var o = s.coches[q]; if (o !== c && !o.fantasma && o.v < c.v) { obst.push(o); } }
        if (s === sj && jug.v < c.v) { obst.push(jug); }
        for (var k = 0; k < obst.length; k++) {
          if (Math.abs(obst[k].x - c.x) < 0.45) { meta = obst[k].x > 0.1 ? obst[k].x - 0.6 : obst[k].x < -0.1 ? obst[k].x + 0.6 : (c.x >= 0 ? 0.6 : -0.6); n = 99; break; }
        }
      }
      meta = Math.max(-0.75, Math.min(0.75, meta));
      c.x += Math.max(-0.012, Math.min(0.012, meta - c.x));
      if (seg === sj && c.v > jug.v && solapa(c.x, ANCHO_COCHE, jug.x, ANCHO_COCHE, 0.8) && progresoRival(c) < pj) { c.v = jug.v * 0.98; }
      var antes = c.z;
      c.z = suma(c.z, DT * c.v, L);
      if (c.z < antes - L / 2) { c.vuelta++; if (modo !== 'demo' && c.vuelta > pista.vueltas && c.fin === null) { c.fin = tiempo; } }
      colocaCoche(c);
    });
  }

  /* ---------- proyección y dibujo ---------- */
  function proyecta(p, camX, camY, camZ) {
    p.cam.x = -camX; p.cam.y = p.mundo.y - camY; p.cam.z = p.mundo.z - camZ;
    p.pant.escala = PROF / p.cam.z;
    p.pant.x = Math.round(W / 2 + p.pant.escala * p.cam.x * W / 2);
    p.pant.y = Math.round(H / 2 - p.pant.escala * p.cam.y * H / 2);
    p.pant.w = Math.round(p.pant.escala * ANCHO * W / 2);
  }
  function poli(x1, y1, x2, y2, x3, y3, x4, y4, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
  }
  function pintaTramo(seg, n) {
    var a = seg.p1.pant, b = seg.p2.pant, t = tema, c = seg.claro, T = t.tunel;
    var cesped = seg.tunel ? T.pared : seg.agua ? t.agua : t.cesped, arcen = seg.tunel ? T.arcen : seg.agua ? ['#e5e7eb', '#6b7280'] : t.arcen, asfalto = seg.tunel ? T.asfalto : t.asfalto;
    ctx.fillStyle = c ? cesped[0] : cesped[1]; ctx.fillRect(0, b.y, W, a.y - b.y + 1);
    if (seg.agua && seg.i % 4 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, b.y, W, 1); }
    else if (t.rejilla && !seg.tunel && seg.i % 6 === 0) { ctx.fillStyle = t.rejilla; ctx.fillRect(0, a.y - 1, W, 1); }
    var r1 = a.w / 6, r2 = b.w / 6;
    poli(a.x - a.w - r1, a.y, a.x - a.w, a.y, b.x - b.w, b.y, b.x - b.w - r2, b.y, c ? arcen[0] : arcen[1]);
    poli(a.x + a.w + r1, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x + b.w + r2, b.y, c ? arcen[0] : arcen[1]);
    poli(a.x - a.w, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x - b.w, b.y, c ? asfalto[0] : asfalto[1]);
    if (c) {
      var lw1 = a.w * 2 / 3, lw2 = b.w * 2 / 3, l1 = a.w / 26, l2 = b.w / 26, lx1 = a.x - a.w + lw1, lx2 = b.x - b.w + lw2;
      for (var k = 1; k < 3; k++) { poli(lx1 - l1 / 2, a.y, lx1 + l1 / 2, a.y, lx2 + l2 / 2, b.y, lx2 - l2 / 2, b.y, t.linea); lx1 += lw1; lx2 += lw2; }
    }
    var niebla = n / DIST;
    if (niebla > 0.55) { ctx.globalAlpha = Math.min(0.8, (niebla - 0.55) / 0.45 * 0.8); ctx.fillStyle = seg.tunel ? T.techo : t.cielo[1]; ctx.fillRect(0, b.y, W, a.y - b.y + 1); ctx.globalAlpha = 1; }
  }
  // túnel: paredes y techo del tramo (se pinta de lejos a cerca, como los objetos)
  function pintaAnillo(seg, anterior, siguiente) {
    var a = seg.p1.pant, b = seg.p2.pant, T = tema.tunel, clip = seg.clip;
    var ha = a.escala * ALTO_TUNEL * H / 2, hb = b.escala * ALTO_TUNEL * H / 2;
    var ya = Math.min(a.y, clip), yb = Math.min(b.y, clip), ta = a.y - ha, tb = b.y - hb;
    var la = a.x - a.w * 1.3, lb = b.x - b.w * 1.3, ra = a.x + a.w * 1.3, rb = b.x + b.w * 1.3;
    if (!siguiente.tunel) {   // salida vista desde dentro: alrededor de la boca, oscuro
      ctx.fillStyle = T.boca;
      ctx.fillRect(0, 0, W, Math.max(0, Math.min(tb, yb)));
      ctx.fillRect(0, tb, Math.max(0, lb), yb - tb); ctx.fillRect(rb, tb, W - rb, yb - tb);
    }
    var col = seg.claro ? T.pared[0] : T.pared[1];
    poli(la, ya, lb, yb, lb, tb, la, ta, col);
    poli(ra, ya, rb, yb, rb, tb, ra, ta, col);
    poli(la, ta, ra, ta, rb, tb, lb, tb, T.techo);
    if ((seg.i & 3) === 0) { ctx.fillStyle = T.luz; ctx.fillRect(a.x - a.w * 0.3, ta + 1, a.w * 0.6, Math.max(1, ha * 0.025)); }
    if (!anterior.tunel) {    // boca de entrada: pared de roca alrededor
      var tm = a.y - a.escala * ALTO_TUNEL * 1.9 * H / 2;
      ctx.fillStyle = T.portal;
      ctx.fillRect(0, tm, Math.max(0, la), ya - tm); ctx.fillRect(ra, tm, W - ra, ya - tm); ctx.fillRect(la, tm, ra - la, ta - tm);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';   // juntas de la piedra
      for (var k = 1; k < 6; k++) {
        var yk = tm + (ya - tm) * k / 6, gk = Math.max(1, ha * 0.02);
        if (yk < ta) { ctx.fillRect(0, yk, W, gk); } else { ctx.fillRect(0, yk, Math.max(0, la), gk); ctx.fillRect(ra, yk, W - ra, gk); }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, tm, W, Math.max(1, ha * 0.04));
      ctx.fillStyle = T.boca; ctx.fillRect(la, ta - Math.max(1, ha * 0.06), ra - la, Math.max(1, ha * 0.06));
    }
  }
  function pintaSprite(img, escala, x, y, sw, clip) {
    var dw = escala * sw * ANCHO * W / 2, dh = dw * img.height / img.width, dx = x - dw / 2, dy = y - dh;
    if (dw < 1 || dx > W || dx + dw < 0 || dw > W * 4) { return; }
    var corte = clip ? Math.max(0, dy + dh - clip) : 0;
    if (corte < dh) { ctx.drawImage(img, 0, 0, img.width, img.height - img.height * corte / dh, dx, dy, dw, dh - corte); }
  }
  function imgCoche(c, giro, freno, mueve) {
    var set = SP.COCHES[c], r = mueve ? (reloj >> 1) & 1 : 0;
    if (freno) { return set.freno[r]; }
    return set.giro[giro < -0.3 ? 0 : giro > 0.3 ? 2 : 1][r];
  }
  function pintaFondo() {
    ctx.drawImage(fondo.cielo, 0, 0);
    var capas = [[fondo.nubes, fondoNubes], [fondo.lejos, fondoLejos], [fondo.cerca, fondoCerca]];
    for (var i = 0; i < 3; i++) {
      var l = capas[i];
      if (!l[0] || (i === 0 && EFECTOS === 0)) { continue; }
      var w = l[0].width, off = ((Math.round(l[1] + (i === 0 ? reloj * 0.05 : 0)) % w) + w) % w;
      ctx.drawImage(l[0], -off, 0); if (w - off < W) { ctx.drawImage(l[0], w - off, 0); }
    }
  }
  function pintaCarretera(pos, x, conCoches) {
    var base = segEn(pos), pctBase = (pos % SEG) / SEG;
    var sj = segEn(pos + Z_JUG), pctJ = ((pos + Z_JUG) % SEG) / SEG;
    var yj = lerp(sj.p1.mundo.y, sj.p2.mundo.y, pctJ);
    var maxy = H, xx = 0, dx = -(base.curva * pctBase), n, seg, nseg = segs.length;
    pintaFondo();
    for (n = 0; n < DIST; n++) {
      seg = segs[(base.i + n) % nseg];
      var vuelta = seg.i < base.i;
      seg.clip = maxy;
      proyecta(seg.p1, x * ANCHO - xx, yj + CAM_ALTO, pos - (vuelta ? L : 0));
      proyecta(seg.p2, x * ANCHO - xx - dx, yj + CAM_ALTO, pos - (vuelta ? L : 0));
      xx += dx; dx += seg.curva;
      seg.visible = !(seg.p1.cam.z <= PROF || seg.p2.pant.y >= seg.p1.pant.y || seg.p2.pant.y >= maxy);
      if (!seg.visible) { continue; }
      pintaTramo(seg, n);
      maxy = seg.p1.pant.y;
    }
    for (n = DIST - 1; n > 0; n--) {
      seg = segs[(base.i + n) % nseg];
      if (seg.p1.cam.z <= PROF) { continue; }
      if (seg.tunel) { pintaAnillo(seg, segs[(seg.i + nseg - 1) % nseg], segs[(seg.i + 1) % nseg]); }
      var k, e = seg.p1.pant.escala;
      for (k = 0; k < seg.sprites.length; k++) {
        var s = seg.sprites[k];
        pintaSprite(s.img, e, seg.p1.pant.x + e * s.x * ANCHO * W / 2, seg.p1.pant.y, s.sw, seg.clip);
      }
      for (k = 0; k < seg.coches.length; k++) {
        var c = seg.coches[k];
        if (!conCoches && !c.fantasma && modo !== 'demo') { continue; }
        var p = (c.z % SEG) / SEG, ec = lerp(seg.p1.pant.escala, seg.p2.pant.escala, p);
        var cx = lerp(seg.p1.pant.x, seg.p2.pant.x, p) + ec * c.x * ANCHO * W / 2, cy = lerp(seg.p1.pant.y, seg.p2.pant.y, p);
        if (c.fantasma) { ctx.globalAlpha = 0.45; }
        pintaSprite(imgCoche(c.piloto, (seg.curva > 1.5 ? 1 : seg.curva < -1.5 ? -1 : 0), false, c.v > 100), ec, cx, cy, ANCHO_COCHE, seg.clip);
        ctx.globalAlpha = 1;
      }
      if (conCoches && seg === sj) { pintaJugador(); }
    }
    if (conCoches && !sj.visible) { pintaJugador(); }
    var dentro = base.tunel;
    if (tema.clima && !dentro && EFECTOS) { pintaClima(); }
    if (tema.faros) { imgFaros = imgFaros || SP.faros(W, H); ctx.drawImage(imgFaros, 0, 0); }
    else if (dentro) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, 0, W, H); }
    pintaParticulas();
    if (flash > 0) { ctx.fillStyle = 'rgba(241,245,249,' + (flash / 10) + ')'; ctx.fillRect(0, 0, W, H); }
  }
  // clima: gotas, copos, ceniza o bits; posiciones calculadas (sin guardar estado), muy pocas operaciones
  function pintaClima() {
    var c = tema.clima, n = EFECTOS === 2 ? 70 : 30, i, x, y, v = jug ? jug.v / VMAX : 0.4, viento = jug ? segEn(jug.pos + Z_JUG).curva * v * 3 : 0;
    if (c === 'lluvia') {
      ctx.fillStyle = 'rgba(186,230,253,0.45)';
      for (i = 0; i < n; i++) { x = (i * 97 + reloj * (2 + i % 3) * (1 + viento * 0.1) + viento * 20) % (W + 20); y = (i * 61 + reloj * (9 + i % 4)) % H; ctx.fillRect(x | 0, y | 0, 1, 6); }
    } else if (c === 'nieve') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (i = 0; i < n; i++) { x = (i * 89 + Math.sin(reloj / 30 + i) * 6 - viento * reloj * 0.2) % W; if (x < 0) { x += W; } y = (i * 53 + reloj * (0.8 + (i % 4) * 0.4 + v * 1.5)) % H; ctx.fillRect(x | 0, y | 0, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    } else if (c === 'ceniza') {
      for (i = 0; i < n; i++) { x = (i * 89 + reloj * (0.5 + i % 3 * 0.3)) % W; y = H - (i * 53 + reloj * (0.6 + i % 5 * 0.2)) % H; ctx.fillStyle = i % 4 ? 'rgba(120,113,108,0.8)' : '#fb923c'; ctx.fillRect(x | 0, y | 0, i % 4 ? 1 : 2, 1); }
    } else if (c === 'bits') {
      ctx.fillStyle = 'rgba(74,222,128,0.6)';
      for (i = 0; i < n; i++) { x = (i * 37) % W; y = (i * 71 + reloj * (1 + i % 4)) % H; ctx.fillRect(x, y | 0, 1, 3 + i % 3); }
    }
  }
  function pintaJugador() {
    var j = jug, e = PROF / Z_JUG, img = imgCoche(0, j.giro, j.freno && j.v > 500, j.v > 100);
    var y = H - 3 - j.bote + (j.v > VMAX * 0.2 && (reloj >> 2) % 2 ? 1 : 0);
    var dw = e * ANCHO_COCHE * ANCHO * W / 2, dh = dw * 40 / 64, dx = W / 2 - dw / 2, dy = y - dh;
    if (j.turboT > 0) {
      ctx.fillStyle = 'rgba(103,232,249,0.55)';
      for (var i = 0; i < 6; i++) { var lx = W / 2 - 40 + ((i * 17 + reloj * 5) % 80); ctx.fillRect(lx, y - 4 - (i % 3) * 3, 1, 8 + (i % 2) * 6); }
    }
    pintaSprite(img, e, W / 2, y, ANCHO_COCHE, 0);
    if (j.turboT > 0 || (j.v > VMAX * 0.95 && E.pulsa('gas'))) {
      var ll = SP.llamas[(reloj >> 1) & 1], fw = dw * 0.11, fh = fw * 1.5;
      ctx.drawImage(ll, dx + dw * 21 / 64 - fw / 2, dy + dh * 32 / 40, fw, fh);
      ctx.drawImage(ll, dx + dw * 43 / 64 - fw / 2, dy + dh * 32 / 40, fw, fh);
    }
  }

  /* ---------- HUD ---------- */
  function semaforo(k) {
    caja(W / 2 - 34, 30, 68, 22, 'rgba(7,10,25,0.85)', '#475569');
    for (var i = 0; i < 3; i++) {
      var col = k >= 3 ? '#4ade80' : i < k + 1 ? '#ef4444' : '#3f3f46';
      SP.disco(ui, W / 2 - 20 + i * 20, 41, 7, col);
    }
  }
  function hud() {
    var j = jug, crono = modo === 'crono';
    if (!crono) {
      var pos = posicionJug();
      caja(6, 6, 74, 40, 'rgba(7,10,25,0.7)');
      texto(pos + 'º', 12, 7, { tam: 22, negrita: true, color: pos <= 3 ? '#fde047' : '#fff' });
      texto('de 6', 46, 18, { tam: 8, color: '#cbd5e1' });
      texto('Vuelta ' + Math.max(1, Math.min(j.vuelta, pista.vueltas)) + '/' + pista.vueltas, 12, 34, { tam: 8, negrita: true, color: '#7dd3fc' });
      if (fase === 'corre' && pos < posAntes) { S.sfx('adelanta'); ponAviso('¡Subes al ' + pos + 'º!', 50); }
      posAntes = pos;
    } else {
      caja(6, 6, 74, 40, 'rgba(7,10,25,0.7)');
      texto('CONTRARRELOJ', 10, 9, { tam: 7, negrita: true, color: '#7dd3fc' });
      texto('Vuelta ' + Math.max(1, Math.min(j.vuelta, pista.vueltas)) + '/' + pista.vueltas, 10, 19, { tam: 8, negrita: true });
      texto('Récord ' + reloj2(record ? record.t : null), 10, 32, { tam: 7, color: '#fde68a' });
      var d = diferencia();
      if (d !== null) { texto((d <= 0 ? '-' : '+') + Math.abs(d).toFixed(2), W / 2, 22, { tam: 12, negrita: true, alin: 'center', color: d <= 0 ? '#4ade80' : '#f87171' }); }
    }
    caja(W - 98, 6, 92, 40, 'rgba(7,10,25,0.7)');
    texto(reloj2(tiempo), W - 10, 9, { tam: 11, negrita: true, alin: 'right' });
    texto('Vuelta ' + reloj2(j.vuelta >= 1 && j.fin === null ? j.tVuelta : null), W - 10, 23, { tam: 7, alin: 'right', color: '#cbd5e1' });
    texto('Mejor ' + reloj2(j.mejor), W - 10, 33, { tam: 7, alin: 'right', color: '#fde68a' });
    if (modo === 'camp') { texto(GR.COPAS[camp.copa].nombre + ' · carrera ' + (camp.n + 1) + '/4', W / 2, H - 10, { tam: 6.5, alin: 'center', color: '#cbd5e1' }); }
    var kmh = Math.round(j.v / VMAX * 220);
    texto(String(kmh), W - 36, H - 30, { tam: 18, negrita: true, alin: 'right', color: j.turboT > 0 ? '#67e8f9' : '#fff' });
    texto('km/h', W - 33, H - 21, { tam: 7, color: '#cbd5e1' });
    if (j.rebufo && fase === 'corre') { texto('REBUFO', W - 60, H - 48, { tam: 7, negrita: true, color: '#a5f3fc' }); }
    if (!crono) {
      for (var t = 0; t < 3; t++) { SP.disco(ui, W - 60 + t * 11, H - 38, 4, t < j.turbos ? '#e0f2fe' : 'rgba(100,116,139,0.6)'); if (t < j.turbos) { ui.fillStyle = '#0d0b1e'; ui.fillRect(W - 62 + t * 11, H - 39, 1, 2); ui.fillRect(W - 59 + t * 11, H - 39, 1, 2); } }
      var bx = 100, bw = W - 210, by = 12;
      ui.fillStyle = 'rgba(15,23,42,0.75)'; ui.fillRect(bx - 4, by - 5, bw + 8, 10);
      ui.fillStyle = '#475569'; ui.fillRect(bx, by, bw, 1);
      rivales.forEach(function (c) { ui.fillStyle = SP.PILOTOS[c.piloto].col; ui.fillRect(bx + (c.z / L) * bw - 1.5, by - 2, 3, 5); });
      ui.fillStyle = '#ffffff'; ui.fillRect(bx + (zJug() / L) * bw - 2, by - 3, 4, 7);
    }
    if (avisoT > 0 && aviso) { ui.globalAlpha = Math.min(1, avisoT / 20); texto(aviso, W / 2, 58, { tam: 13, negrita: true, alin: 'center', color: '#fde047' }); ui.globalAlpha = 1; }
    if (fase === 'cuenta') {
      semaforo(Math.floor(faseT / 60));
      texto('Mantén A (o la flecha arriba) para acelerar · B frena · X turbo', W / 2, H - 30, { tam: 7.5, alin: 'center', color: '#e2e8f0' });
    } else if (fase === 'corre' && tiempo < 0.8) {
      semaforo(3);
      texto('¡YA!', W / 2, 58, { tam: 26, negrita: true, alin: 'center', color: '#4ade80' });
    }
  }

  /* ---------- carrera ---------- */
  function pasoCarrera() {
    if (E.recien('pausa')) { pantalla = 'pausa'; menuSel = 0; S.sfx('menu'); S.motor.para(); return; }
    faseT++;
    if (avisoT > 0) { avisoT--; }
    if (sacude > 0) { sacude--; }
    pasoParticulas(); pasoClima();
    if (fase === 'cuenta') {
      if (faseT === 1 || faseT === 60 || faseT === 120) { S.sfx('cuenta'); }
      if (faseT >= 180) { fase = 'corre'; faseT = 0; S.sfx('ya'); S.toca(pista.musica); }
      S.motor.ajusta(E.pulsa('gas') ? 0.35 : 0.05, E.pulsa('gas'));
      pasoRivales();
      return;
    }
    tiempo += DT;
    if (jug.vuelta >= 1 && jug.fin === null) { jug.tVuelta += DT; }
    pasoJugador(fase === 'meta');
    pasoRivales();
    pasoFantasma();
    S.motor.ajusta(jug.v / VMAX, fase === 'meta' || E.pulsa('gas'));
    if (fase === 'meta' && faseT > 240) { terminaCarrera(); }
  }
  function pasoClima() {
    if (flash > 0) { flash--; }
    if (tema.rayos && EFECTOS && Math.random() < 1 / 420) { flash = 8; setTimeout(function () { S.sfx('trueno'); }, 250 + Math.random() * 600); }
  }
  function terminaCarrera() {
    S.motor.para();
    var j = jug, id = pista.id, m = guardado.mejores[id] || {};
    if (modo === 'crono') {
      guardado.mejores[id] = { pos: m.pos, tiempo: m.tiempo, vuelta: m.vuelta ? Math.min(m.vuelta, j.mejor || 999) : j.mejor };
      guarda();
      resultado = { crono: true, vueltas: j.vueltas, record: record };
      pantalla = 'resultado'; menuSel = 0;
      return;
    }
    var lista = [{ nombre: 'Tú (Fantasma)', piloto: 0, t: j.fin, jugador: true }];
    rivales.forEach(function (c) {
      var t = c.fin;
      if (t === null) { var falta = (pista.vueltas + 1) * L - progresoRival(c); t = tiempo + falta / Math.max(2000, c.v); }
      lista.push({ nombre: c.nombre, piloto: c.piloto, t: t, estimado: c.fin === null });
    });
    lista.sort(function (a, b) { return a.t - b.t; });
    var pos = 1; lista.forEach(function (r, i) { if (r.jugador) { pos = i + 1; } });
    guardado.mejores[id] = { pos: m.pos ? Math.min(m.pos, pos) : pos, tiempo: m.tiempo ? Math.min(m.tiempo, j.fin) : j.fin, vuelta: m.vuelta ? Math.min(m.vuelta, j.mejor || 999) : j.mejor };
    if (modo === 'camp') {
      lista.forEach(function (r, i) { r.puntos = PUNTOS[i]; camp.puntos[r.piloto] += PUNTOS[i]; camp.ultima[r.piloto] = i; });
    }
    guarda();
    resultado = { lista: lista, pos: pos };
    pantalla = 'resultado'; menuSel = 0;
  }
  function clasificacion() {
    var t = SP.PILOTOS.map(function (p, i) { return { piloto: i, nombre: i === 0 ? 'Tú (Fantasma)' : p.nombre, puntos: camp.puntos[i], ultima: camp.ultima[i] }; });
    t.sort(function (a, b) { return (b.puntos - a.puntos) || (a.ultima - b.ultima); });
    return t;
  }

  /* ---------- pantallas de menú ---------- */
  var demoCircuito = 0;
  function pasoFondoMenu() {
    if (modo !== 'demo' || !jug) { empiezaDemo(demoCircuito); }
    pasoJugador(true); pasoRivales(); pasoParticulas(); pasoClima();
  }
  function fondoMenu(oscuro) {
    pintaCarretera(jug.pos, jug.x, true);
    ctx.fillStyle = 'rgba(5,9,20,' + oscuro + ')'; ctx.fillRect(0, 0, W, H);
  }
  function irA(p) { pantalla = p; menuSel = 0; }

  function pasoTitulo() {
    pasoFondoMenu();
    if (E.recien('ok') || E.recien('pausa')) { S.desbloquea(); S.sfx('ok'); irA('menu'); S.toca('menu'); }
    else if (E.recien('salir')) { salir(); }
  }
  function dibujaTitulo() {
    fondoMenu(0.3);
    caja(0, 24, W, 62, 'rgba(7,10,25,0.55)');
    texto('GHOSTRUTA', W / 2, 30, { tam: 34, negrita: true, alin: 'center', color: '#e0f2fe' });
    texto('Carreras contra el malware', W / 2, 70, { tam: 10, negrita: true, alin: 'center', color: '#fde047' });
    if ((reloj >> 5) % 2 === 0) { texto('Pulsa A (u OK) para empezar', W / 2, 128, { tam: 10, negrita: true, alin: 'center' }); }
    if (!S.activo()) { texto('Sin sonido todavía: pulsa una tecla u OK en el mando de la tele', W / 2, 148, { tam: 6.5, alin: 'center', color: '#e2e8f0' }); }
    if (logo.complete && logo.naturalWidth) { ui.drawImage(logo, 8, H - 26, 18, 18); }
    texto('Un Fantasma en el Sistema · unfantasmaenelsistema.com', 30, H - 20, { tam: 7, color: '#e2e8f0' });
  }

  var OPC_MENU = [
    { t: 'Campeonato', d: 'Una copa de 4 carreras con puntos. Sube al podio para abrir la siguiente.' },
    { t: 'Carrera rápida', d: 'Una carrera suelta en cualquier circuito abierto.' },
    { t: 'Contrarreloj', d: 'Tú solo contra el reloj y contra el fantasma de tu mejor vuelta.' },
    { t: 'Opciones', d: 'Dificultad, calidad de imagen y sonido.' }
  ];
  function pasoMenu() {
    pasoFondoMenu();
    if (E.recien('arriba')) { menuSel = (menuSel + OPC_MENU.length - 1) % OPC_MENU.length; S.sfx('menu'); }
    if (E.recien('abajo')) { menuSel = (menuSel + 1) % OPC_MENU.length; S.sfx('menu'); }
    if (E.recien('ok')) {
      S.sfx('ok');
      if (menuSel === 0) { irA('copas'); copaSel = Math.min(guardado.copas, GR.COPAS.length) - 1; }
      else if (menuSel === 1 || menuSel === 2) { modoElegido = menuSel === 1 ? 'rapida' : 'crono'; irA('pistas'); }
      else { irA('opciones'); }
    } else if (E.recien('atras')) { irA('titulo'); S.sfx('menu'); }
    else if (E.recien('salir')) { salir(); }
  }
  var modoElegido = 'rapida';
  function dibujaMenu() {
    fondoMenu(0.45);
    texto('GHOSTRUTA', W / 2, 14, { tam: 18, negrita: true, alin: 'center', color: '#e0f2fe' });
    OPC_MENU.forEach(function (o, i) {
      var y = 48 + i * 26, sel = i === menuSel;
      caja(W / 2 - 80, y, 160, 21, sel ? 'rgba(14,116,144,0.9)' : 'rgba(7,10,25,0.75)', sel ? '#67e8f9' : '#334155');
      texto(o.t, W / 2, y + 5, { tam: 10, negrita: true, alin: 'center', color: sel ? '#fff' : '#cbd5e1' });
    });
    texto(OPC_MENU[menuSel].d, W / 2, 158, { tam: 7.5, alin: 'center', color: '#e2e8f0' });
    texto('Arriba / abajo: elegir · A: entrar · B: volver', W / 2, H - 16, { tam: 7, alin: 'center', color: '#cbd5e1' });
  }

  function pasoOpciones() {
    pasoFondoMenu();
    var n = 3;
    if (E.recien('arriba')) { menuSel = (menuSel + n - 1) % n; S.sfx('menu'); }
    if (E.recien('abajo')) { menuSel = (menuSel + 1) % n; S.sfx('menu'); }
    var d = E.recien('der') || E.recien('ok') ? 1 : E.recien('izq') ? -1 : 0;
    if (d) {
      S.sfx('menu');
      if (menuSel === 0) { guardado.op.dif = (guardado.op.dif + 3 + d) % 3; }
      else if (menuSel === 1) { guardado.op.calidad = (guardado.op.calidad + 3 + d) % 3; aplicaCalidad(); ajustado = false; medidas = []; }
      else { S.ponMudo(!S.mudo()); }
      guarda();
    }
    if (E.recien('atras')) { irA('menu'); menuSel = 3; S.sfx('menu'); }
  }
  function dibujaOpciones() {
    fondoMenu(0.55);
    texto('Opciones', W / 2, 16, { tam: 16, negrita: true, alin: 'center' });
    var filas = [
      ['Dificultad', DIFS[guardado.op.dif], 'Lo rápidos que van los rivales.'],
      ['Calidad', CALIDADES[guardado.op.calidad], 'Automática baja la calidad sola si la tele va lenta.'],
      ['Sonido', S.mudo() ? 'No' : 'Sí', '']
    ];
    filas.forEach(function (f, i) {
      var y = 50 + i * 32, sel = i === menuSel;
      caja(W / 2 - 120, y, 240, 26, sel ? 'rgba(14,116,144,0.9)' : 'rgba(7,10,25,0.8)', sel ? '#67e8f9' : '#334155');
      texto(f[0], W / 2 - 110, y + 8, { tam: 9, negrita: true });
      texto('<  ' + f[1] + '  >', W / 2 + 110, y + 8, { tam: 9, negrita: true, alin: 'right', color: sel ? '#fde047' : '#e2e8f0' });
    });
    texto(filas[menuSel][2], W / 2, 152, { tam: 7.5, alin: 'center', color: '#e2e8f0' });
    texto('Izquierda / derecha: cambiar · B: volver', W / 2, H - 16, { tam: 7, alin: 'center', color: '#cbd5e1' });
  }

  function pasoCopas() {
    pasoFondoMenu();
    var n = GR.COPAS.length;
    if (E.recien('izq')) { copaSel = (copaSel + n - 1) % n; S.sfx('menu'); }
    if (E.recien('der')) { copaSel = (copaSel + 1) % n; S.sfx('menu'); }
    if (E.recien('ok')) {
      if (copaSel < guardado.copas) {
        S.sfx('ok');
        camp = { copa: copaSel, n: 0, puntos: [0, 0, 0, 0, 0, 0], ultima: [5, 5, 5, 5, 5, 5] };
        modo = 'camp'; empiezaCarrera(GR.COPAS[copaSel].pistas[0]);
      } else { S.sfx('no'); }
    } else if (E.recien('atras')) { irA('menu'); S.sfx('menu'); }
  }
  function dibujaCopas() {
    fondoMenu(0.5);
    texto('Campeonato', W / 2, 10, { tam: 15, negrita: true, alin: 'center' });
    GR.COPAS.forEach(function (c, i) {
      var x = W / 2 - 165 + i * 112, sel = i === copaSel, ab = i < guardado.copas;
      caja(x, 36, 106, 122, sel ? 'rgba(15,23,42,0.95)' : 'rgba(7,10,25,0.75)', sel ? c.color : '#334155');
      if (sel) { caja(x + 1, 37, 104, 3, c.color); }
      texto(c.nombre, x + 53, 46, { tam: 8.5, negrita: true, alin: 'center', color: ab ? '#fff' : '#6b7280' });
      texto(c.desc, x + 53, 59, { tam: 6.5, alin: 'center', color: '#94a3b8' });
      c.pistas.forEach(function (pi, k) {
        var nom = nombrePista(pi);
        texto((k + 1) + '. ' + (ab ? nom : '???'), x + 8, 76 + k * 13, { tam: 7, color: ab ? '#e2e8f0' : '#4b5563' });
      });
      var pod = guardado.podios[c.id];
      texto(!ab ? 'Bloqueada' : pod ? 'Mejor puesto: ' + pod + 'º' : 'Sin correr', x + 53, 142, { tam: 7, negrita: true, alin: 'center', color: !ab ? '#f87171' : pod === 1 ? '#fde047' : '#cbd5e1' });
    });
    if (copaSel >= guardado.copas) { texto('Sube al podio de la ' + GR.COPAS[copaSel - 1].nombre + ' para abrirla', W / 2, 166, { tam: 8, negrita: true, alin: 'center', color: '#fca5a5' }); }
    texto('Dificultad: ' + DIFS[guardado.op.dif] + ' (se cambia en Opciones)', W / 2, 180, { tam: 7, alin: 'center', color: '#94a3b8' });
    texto('Izquierda / derecha: elegir copa · A: empezar · B: volver', W / 2, H - 16, { tam: 7, alin: 'center', color: '#cbd5e1' });
  }
  var nombres = {};
  function nombrePista(i) {
    if (!nombres[i]) { var p = GR.PISTAS[i](); nombres[i] = { nombre: p.nombre, desc: p.desc, id: p.id, vueltas: p.vueltas }; }
    return nombres[i].nombre;
  }

  function pasoPistas() {
    var n = GR.PISTAS.length;
    if (E.recien('izq')) { pistaSel = (pistaSel + n - 1) % n; S.sfx('menu'); previaT = 0; }
    if (E.recien('der')) { pistaSel = (pistaSel + 1) % n; S.sfx('menu'); previaT = 0; }
    // vista previa en directo del circuito elegido (se carga cuando dejas de moverte)
    if (++previaT === 12 && previa !== pistaSel && abierta(pistaSel)) { previa = pistaSel; demoCircuito = pistaSel; empiezaDemo(pistaSel); }
    pasoFondoMenu();
    if (E.recien('ok')) {
      if (abierta(pistaSel)) { S.sfx('ok'); modo = modoElegido; empiezaCarrera(pistaSel); }
      else { S.sfx('no'); }
    } else if (E.recien('atras')) { irA('menu'); menuSel = modoElegido === 'rapida' ? 1 : 2; S.sfx('menu'); }
  }
  function dibujaPistas() {
    fondoMenu(previa === pistaSel ? 0.35 : 0.75);
    nombrePista(pistaSel);
    var info = nombres[pistaSel], ab = abierta(pistaSel), best = guardado.mejores[info.id], c = GR.COPAS[copaDe(pistaSel)];
    texto(modoElegido === 'crono' ? 'Contrarreloj' : 'Carrera rápida', W / 2, 8, { tam: 13, negrita: true, alin: 'center' });
    for (var i = 0; i < GR.PISTAS.length; i++) {
      var x = W / 2 - 110 + i * 20, sel = i === pistaSel, cc = GR.COPAS[copaDe(i)];
      caja(x - 8, 28, 16, 14, sel ? '#fde047' : abierta(i) ? 'rgba(30,41,59,0.9)' : 'rgba(17,24,39,0.9)', sel ? '#fde047' : cc.color);
      texto(abierta(i) ? String(i + 1) : '-', x, 31, { tam: 7, negrita: true, alin: 'center', color: sel ? '#111827' : '#fff', sombra: false });
    }
    caja(W / 2 - 120, 118, 240, 70, 'rgba(7,10,25,0.85)', ab ? c.color : '#475569');
    texto(c.nombre + ' · ' + (c.pistas.indexOf(pistaSel) + 1) + '/4', W / 2, 122, { tam: 6.5, alin: 'center', color: c.color });
    texto(ab ? info.nombre : '???', W / 2, 131, { tam: 13, negrita: true, alin: 'center', color: ab ? '#fff' : '#6b7280' });
    if (!ab) { texto('Sube al podio de la ' + GR.COPAS[copaDe(pistaSel) - 1].nombre + ' para abrirlo', W / 2, 152, { tam: 7.5, negrita: true, alin: 'center', color: '#f87171' }); }
    else {
      texto(info.desc, W / 2, 148, { tam: 7, alin: 'center', color: '#cbd5e1' });
      var fr = modoElegido === 'crono' ? leeFantasmaCorto(info.id) : null;
      if (modoElegido === 'crono') { texto(fr ? 'Récord de vuelta ' + reloj2(fr) + ' · su fantasma correrá contigo' : 'Sin récord todavía: tu mejor vuelta será tu fantasma', W / 2, 164, { tam: 7, alin: 'center', color: '#fde68a' }); }
      else if (best && best.pos) { texto('Mejor puesto ' + best.pos + 'º · carrera ' + reloj2(best.tiempo) + ' · vuelta ' + reloj2(best.vuelta), W / 2, 164, { tam: 7, alin: 'center', color: '#fde68a' }); }
      else { texto(info.vueltas + ' vueltas contra 5 rivales', W / 2, 164, { tam: 7, alin: 'center', color: '#e2e8f0' }); }
    }
    texto('Izquierda / derecha: elegir · A: correr · B: volver', W / 2, H - 14, { tam: 7, alin: 'center', color: '#cbd5e1' });
  }
  var cacheRecord = {};
  function leeFantasmaCorto(id) {
    if (!(id in cacheRecord)) { var f = leeFantasma(id); cacheRecord[id] = f ? f.t : null; }
    return cacheRecord[id];
  }

  function opcionesPausa() { return ['Continuar', 'Reiniciar carrera', 'Sonido', modo === 'camp' ? 'Abandonar campeonato' : 'Salir al menú']; }
  function pasoPausa() {
    var op = opcionesPausa();
    if (E.recien('arriba')) { menuSel = (menuSel + op.length - 1) % op.length; S.sfx('menu'); }
    if (E.recien('abajo')) { menuSel = (menuSel + 1) % op.length; S.sfx('menu'); }
    if (E.recien('pausa') || E.recien('atras')) { pantalla = 'carrera'; return; }
    if (E.recien('ok')) {
      S.sfx('ok');
      if (menuSel === 0) { pantalla = 'carrera'; }
      else if (menuSel === 1) {
        if (modo === 'camp') { // la carrera repetida no suma dos veces
          camp.puntos = camp.puntosAntes ? camp.puntosAntes.slice() : camp.puntos;
        }
        empiezaCarrera(idxPista);
      }
      else if (menuSel === 2) { S.ponMudo(!S.mudo()); }
      else { cacheRecord = {}; irA('menu'); S.toca('menu'); modo = 'demo'; jug = null; }
    }
  }
  function dibujaPausa() {
    pintaCarretera(jug.pos, jug.x, true);
    ctx.fillStyle = 'rgba(5,9,20,0.6)'; ctx.fillRect(0, 0, W, H);
    caja(W / 2 - 90, 40, 180, 130, 'rgba(7,10,25,0.92)', '#38bdf8');
    texto('PAUSA', W / 2, 50, { tam: 14, negrita: true, alin: 'center', color: '#7dd3fc' });
    opcionesPausa().forEach(function (o, i) {
      var t = o === 'Sonido' ? 'Sonido: ' + (S.mudo() ? 'no' : 'sí') : o;
      texto((i === menuSel ? '> ' : '   ') + t, W / 2 - 65, 78 + i * 20, { tam: 10, negrita: i === menuSel, color: i === menuSel ? '#fde047' : '#e2e8f0' });
    });
  }

  function pasoResultado() {
    var r = resultado;
    if (modo === 'camp') {
      if (E.recien('ok')) { S.sfx('ok'); irA('clasif'); }
      return;
    }
    if (E.recien('ok')) { S.sfx('ok'); empiezaCarrera(idxPista); }
    else if (E.recien('atras') || E.recien('pausa')) { S.sfx('menu'); cacheRecord = {}; modo = 'demo'; jug = null; demoCircuito = idxPista; previa = -1; irA('pistas'); pistaSel = idxPista; S.toca('menu'); }
    return r;
  }
  function dibujaResultado() {
    pintaFondo();
    ctx.fillStyle = 'rgba(5,9,20,0.6)'; ctx.fillRect(0, 0, W, H);
    var r = resultado;
    if (r.crono) {
      texto('Contrarreloj terminada', W / 2, 12, { tam: 15, negrita: true, alin: 'center' });
      texto(pista.nombre, W / 2, 32, { tam: 8, alin: 'center', color: '#cbd5e1' });
      r.vueltas.forEach(function (t, i) {
        var y = 52 + i * 20, mejor = t === jug.mejor;
        caja(W / 2 - 90, y, 180, 17, mejor ? 'rgba(14,116,144,0.85)' : 'rgba(7,10,25,0.8)');
        texto('Vuelta ' + (i + 1), W / 2 - 80, y + 4, { tam: 8, negrita: true });
        texto(reloj2(t), W / 2 + 80, y + 4, { tam: 8, alin: 'right', color: mejor ? '#fde047' : '#e2e8f0' });
      });
      texto('Total ' + reloj2(jug.fin), W / 2, 120, { tam: 10, negrita: true, alin: 'center' });
      texto('Récord del circuito ' + reloj2(r.record ? r.record.t : null), W / 2, 138, { tam: 8, alin: 'center', color: '#fde68a' });
      texto('A: repetir · B: elegir circuito', W / 2, H - 16, { tam: 8, alin: 'center', color: '#cbd5e1' });
      return;
    }
    texto(r.pos === 1 ? '¡Victoria!' : r.pos <= 3 ? '¡Al podio!' : 'Carrera terminada', W / 2, 8, { tam: 16, negrita: true, alin: 'center', color: r.pos <= 3 ? '#fde047' : '#fff' });
    texto(pista.nombre + ' · Mejor vuelta ' + reloj2(jug.mejor), W / 2, 30, { tam: 8, alin: 'center', color: '#cbd5e1' });
    r.lista.forEach(function (f, i) {
      var y = 44 + i * 17;
      caja(W / 2 - 120, y, 240, 15, f.jugador ? 'rgba(14,116,144,0.85)' : 'rgba(7,10,25,0.8)');
      texto((i + 1) + 'º', W / 2 - 112, y + 3, { tam: 8, negrita: true, color: i < 3 ? '#fde047' : '#fff' });
      ui.fillStyle = SP.PILOTOS[f.piloto].col; ui.fillRect(W / 2 - 90, y + 4, 7, 7);
      texto(f.nombre, W / 2 - 78, y + 3, { tam: 8, negrita: f.jugador });
      texto(i === 0 ? reloj2(f.t) : '+' + (f.t - r.lista[0].t).toFixed(2) + ' s', W / 2 + (modo === 'camp' ? 70 : 112), y + 3, { tam: 8, alin: 'right', color: f.estimado ? '#94a3b8' : '#e2e8f0' });
      if (modo === 'camp') { texto('+' + f.puntos, W / 2 + 112, y + 3, { tam: 8, negrita: true, alin: 'right', color: '#4ade80' }); }
    });
    texto(modo === 'camp' ? 'A: ver la clasificación' : 'A: repetir · B: elegir circuito', W / 2, H - 16, { tam: 8, alin: 'center', color: '#cbd5e1' });
  }

  function pasoClasif() {
    if (E.recien('ok')) {
      S.sfx('ok');
      camp.n++;
      if (camp.n < 4) { camp.puntosAntes = camp.puntos.slice(); empiezaCarrera(GR.COPAS[camp.copa].pistas[camp.n]); }
      else { terminaCopa(); }
    }
  }
  function terminaCopa() {
    var t = clasificacion(), pos = 1, c = GR.COPAS[camp.copa], nueva = false;
    t.forEach(function (f, i) { if (f.piloto === 0) { pos = i + 1; } });
    guardado.podios[c.id] = guardado.podios[c.id] ? Math.min(guardado.podios[c.id], pos) : pos;
    if (pos <= 3 && camp.copa + 2 > guardado.copas && camp.copa + 1 < GR.COPAS.length) { guardado.copas = camp.copa + 2; nueva = true; }
    guarda();
    camp.final = { tabla: t, pos: pos, nueva: nueva };
    parts = [];
    irA('podio'); S.sfx('campeon'); S.toca('podio');
  }
  function dibujaClasif() {
    pintaFondo();
    ctx.fillStyle = 'rgba(5,9,20,0.65)'; ctx.fillRect(0, 0, W, H);
    var c = GR.COPAS[camp.copa], t = clasificacion();
    texto(c.nombre + ' · clasificación tras ' + (camp.n + 1) + ' de 4', W / 2, 10, { tam: 11, negrita: true, alin: 'center', color: c.color });
    t.forEach(function (f, i) {
      var y = 32 + i * 18;
      caja(W / 2 - 110, y, 220, 16, f.piloto === 0 ? 'rgba(14,116,144,0.85)' : 'rgba(7,10,25,0.8)');
      texto((i + 1) + 'º', W / 2 - 102, y + 4, { tam: 8, negrita: true, color: i < 3 ? '#fde047' : '#fff' });
      ui.fillStyle = SP.PILOTOS[f.piloto].col; ui.fillRect(W / 2 - 80, y + 5, 7, 7);
      texto(f.nombre, W / 2 - 68, y + 4, { tam: 8, negrita: f.piloto === 0 });
      texto(f.puntos + ' pt', W / 2 + 102, y + 4, { tam: 8, negrita: true, alin: 'right', color: '#4ade80' });
    });
    var sig = camp.n + 1 < 4 ? 'Siguiente: ' + nombrePista(c.pistas[camp.n + 1]) : 'Última carrera terminada';
    texto(sig, W / 2, 148, { tam: 9, negrita: true, alin: 'center' });
    texto('Puntos por carrera: 10 · 6 · 4 · 3 · 2 · 1', W / 2, 164, { tam: 7, alin: 'center', color: '#94a3b8' });
    texto(camp.n + 1 < 4 ? 'A: siguiente carrera' : 'A: ver el podio', W / 2, H - 16, { tam: 8, alin: 'center', color: '#cbd5e1' });
  }
  function pasoPodio() {
    if (reloj % 3 === 0) { particula(Math.random() * W, -2, (Math.random() - 0.5), 1 + Math.random(), 120, ['#fde047', '#22d3ee', '#f472b6', '#4ade80'][reloj % 4], 2); }
    for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.x += p.vx; p.y += p.vy; p.v--; if (p.v <= 0 || p.y > H) { parts.splice(i, 1); } }
    if (E.recien('ok') || E.recien('atras')) { S.sfx('ok'); modo = 'demo'; jug = null; parts = []; irA('menu'); S.toca('menu'); }
  }
  function dibujaPodio() {
    pintaFondo();
    ctx.fillStyle = 'rgba(5,9,20,0.5)'; ctx.fillRect(0, 0, W, H);
    var f = camp.final, c = GR.COPAS[camp.copa];
    var sitios = [[W / 2, 150, 46, '#facc15'], [W / 2 - 86, 162, 34, '#cbd5e1'], [W / 2 + 86, 170, 26, '#d97706']];
    for (var i = 0; i < 3; i++) {
      var s = sitios[i], piloto = f.tabla[i].piloto;
      ctx.fillStyle = s[3]; ctx.fillRect(s[0] - 36, s[1], 72, H - s[1]);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(s[0] - 36, s[1] + 6, 72, 2);
      ctx.drawImage(SP.COCHES[piloto].giro[1][0], s[0] - 32, s[1] - 40, 64, 40);
    }
    pintaParticulas();
    texto(f.pos === 1 ? '¡Campeón de la ' + c.nombre + '!' : f.pos <= 3 ? '¡Podio en la ' + c.nombre + '!' : c.nombre + ' terminada', W / 2, 10, { tam: 14, negrita: true, alin: 'center', color: f.pos <= 3 ? '#fde047' : '#fff' });
    texto('Has quedado ' + f.pos + 'º con ' + f.tabla[f.pos - 1].puntos + ' puntos', W / 2, 30, { tam: 9, alin: 'center' });
    for (i = 0; i < 3; i++) { texto((i + 1) + 'º ' + f.tabla[i].nombre, sitios[i][0], sitios[i][1] + 10, { tam: 7, negrita: true, alin: 'center', color: '#111827', sombra: false }); }
    if (f.nueva) { texto('¡Abierta la ' + GR.COPAS[camp.copa + 1].nombre + '!', W / 2, 46, { tam: 10, negrita: true, alin: 'center', color: '#4ade80' }); }
    else if (f.pos > 3 && camp.copa + 1 < GR.COPAS.length && camp.copa + 1 >= guardado.copas) { texto('Sube al podio para abrir la siguiente copa', W / 2, 46, { tam: 8, alin: 'center', color: '#fca5a5' }); }
    texto('A: volver al menú', W / 2, 64, { tam: 8, alin: 'center', color: '#cbd5e1' });
  }

  function salir() { if (/github\.io$/.test(location.hostname)) { location.href = '/GhostJuegos/'; } }

  /* ---------- bucle principal (60 pasos por segundo fijos) ---------- */
  var ultimo = 0, acumulado = 0, PASO = 1000 / 60, medidas = [], ajustado = false;
  var PASOS = { titulo: pasoTitulo, menu: pasoMenu, opciones: pasoOpciones, copas: pasoCopas, pistas: pasoPistas, carrera: pasoCarrera, pausa: pasoPausa, resultado: pasoResultado, clasif: pasoClasif, podio: pasoPodio };
  function paso() { E.actualiza(); reloj++; PASOS[pantalla](); }
  function dibuja() {
    ui.setTransform(1, 0, 0, 1, 0, 0); ui.clearRect(0, 0, capaUI.width, capaUI.height);
    ui.setTransform(uiEsc, 0, 0, uiEsc, 0, 0);
    var sx = sacude > 0 ? (Math.random() * 4 - 2) | 0 : 0;
    ctx.save(); ctx.translate(sx, 0);
    if (pantalla === 'titulo') { dibujaTitulo(); }
    else if (pantalla === 'menu') { dibujaMenu(); }
    else if (pantalla === 'opciones') { dibujaOpciones(); }
    else if (pantalla === 'copas') { dibujaCopas(); }
    else if (pantalla === 'pistas') { dibujaPistas(); }
    else if (pantalla === 'carrera') { pintaCarretera(jug.pos, jug.x, true); hud(); }
    else if (pantalla === 'pausa') { dibujaPausa(); }
    else if (pantalla === 'resultado') { dibujaResultado(); }
    else if (pantalla === 'clasif') { dibujaClasif(); }
    else if (pantalla === 'podio') { dibujaPodio(); }
    ctx.restore();
  }
  function bucle(t) {
    if (!ultimo) { ultimo = t; }
    var d = t - ultimo;
    acumulado += Math.min(d, 100); ultimo = t;
    var n = 0;
    while (acumulado >= PASO && n < 4) { paso(); acumulado -= PASO; n++; }
    var t0 = performance.now();
    dibuja();
    // calidad automática: si el dibujo va lento (tele), se recorta distancia de visión y efectos
    if (pantalla === 'carrera' && fase === 'corre' && !ajustado && guardado.op.calidad === 0) {
      medidas.push(performance.now() - t0);
      if (medidas.length === 120) {
        medidas.sort(function (a, b) { return a - b; });
        var med = medidas[60];
        if (med > 20) { DIST = 80; EFECTOS = 0; } else if (med > 12) { DIST = 100; EFECTOS = 1; }
        ajustado = true;
      }
    }
    requestAnimationFrame(bucle);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && pantalla === 'carrera') { pantalla = 'pausa'; menuSel = 0; S.motor.para(); } });

  // pruebas: ?pista=1..12 empieza una carrera rápida; &modo=crono contrarreloj; ?todo=1 abre todas las copas
  var pp = parseInt(params.get('pista'), 10);
  if (pp >= 1 && pp <= GR.PISTAS.length) { modo = params.get('modo') === 'crono' ? 'crono' : 'rapida'; empiezaCarrera(pp - 1); }
  else { empiezaDemo(0); }
  GR.depura = {
    estado: function () { return { pantalla: pantalla, modo: modo, fase: fase, jug: jug, rivales: rivales, L: L, tiempo: tiempo, DIST: DIST, EFECTOS: EFECTOS, pos: jug && modo !== 'demo' ? posicionJug() : 0, camp: camp, pista: pista && pista.id, medidas: medidas.length, partes: parts.length }; },
    segs: function () { return segs; },
    termina: function () { jug.fin = tiempo; terminaCarrera(); },
    zjug: function () { return zJug(); },
    corre: function (i, m) { modo = m || 'rapida'; empiezaCarrera(i); },
    // avanza n pasos de juego sin depender de requestAnimationFrame (pruebas en segundo plano); antes() se llama en cada paso
    avanza: function (n, antes) { for (var i = 0; i < n; i++) { if (antes) { antes(); } paso(); } dibuja(); },
    mideDibujo: function (n) { var t = [], i, t0; for (i = 0; i < n; i++) { t0 = performance.now(); dibuja(); t.push(performance.now() - t0); } t.sort(function (a, b) { return a - b; }); return { mediana: t[n >> 1], max: t[n - 1] }; }
  };
  requestAnimationFrame(bucle);
})();
