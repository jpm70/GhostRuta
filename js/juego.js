/* GhostRuta · juego.js — carretera en falsa perspectiva, física, rivales, vueltas y pantallas.
 * Un Fantasma en el Sistema · https://unfantasmaenelsistema.com
 */
(function () {
  'use strict';
  var GR = window.GR, E = GR.Entrada, S = GR.Sonido, SP = GR.Sprites, SEG = GR.SEG;
  var W = 384, H = 216;
  var ANCHO = 2000, CAM_ALTO = 1000, PROF = 1 / Math.tan((100 / 2) * Math.PI / 180), Z_JUG = CAM_ALTO * PROF;
  var VMAX = 11000, ACEL = VMAX / 5, FRENO = -VMAX, DECEL = -VMAX / 5, FUERA_DECEL = -VMAX / 2, FUERA_LIMITE = VMAX / 4, CENTRIF = 0.24;
  var ANCHO_COCHE = 0.25, DT = 1 / 60;
  var params = new URLSearchParams(location.search);
  var DIST = params.get('calidad') === 'baja' ? 90 : 150;

  var lienzo = document.getElementById('juego'), ctx = lienzo.getContext('2d');
  var capaUI = document.getElementById('ui'), ui = capaUI.getContext('2d');
  var uiEsc = 2;
  var logo = new Image(); logo.src = 'img/logo.png';

  /* ---------- guardado ---------- */
  var CLAVE = 'ghostruta_v1';
  var guardado = (function () {
    try { var g = JSON.parse(localStorage.getItem(CLAVE)); if (g && g.mejores) { return g; } } catch (e) {}
    return { abiertas: 1, mejores: {} };
  })();
  function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) {} }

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
  var pantalla = 'titulo', reloj = 0, menuSel = 0, pistaSel = 0, idxPista = 0;
  var pista = null, segs = null, L = 0, fondo = null, fondoLejos = 0, fondoCerca = 0;
  var jug = null, rivales = [], fase = 'cuenta', faseT = 0, tiempo = 0, aviso = null, avisoT = 0, sacude = 0, resultado = null;
  var demo = { pos: 0 };

  function segEn(z) { return segs[Math.floor(z / SEG) % segs.length]; }
  function suma(a, b, max) { var r = a + b; while (r >= max) { r -= max; } while (r < 0) { r += max; } return r; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function solapa(x1, w1, x2, w2, k) { return Math.abs(x1 - x2) < (w1 + w2) / 2 * (k || 1); }

  function cargaPista(i) {
    idxPista = i;
    pista = GR.PISTAS[i](); segs = pista.segs; L = pista.largo;
    fondo = SP.fondo(pista.tema, W, H); fondoLejos = 0; fondoCerca = 0;
  }
  function empiezaCarrera(i) {
    cargaPista(i);
    // parrilla detrás de la línea de meta: 6 huecos, el jugador sale cuarto
    var huecos = [];
    for (var k = 0; k < 6; k++) { huecos.push({ z: L - SEG * (4 + k * 5), x: k % 2 ? 0.45 : -0.45 }); }
    var h = huecos[3];
    jug = { pos: h.z - Z_JUG, x: h.x, v: 0, vuelta: 0, turbos: 3, turboT: 0, tVuelta: 0, mejor: null, fin: null, giro: 0, bote: 0, freno: false };
    rivales = [];
    var orden = [0, 1, 2, 4, 5];
    orden.forEach(function (hi, n) {
      var p = GR.Sprites.PILOTOS[n + 1];
      rivales.push({ piloto: n + 1, nombre: p.nombre, z: huecos[hi].z, x: huecos[hi].x, carril: huecos[hi].x, v: 0, fac: pista.rivales[4 - n], vuelta: 0, fin: null, seg: null, cambio: 200 + n * 60 });
    });
    rivales.forEach(colocaRival);
    fase = 'cuenta'; faseT = 0; tiempo = 0; sacude = 0; aviso = null; avisoT = 0;
    pantalla = 'carrera';
    S.para();
  }
  function colocaRival(c) {
    var s = segEn(c.z);
    if (c.seg !== s) {
      if (c.seg) { var i = c.seg.coches.indexOf(c); if (i >= 0) { c.seg.coches.splice(i, 1); } }
      s.coches.push(c); c.seg = s;
    }
  }
  function ponAviso(t, dur) { aviso = t; avisoT = dur || 120; }
  function progresoJug() { return jug.vuelta * L + suma(jug.pos, Z_JUG, L); }
  function progresoRival(c) { return c.vuelta * L + c.z; }
  function posicionJug() {
    var p = progresoJug(), n = 1;
    rivales.forEach(function (c) {
      if (jug.fin !== null) { if (c.fin !== null && c.fin < jug.fin) { n++; } }
      else if (c.fin !== null || progresoRival(c) > p) { n++; }
    });
    return n;
  }

  /* ---------- física del jugador ---------- */
  function pasoJugador(auto) {
    var j = jug, seg = segEn(j.pos + Z_JUG), pv = j.v / VMAX, dx = DT * 2 * pv;
    var gas = auto ? true : E.pulsa('gas'), fre = auto ? false : E.pulsa('freno'), giro = auto ? Math.max(-1, Math.min(1, -j.x * 2)) : E.giro();
    if (!auto && E.recien('turbo') && j.turbos > 0 && j.turboT === 0) { j.turbos--; j.turboT = 150; S.sfx('turbo'); ponAviso('¡Turbo fantasma!', 60); }
    var tope = VMAX * (j.turboT > 0 ? 1.3 : 1);
    if (j.turboT > 0) { j.turboT--; }
    var antes = suma(j.pos, Z_JUG, L);
    j.pos = suma(j.pos, DT * j.v, L);
    if (suma(j.pos, Z_JUG, L) < antes - L / 2) { cruzaMeta(); }
    j.giro = giro;
    j.x += dx * giro;
    j.x -= dx * pv * seg.curva * CENTRIF;
    if (gas) { j.v += ACEL * (j.turboT > 0 ? 2 : 1) * DT; }
    else if (fre) { j.v += FRENO * DT; }
    else { j.v += DECEL * DT; }
    if (j.v > tope) { j.v = Math.max(tope, j.v - VMAX * DT); }
    j.freno = fre;
    // fuera de la carretera: frena y puede chocar con el decorado
    if (j.x < -1 || j.x > 1) {
      if (j.v > FUERA_LIMITE) { j.v += FUERA_DECEL * DT; }
      j.bote = (reloj >> 1) % 2;
      if (reloj % 12 === 0 && j.v > 1000) { S.sfx('roce'); }
      for (var n = 0; n < seg.sprites.length; n++) {
        var s = seg.sprites[n];
        if (s.choque && solapa(j.x, ANCHO_COCHE, s.x, s.sw, 0.8)) {
          j.v = VMAX / 6; j.pos = suma(seg.p1.mundo.z, -Z_JUG, L); sacude = 12; S.sfx('choque');
          break;
        }
      }
    } else { j.bote = 0; }
    // choques con los rivales
    for (var k = 0; k < seg.coches.length; k++) {
      var c = seg.coches[k];
      if (j.v > c.v && solapa(j.x, ANCHO_COCHE, c.x, ANCHO_COCHE, 0.8)) {
        j.v = c.v * (c.v / j.v); j.pos = suma(c.z, -Z_JUG - 30, L); sacude = 6; S.sfx('choque');
        break;
      }
    }
    j.x = Math.max(-3, Math.min(3, j.x));
    j.v = Math.max(0, Math.min(j.v, VMAX * 1.3));
    fondoLejos += seg.curva * pv * 0.5; fondoCerca += seg.curva * pv * 1.1;
  }
  function cruzaMeta() {
    var j = jug;
    j.vuelta++;
    if (j.vuelta >= 2) {
      var t = j.tVuelta;
      if (j.mejor === null || t < j.mejor) { j.mejor = t; if (j.vuelta > 2) { ponAviso('¡Vuelta rápida! ' + reloj2(t), 120); } }
    }
    j.tVuelta = 0;
    if (j.vuelta > pista.vueltas) { j.fin = tiempo; fase = 'meta'; faseT = 0; S.toca('podio'); ponAviso('¡META!', 200); }
    else if (j.vuelta === pista.vueltas) { ponAviso('¡Última vuelta!', 120); S.sfx('vuelta'); }
    else if (j.vuelta > 1) { S.sfx('vuelta'); }
  }

  /* ---------- rivales ---------- */
  function pasoRivales() {
    var pj = progresoJug();
    rivales.forEach(function (c) {
      var seg = segEn(c.z), dif = progresoRival(c) - pj;
      var goma = dif > L * 0.2 ? 0.9 : dif < -L * 0.2 ? 1.07 : 1;
      var objetivo = VMAX * c.fac * goma * (1 - Math.min(0.25, Math.abs(seg.curva) * 0.035));
      if (fase === 'cuenta') { objetivo = 0; }
      c.v += (objetivo - c.v) * (c.v < objetivo ? 0.007 : 0.05);
      // cambio de carril de vez en cuando y esquivar lo que hay delante
      if (--c.cambio <= 0) { c.carril = [-0.55, 0, 0.55][Math.floor(Math.random() * 3)]; c.cambio = 180 + Math.random() * 240; }
      var meta = c.carril;
      for (var n = 1; n < 14; n++) {
        var s = segs[(seg.i + n) % segs.length];
        var obst = s.coches.filter(function (o) { return o !== c && o.v < c.v; });
        if (s === segEn(jug.pos + Z_JUG) && jug.v < c.v) { obst.push(jug); }
        for (var k = 0; k < obst.length; k++) {
          if (Math.abs(obst[k].x - c.x) < 0.45) { meta = obst[k].x > 0.1 ? obst[k].x - 0.6 : obst[k].x < -0.1 ? obst[k].x + 0.6 : (c.x >= 0 ? 0.6 : -0.6); n = 99; break; }
        }
      }
      meta = Math.max(-0.75, Math.min(0.75, meta));
      c.x += Math.max(-0.012, Math.min(0.012, meta - c.x));
      // no atravesar al jugador desde atrás
      var sj = segEn(jug.pos + Z_JUG);
      if (seg === sj && c.v > jug.v && solapa(c.x, ANCHO_COCHE, jug.x, ANCHO_COCHE, 0.8) && progresoRival(c) < pj) { c.v = jug.v * 0.98; }
      var antes = c.z;
      c.z = suma(c.z, DT * c.v, L);
      if (c.z < antes - L / 2) { c.vuelta++; if (c.vuelta > pista.vueltas && c.fin === null) { c.fin = tiempo; } }
      colocaRival(c);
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
    var a = seg.p1.pant, b = seg.p2.pant, t = pista.tema, c = seg.claro;
    ctx.fillStyle = c ? t.cesped[0] : t.cesped[1]; ctx.fillRect(0, b.y, W, a.y - b.y + 1);
    if (t.rejilla && seg.i % 6 === 0) { ctx.fillStyle = t.rejilla; ctx.fillRect(0, a.y - 1, W, 1); }
    var r1 = a.w / 6, r2 = b.w / 6;
    poli(a.x - a.w - r1, a.y, a.x - a.w, a.y, b.x - b.w, b.y, b.x - b.w - r2, b.y, c ? t.arcen[0] : t.arcen[1]);
    poli(a.x + a.w + r1, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x + b.w + r2, b.y, c ? t.arcen[0] : t.arcen[1]);
    poli(a.x - a.w, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x - b.w, b.y, c ? t.asfalto[0] : t.asfalto[1]);
    if (c) {
      var lw1 = a.w * 2 / 3, lw2 = b.w * 2 / 3, l1 = a.w / 26, l2 = b.w / 26, lx1 = a.x - a.w + lw1, lx2 = b.x - b.w + lw2;
      for (var k = 1; k < 3; k++) { poli(lx1 - l1 / 2, a.y, lx1 + l1 / 2, a.y, lx2 + l2 / 2, b.y, lx2 - l2 / 2, b.y, t.linea); lx1 += lw1; lx2 += lw2; }
    }
    var niebla = n / DIST;
    if (niebla > 0.55) { ctx.globalAlpha = Math.min(0.8, (niebla - 0.55) / 0.45 * 0.8); ctx.fillStyle = t.cielo[1]; ctx.fillRect(0, b.y, W, a.y - b.y + 1); ctx.globalAlpha = 1; }
  }
  function pintaSprite(img, escala, x, y, sw, clip) {
    var dw = escala * sw * ANCHO * W / 2, dh = dw * img.height / img.width, dx = x - dw / 2, dy = y - dh;
    if (dw < 1 || dx > W || dx + dw < 0 || dw > W * 4) { return; }
    var corte = clip ? Math.max(0, dy + dh - clip) : 0;
    if (corte < dh) { ctx.drawImage(img, 0, 0, img.width, img.height - img.height * corte / dh, dx, dy, dw, dh - corte); }
  }
  function imgCoche(c, giro, freno) {
    var set = SP.COCHES[c];
    if (freno) { return set.freno; }
    return giro < -0.3 ? set.izq : giro > 0.3 ? set.der : set.recto;
  }
  function pintaFondo() {
    ctx.drawImage(fondo.cielo, 0, 0);
    [[fondo.lejos, fondoLejos], [fondo.cerca, fondoCerca]].forEach(function (l) {
      var w = l[0].width, off = ((Math.round(l[1]) % w) + w) % w;
      ctx.drawImage(l[0], -off, 0); if (w - off < W) { ctx.drawImage(l[0], w - off, 0); }
    });
  }
  function pintaCarretera(pos, x, conCoches) {
    var base = segEn(pos), pctBase = (pos % SEG) / SEG;
    var sj = segEn(pos + Z_JUG), pctJ = ((pos + Z_JUG) % SEG) / SEG;
    var yj = lerp(sj.p1.mundo.y, sj.p2.mundo.y, pctJ);
    var maxy = H, xx = 0, dx = -(base.curva * pctBase), n, seg;
    pintaFondo();
    for (n = 0; n < DIST; n++) {
      seg = segs[(base.i + n) % segs.length];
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
      seg = segs[(base.i + n) % segs.length];
      if (seg.p1.cam.z <= PROF) { continue; }
      var k;
      for (k = 0; k < seg.sprites.length; k++) {
        var s = seg.sprites[k], e = seg.p1.pant.escala;
        pintaSprite(s.img, e, seg.p1.pant.x + e * s.x * ANCHO * W / 2, seg.p1.pant.y, s.sw, seg.clip);
      }
      if (conCoches) {
        for (k = 0; k < seg.coches.length; k++) {
          var c = seg.coches[k], p = (c.z % SEG) / SEG, ec = lerp(seg.p1.pant.escala, seg.p2.pant.escala, p);
          var cx = lerp(seg.p1.pant.x, seg.p2.pant.x, p) + ec * c.x * ANCHO * W / 2, cy = lerp(seg.p1.pant.y, seg.p2.pant.y, p);
          pintaSprite(imgCoche(c.piloto, (seg.curva > 1.5 ? 1 : seg.curva < -1.5 ? -1 : 0), false), ec, cx, cy, ANCHO_COCHE, seg.clip);
        }
      }
      if (conCoches && seg === sj) { pintaJugador(); }
    }
    if (conCoches && !sj.visible) { pintaJugador(); }
  }
  function pintaJugador() {
    var j = jug, e = PROF / Z_JUG, img = imgCoche(0, j.giro, j.freno && j.v > 500);
    var y = H - 3 - j.bote + (j.v > 0 && (reloj >> 2) % 2 && j.v > VMAX * 0.2 ? 1 : 0);
    if (j.turboT > 0) {
      ctx.fillStyle = 'rgba(103,232,249,0.55)';
      for (var i = 0; i < 6; i++) { var lx = W / 2 - 40 + ((i * 17 + reloj * 5) % 80); ctx.fillRect(lx, y - 4 - (i % 3) * 3, 1, 8 + (i % 2) * 6); }
    }
    pintaSprite(img, e, W / 2, y, ANCHO_COCHE, 0);
  }

  /* ---------- HUD ---------- */
  function hud() {
    var j = jug, pos = posicionJug();
    caja(6, 6, 74, 40, 'rgba(7,10,25,0.7)');
    texto(pos + 'º', 12, 7, { tam: 22, negrita: true, color: pos <= 3 ? '#fde047' : '#fff' });
    texto('de 6', 46, 18, { tam: 8, color: '#cbd5e1' });
    texto('Vuelta ' + Math.max(1, Math.min(j.vuelta, pista.vueltas)) + '/' + pista.vueltas, 12, 34, { tam: 8, negrita: true, color: '#7dd3fc' });
    caja(W - 98, 6, 92, 40, 'rgba(7,10,25,0.7)');
    texto(reloj2(tiempo), W - 10, 9, { tam: 11, negrita: true, alin: 'right' });
    texto('Vuelta ' + reloj2(j.vuelta >= 1 && j.fin === null ? j.tVuelta : null), W - 10, 23, { tam: 7, alin: 'right', color: '#cbd5e1' });
    texto('Mejor ' + reloj2(j.mejor), W - 10, 33, { tam: 7, alin: 'right', color: '#fde68a' });
    // velocímetro y turbos
    var kmh = Math.round(j.v / VMAX * 220);
    texto(String(kmh), W - 36, H - 30, { tam: 18, negrita: true, alin: 'right', color: j.turboT > 0 ? '#67e8f9' : '#fff' });
    texto('km/h', W - 33, H - 21, { tam: 7, color: '#cbd5e1' });
    for (var t = 0; t < 3; t++) { SP.disco(ui, W - 60 + t * 11, H - 38, 4, t < j.turbos ? '#e0f2fe' : 'rgba(100,116,139,0.6)'); if (t < j.turbos) { ui.fillStyle = '#0d0b1e'; ui.fillRect(W - 62 + t * 11, H - 39, 1, 2); ui.fillRect(W - 59 + t * 11, H - 39, 1, 2); } }
    // barra de recorrido de la vuelta con todos los coches
    var bx = 100, bw = W - 210, by = 12;
    ui.fillStyle = 'rgba(15,23,42,0.75)'; ui.fillRect(bx - 4, by - 5, bw + 8, 10);
    ui.fillStyle = '#475569'; ui.fillRect(bx, by, bw, 1);
    rivales.forEach(function (c) { ui.fillStyle = SP.PILOTOS[c.piloto].col; ui.fillRect(bx + (c.z / L) * bw - 1.5, by - 2, 3, 5); });
    ui.fillStyle = '#ffffff'; ui.fillRect(bx + ((j.pos + Z_JUG) % L / L) * bw - 2, by - 3, 4, 7);
    if (avisoT > 0 && aviso) { ui.globalAlpha = Math.min(1, avisoT / 20); texto(aviso, W / 2, 52, { tam: 13, negrita: true, alin: 'center', color: '#fde047' }); ui.globalAlpha = 1; }
    if (fase === 'cuenta') {
      var k = Math.floor(faseT / 60), etiqueta = ['3', '2', '1', '¡YA!'][Math.min(k, 3)];
      texto(etiqueta, W / 2, 56, { tam: 40, negrita: true, alin: 'center', color: k >= 3 ? '#4ade80' : '#fde047' });
      if (k < 3) { texto('Mantén A (o la flecha arriba) para acelerar · B frena · X turbo', W / 2, H - 30, { tam: 7.5, alin: 'center', color: '#e2e8f0' }); }
    }
  }

  /* ---------- carrera ---------- */
  function pasoCarrera() {
    if (E.recien('pausa')) { pantalla = 'pausa'; menuSel = 0; S.sfx('menu'); S.motor.para(); return; }
    faseT++;
    if (avisoT > 0) { avisoT--; }
    if (sacude > 0) { sacude--; }
    if (fase === 'cuenta') {
      if (faseT % 60 === 0 && faseT <= 180) { S.sfx(faseT === 180 ? 'ya' : 'cuenta'); }
      if (faseT === 1) { S.sfx('cuenta'); }
      if (faseT >= 180) { fase = 'corre'; faseT = 0; S.toca(pista.musica); }
      S.motor.ajusta(E.pulsa('gas') ? 0.35 : 0.05, E.pulsa('gas'));
      pasoRivales();
      return;
    }
    tiempo += DT;
    if (jug.vuelta >= 1 && jug.fin === null) { jug.tVuelta += DT; }
    pasoJugador(fase === 'meta');
    pasoRivales();
    S.motor.ajusta(jug.v / VMAX, fase === 'meta' || E.pulsa('gas'));
    if (fase === 'meta' && faseT > 240) { terminaCarrera(); }
  }
  function terminaCarrera() {
    S.motor.para();
    var j = jug, lista = [{ nombre: 'Tú (Fantasma)', piloto: 0, t: j.fin, jugador: true }];
    rivales.forEach(function (c) {
      var t = c.fin;
      if (t === null) { var falta = (pista.vueltas + 1) * L - progresoRival(c); t = tiempo + falta / Math.max(2000, c.v); }
      lista.push({ nombre: c.nombre, piloto: c.piloto, t: t, estimado: c.fin === null });
    });
    lista.sort(function (a, b) { return a.t - b.t; });
    var pos = 1; lista.forEach(function (r, i) { if (r.jugador) { pos = i + 1; } });
    var id = pista.id, m = guardado.mejores[id] || {}, nueva = false;
    guardado.mejores[id] = { pos: m.pos ? Math.min(m.pos, pos) : pos, tiempo: m.tiempo ? Math.min(m.tiempo, j.fin) : j.fin, vuelta: m.vuelta ? Math.min(m.vuelta, j.mejor || 999) : j.mejor };
    if (pos <= 3 && idxPista + 2 > guardado.abiertas && idxPista + 1 < GR.PISTAS.length) { guardado.abiertas = idxPista + 2; nueva = true; }
    guarda();
    resultado = { lista: lista, pos: pos, nueva: nueva };
    pantalla = 'resultado'; menuSel = 0;
  }

  /* ---------- pantallas ---------- */
  function pasoTitulo() {
    if (!pista || pista.id !== 'costa') { cargaPista(0); }
    demo.pos = suma(demo.pos, DT * 5000, L);
    fondoLejos += segEn(demo.pos).curva * 0.25; fondoCerca += segEn(demo.pos).curva * 0.55;
    if (E.recien('ok') || E.recien('pausa')) { S.desbloquea(); S.sfx('ok'); pantalla = 'pistas'; pistaSel = Math.min(guardado.abiertas, GR.PISTAS.length) - 1; S.toca('menu'); }
    else if (E.recien('salir')) { salir(); }
  }
  function dibujaTitulo() {
    pintaCarretera(demo.pos, Math.sin(reloj * 0.01) * 0.3, false);
    ctx.fillStyle = 'rgba(5,9,20,0.35)'; ctx.fillRect(0, 0, W, H);
    texto('GHOSTRUTA', W / 2, 34, { tam: 34, negrita: true, alin: 'center', color: '#e0f2fe' });
    texto('Carreras contra el malware', W / 2, 74, { tam: 10, negrita: true, alin: 'center', color: '#fde047' });
    if ((reloj >> 5) % 2 === 0) { texto('Pulsa A (u OK) para empezar', W / 2, 132, { tam: 10, negrita: true, alin: 'center' }); }
    if (!S.activo()) { texto('Sin sonido todavía: pulsa una tecla u OK en el mando de la tele', W / 2, 152, { tam: 6.5, alin: 'center', color: '#e2e8f0' }); }
    if (logo.complete && logo.naturalWidth) { ui.drawImage(logo, 8, H - 26, 18, 18); }
    texto('Un Fantasma en el Sistema · unfantasmaenelsistema.com', 30, H - 20, { tam: 7, color: '#e2e8f0' });
  }

  var miniaturas = {};
  function miniatura(i) {
    if (miniaturas[i]) { return miniaturas[i]; }
    var p = GR.PISTAS[i](), f = SP.fondo(p.tema, W, H), c = SP.lienzo(W, H), x = c.getContext('2d');
    x.drawImage(f.cielo, 0, 0); x.drawImage(f.lejos, 0, 0); x.drawImage(f.cerca, 0, 0);
    x.fillStyle = p.tema.cesped[0]; x.fillRect(0, f.base + 4, W, H);
    x.fillStyle = p.tema.asfalto[0]; x.beginPath(); x.moveTo(W / 2 - 6, f.base + 4); x.lineTo(W / 2 + 6, f.base + 4); x.lineTo(W * 0.85, H); x.lineTo(W * 0.15, H); x.fill();
    miniaturas[i] = { img: c, pista: p };
    return miniaturas[i];
  }
  function pasoPistas() {
    var n = GR.PISTAS.length;
    if (E.recien('izq')) { pistaSel = (pistaSel + n - 1) % n; S.sfx('menu'); }
    if (E.recien('der')) { pistaSel = (pistaSel + 1) % n; S.sfx('menu'); }
    if (E.recien('ok')) {
      if (pistaSel < guardado.abiertas) { S.sfx('ok'); empiezaCarrera(pistaSel); }
      else { S.sfx('no'); }
    } else if (E.recien('atras')) { pantalla = 'titulo'; S.sfx('menu'); S.para(); }
    else if (E.recien('salir')) { salir(); }
    if (avisoT > 0) { avisoT--; }
  }
  function dibujaPistas() {
    var m = miniatura(pistaSel), p = m.pista, abierta = pistaSel < guardado.abiertas, best = guardado.mejores[p.id];
    ctx.drawImage(m.img, 0, 0);
    ctx.fillStyle = 'rgba(5,9,20,0.45)'; ctx.fillRect(0, 0, W, H);
    texto('Elige circuito', W / 2, 12, { tam: 14, negrita: true, alin: 'center' });
    for (var i = 0; i < GR.PISTAS.length; i++) {
      var x = W / 2 - 45 + i * 30, sel = i === pistaSel;
      caja(x - 9, 36, 18, 18, sel ? '#fde047' : i < guardado.abiertas ? '#334155' : '#111827', '#94a3b8');
      texto(i < guardado.abiertas ? String(i + 1) : '-', x, 39, { tam: 9, negrita: true, alin: 'center', color: sel ? '#111827' : '#fff', sombra: false });
    }
    caja(W / 2 - 120, 66, 240, 86, 'rgba(7,10,25,0.85)', abierta ? '#22d3ee' : '#475569');
    texto(p.nombre, W / 2, 74, { tam: 16, negrita: true, alin: 'center', color: abierta ? '#fff' : '#6b7280' });
    texto(p.desc, W / 2, 96, { tam: 8, alin: 'center', color: '#cbd5e1' });
    if (!abierta) { texto('Bloqueado: queda entre los 3 primeros en el anterior', W / 2, 118, { tam: 8, negrita: true, alin: 'center', color: '#f87171' }); }
    else if (best) {
      texto('Mejor puesto: ' + best.pos + 'º', W / 2, 114, { tam: 8, negrita: true, alin: 'center', color: '#fde047' });
      texto('Mejor carrera ' + reloj2(best.tiempo) + ' · Mejor vuelta ' + reloj2(best.vuelta), W / 2, 128, { tam: 7.5, alin: 'center', color: '#e2e8f0' });
    } else { texto(p.vueltas + ' vueltas contra 5 rivales', W / 2, 118, { tam: 8, alin: 'center', color: '#e2e8f0' }); }
    if (avisoT > 0 && aviso) { texto(aviso, W / 2, 160, { tam: 8, negrita: true, alin: 'center', color: '#fde047' }); }
    texto('Izquierda / derecha: elegir · A: correr · B: volver · SELECT: salir', W / 2, H - 16, { tam: 7, alin: 'center', color: '#cbd5e1' });
  }

  var OPCIONES_PAUSA = ['Continuar', 'Reiniciar carrera', 'Sonido', 'Salir al menú'];
  function pasoPausa() {
    if (E.recien('arriba')) { menuSel = (menuSel + OPCIONES_PAUSA.length - 1) % OPCIONES_PAUSA.length; S.sfx('menu'); }
    if (E.recien('abajo')) { menuSel = (menuSel + 1) % OPCIONES_PAUSA.length; S.sfx('menu'); }
    if (E.recien('pausa') || E.recien('atras')) { pantalla = 'carrera'; return; }
    if (E.recien('ok')) {
      S.sfx('ok');
      if (menuSel === 0) { pantalla = 'carrera'; }
      else if (menuSel === 1) { empiezaCarrera(idxPista); }
      else if (menuSel === 2) { S.ponMudo(!S.mudo()); }
      else { pantalla = 'pistas'; pistaSel = idxPista; S.toca('menu'); }
    }
  }
  function dibujaPausa() {
    pintaCarretera(jug.pos, jug.x, true);
    ctx.fillStyle = 'rgba(5,9,20,0.6)'; ctx.fillRect(0, 0, W, H);
    caja(W / 2 - 80, 40, 160, 130, 'rgba(7,10,25,0.92)', '#38bdf8');
    texto('PAUSA', W / 2, 50, { tam: 14, negrita: true, alin: 'center', color: '#7dd3fc' });
    OPCIONES_PAUSA.forEach(function (o, i) {
      var t = o === 'Sonido' ? 'Sonido: ' + (S.mudo() ? 'no' : 'sí') : o;
      texto((i === menuSel ? '> ' : '   ') + t, W / 2 - 55, 78 + i * 20, { tam: 10, negrita: i === menuSel, color: i === menuSel ? '#fde047' : '#e2e8f0' });
    });
  }

  function pasoResultado() {
    if (E.recien('ok')) { S.sfx('ok'); empiezaCarrera(idxPista); }
    else if (E.recien('atras') || E.recien('pausa')) { S.sfx('menu'); pantalla = 'pistas'; pistaSel = resultado.nueva ? idxPista + 1 : idxPista; S.toca('menu'); }
  }
  function dibujaResultado() {
    pintaFondo();
    ctx.fillStyle = 'rgba(5,9,20,0.6)'; ctx.fillRect(0, 0, W, H);
    var r = resultado;
    texto(r.pos === 1 ? '¡Victoria!' : r.pos <= 3 ? '¡Al podio!' : 'Carrera terminada', W / 2, 10, { tam: 16, negrita: true, alin: 'center', color: r.pos <= 3 ? '#fde047' : '#fff' });
    texto(pista.nombre + ' · Mejor vuelta ' + reloj2(jug.mejor), W / 2, 32, { tam: 8, alin: 'center', color: '#cbd5e1' });
    r.lista.forEach(function (f, i) {
      var y = 48 + i * 17;
      caja(W / 2 - 110, y, 220, 15, f.jugador ? 'rgba(14,116,144,0.85)' : 'rgba(7,10,25,0.8)');
      texto((i + 1) + 'º', W / 2 - 102, y + 3, { tam: 8, negrita: true, color: i < 3 ? '#fde047' : '#fff' });
      ui.fillStyle = SP.PILOTOS[f.piloto].col; ui.fillRect(W / 2 - 80, y + 4, 7, 7);
      texto(f.nombre, W / 2 - 68, y + 3, { tam: 8, negrita: f.jugador });
      texto(i === 0 ? reloj2(f.t) : '+' + (f.t - r.lista[0].t).toFixed(2) + ' s', W / 2 + 102, y + 3, { tam: 8, alin: 'right', color: f.estimado ? '#94a3b8' : '#e2e8f0' });
    });
    if (r.nueva) { texto('¡Nuevo circuito desbloqueado: ' + miniatura(idxPista + 1).pista.nombre + '!', W / 2, 154, { tam: 9, negrita: true, alin: 'center', color: '#4ade80' }); }
    else if (r.pos > 3 && idxPista + 1 < GR.PISTAS.length && idxPista + 1 >= guardado.abiertas) { texto('Queda entre los 3 primeros para abrir el siguiente circuito', W / 2, 154, { tam: 8, alin: 'center', color: '#fca5a5' }); }
    texto('A: repetir · B: elegir circuito', W / 2, H - 16, { tam: 8, alin: 'center', color: '#cbd5e1' });
  }

  function salir() { if (/github\.io$/.test(location.hostname)) { location.href = '/GhostJuegos/'; } }

  /* ---------- bucle principal (60 pasos por segundo fijos) ---------- */
  var ultimo = 0, acumulado = 0, PASO = 1000 / 60, medidas = [], ajustado = false;
  function paso() {
    E.actualiza(); reloj++;
    if (pantalla === 'titulo') { pasoTitulo(); }
    else if (pantalla === 'pistas') { pasoPistas(); }
    else if (pantalla === 'carrera') { pasoCarrera(); }
    else if (pantalla === 'pausa') { pasoPausa(); }
    else if (pantalla === 'resultado') { pasoResultado(); }
  }
  function dibuja() {
    ui.setTransform(1, 0, 0, 1, 0, 0); ui.clearRect(0, 0, capaUI.width, capaUI.height);
    ui.setTransform(uiEsc, 0, 0, uiEsc, 0, 0);
    var sx = sacude > 0 ? (Math.random() * 4 - 2) | 0 : 0;
    ctx.save(); ctx.translate(sx, 0);
    if (pantalla === 'titulo') { dibujaTitulo(); }
    else if (pantalla === 'pistas') { dibujaPistas(); }
    else if (pantalla === 'carrera') { pintaCarretera(jug.pos, jug.x, true); hud(); }
    else if (pantalla === 'pausa') { dibujaPausa(); }
    else if (pantalla === 'resultado') { dibujaResultado(); }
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
    // si el dibujo va lento (tele), se acorta la distancia de visión una vez
    if (pantalla === 'carrera' && !ajustado) {
      medidas.push(performance.now() - t0);
      if (medidas.length === 120) {
        medidas.sort(function (a, b) { return a - b; });
        if (medidas[60] > 12 && DIST > 100) { DIST = 100; }
        ajustado = true;
      }
    }
    requestAnimationFrame(bucle);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && pantalla === 'carrera') { pantalla = 'pausa'; menuSel = 0; S.motor.para(); } });

  // ?pista=1..4 empieza directamente esa carrera (pruebas)
  var pp = parseInt(params.get('pista'), 10);
  if (pp >= 1 && pp <= GR.PISTAS.length) { guardado.abiertas = Math.max(guardado.abiertas, pp); empiezaCarrera(pp - 1); }
  else { cargaPista(0); }
  GR.depura = { estado: function () { return { pantalla: pantalla, fase: fase, jug: jug, rivales: rivales, L: L, tiempo: tiempo, DIST: DIST, pos: jug ? posicionJug() : 0 }; }, termina: function () { return terminaCarrera; } };
  requestAnimationFrame(bucle);
})();
