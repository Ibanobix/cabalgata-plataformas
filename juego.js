/* ¡Corre por la Cabalgata! · Minijuego de plataformas de la Cabalgata de Reyes */
(function () {
  'use strict';

  const cfg = Object.assign({
    empresa: 'Teseo',
    colorMarca: '#1b2a6b',
    lemaPancarta: 'os desea ¡Felices Reyes!',
    felicitacionTitulo: '¡Felices Reyes!',
    felicitacionTexto: '',
    logo: '',
    urlCompartir: '',
    tiempo: 300,
    titulos: [
      { desde: 0, texto: 'Aprendiz de pisacharcos' },
      { desde: 4000, texto: 'Cazacaramelos de primera fila' },
      { desde: 8000, texto: 'Leyenda del 5 de enero' }
    ]
  }, window.CABALGATA_CONFIG || {});

  // ---------- Utilidades ----------
  const $ = id => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function semilla(n) { return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }; }
  function solapan(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  const D = window.CabalgataDibujos;
  const SPR = D.construir(cfg.colorMarca);

  const REYES = [
    { nombre: 'Melchor', c1: '#c9302c', c2: '#f5c542', piel: '#ffd8b0', barba: '#f4f4f4', barbaLarga: true, manto: '#e0b020', capa: '#7a1418' },
    { nombre: 'Gaspar', c1: '#23805a', c2: '#f5c542', piel: '#f1c08e', barba: '#8a4a1f', manto: '#f08a20', capa: '#123f2b' },
    { nombre: 'Baltasar', c1: '#6a3fb5', c2: '#f5c542', piel: '#7a4a2a', barba: '#1c1c1c', manto: '#f4f0ff', capa: '#3a1d78' }
  ];
  // Estilo recortable: cada dibujo con borde de cartulina, sombra y textura de papel
  const P = (s, b, o) => D.arcilla(s, Object.assign({ bisel: b }, o || {}));
  const PLANO = s => D.arcilla(s, { bisel: 2.6, sombra: false });
  ['quieto', 'salto', 'caida', 'dolor', 'fiesta'].forEach(k => { SPR.nino[k] = P(SPR.nino[k], 2.2); });
  SPR.nino.correr = SPR.nino.correr.map(s => P(s, 2.2));
  SPR.abuela = SPR.abuela.map(s => P(s, 2.2));
  SPR.abuelaEnfado = SPR.abuelaEnfado.map(s => P(s, 2.2));
  SPR.caramelos = SPR.caramelos.map(s => P(s, 1.4));
  SPR.regalos = SPR.regalos.map(s => P(s, 1.8));
  ['duro', 'roscon', 'corazon', 'farola', 'vallaObra', 'estrella'].forEach(k => { SPR[k] = P(SPR[k], 1.5); });
  SPR.estrellaGrande = P(SPR.estrellaGrande, 2);
  SPR.coronaGrande = P(SPR.coronaGrande, 2);
  ['camello', 'camello2', 'pajeSil'].forEach(k => { SPR[k] = P(SPR[k], 1.4, { color: '#8f7fb8' }); });
  ['suelo', 'sueloFondo', 'granito', 'caja', 'usado', 'tablon'].forEach(k => { SPR[k] = PLANO(SPR[k]); });
  SPR.suelos = SPR.suelos.map(PLANO);
  SPR.sorpresa = SPR.sorpresa.map(PLANO);

  REYES.forEach(k => {
    k.corona = SPR.corona;
    k.spr = P(D.carroza(k.c1, k.c2, k.nombre), 2.5);
    // el Rey saludando, en seis posturas ya recortadas
    k.frames = [];
    for (let i = 0; i < 6; i++) {
      const l = D.lienzo(76, 82);
      D.rey(l.g, k, 38, 76, (i / 6) * (Math.PI * 2 / 6), false);
      k.frames.push(P(D.spr(l.c), 2));
    }
  });
  const pajeP = (c1, c2, piel) => ({ a: P(D.paje(c1, c2, piel, false), 2.2), b: P(D.paje(c1, c2, piel, true), 2.2) });
  const PAJES = [pajeP('#c9302c', '#f5c542', '#f1c08e'), pajeP('#23805a', '#f5c542', '#d9a066'), pajeP('#6a3fb5', '#f5c542', '#ffd8b0')];

  // ---------- Nivel ----------
  const T = 32, FILAS = 15, ALTO = FILAS * T;
  const SOLIDOS = '#XBSMRU';
  let COLS = 0, mapa = [], golpesM = {}, rebotes = {};
  let nivel = null;

  function construirNivel() {
    COLS = 204;
    const m = Array.from({ length: FILAS }, () => Array(COLS).fill('.'));
    const n = { caramelos: [], enemigos: [], carrozas: [], controles: [7], meta: 190 };
    const set = (x, y, ch) => { if (x >= 0 && x < COLS && y >= 0 && y < FILAS) m[y][x] = ch; };
    const suelo = (a, b) => { for (let x = a; x < b; x++) { set(x, 13, '#'); set(x, 14, '#'); } };
    const hueco = (a, b) => { for (let x = a; x < b; x++) { set(x, 13, '.'); set(x, 14, '.'); } };
    const fila = (x, y, s) => { for (let i = 0; i < s.length; i++) if (s[i] !== ' ') set(x + i, y, s[i]); };
    const columna = (x, h, ancho) => { for (let i = 0; i < (ancho || 1); i++) for (let k = 0; k < h; k++) set(x + i, 12 - k, 'X'); };
    const tablon = (x, y, l) => { for (let i = 0; i < l; i++) set(x + i, y, 'o'); };
    const car = (x, y, l) => { for (let i = 0; i < (l || 1); i++) n.caramelos.push({ x: (x + i) * T + T / 2, y: y * T + T / 2 }); };
    const arco = (x, y, l) => {
      for (let i = 0; i < l; i++) {
        const t = l > 1 ? i / (l - 1) : 0.5;
        n.caramelos.push({ x: (x + i) * T + T / 2, y: y * T + T / 2 - Math.sin(t * Math.PI) * 52 });
      }
    };
    const abuela = x => n.enemigos.push({ tipo: 'abuela', tx: x });
    const paje = (x, c) => n.enemigos.push({ tipo: 'paje', tx: x, color: c || 0 });
    const carroza = (i, x, regaloFila) => {
      n.carrozas.push({ i: i, tx: x, regaloFila: regaloFila });
      for (let k = 0; k < 5; k++) set(x + k, 10, '=');
    };

    suelo(0, COLS);
    // 1. Salida
    car(10, 12, 2);
    fila(12, 9, 'S');
    car(0, 12, 5);
    // 2. Primeras cajas
    fila(16, 9, 'BSBRB');
    fila(18, 5, 'S');
    car(16, 8, 5);
    abuela(23);
    // 3. Columnas de granito
    columna(27, 2, 2); car(27, 10, 2);
    abuela(31);
    columna(34, 3, 2); car(34, 9, 2);
    abuela(37); abuela(39);
    columna(41, 4, 2); car(41, 8, 2);
    // 4. Primer hueco
    hueco(46, 48);
    arco(44, 11, 6);
    // 5. Carroza de Melchor
    carroza(0, 51, 6.6);
    car(57, 12, 2);
    abuela(58);
    fila(60, 9, 'BMB');
    // 6. Tablones y primer paje
    tablon(65, 10, 3); car(65, 9, 3);
    tablon(69, 7, 3); car(69, 6, 3);
    fila(70, 3, 'S');
    paje(75, 0);
    abuela(78);
    // 7. Hueco grande
    hueco(81, 84);
    arco(80, 10, 5);
    // 8. Meseta con paje
    columna(86, 1); columna(87, 2);
    for (let x = 88; x < 98; x++) columna(x, 3);
    car(89, 9, 8);
    paje(93, 1);
    // 9. Cajas altas
    fila(101, 9, 'BBSB');
    fila(106, 5, 'BBBBRBBBB');
    car(106, 4, 9);
    car(101, 12, 4);
    abuela(105); abuela(109); abuela(112);
    // 10. Huecos con pilar
    hueco(118, 120);
    columna(120, 2, 2); car(120, 10, 2);
    hueco(122, 125);
    arco(122, 10, 3);
    // 11. Carroza de Gaspar con pajes encima
    carroza(1, 129, 5.4);
    paje(129, 1); paje(133, 1);
    car(126, 12, 2);
    // 12. Grupo de enemigos
    fila(140, 9, 'BSBSB');
    car(140, 8, 5);
    abuela(141); abuela(144); abuela(147);
    fila(148, 5, 'M');
    paje(150, 2);
    // 13. Carroza de Baltasar: su regalo está muy alto
    tablon(152, 10, 2);
    fila(154, 7, 'BBBBB');
    car(154, 6, 5);
    carroza(2, 160, 3.4);
    paje(167, 2);
    // 14. Escalera final y meta
    for (let i = 0; i < 8; i++) { columna(172 + i, i + 1); car(172 + i, 11 - i, 1); }
    columna(180, 8);
    abuela(186);
    car(184, 12, 4);

    mapa = m; golpesM = {}; rebotes = {};
    nivel = n;
  }

  function celda(tx, ty) { return (ty < 0 || ty >= FILAS || tx < 0 || tx >= COLS) ? '.' : mapa[ty][tx]; }
  function solido(tx, ty) {
    if (tx < 0 || tx >= COLS) return true;
    if (ty < 0 || ty >= FILAS) return false;
    return SOLIDOS.indexOf(mapa[ty][tx]) >= 0;
  }
  function unaVia(tx, ty) { const c = celda(tx, ty); return c === 'o' || c === '='; }
  function apoyo(tx, ty) { return solido(tx, ty) || unaVia(tx, ty); }

  // Mueve un cuerpo contra el mapa. Devuelve si chocó con pared o techo.
  function mover(o, dt) {
    const res = { pared: 0, techo: null };
    o.x += o.vx * dt;
    if (o.vx !== 0) {
      const dir = o.vx > 0 ? 1 : -1;
      const tx = Math.floor((dir > 0 ? o.x + o.w - 0.01 : o.x) / T);
      const ty0 = Math.floor(o.y / T), ty1 = Math.floor((o.y + o.h - 0.01) / T);
      for (let ty = ty0; ty <= ty1; ty++) {
        if (solido(tx, ty)) {
          o.x = dir > 0 ? tx * T - o.w : (tx + 1) * T;
          o.vx = 0; res.pared = dir; break;
        }
      }
    }
    const yAnt = o.y;
    o.y += o.vy * dt;
    o.suelo = false;
    const tx0 = Math.floor(o.x / T), tx1 = Math.floor((o.x + o.w - 0.01) / T);
    if (o.vy > 0) {
      const ty = Math.floor((o.y + o.h - 0.01) / T);
      for (let tx = tx0; tx <= tx1; tx++) {
        if (solido(tx, ty) || (unaVia(tx, ty) && yAnt + o.h <= ty * T + 0.5)) {
          o.y = ty * T - o.h; o.vy = 0; o.suelo = true; break;
        }
      }
    } else if (o.vy < 0) {
      const ty = Math.floor(o.y / T);
      let mejor = null, dist = 1e9;
      const cx = o.x + o.w / 2;
      for (let tx = tx0; tx <= tx1; tx++) {
        if (solido(tx, ty)) { const d = Math.abs(tx * T + T / 2 - cx); if (d < dist) { dist = d; mejor = { tx: tx, ty: ty }; } }
      }
      if (mejor) { o.y = (ty + 1) * T; o.vy = 0; res.techo = mejor; }
    }
    return res;
  }

  // ---------- Sonido ----------
  const Sonido = {
    ac: null,
    on: leer('plataformas_sonido') !== '0',
    iniciar() {
      if (!this.ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ac = new AC(); }
      if (this.ac && this.ac.state === 'suspended') this.ac.resume();
    },
    tono(f, d, tipo, v, f2, retraso) {
      if (!this.on || !this.ac) return;
      const t = this.ac.currentTime + (retraso || 0);
      const o = this.ac.createOscillator(), gn = this.ac.createGain();
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      gn.gain.setValueAtTime(v || 0.1, t);
      gn.gain.exponentialRampToValueAtTime(0.0008, t + d);
      o.connect(gn); gn.connect(this.ac.destination);
      o.start(t); o.stop(t + d + 0.03);
    },
    salto() { this.tono(300, 0.16, 'square', 0.045, 620); },
    caramelo() { this.tono(880, 0.07, 'triangle', 0.09, 1320); this.tono(1320, 0.1, 'triangle', 0.07, 1760, 0.05); },
    pisar() { this.tono(420, 0.12, 'square', 0.07, 160); },
    bloque() { this.tono(140, 0.1, 'triangle', 0.14, 90); },
    golpe() { this.tono(220, 0.35, 'sawtooth', 0.09, 60); },
    robo() { [700, 560, 440].forEach((f, i) => this.tono(f, 0.09, 'square', 0.045, null, i * 0.07)); },
    lanzar() { this.tono(500, 0.12, 'sine', 0.05, 900); },
    regalo() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tono(f, 0.22, 'triangle', 0.09, null, i * 0.08)); },
    roscon() { [392, 523, 659, 784, 1046].forEach((f, i) => this.tono(f, 0.14, 'square', 0.04, null, i * 0.06)); },
    caer() { this.tono(600, 0.7, 'triangle', 0.08, 80); },
    sale() { this.tono(260, 0.25, 'triangle', 0.08, 520); },
    tic() { this.tono(1500, 0.03, 'square', 0.025); },
    meta() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tono(f, 0.26, 'triangle', 0.1, null, i * 0.13)); },
    fin() { [392, 330, 262].forEach((f, i) => this.tono(f, 0.3, 'triangle', 0.09, null, i * 0.18)); }
  };

  // ---------- Lienzo y medidas ----------
  const canvas = $('juego');
  const ctx = canvas.getContext('2d');
  let dpr = 1, cssW = 800, cssH = 480, escala = 1, vistaW = 800, vistaH = 480, oy = 0;
  let tactil = false;
  const capas = {};

  function medir() {
    const r = canvas.getBoundingClientRect();
    cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
    escala = Math.min(cssH / ALTO, cssW / 360);
    vistaW = cssW / escala; vistaH = cssH / escala;
    const extra = vistaH - ALTO;
    const zonaBotones = tactil ? 130 / escala : 0;
    oy = vistaH - ALTO - Math.min(Math.max(extra, 0), zonaBotones);
    if (estado === 'jugando') pausar();
  }

  // ---------- Fondos (se dibujan una vez, como cartulinas recortadas) ----------
  function capa(w, h) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); g.lineJoin = 'round'; g.lineCap = 'round'; return { c: c, g: g, w: w, h: h }; }
  function aPapel(k, borde, sombra, bisel) { k.c = D.arcillaCapa(k.c, 2, sombra, bisel); return k; }

  function pancarta(ancho, alto) {
    const k = capa(ancho, alto), g = k.g, r = semilla(ancho);
    D.corte(g, 3, 3, ancho - 6, alto - 6, r, 1.2); g.fillStyle = '#f5c542'; g.fill();
    D.corte(g, 7, 7, ancho - 14, alto - 14, r, 1.2); g.fillStyle = cfg.colorMarca; g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 ' + Math.round(alto * 0.4) + 'px system-ui,sans-serif';
    const nombre = cfg.empresa.toUpperCase().split('').join(String.fromCharCode(8202));
    g.fillText(nombre, ancho / 2, alto * 0.41);
    g.fillStyle = '#ffd75e'; g.font = '700 ' + Math.round(alto * 0.19) + 'px system-ui,sans-serif';
    g.fillText(cfg.lemaPancarta, ancho / 2, alto * 0.76);
    return aPapel(k, 0, true);
  }

  function construirFondos() {
    const rnd = semilla(7);
    // Estrellas de papel colgadas de hilos
    capas.estrellas = [];
    for (let i = 0; i < 14; i++) capas.estrellas.push({ x: i / 14 + rnd() * 0.05, hilo: 20 + rnd() * 120, f: rnd() * 6, e: 0.6 + rnd() * 0.6 });
    capas.puntos = [];
    for (let i = 0; i < 70; i++) capas.puntos.push({ x: rnd(), y: rnd(), r: rnd() * 1.2 + 0.4, f: rnd() * 6 });

    // Edificios lejanos
    let k = capa(1280, ALTO), g = k.g;
    for (let x = -20; x < 1280;) {
      const w = 60 + rnd() * 70, h = 150 + rnd() * 150;
      const y = 13 * T - 40 - h;
      g.fillStyle = rnd() < 0.5 ? '#2e2468' : '#2a215e';
      D.corte(g, x, y, w, h + 60, rnd); g.fill();
      if (rnd() < 0.35) { g.beginPath(); g.moveTo(x - 4, y + 1); g.lineTo(x + w / 2, y - 24); g.lineTo(x + w + 4, y + 1); g.fill(); }
      for (let wy = y + 14; wy < 13 * T - 50; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16) {
        if (rnd() < 0.45) { g.fillStyle = '#f2c96e'; D.corte(g, wx, wy, 7, 10, rnd, 0.6); g.fill(); }
      }
      x += w + 6;
    }
    capas.lejos = aPapel(k, 0, true);

    // Fachadas cercanas con balcones y guirnaldas
    k = capa(1280, ALTO); g = k.g;
    const tonos = ['#c4744a', '#d29d5a', '#b86249', '#9c7658', '#cf8a5c', '#aa5a44'];
    const tejados = [];
    for (let x = 0; x < 1280;) {
      const w = 110 + Math.floor(rnd() * 3) * 30, h = 190 + rnd() * 90;
      const y = 13 * T - 30 - h;
      const tono = tonos[Math.floor(rnd() * tonos.length)];
      g.fillStyle = tono; D.corte(g, x + 2, y, w - 4, h + 30, rnd); g.fill();
      g.fillStyle = 'rgba(0,0,0,.18)'; D.corte(g, x + 2, y, w - 4, 9, rnd); g.fill();
      for (let wy = y + 22; wy < 13 * T - 80; wy += 56) {
        for (let wx = x + 14; wx < x + w - 30; wx += 38) {
          const luz = rnd() < 0.6;
          g.fillStyle = luz ? '#ffdf94' : '#3e3266';
          D.corte(g, wx, wy, 20, 30, rnd, 0.7); g.fill();
          if (luz) { g.fillStyle = 'rgba(200,120,40,.35)'; g.fillRect(wx + 9, wy, 2, 30); }
          g.fillStyle = '#2b2236'; g.fillRect(wx - 4, wy + 30, 28, 3);
          for (let b = wx - 3; b < wx + 24; b += 4) g.fillRect(b, wy + 22, 1.5, 9);
          if (luz && rnd() < 0.25) {
            g.fillStyle = rnd() < 0.5 ? '#c9302c' : '#23805a'; D.corte(g, wx - 2, wy + 33, 24, 10, rnd, 0.6); g.fill();
            g.fillStyle = '#f5c542'; g.fillRect(wx - 2, wy + 37, 24, 2);
          }
        }
      }
      tejados.push([x, y], [x + w, y]);
      x += w;
    }
    for (let i = 0; i < tejados.length - 2; i += 2) {
      const a = tejados[i], b = tejados[i + 2] || tejados[i + 1];
      const x1 = a[0] + 10, y1 = a[1] + 30, x2 = b[0] + 10, y2 = b[1] + 30;
      const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 40;
      g.strokeStyle = 'rgba(30,20,20,.8)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.stroke();
      for (let t = 0.05; t < 1; t += 0.08) {
        const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
        const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
        g.fillStyle = ['#ffe27a', '#ff6b6b', '#7ad1ff', '#9dff8a'][Math.floor(t * 12.5) % 4];
        g.beginPath(); g.arc(px, py + 3, 2.8, 0, Math.PI * 2); g.fill();
      }
    }
    capas.cerca = aPapel(k, 0, true);
    capas.pancarta = pancarta(210, 54);

    // Público detrás de la valla: dos posturas para que se mueva
    const publico = fase => {
      const kk = capa(1024, ALTO), gg = kk.g;
      const rp = semilla(31);
      for (let fila = 0; fila < 3; fila++) {
        for (let x = 6 + fila * 11; x < 1024; x += 22 + rp() * 7) {
          D.persona(gg, x, 13 * T - 70 + fila * 10 + rp() * 5 + (fase && fila === 1 ? -2 : 0), 0.95 + fila * 0.04, rp, fase && ((x | 0) % 3 === 0));
        }
      }
      const vy = 13 * T - 30;
      gg.strokeStyle = '#d4d6de'; gg.lineWidth = 3;
      gg.beginPath(); gg.moveTo(0, vy); gg.lineTo(1024, vy); gg.moveTo(0, vy + 24); gg.lineTo(1024, vy + 24); gg.stroke();
      gg.lineWidth = 1.6; gg.strokeStyle = '#aeb1bf';
      for (let x = 4; x < 1024; x += 9) { gg.beginPath(); gg.moveTo(x, vy); gg.lineTo(x, vy + 24); gg.stroke(); }
      gg.fillStyle = '#8a8ea0';
      for (let x = 0; x < 1024; x += 128) { gg.fillRect(x, vy - 2, 4, 32); gg.fillRect(x - 6, vy + 26, 16, 4); }
      return aPapel(kk, 1.6, true);
    };
    capas.publico = [publico(false), publico(true)];

    // Arco de meta
    k = capa(200, 230); g = k.g;
    const rm = semilla(99);
    const pil = (x) => {
      g.fillStyle = '#8a1a20'; D.corte(g, x, 50, 22, 180, rm); g.fill();
      g.fillStyle = '#f5c542'; D.corte(g, x + 3, 50, 3, 180, rm, 0.4); g.fill(); D.corte(g, x + 16, 50, 3, 180, rm, 0.4); g.fill();
      for (let y = 66; y < 226; y += 18) { g.fillStyle = y % 36 ? '#ffe27a' : '#ff8a3d'; g.beginPath(); g.arc(x + 11, y, 3.2, 0, Math.PI * 2); g.fill(); }
    };
    pil(10); pil(168);
    g.strokeStyle = '#f5c542'; g.lineWidth = 7;
    g.beginPath(); g.arc(100, 70, 86, Math.PI, 0); g.stroke();
    const p = pancarta(184, 62);
    g.drawImage(p.c, 8, 22, 184, 62);
    const cor = SPR.coronaGrande;
    g.drawImage(cor.img, 72, -6, 56, 42);
    capas.meta = aPapel(k, 0, true);
  }

  // ---------- Estado del juego ----------
  let estado = 'inicio'; // inicio | jugando | pausa | muriendo | meta | fin
  let jug = null, cam = { x: 0 };
  let enemigos = [], caramelos = [], objetos = [], proyectiles = [], particulas = [], textos = [], carrozas = [];
  let puntos = 0, sacos = 0, corazones = 3, tiempo = 0, regalos = [false, false, false];
  let ultimoRey = -1;
  let reloj = 0, combo = 0, tMuerte = 0, tMeta = 0, fuegos = [], motivoFin = '';
  const teclas = { izq: false, der: false, salto: false };
  let saltoPulsado = false;

  const reto = (() => {
    const m = /[?&]reto=(\d{1,6})/.exec(location.search);
    return m ? parseInt(m[1], 10) : 0;
  })();
  const mejor = () => parseInt(leer('plataformas_record') || '0', 10) || 0;

  function nuevoJugador(tx) {
    return { x: tx * T + 5, y: 13 * T - 40, w: 22, h: 40, vx: 0, vy: 0, dir: 1, suelo: true, coyote: 0, buffer: 0, inv: 0, paso: 0, fiesta: false, sx: 1, sy: 1, tPolvo: 0 };
  }

  function preparar() {
    construirNivel();
    jug = nuevoJugador(nivel.controles[0]);
    cam.x = 0;
    puntos = 0; sacos = 0; corazones = 3; tiempo = cfg.tiempo; regalos = [false, false, false];
    combo = 0; ultimoRey = -1; particulas = []; textos = []; proyectiles = []; objetos = []; fuegos = [];
    caramelos = nivel.caramelos.map(c => ({ x: c.x, y: c.y, tipo: Math.floor(Math.random() * 4), vivo: true }));
    enemigos = nivel.enemigos.map(e => {
      let ty = 10;
      while (ty < FILAS && !apoyo(e.tx, ty)) ty++;
      const esAbuela = e.tipo === 'abuela';
      const w = esAbuela ? 26 : 24, h = esAbuela ? 36 : 42;
      return {
        tipo: e.tipo, x: e.tx * T + (T - w) / 2, y: ty * T - h, w: w, h: h, vx: 0, vy: 0,
        dir: -1, activo: false, estado: 'normal', t: 0, botin: 0, tLanzar: rand(1, 2), tSalto: rand(2, 4), color: e.color || 0, suelo: false
      };
    });
    carrozas = nivel.carrozas.map(c => {
      const k = REYES[c.i];
      const x = c.tx * T - 8;
      return { i: c.i, k: k, x: x, y: 10 * T - 40, rx: x + 88, ry: 10 * T, regalo: { x: x + 88 - 15, y: c.regaloFila * T, w: 30, h: 32 }, cogido: false, alegria: 0 };
    });
  }

  function jugar() {
    Sonido.iniciar();
    preparar();
    estado = 'jugando';
    reloj = 0;
    mostrar(null);
    $('btn-pausa').classList.remove('oculto');
  }

  function mostrar(id) {
    document.querySelectorAll('.pantalla').forEach(p => p.classList.toggle('visible', p.id === id));
    $('tactil').classList.toggle('oculto', !(tactil && id === null));
  }

  function pausar() {
    if (estado !== 'jugando') return;
    estado = 'pausa';
    teclas.izq = teclas.der = teclas.salto = false;
    mostrar('pantalla-pausa');
  }
  function seguir() {
    if (estado !== 'pausa') return;
    estado = 'jugando';
    mostrar(null);
  }

  // ---------- Efectos ----------
  function texto(x, y, txt, color) { textos.push({ x: x, y: y, txt: txt, color: color || '#fff', vida: 1.1 }); }
  function chispas(x, y, n, colores, fuerza) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(40, fuerza || 180);
      particulas.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, vida: rand(0.4, 0.9), t: 0, c: colores[i % colores.length], r: rand(1.5, 3.2) });
    }
  }
  function polvo(x, y, n, dir) {
    for (let i = 0; i < n; i++) {
      particulas.push({ x: x + rand(-6, 6), y: y - rand(0, 4), vx: (dir || rand(-1, 1)) * rand(20, 90), vy: -rand(30, 110), vida: rand(0.3, 0.6), t: 0, c: ['#e9dcc0', '#cbbd9f', '#fbf3df'][i % 3], r: rand(2.5, 4.5) });
    }
  }
  function sumar(p, x, y) { puntos += p; texto(x, y, '+' + p, '#ffe27a'); }

  // ---------- Lógica ----------
  function cogerCaramelo(x, y, desdeBloque) {
    sacos++; puntos += 10;
    Sonido.caramelo();
    chispas(x, y, 6, ['#ffe27a', '#ff8ac6', '#fff'], 120);
    if (desdeBloque) objetos.push({ tipo: 'saltaCaramelo', x: x, y: y, vy: -360, t: 0, c: Math.floor(Math.random() * 4) });
  }

  function golpearBloque(tx, ty) {
    const c = celda(tx, ty);
    const k = tx + ',' + ty;
    if (c === 'S' || c === 'M' || c === 'R' || c === 'B') rebotes[k] = 0.15;
    if (c === 'S') { mapa[ty][tx] = 'U'; cogerCaramelo(tx * T + 16, ty * T, true); }
    else if (c === 'M') {
      golpesM[k] = (golpesM[k] === undefined ? 6 : golpesM[k]) - 1;
      cogerCaramelo(tx * T + 16, ty * T, true);
      if (golpesM[k] <= 0) mapa[ty][tx] = 'U';
    } else if (c === 'R') {
      mapa[ty][tx] = 'U';
      Sonido.sale();
      objetos.push({ tipo: 'roscon', x: tx * T + 1, y: ty * T, w: 30, h: 20, vx: 0, vy: 0, saliendo: ty * T - 20, suelo: false });
    } else Sonido.bloque();
    // derriba a quien esté encima del bloque
    enemigos.forEach(e => {
      if (e.estado === 'normal' && e.activo && Math.abs(e.y + e.h - ty * T) < 4 && e.x + e.w > tx * T && e.x < tx * T + T) derribar(e, true);
    });
    caramelos.forEach(cm => {
      if (cm.vivo && Math.abs(cm.y - (ty * T - 16)) < 6 && Math.abs(cm.x - (tx * T + 16)) < 16) { cm.vivo = false; cogerCaramelo(cm.x, cm.y, false); }
    });
  }

  function derribar(e, volteo) {
    if (volteo) { e.estado = 'volteada'; e.vy = -380; e.vx = rand(-60, 60); }
    else { e.estado = 'pisada'; e.t = 0; }
    const base = e.tipo === 'abuela' ? 100 : 200;
    const p = base * Math.pow(2, Math.min(combo, 4));
    sumar(p, e.x + e.w / 2, e.y - 6);
    if (e.botin > 0) {
      sacos += e.botin;
      texto(e.x + e.w / 2, e.y - 26, '¡Recuperas ' + e.botin + ' caramelos!', '#9dff8a');
      chispas(e.x + e.w / 2, e.y, 12, ['#ff8ac6', '#ffe27a', '#7ad1ff'], 200);
      e.botin = 0;
    }
  }

  function herir(origen) {
    if (jug.inv > 0 || estado !== 'jugando') return;
    if (origen && origen.tipo === 'abuela' && sacos > 0) {
      const n = Math.min(10, sacos);
      sacos -= n; origen.botin += n;
      origen.estado = 'huye'; origen.t = 1.6; origen.dir = jug.x < origen.x ? 1 : -1;
      texto(jug.x + 10, jug.y - 10, '¡Te ha robado ' + n + '!', '#ff8a8a');
      Sonido.robo();
      jug.inv = 1.2;
      jug.vx = (jug.x < origen.x ? -1 : 1) * 200; jug.vy = -260;
      return;
    }
    corazones--;
    Sonido.golpe();
    jug.inv = 1.8;
    jug.vx = (origen && jug.x < origen.x ? -1 : 1) * 220; jug.vy = -300;
    if (corazones <= 0) morir();
  }

  function morir() {
    estado = 'muriendo'; tMuerte = 0;
    jug.vx = 0; jug.vy = -520; jug.inv = 0;
    Sonido.caer();
  }

  function caerAlVacio() {
    corazones--;
    Sonido.caer();
    if (corazones <= 0) { estado = 'muriendo'; tMuerte = 0.8; jug.vy = 0; return; }
    // vuelves con el último Rey Mago que hayas alcanzado (punto de control invisible)
    if (ultimoRey >= 0) {
      const c = carrozas[ultimoRey];
      jug = nuevoJugador(0);
      jug.x = c.rx + 26; jug.y = 10 * T - jug.h;
      jug.inv = 2.2;
      texto(jug.x + 10, jug.y - 24, '¡Vuelves con ' + c.k.nombre + '!', '#ffe27a');
    } else {
      jug = nuevoJugador(nivel.controles[0]);
      jug.inv = 2;
      texto(jug.x + 10, jug.y - 20, '¡Cuidado con los huecos!', '#fff');
    }
    actualizarCamara(0, true);
  }

  function actualizarJugador(dt) {
    const j = jug;
    const acel = j.suelo ? 1500 : 1050, max = 225;
    const izq = teclas.izq && !teclas.der, der = teclas.der && !teclas.izq;
    if (izq) { j.vx -= acel * dt * (j.vx > 0 ? 1.8 : 1); j.dir = -1; }
    else if (der) { j.vx += acel * dt * (j.vx < 0 ? 1.8 : 1); j.dir = 1; }
    else {
      const fr = (j.suelo ? 1700 : 380) * dt;
      j.vx = Math.abs(j.vx) <= fr ? 0 : j.vx - Math.sign(j.vx) * fr;
    }
    j.vx = clamp(j.vx, -max, max);
    j.coyote = j.suelo ? 0.1 : j.coyote - dt;
    j.buffer = saltoPulsado ? 0.13 : j.buffer - dt;
    saltoPulsado = false;
    if (j.buffer > 0 && j.coyote > 0) {
      j.vy = -585; j.coyote = 0; j.buffer = 0; j.suelo = false;
      j.sx = 0.8; j.sy = 1.22;
      polvo(j.x + j.w / 2, j.y + j.h, 5);
      Sonido.salto();
    }
    // derrape al cambiar de sentido
    j.tPolvo -= dt;
    if (j.suelo && Math.abs(j.vx) > 140 && ((izq && j.vx > 0) || (der && j.vx < 0)) && j.tPolvo <= 0) { polvo(j.x + j.w / 2, j.y + j.h, 3, Math.sign(j.vx)); j.tPolvo = 0.08; }
    // estela de brillos al correr deprisa
    if (j.suelo && Math.abs(j.vx) > 200 && Math.random() < dt * 14) {
      particulas.push({ x: j.x + j.w / 2 - j.dir * 10, y: j.y + j.h - rand(6, 26), vx: -j.dir * 30, vy: -20, vida: 0.45, t: 0, c: ['#ffe27a', '#ff8ac6', '#7ad1ff'][Math.floor(Math.random() * 3)], r: 2.6 });
    }
    const vyAntes = j.vy, enSueloAntes = j.suelo;
    const grav = (j.vy < 0 && teclas.salto) ? 1150 : 2300;
    j.vy = Math.min(j.vy + grav * dt, 820);
    const res = mover(j, dt);
    if (res.techo) { golpearBloque(res.techo.tx, res.techo.ty); j.sx = 1.15; j.sy = 0.88; }
    if (j.suelo && !enSueloAntes && vyAntes > 280) { j.sx = 1.25; j.sy = 0.78; polvo(j.x + j.w / 2, j.y + j.h, 6); }
    j.sx += (1 - j.sx) * Math.min(1, dt * 12); j.sy += (1 - j.sy) * Math.min(1, dt * 12);
    if (j.suelo) combo = 0;
    j.paso += Math.abs(j.vx) * dt;
    if (j.inv > 0) j.inv -= dt;
    if (j.y > ALTO + 40) caerAlVacio();
  }

  function actualizarEnemigos(dt) {
    const limite = cam.x + vistaW + 48;
    enemigos.forEach(e => {
      if (!e.activo) {
        if (e.x < limite) { e.activo = true; e.dir = jug.x < e.x ? -1 : 1; }
        else return;
      }
      if (e.estado === 'muerta') return;
      if (e.estado === 'volteada') {
        e.vy += 1600 * dt; e.y += e.vy * dt; e.x += e.vx * dt;
        if (e.y > ALTO + 80) e.estado = 'muerta';
        return;
      }
      if (e.estado === 'pisada') { e.t += dt; if (e.t > 0.7) e.estado = 'muerta'; return; }
      if (e.x + e.w < cam.x - 400) return; // muy atrás: se queda quieta
      e.t += dt;
      if (e.tipo === 'abuela') {
        let vel = 42;
        if (e.estado === 'huye') { vel = 120; e.t -= 2 * dt; if (e.t <= 0) { e.estado = 'normal'; e.t = 0; } }
        e.vx = e.dir * vel;
      } else {
        // paje: mira al niño, salta de vez en cuando y lanza caramelos duros
        e.dir = jug.x < e.x ? -1 : 1;
        e.vx = 0;
        const dx = (jug.x + jug.w / 2) - (e.x + e.w / 2);
        if (Math.abs(dx) < 380 && estado === 'jugando') {
          e.tLanzar -= dt;
          if (e.tLanzar <= 0) {
            e.tLanzar = rand(1.5, 2.4); e.lanzo = 0.35;
            const vx = clamp(dx * 0.9, -230, 230);
            proyectiles.push({ x: e.x + e.w / 2, y: e.y + 2, vx: vx, vy: -430, t: 0, botes: 0 });
            Sonido.lanzar();
          }
        }
        if (e.lanzo > 0) e.lanzo -= dt;
        e.tSalto -= dt;
        if (e.tSalto <= 0 && e.suelo) { e.tSalto = rand(2.5, 4.5); e.vy = -330; }
      }
      e.vy = Math.min(e.vy + 2000 * dt, 800);
      const res = mover(e, dt);
      if (e.tipo === 'abuela') {
        if (res.pared) e.dir = -res.pared;
        else if (e.suelo && e.estado === 'normal') {
          // no se tira por los bordes
          const pie = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
          if (!apoyo(Math.floor(pie / T), Math.floor((e.y + e.h + 2) / T))) e.dir = -e.dir;
        }
      }
      if (e.y > ALTO + 60) e.estado = 'muerta';

      // contacto con el niño
      if (estado !== 'jugando' || e.estado === 'muerta') return;
      const caja = { x: e.x + 2, y: e.y + 2, w: e.w - 4, h: e.h - 2 };
      if (solapan(jug, caja)) {
        if (jug.vy > 60 && jug.y + jug.h - e.y < 18) {
          derribar(e, false);
          combo++;
          jug.vy = teclas.salto ? -520 : -360;
          jug.y = e.y - jug.h;
          Sonido.pisar();
        } else herir(e);
      }
    });
  }

  function actualizarObjetos(dt) {
    // proyectiles (caramelos duros)
    proyectiles.forEach(p => {
      p.t += dt;
      p.vy += 1250 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const tx = Math.floor(p.x / T), ty = Math.floor((p.y + 6) / T);
      if (apoyo(tx, ty) && p.vy > 0 && (solido(tx, ty) || p.y - p.vy * dt + 6 <= ty * T)) {
        p.y = ty * T - 6; p.vy *= -0.45; p.vx *= 0.7; p.botes++;
      } else if (solido(Math.floor(p.x / T), Math.floor(p.y / T))) { p.botes = 9; chispas(p.x, p.y, 4, ['#fff', '#d61f2c'], 80); }
      if (estado === 'jugando' && p.botes < 9 && Math.abs(p.x - (jug.x + jug.w / 2)) < 15 && Math.abs(p.y - (jug.y + jug.h / 2)) < 21) {
        if (jug.inv <= 0) { herir(null); p.botes = 9; chispas(p.x, p.y, 8, ['#fff', '#d61f2c'], 140); }
      }
    });
    proyectiles = proyectiles.filter(p => p.botes < 3 && p.t < 4 && p.y < ALTO + 40);

    objetos.forEach(o => {
      if (o.tipo === 'saltaCaramelo') {
        o.t += dt; o.vy += 1400 * dt; o.y += o.vy * dt;
        if (o.t > 0.45) o.fin = true;
      } else if (o.tipo === 'roscon') {
        if (o.saliendo !== null) {
          o.y -= 40 * dt;
          if (o.y <= o.saliendo) { o.y = o.saliendo; o.saliendo = null; o.vx = 90; }
        } else {
          o.vy = Math.min(o.vy + 1800 * dt, 700);
          const res = mover(o, dt);
          if (res.pared) o.vx = -res.pared * 90;
          if (o.vx === 0) o.vx = 90;
          if (o.y > ALTO + 40) o.fin = true;
        }
        if (estado === 'jugando' && solapan(jug, o)) {
          o.fin = true;
          Sonido.roscon();
          if (corazones < 5) { corazones++; texto(o.x + 15, o.y - 10, '¡Roscón! +1 vida', '#9dff8a'); }
          else sumar(500, o.x + 15, o.y - 10);
          chispas(o.x + 15, o.y + 10, 14, ['#ffe27a', '#e8343a', '#2e9d6b'], 200);
        }
      }
    });
    objetos = objetos.filter(o => !o.fin);

    // caramelos sueltos
    caramelos.forEach(c => {
      if (!c.vivo) return;
      if (Math.abs(c.x - (jug.x + jug.w / 2)) < 20 && Math.abs(c.y - (jug.y + jug.h / 2)) < 24) { c.vivo = false; cogerCaramelo(c.x, c.y, false); }
    });

    // regalos de las carrozas
    carrozas.forEach((c, i) => {
      if (c.alegria > 0) c.alegria -= dt;
      if (estado === 'jugando' && i > ultimoRey && jug.x + jug.w / 2 >= c.rx) ultimoRey = i;
      if (c.cogido || estado !== 'jugando') return;
      if (solapan(jug, c.regalo)) {
        c.cogido = true; c.alegria = 3; regalos[c.i] = true;
        puntos += 1000;
        Sonido.regalo();
        texto(c.regalo.x + 15, c.regalo.y - 8, '¡Regalo de ' + c.k.nombre + '! +1000', '#ffe27a');
        chispas(c.regalo.x + 15, c.regalo.y + 16, 24, ['#ffe27a', c.k.c1, '#fff'], 260);
      }
    });

    particulas.forEach(p => { p.t += dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
    particulas = particulas.filter(p => p.t < p.vida);
    textos.forEach(t => { t.vida -= dt; t.y -= 38 * dt; });
    textos = textos.filter(t => t.vida > 0);
    Object.keys(rebotes).forEach(k => { rebotes[k] -= dt; if (rebotes[k] <= 0) delete rebotes[k]; });
  }

  function actualizarCamara(dt, inmediata) {
    const obj = clamp(jug.x + jug.w / 2 - vistaW * 0.42, 0, Math.max(0, COLS * T - vistaW));
    cam.x = inmediata ? obj : cam.x + (obj - cam.x) * Math.min(1, dt * 8);
  }

  function actualizar(dt) {
    reloj += dt;
    if (estado === 'jugando') {
      tiempo -= dt;
      if (tiempo <= 0) { tiempo = 0; terminar('¡Se acabó el tiempo!'); return; }
      actualizarJugador(dt);
      actualizarEnemigos(dt);
      actualizarObjetos(dt);
      actualizarCamara(dt);
      if (estado === 'jugando' && jug.x + jug.w / 2 > nivel.meta * T + 100) llegarMeta();
    } else if (estado === 'muriendo') {
      tMuerte += dt;
      if (tMuerte > 0.45) { jug.vy += 1600 * dt; jug.y += jug.vy * dt; }
      actualizarObjetos(dt);
      if (tMuerte > 2) terminar(motivoMuerte());
    } else if (estado === 'meta') {
      tMeta += dt;
      // el niño camina hasta el centro del arco y lo celebra
      const destino = nivel.meta * T + 100;
      jug.vx = jug.x + jug.w / 2 < destino ? 120 : 0;
      jug.fiesta = jug.vx === 0;
      jug.vy = Math.min(jug.vy + 2300 * dt, 820);
      mover(jug, dt);
      if (jug.fiesta && jug.suelo && tMeta > 0.6 && Math.random() < 0.04) jug.vy = -380;
      // el tiempo que sobra se convierte en puntos
      if (tMeta > 0.8 && tiempo > 0) {
        const paso = Math.min(tiempo, 120 * dt);
        tiempo -= paso;
        puntos += Math.round(paso * 10);
        if (Math.floor(tiempo) % 4 === 0) Sonido.tic();
      }
      if (Math.random() < dt * 3) fuego();
      fuegos.forEach(f => { f.t += dt; });
      fuegos = fuegos.filter(f => f.t < 1.4);
      actualizarObjetos(dt);
      actualizarCamara(dt);
      if (tiempo <= 0 && tMeta > 3.2) { terminar('¡Has llegado a la meta!'); }
    } else if (estado === 'inicio') {
      // en la portada el niño corre por la calle
      jug.vx = 170; jug.dir = 1;
      jug.vy = Math.min(jug.vy + (jug.vy < 0 ? 1150 : 2300) * dt, 820);
      const r = mover(jug, dt);
      if (jug.suelo) jug.sy += (1 - jug.sy) * Math.min(1, dt * 12);
      if (r.pared && jug.suelo) { jug.vy = -585; jug.vx = 170; }
      jug.paso += jug.vx * dt;
      if (jug.x > 32 * T) { jug.x = 8 * T; actualizarCamara(0, true); }
      actualizarCamara(dt);
      particulas.forEach(p => { p.t += dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
      particulas = particulas.filter(p => p.t < p.vida);
    } else if (estado === 'fin') {
      // escena de fondo animada
      fuegos.forEach(f => { f.t += dt; });
      fuegos = fuegos.filter(f => f.t < 1.4);
      particulas.forEach(p => { p.t += dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
      particulas = particulas.filter(p => p.t < p.vida);
    }
  }

  function motivoMuerte() { return '¡Te has quedado sin vidas!'; }

  function fuego() {
    const x = cam.x + rand(0.15, 0.85) * vistaW, y = rand(40, 200);
    fuegos.push({ x: x, y: y, t: 0, c: ['#ffe27a', '#ff6b6b', '#7ad1ff', '#9dff8a', '#ff8ac6'][Math.floor(Math.random() * 5)] });
  }

  function llegarMeta() {
    estado = 'meta'; tMeta = 0;
    teclas.izq = teclas.der = teclas.salto = false;
    Sonido.meta();
    $('btn-pausa').classList.add('oculto');
    $('tactil').classList.add('oculto');
    const bonus = sacos * 10;
    if (bonus) { puntos += bonus; texto(jug.x + 10, jug.y - 30, sacos + ' caramelos en el saco: +' + bonus, '#ffe27a'); }
    if (regalos.every(Boolean)) { puntos += 2000; texto(jug.x + 10, jug.y - 54, '¡Los tres regalos! +2000', '#9dff8a'); }
  }

  function tituloDe(p) {
    let t = cfg.titulos[0];
    cfg.titulos.forEach(x => { if (p >= x.desde) t = x; });
    return t;
  }

  function terminar(motivo) {
    if (estado === 'fin') return;
    const gano = estado === 'meta';
    estado = 'fin'; motivoFin = motivo;
    $('btn-pausa').classList.add('oculto');
    $('tactil').classList.add('oculto');
    const anterior = mejor();
    if (puntos > anterior) guardar('plataformas_record', String(puntos));
    setTimeout(() => {
      if (!gano) Sonido.fin();
      const t = tituloDe(puntos);
      $('fin-motivo').textContent = motivo;
      // los puntos suben contando
      const el = $('fin-puntos'), total = puntos, t0 = performance.now();
      const contar = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(total * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(contar); };
      el.textContent = '0'; requestAnimationFrame(contar);
      $('fin-datos').textContent = sacos + ' caramelos en el saco · ' + regalos.filter(Boolean).length + ' de 3 regalos';
      const fr = $('fin-regalos');
      fr.innerHTML = '';
      regalos.forEach((r, i) => {
        const im = document.createElement('img');
        im.src = SPR.regalos[i].img.toDataURL(); im.alt = 'Regalo de ' + REYES[i].nombre;
        im.title = im.alt;
        if (!r) im.className = 'falta';
        fr.appendChild(im);
      });
      $('fin-titulo').textContent = t.texto;
      const r = $('fin-reto');
      if (reto > 0) {
        r.textContent = puntos > reto ? '¡Reto superado! Tenías que pasar de ' + reto + '.' : 'Te han faltado ' + (reto - puntos + 1) + ' puntos para superar el reto.';
        r.classList.remove('oculto');
      } else r.classList.add('oculto');
      $('fin-record').textContent = puntos > anterior && anterior > 0 ? '¡Nuevo récord personal!' : (anterior ? 'Tu récord: ' + Math.max(anterior, puntos) + ' puntos' : '');
      mostrar('pantalla-fin');
    }, gano ? 600 : 300);
  }

  // ---------- Dibujo ----------
  const ESC = 1.12; // tamaño de los personajes respecto al dibujo original
  let patronPapel = null;
  function dibIcono(s, x, y, w) { // dibuja un recortable ajustando su margen
    const k = w / (s.w - 2 * s.pad);
    ctx.drawImage(s.img, x - s.pad * k, y - s.pad * k, s.w * k, s.h * k);
  }

  function dibujarCielo() {
    const g = ctx.createLinearGradient(0, 0, 0, vistaH);
    g.addColorStop(0, '#120e3a'); g.addColorStop(0.6, '#2c2170'); g.addColorStop(1, '#4b3184');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vistaW, vistaH);
    if (!patronPapel) patronPapel = ctx.createPattern(D.textura(), 'repeat');
    ctx.globalAlpha = 0.9; ctx.fillStyle = patronPapel; ctx.fillRect(0, 0, vistaW, vistaH); ctx.globalAlpha = 1;
    capas.puntos.forEach(s => {
      const a = 0.5 + 0.5 * Math.sin(reloj * 2 + s.f);
      ctx.fillStyle = 'rgba(255,250,220,' + (0.25 + a * 0.5) + ')';
      ctx.fillRect(s.x * vistaW, s.y * (oy + 240), s.r * 1.6, s.r * 1.6);
    });
    // estrellas de papel colgando de hilos, como en un teatrillo
    capas.estrellas.forEach((s, i) => {
      const x = ((s.x * vistaW * 1.3 - cam.x * 0.06) % (vistaW * 1.3) + vistaW * 1.3) % (vistaW * 1.3) - vistaW * 0.15;
      const ang = Math.sin(reloj * 1.2 + s.f) * 0.08;
      const largo = s.hilo + Math.max(0, oy - 40) * 0.6;
      const px = x + Math.sin(ang) * largo, py = Math.cos(ang) * largo;
      ctx.strokeStyle = 'rgba(230,220,200,.35)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(px, py); ctx.stroke();
      const st = SPR.estrella, e = s.e;
      ctx.save(); ctx.translate(px, py + st.h * e * 0.3); ctx.rotate(ang * 2 + Math.sin(reloj + i) * 0.1);
      ctx.drawImage(st.img, -st.w * e / 2, -st.h * e / 2, st.w * e, st.h * e); ctx.restore();
    });
    // Estrella de Oriente: cola de tiras de papel y la estrella colgada
    const ex = vistaW * 0.8 - (cam.x * 0.03) % 40, hilo = Math.max(40, oy + 40), ang = Math.sin(reloj * 0.9) * 0.05;
    const sx = ex + Math.sin(ang) * hilo, sy = Math.cos(ang) * hilo;
    ctx.strokeStyle = 'rgba(230,220,200,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ex, 0); ctx.lineTo(sx, sy); ctx.stroke();
    ['#fff3b8', '#f7d35a', '#f0b43a'].forEach((c, i) => {
      ctx.fillStyle = c; ctx.globalAlpha = 0.85 - i * 0.15;
      const o = (i - 1) * 9, ond = Math.sin(reloj * 2 + i) * 6;
      ctx.beginPath(); ctx.moveTo(sx - 4, sy + o - 3); ctx.quadraticCurveTo(sx - 80, sy + 30 + o + ond, sx - 170 + i * 12, sy + 62 + o);
      ctx.lineTo(sx - 160 + i * 12, sy + 70 + o); ctx.quadraticCurveTo(sx - 70, sy + 40 + o + ond, sx + 2, sy + o + 4); ctx.fill();
    });
    ctx.globalAlpha = 1;
    const sg = SPR.estrellaGrande;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang * 3);
    ctx.drawImage(sg.img, -sg.w / 2, -sg.h / 2, sg.w, sg.h); ctx.restore();
  }

  function capaRepetida(k, factor, y) {
    const desp = ((cam.x * factor) % k.w + k.w) % k.w;
    for (let x = -desp; x < vistaW; x += k.w) ctx.drawImage(k.c, x, y, k.w, k.h);
  }

  // Público en trozos: cada trozo alterna postura a su ritmo (la gente salta y saluda)
  function dibujarPublico(factor) {
    const A = capas.publico[0], B = capas.publico[1], tw = 128, esc = A.c.width / A.w;
    const desp = cam.x * factor;
    const i0 = Math.floor(desp / tw);
    for (let i = i0; i * tw - desp < vistaW; i++) {
      const tx = ((i % 8) + 8) % 8;
      const k = Math.sin(reloj * 3.2 + i * 1.7) > 0.35 ? B : A;
      const bote = k === B ? -1.5 : 0;
      ctx.drawImage(k.c, tx * tw * esc, 0, tw * esc, k.c.height, i * tw - desp, oy + bote, tw + 0.6, k.h);
    }
  }

  function dibujarProcesion() {
    const f = 0.68, base = oy + 13 * T - 52;
    const tren = [SPR.pajeSil, SPR.camello, SPR.pajeSil, SPR.camello2, SPR.pajeSil, SPR.camello];
    const largo = 1500, avance = reloj * 22;
    for (let r = -1; r < 3; r++) {
      tren.forEach((s, i) => {
        const x = r * largo + i * 95 + avance - cam.x * f + 300;
        const xm = ((x % (largo * 2)) + largo * 2) % (largo * 2) - largo * 0.5;
        if (xm < -100 || xm > vistaW + 100) return;
        const bote = Math.abs(Math.sin(reloj * 4 + i)) * 2;
        ctx.drawImage(s.img, xm, base - s.h + s.pad - bote, s.w, s.h);
      });
    }
  }

  function dibujarBanderolas() {
    const f = 0.58, sep = 560;
    const i0 = Math.floor(cam.x * f / sep) - 1;
    for (let i = i0; i < i0 + Math.ceil(vistaW / sep) + 3; i++) {
      const x1 = i * sep - cam.x * f, x2 = x1 + sep * 0.8, y1 = oy + 40, y2 = oy + 52;
      const mx = (x1 + x2) / 2, my = oy + 92;
      ctx.strokeStyle = 'rgba(240,230,210,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
      for (let t = 0.04; t < 0.98; t += 0.06) {
        const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
        const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
        const ond = Math.sin(reloj * 3 + t * 12 + i) * 0.25;
        ctx.save(); ctx.translate(px, py); ctx.rotate(ond);
        ctx.fillStyle = ['#e8343a', '#f5c542', '#2e9d6b', '#2f8fd8', '#fbf3df'][Math.floor(t * 16.7) % 5];
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(0, 13); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,250,235,.6)'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();
      }
    }
  }

  function farolas(f, cb) {
    const sep = 330;
    const i0 = Math.floor(cam.x * f / sep) - 1;
    for (let i = i0; i < i0 + Math.ceil(vistaW / sep) + 3; i++) cb(i * sep + 120 - cam.x * f, i);
  }

  function dibujarFondo() {
    capaRepetida(capas.lejos, 0.2, oy);
    capaRepetida(capas.cerca, 0.45, oy);
    dibujarBanderolas();
    dibujarProcesion();
    farolas(0.8, x => { const s = SPR.farola; ctx.drawImage(s.img, x - s.pad, oy + 13 * T - 150 - s.pad - 8, s.w, s.h); });
    dibujarPublico(0.8);
    // velo para que el fondo no compita con el juego
    ctx.fillStyle = 'rgba(18,12,48,.42)'; ctx.fillRect(0, 0, vistaW, oy + 13 * T);
    // pancartas de la marca colgadas en la calle
    const f = 0.45, sep = 700;
    const inicio = Math.floor((cam.x * f) / sep) - 1;
    for (let i = inicio; i < inicio + Math.ceil(vistaW / sep) + 3; i++) {
      const x = i * sep + 260 - cam.x * f;
      const y = oy + 92 + Math.sin(reloj * 1.3 + i) * 2;
      const mx = nivel.meta * T - cam.x;
      if (x + 220 > mx - 40 && x < mx + 240) continue;
      ctx.strokeStyle = 'rgba(235,225,205,.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - 120, y - 70); ctx.lineTo(x + 8, y + 4); ctx.moveTo(x + 202, y + 4); ctx.lineTo(x + 330, y - 70); ctx.stroke();
      ctx.save(); ctx.translate(x + 105, y + 27); ctx.rotate(Math.sin(reloj * 1.3 + i) * 0.015);
      ctx.drawImage(capas.pancarta.c, -105, -27, 210, 54); ctx.restore();
    }
    // luz cálida de las farolas
    ctx.globalCompositeOperation = 'lighter';
    farolas(0.8, (x, i) => {
      const lx = x + 15, ly = oy + 13 * T - 150 + 14, a = 0.32 + Math.sin(reloj * 5 + i * 3) * 0.03;
      const h = ctx.createRadialGradient(lx, ly, 4, lx, ly, 110);
      h.addColorStop(0, 'rgba(255,200,110,' + a + ')'); h.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = h; ctx.fillRect(lx - 110, ly - 110, 220, 220);
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  function sueloVariante(tx) { const h = (tx * 2654435761) >>> 0; const m = h % 13; return m === 3 ? 1 : m === 7 ? 2 : m === 10 ? 3 : 0; }

  function dibujarTiles() {
    const x0 = Math.max(0, Math.floor(cam.x / T)), x1 = Math.min(COLS - 1, Math.floor((cam.x + vistaW) / T) + 1);
    const brilla = Math.floor(reloj * 3) % 3 === 0 ? 1 : 0;
    // huecos de la calle: zanja de obras
    for (let tx = x0; tx <= x1; tx++) {
      if (mapa[13][tx] !== '.') continue;
      const gz = ctx.createLinearGradient(0, oy + 13 * T, 0, oy + ALTO);
      gz.addColorStop(0, '#2a1a3a'); gz.addColorStop(0.3, '#120a1e'); gz.addColorStop(1, '#05030c');
      ctx.fillStyle = gz; ctx.fillRect(tx * T - cam.x - 0.5, oy + 13 * T - 2, T + 1, 2 * T + 2 + Math.max(0, vistaH - oy - ALTO));
    }
    // sombra de los bloques (efecto de capas de cartulina)
    ctx.fillStyle = 'rgba(15,8,30,.38)';
    for (let ty = 0; ty < FILAS; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const c = mapa[ty][tx];
        if (c === '.' || c === '=' || c === '#') continue;
        if (c === 'o') ctx.fillRect(tx * T - cam.x + 4, oy + ty * T + 5, T, 10);
        else ctx.fillRect(tx * T - cam.x + 4, oy + ty * T + 5, T, T);
      }
    }
    for (let ty = 0; ty < FILAS; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const c = mapa[ty][tx];
        if (c === '.' || c === '=') continue;
        let s = null;
        if (c === '#') s = (ty === 13 || !solido(tx, ty - 1)) ? SPR.suelos[sueloVariante(tx)] : SPR.sueloFondo;
        else if (c === 'X') s = SPR.granito;
        else if (c === 'B') s = SPR.caja;
        else if (c === 'S' || c === 'M' || c === 'R') s = SPR.sorpresa[brilla];
        else if (c === 'U') s = SPR.usado;
        else if (c === 'o') s = SPR.tablon;
        if (!s) continue;
        const r = rebotes[tx + ',' + ty];
        const dy = r ? -Math.sin((0.15 - r) / 0.15 * Math.PI) * 8 : 0;
        ctx.drawImage(s.img, tx * T - cam.x, oy + ty * T + dy, s.w, s.h);
        if ((c === 'S' || c === 'M' || c === 'R') && Math.floor(reloj * 1.4 + tx * 0.37 + ty) % 4 === 0) {
          // destello sobre las cajas doradas
          const fx = tx * T - cam.x + 26, fy = oy + ty * T + 5 + dy, rr = 3 + Math.sin(reloj * 12) * 1.5;
          ctx.fillStyle = '#fffbe0';
          ctx.beginPath(); ctx.moveTo(fx, fy - rr * 2); ctx.lineTo(fx + rr * 0.5, fy); ctx.lineTo(fx, fy + rr * 2); ctx.lineTo(fx - rr * 0.5, fy); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(fx - rr * 2, fy); ctx.lineTo(fx, fy + rr * 0.5); ctx.lineTo(fx + rr * 2, fy); ctx.lineTo(fx, fy - rr * 0.5); ctx.closePath(); ctx.fill();
        }
      }
    }
    // vallas de obra en los bordes de los huecos, con su luz naranja
    for (let tx = x0 - 1; tx <= x1; tx++) {
      const aqui = celda(tx, 13), sig = celda(tx + 1, 13);
      let vx = null;
      if (aqui === '#' && sig === '.') vx = (tx + 1) * T - 30;
      else if (aqui === '.' && sig === '#') vx = (tx + 1) * T - 4;
      if (vx === null) continue;
      const s = SPR.vallaObra;
      ctx.drawImage(s.img, vx - cam.x - s.pad, oy + 13 * T - 34 - s.pad + 1, s.w, s.h);
      if (Math.floor(reloj * 2.5 + tx) % 2 === 0) {
        ctx.globalCompositeOperation = 'lighter';
        const lx = vx - cam.x + 17, ly = oy + 13 * T - 27;
        const h = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
        h.addColorStop(0, 'rgba(255,160,40,.8)'); h.addColorStop(1, 'rgba(255,120,0,0)');
        ctx.fillStyle = h; ctx.fillRect(lx - 26, ly - 26, 52, 52);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }

  function dibujarCarrozas() {
    carrozas.forEach(c => {
      const x = c.x - cam.x;
      if (x > vistaW + 60 || x + 236 < -60) return;
      const s = c.k.spr;
      // focos de colores que barren el cielo
      ctx.globalCompositeOperation = 'lighter';
      [[x + 14, -1], [x + 162, 1]].forEach((q, n) => {
        const ang = -Math.PI / 2 + q[1] * 0.35 + Math.sin(reloj * 0.9 + n * 2 + c.i) * 0.32;
        const ox = q[0], oyy = oy + c.y + 40, L = 330;
        const g = ctx.createLinearGradient(ox, oyy, ox + Math.cos(ang) * L, oyy + Math.sin(ang) * L);
        g.addColorStop(0, 'rgba(255,240,190,.32)'); g.addColorStop(1, 'rgba(255,240,190,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(ox, oyy);
        ctx.lineTo(ox + Math.cos(ang - 0.13) * L, oyy + Math.sin(ang - 0.13) * L);
        ctx.lineTo(ox + Math.cos(ang + 0.13) * L, oyy + Math.sin(ang + 0.13) * L); ctx.closePath(); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(s.img, x - s.pad + temblor(c.i) * 0.6, oy + c.y - s.pad + temblor(c.i + 9) * 0.4, s.w, s.h);
      // el Rey saludando
      const fr = c.k.frames[Math.floor(reloj * (c.alegria > 0 ? 14 : 6) + c.i * 2) % 6];
      ctx.drawImage(fr.img, c.rx - cam.x - 38 - fr.pad, oy + c.ry - 2 - 76 - fr.pad, fr.w, fr.h);
      // bombillas del arco que laten
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI + i * Math.PI / 10;
        const bx = x + 88 + Math.cos(a) * 74, by = oy + c.y + 46 + Math.sin(a) * 74;
        const al = 0.25 + 0.25 * Math.sin(reloj * 6 + i * 1.3);
        const h = ctx.createRadialGradient(bx, by, 1, bx, by, 13);
        h.addColorStop(0, 'rgba(255,220,140,' + al + ')'); h.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.fillStyle = h; ctx.fillRect(bx - 13, by - 13, 26, 26);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!c.cogido) {
        const r = c.regalo, fl = Math.sin(reloj * 3 + c.i) * 3;
        const cx = r.x + 15 - cam.x, cy = oy + r.y + 16 + fl;
        ctx.globalCompositeOperation = 'lighter';
        const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 44);
        halo.addColorStop(0, 'rgba(255,235,150,.75)'); halo.addColorStop(1, 'rgba(255,235,150,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        // rayos de papel girando detrás
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(reloj * 0.6);
        ctx.fillStyle = 'rgba(255,236,160,.5)';
        for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-5, -32); ctx.lineTo(5, -32); ctx.closePath(); ctx.fill(); }
        ctx.restore();
        const s2 = SPR.regalos[c.i];
        const bote = 1 + Math.sin(reloj * 6 + c.i) * 0.05;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(reloj * 2 + c.i) * 0.08); ctx.scale(bote, bote);
        ctx.drawImage(s2.img, -s2.w / 2, -s2.h / 2, s2.w, s2.h); ctx.restore();
      }
    });
  }

  // Temblor de animación fotograma a fotograma (12 por segundo), como en stop-motion
  function temblor(sem) { const q = Math.floor(reloj * 12) * 7919 + Math.floor(sem) * 104729; const h = Math.sin(q) * 43758.5453; return h - Math.floor(h) - 0.5; }
  function dibujarSprite(s, cx, pies, dir, ex, ey, rot) {
    ctx.save();
    const sem = (cx | 0) >> 5;
    ctx.translate(cx - cam.x + temblor(sem) * 0.8, oy + pies);
    ctx.rotate((rot || 0) + temblor(sem + 3) * 0.035);
    ctx.scale((dir < 0 ? -1 : 1) * ESC * (ex || 1), ESC * (ey || 1));
    ctx.drawImage(s.img, -s.w / 2, -s.h + s.pad, s.w, s.h);
    ctx.restore();
  }

  function dibujarEnemigos() {
    enemigos.forEach(e => {
      if (!e.activo || e.estado === 'muerta') return;
      if (e.x - cam.x > vistaW + 40 || e.x + e.w - cam.x < -40) return;
      const cx = e.x + e.w / 2, pies = e.y + e.h;
      let s, rot = 0;
      if (e.tipo === 'abuela') {
        const set = e.estado === 'huye' ? SPR.abuelaEnfado : SPR.abuela;
        const vel = e.estado === 'huye' ? 10 : 5;
        s = set[Math.floor(e.t * vel) % 2];
        rot = Math.sin(e.t * vel * Math.PI) * 0.06;
      } else {
        const p = PAJES[e.color];
        s = e.lanzo > 0 ? p.b : p.a;
        rot = e.suelo ? 0 : 0.08 * e.dir;
      }
      if (e.estado === 'pisada') {
        dibujarSprite(s, cx, pies + 1, e.dir, 1.15, 0.45);
        for (let i = 0; i < 3; i++) {
          const a = reloj * 6 + i * 2.1;
          ctx.fillStyle = '#ffe27a';
          ctx.fillRect(cx - cam.x + Math.cos(a) * 12 - 2, oy + e.y + e.h - 22 + Math.sin(a) * 4 - 2, 4, 4);
        }
      } else if (e.estado === 'volteada') {
        ctx.save(); ctx.translate(cx - cam.x, oy + e.y + e.h / 2); ctx.scale(e.dir * ESC, -ESC);
        ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore();
      } else {
        dibujarSprite(s, cx, pies + 2, e.dir, 1, 1, rot);
        if (e.botin > 0) { // el botín que lleva
          ctx.fillStyle = '#ffe27a'; ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(e.botin, cx - cam.x, oy + e.y - 14);
          dibIcono(SPR.caramelos[0], cx - cam.x - 9, oy + e.y - 11, 18);
        }
      }
    });
  }

  function dibujarJugador() {
    const j = jug;
    if (j.inv > 0 && estado === 'jugando' && Math.floor(j.inv * 14) % 2 === 0) return;
    const F = SPR.nino;
    let s, rot = 0;
    if (estado === 'muriendo') { s = F.dolor; rot = tMuerte * 4; }
    else if (j.fiesta) s = j.suelo ? F.fiesta : F.salto;
    else if (!j.suelo) s = j.vy < 0 ? F.salto : F.caida;
    else if (Math.abs(j.vx) > 10) { s = F.correr[Math.floor(j.paso / 15) % 4]; rot = Math.sin(j.paso / 15 * Math.PI / 2) * 0.05 * j.dir; }
    else s = F.quieto;
    // sombra en el suelo
    if (estado !== 'muriendo') {
      let ty = Math.floor((j.y + j.h) / T);
      while (ty < FILAS && !apoyo(Math.floor((j.x + j.w / 2) / T), ty)) ty++;
      if (ty < FILAS) {
        const d = clamp((ty * T - (j.y + j.h)) / 160, 0, 1);
        ctx.fillStyle = 'rgba(15,8,30,' + (0.3 * (1 - d)) + ')';
        ctx.beginPath(); ctx.ellipse(j.x + j.w / 2 - cam.x + 3, oy + ty * T + 2, 13 * (1 - d * 0.5), 3.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    dibujarSprite(s, j.x + j.w / 2 - j.dir * 1, j.y + j.h + 2, j.dir, j.sx, j.sy, rot);
  }

  function dibujarObjetos() {
    caramelos.forEach(c => {
      if (!c.vivo) return;
      const x = c.x - cam.x;
      if (x < -20 || x > vistaW + 20) return;
      const s = SPR.caramelos[c.tipo];
      const fl = Math.sin(reloj * 4 + c.x * 0.05) * 2;
      ctx.save(); ctx.translate(x, oy + c.y + fl); ctx.rotate(Math.sin(reloj * 3 + c.x) * 0.15);
      ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore();
    });
    objetos.forEach(o => {
      if (o.tipo === 'saltaCaramelo') {
        const s = SPR.caramelos[o.c];
        ctx.drawImage(s.img, o.x - cam.x - s.w / 2, oy + o.y - s.h / 2 - 8, s.w, s.h);
      } else if (o.tipo === 'roscon') {
        const s = SPR.roscon;
        ctx.drawImage(s.img, o.x - cam.x - 2 - s.pad, oy + o.y - 2 - s.pad, s.w, s.h);
      }
    });
    proyectiles.forEach(p => {
      const s = SPR.duro;
      ctx.save(); ctx.translate(p.x - cam.x, oy + p.y); ctx.rotate(p.t * 10);
      ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore();
    });
  }

  function dibujarMeta() {
    const x = nivel.meta * T - cam.x;
    if (x > vistaW + 10 || x + 200 < -10) return;
    ctx.drawImage(capas.meta.c, x, oy + 13 * T - 230, 200, 230);
  }

  // Confeti de papel que cae sin parar (en coordenadas de pantalla)
  let confeti = [], camAnt = 0;
  function dibujarConfeti(dt) {
    const n = estado === 'meta' ? 90 : 34;
    while (confeti.length < n) confeti.push({ x: Math.random() * vistaW, y: -Math.random() * vistaH, v: rand(25, 60), g: rand(0, 6), r: rand(2.5, 4.5), c: ['#e8343a', '#f5c542', '#2e9d6b', '#2f8fd8', '#ff8ac6', '#fbf3df'][Math.floor(Math.random() * 6)] });
    const dx = (cam.x - camAnt) * 1.1; camAnt = cam.x;
    confeti.forEach(p => {
      p.y += p.v * dt; p.g += dt * 3; p.x += Math.sin(p.g) * 12 * dt - dx;
      if (p.y > vistaH + 10) { p.y = -10; p.x = Math.random() * vistaW; }
      if (p.x < -10) p.x += vistaW + 20; else if (p.x > vistaW + 10) p.x -= vistaW + 20;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.g); ctx.scale(1, Math.cos(p.g * 1.7));
      ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); ctx.restore();
    });
    if (confeti.length > n) confeti.length = n;
  }

  function dibujarEfectos() {
    particulas.forEach(p => {
      ctx.globalAlpha = 1 - p.t / p.vida;
      ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x - cam.x, oy + p.y); ctx.rotate(p.t * 8);
      ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); ctx.restore();
    });
    ctx.globalAlpha = 1;
    fuegos.forEach(f => {
      const r = f.t * 70, a = Math.max(0, 1 - f.t / 1.4);
      ctx.globalAlpha = a; ctx.fillStyle = f.c;
      for (let i = 0; i < 14; i++) {
        const ang = i * Math.PI / 7;
        ctx.save(); ctx.translate(f.x - cam.x + Math.cos(ang) * r, oy + f.y + Math.sin(ang) * r + f.t * f.t * 20); ctx.rotate(ang + f.t * 5);
        ctx.fillRect(-3, -1.5, 6, 3); ctx.restore();
      }
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    textos.forEach(t => {
      const edad = 1.1 - t.vida, k = edad < 0.15 ? 1.5 - edad / 0.15 * 0.5 : 1;
      ctx.globalAlpha = Math.min(1, t.vida * 2);
      ctx.save(); ctx.translate(t.x - cam.x, oy + t.y); ctx.scale(k, k);
      ctx.font = '900 13px system-ui,sans-serif';
      const w = ctx.measureText(t.txt).width + 12;
      ctx.fillStyle = 'rgba(15,8,30,.35)'; D.rrect(ctx, -w / 2 + 2, -9 + 3, w, 18, 9); ctx.fill();
      const gp = ctx.createLinearGradient(0, -9, 0, 9); gp.addColorStop(0, '#fff6e0'); gp.addColorStop(1, '#e6cc98');
      ctx.fillStyle = gp; D.rrect(ctx, -w / 2, -9, w, 18, 9); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; D.rrect(ctx, -w / 2 + 6, -7, w - 12, 4, 2); ctx.fill();
      ctx.fillStyle = t.color === '#fff' ? '#4a2c18' : t.color === '#ffe27a' ? '#a8160f' : t.color === '#9dff8a' ? '#1f7a46' : '#b8202a';
      ctx.fillText(t.txt, 0, 1);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  let puntosVis = 0, popPuntos = 0;
  function dibujarHUD(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = Math.min(clamp(Math.min(cssW / 640, cssH / 360), 0.8, 1.35), (cssW - 112) / 380);
    if (puntos !== puntosVis) { popPuntos = 0.25; puntosVis = puntos; }
    popPuntos = Math.max(0, popPuntos - dt);
    const papelHUD = (x, y, w, h) => { // pastilla de plastilina
      const r = h / 2;
      ctx.fillStyle = 'rgba(10,5,25,.45)'; D.rrect(ctx, x + 2, y + 4, w, h, r); ctx.fill();
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#fff3d6'); g.addColorStop(0.55, '#f1dcae'); g.addColorStop(1, '#d9bb82');
      ctx.fillStyle = g; D.rrect(ctx, x, y, w, h, r); ctx.fill();
      ctx.fillStyle = patronPapel; D.rrect(ctx, x, y, w, h, r); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; D.rrect(ctx, x + r * 0.6, y + 3, w - r * 1.2, h * 0.22, h * 0.11); ctx.fill();
    };
    ctx.save(); ctx.translate(12, 10); ctx.scale(k, k);
    papelHUD(0, 0, 368, 36);
    let x = 10;
    const vis = Math.max(3, corazones);
    for (let i = 0; i < vis; i++) {
      if (i < corazones) dibIcono(SPR.corazon, x, 9, 20);
      else { ctx.globalAlpha = 0.25; dibIcono(SPR.corazon, x, 9, 20); ctx.globalAlpha = 1; }
      x += 23;
    }
    x += 6;
    dibIcono(SPR.caramelos[0], x, 11, 24); x += 29;
    ctx.fillStyle = '#4a2c18'; ctx.font = '900 16px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(String(sacos), x, 19); x += 36;
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = regalos[i] ? 1 : 0.25;
      dibIcono(SPR.regalos[i], x, 5, 22); x += 26;
    }
    ctx.globalAlpha = 1;
    x += 8;
    const kp = 1 + popPuntos * 1.2;
    ctx.save(); ctx.translate(x, 19); ctx.scale(kp, kp);
    ctx.fillStyle = '#a8160f'; ctx.fillText(String(puntos).padStart(5, '0'), 0, 0); ctx.restore();
    ctx.restore();
    ctx.save(); ctx.translate(cssW - 12, 56); ctx.scale(k, k);
    papelHUD(-96, 0, 96, 30);
    ctx.fillStyle = tiempo < 30 && estado === 'jugando' && Math.floor(reloj * 3) % 2 ? '#c81e2a' : '#4a2c18';
    ctx.font = '900 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Tiempo ' + Math.ceil(tiempo), -48, 16);
    ctx.restore();
  }

  function dibujarVineta() {
    const g = ctx.createRadialGradient(vistaW / 2, vistaH * 0.55, Math.min(vistaW, vistaH) * 0.35, vistaW / 2, vistaH * 0.55, Math.max(vistaW, vistaH) * 0.8);
    g.addColorStop(0, 'rgba(10,5,30,0)'); g.addColorStop(1, 'rgba(10,5,30,.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vistaW, vistaH);
  }

  function dibujar(dt) {
    ctx.setTransform(dpr * escala, 0, 0, dpr * escala, 0, 0);
    dibujarCielo();
    if (!nivel) return;
    dibujarFondo();
    dibujarMeta();
    dibujarCarrozas();
    dibujarTiles();
    if (oy + ALTO < vistaH) { // zona bajo el nivel (móvil en vertical)
      ctx.fillStyle = '#3e3a36'; ctx.fillRect(0, oy + ALTO, vistaW, vistaH - oy - ALTO);
      ctx.fillStyle = patronPapel; ctx.fillRect(0, oy + ALTO, vistaW, vistaH - oy - ALTO);
    }
    dibujarObjetos();
    dibujarEnemigos();
    dibujarJugador();
    dibujarEfectos();
    dibujarConfeti(dt);
    dibujarVineta();
    if (estado !== 'inicio') dibujarHUD(dt);
  }

  // ---------- Bucle ----------
  let ultimo = 0;
  function bucle(t) {
    let dt = Math.min(0.05, (t - ultimo) / 1000 || 0);
    ultimo = t;
    if (estado !== 'pausa') {
      const pasos = dt > 0.02 ? 3 : 2;
      for (let i = 0; i < pasos; i++) actualizar(dt / pasos);
    }
    dibujar(estado === 'pausa' ? 0 : dt);
    requestAnimationFrame(bucle);
  }

  // ---------- Controles ----------
  const TECLAS = {
    ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der',
    Space: 'salto', ArrowUp: 'salto', KeyW: 'salto', KeyZ: 'salto', KeyK: 'salto'
  };
  window.addEventListener('keydown', e => {
    const a = TECLAS[e.code];
    if (a) {
      e.preventDefault();
      if (estado === 'inicio' && a === 'salto' && !e.repeat) { jugar(); return; }
      if (a === 'salto' && !teclas.salto) saltoPulsado = true;
      teclas[a] = true;
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (estado === 'jugando') pausar(); else if (estado === 'pausa') seguir();
    } else if (e.code === 'Enter' && estado === 'pausa') seguir();
  });
  window.addEventListener('keyup', e => { const a = TECLAS[e.code]; if (a) teclas[a] = false; });

  function activarTactil() {
    if (tactil) return;
    tactil = true;
    document.body.classList.add('tactil');
    medir();
    if (estado === 'jugando') $('tactil').classList.remove('oculto');
  }
  if (('ontouchstart' in window) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) activarTactil();
  window.addEventListener('touchstart', activarTactil, { passive: true });

  // Cruceta: un solo panel; el lado se decide por la posición del dedo (se puede deslizar)
  const cruceta = $('cruceta');
  const dedosCruceta = new Map();
  function leerCruceta() {
    let izq = false, der = false;
    const r = cruceta.getBoundingClientRect(), medio = r.left + r.width / 2;
    dedosCruceta.forEach(x => { if (x < medio) izq = true; else der = true; });
    teclas.izq = izq; teclas.der = der;
    cruceta.querySelector('.izq').classList.toggle('activo', izq);
    cruceta.querySelector('.der').classList.toggle('activo', der);
  }
  cruceta.addEventListener('pointerdown', e => { e.preventDefault(); cruceta.setPointerCapture(e.pointerId); dedosCruceta.set(e.pointerId, e.clientX); leerCruceta(); });
  cruceta.addEventListener('pointermove', e => { if (dedosCruceta.has(e.pointerId)) { dedosCruceta.set(e.pointerId, e.clientX); leerCruceta(); } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => cruceta.addEventListener(ev, e => { dedosCruceta.delete(e.pointerId); leerCruceta(); }));

  const bSaltar = $('btn-saltar');
  const dedosSalto = new Set();
  bSaltar.addEventListener('pointerdown', e => {
    e.preventDefault(); bSaltar.setPointerCapture(e.pointerId);
    if (!dedosSalto.size) saltoPulsado = true;
    dedosSalto.add(e.pointerId); teclas.salto = true; bSaltar.classList.add('activo');
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => bSaltar.addEventListener(ev, e => {
    dedosSalto.delete(e.pointerId);
    if (!dedosSalto.size) { teclas.salto = false; bSaltar.classList.remove('activo'); }
  }));
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- Pantallas ----------
  function aviso(txt) {
    const a = $('aviso');
    a.textContent = txt; a.classList.add('visible');
    clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('visible'), 2600);
  }

  async function compartir() {
    const base = cfg.urlCompartir || (location.origin + location.pathname);
    const url = base + (base.indexOf('?') >= 0 ? '&' : '?') + 'reto=' + puntos;
    const t = tituloDe(puntos);
    const nr = regalos.filter(Boolean).length;
    const txt = '¡He hecho ' + puntos + ' puntos y he encontrado ' + nr + ' de 3 regalos en la Cabalgata de ' + cfg.empresa + '! Soy «' + t.texto + '». ¿Me superas?';
    if (navigator.share) {
      try { await navigator.share({ title: '¡Corre por la Cabalgata!', text: txt, url: url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(txt + ' ' + url);
      aviso('Enlace copiado. ¡Pégalo donde quieras para retar a otros!');
    } catch (e) {
      window.open('https://wa.me/?text=' + encodeURIComponent(txt + ' ' + url), '_blank', 'noopener');
    }
  }

  function prepararPantallas() {
    $('fel-titulo').textContent = cfg.felicitacionTitulo;
    $('fel-texto').textContent = cfg.felicitacionTexto || (cfg.empresa + ' te desea unos Felices Reyes.');
    document.querySelectorAll('.marca-nombre').forEach(e => { e.textContent = cfg.empresa; });
    document.documentElement.style.setProperty('--marca', cfg.colorMarca);
    document.documentElement.style.setProperty('--papel', 'url(' + D.textura().toDataURL() + ')');
    if (cfg.logo) {
      document.querySelectorAll('img.marca-logo').forEach(l => { l.src = cfg.logo; l.alt = cfg.empresa; l.classList.remove('oculto'); });
      document.querySelectorAll('.marca-nombre').forEach(e => e.classList.add('oculto'));
    }
    const iconos = {
      coronaGrande: SPR.coronaGrande, duro: SPR.duro, roscon: SPR.roscon, abuela: SPR.abuela[0], paje: PAJES[0].a,
      caramelo0: SPR.caramelos[0], caramelo2: SPR.caramelos[2],
      regalo0: SPR.regalos[0], regalo1: SPR.regalos[1], regalo2: SPR.regalos[2]
    };
    document.querySelectorAll('img[data-sprite]').forEach(im => {
      const s = iconos[im.dataset.sprite];
      if (s) im.src = s.img.toDataURL();
    });
  }

  function prepararInicio() {
    estado = 'inicio';
    preparar();
    actualizarCamara(0, true);
    const r = $('reto-inicio');
    if (reto > 0) { r.textContent = 'Te han retado: supera ' + reto + ' puntos.'; r.classList.remove('oculto'); }
    const m = mejor();
    $('record-inicio').textContent = m ? 'Tu récord: ' + m + ' puntos' : '';
    $('btn-pausa').classList.add('oculto');
    mostrar('pantalla-inicio');
  }

  function actualizarBotonSonido() { $('btn-sonido').classList.toggle('apagado', !Sonido.on); }

  $('btn-jugar').addEventListener('click', jugar);
  $('btn-otra').addEventListener('click', jugar);
  $('btn-seguir').addEventListener('click', seguir);
  $('btn-salir').addEventListener('click', prepararInicio);
  $('btn-pausa').addEventListener('click', pausar);
  $('btn-compartir').addEventListener('click', compartir);
  $('btn-sonido').addEventListener('click', () => {
    Sonido.on = !Sonido.on; guardar('plataformas_sonido', Sonido.on ? '1' : '0');
    Sonido.iniciar(); actualizarBotonSonido();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
  window.addEventListener('resize', medir);
  window.addEventListener('orientationchange', () => setTimeout(medir, 250));

  // ---------- Arranque ----------
  construirFondos();
  prepararPantallas();
  medir();
  actualizarBotonSonido();
  prepararInicio();
  // para las pruebas automáticas
  window.__juego = { estado: () => estado, jug: () => jug, teclas: teclas, saltar: () => { saltoPulsado = true; }, datos: () => ({ puntos: puntos, sacos: sacos, corazones: corazones, regalos: regalos.slice(), tiempo: tiempo }), irA: (tx, ty) => { jug.x = tx * T + 6; jug.y = (ty || 13) * T - jug.h; jug.vy = 0; jug.vx = 0; actualizarCamara(0, true); } };
  requestAnimationFrame(t => { ultimo = t; requestAnimationFrame(bucle); });
})();
