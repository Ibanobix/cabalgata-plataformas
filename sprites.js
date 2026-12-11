/* Dibujos del juego: todo se pinta con formas, sin emojis ni imágenes externas. */
(function () {
  'use strict';

  const S = 2; // resolución interna de los dibujos
  const TAU = Math.PI * 2;
  const TINTA = '#3d2418';

  function lienzo(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
    const g = c.getContext('2d');
    g.scale(S, S);
    g.lineJoin = 'round'; g.lineCap = 'round';
    return { c: c, g: g };
  }
  function spr(c) { return { img: c, w: c.width / S, h: c.height / S, pad: 0 }; }

  // ---------- Estilo recortable de papel ----------
  let texturaCanvas = null;
  function textura() {
    if (texturaCanvas) return texturaCanvas;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    let n = 12345; const r = () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
    // manchas suaves de amasado
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 256, rad = 8 + r() * 26, claro = r() < 0.5;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, claro ? 'rgba(255,255,255,.07)' : 'rgba(60,30,10,.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // huellas de dedo: grupos de arcos concéntricos
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = r() * 256, y = r() * 256, a0 = r() * TAU, ext = 1.6 + r() * 1.4;
      for (let k = 0; k < 7; k++) {
        g.strokeStyle = k % 2 ? 'rgba(255,255,255,.07)' : 'rgba(60,30,10,.07)'; g.lineWidth = 0.9;
        g.beginPath(); g.ellipse(x, y, 4 + k * 2.2, 3 + k * 1.7, a0, 0.2, 0.2 + ext); g.stroke();
      }
    }
    // motitas y rayitas de herramienta
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,' + (0.04 + r() * 0.05) + ')' : 'rgba(50,25,10,' + (0.03 + r() * 0.05) + ')';
      g.fillRect(r() * 256, r() * 256, 1 + r(), 1 + r());
    }
    texturaCanvas = c;
    return c;
  }
  // Silueta del dibujo engordada (el borde blanco del recorte)
  function silueta(img, ox, oy, w, h, b, color, ancho, alto) {
    const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
    const g = c.getContext('2d');
    const pasos = b > 0 ? 16 : 0;
    for (let i = 0; i < pasos; i++) { const a = i / pasos * TAU; g.drawImage(img, ox + Math.cos(a) * b, oy + Math.sin(a) * b, w, h); }
    g.drawImage(img, ox, oy, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, ancho, alto);
    return c;
  }
  function texturizar(g, w, h, fuerza) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = fuerza || 1;
    g.fillStyle = g.createPattern(textura(), 'repeat'); g.fillRect(0, 0, w, h);
    g.restore();
  }
  // Convierte un dibujo en recortable: borde de cartulina, sombra y textura
  function papel(s, o) {
    o = o || {};
    const b = o.borde === undefined ? 2 : o.borde, sombra = o.sombra !== false;
    const pad = Math.ceil(b + (sombra ? 7 : 0));
    const W = s.w + 2 * pad, H = s.h + 2 * pad;
    const c = document.createElement('canvas'); c.width = Math.ceil(W * S); c.height = Math.ceil(H * S);
    const g = c.getContext('2d');
    const sil = silueta(s.img, pad * S, pad * S, s.w * S, s.h * S, b * S, o.color || '#fbf3df', c.width, c.height);
    if (sombra) { g.shadowColor = o.colorSombra || 'rgba(25,12,40,.5)'; g.shadowBlur = 4 * S; g.shadowOffsetX = 2.5 * S; g.shadowOffsetY = 3.5 * S; }
    g.drawImage(sil, 0, 0);
    g.shadowColor = 'transparent';
    g.drawImage(s.img, pad * S, pad * S, s.w * S, s.h * S);
    texturizar(g, c.width, c.height);
    const r = spr(c); r.pad = pad; return r;
  }
  // Lo mismo para una capa de fondo completa (mismo tamaño, sin márgenes)
  function papelCapa(canvas, b, escala, sombra) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const g = c.getContext('2d');
    if (b > 0 || sombra) {
      const sil = silueta(canvas, 0, 0, canvas.width, canvas.height, b * escala, '#f6ecd4', c.width, c.height);
      if (sombra) { g.shadowColor = 'rgba(15,8,35,.55)'; g.shadowBlur = 6 * escala; g.shadowOffsetX = 3 * escala; g.shadowOffsetY = 4 * escala; }
      g.drawImage(sil, 0, 0); g.shadowColor = 'transparent';
    }
    g.drawImage(canvas, 0, 0);
    texturizar(g, c.width, c.height);
    return c;
  }
  // ---------- Estilo plastilina ----------
  function nuevo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // Luz o sombra difuminada por dentro del contorno (da volumen de plastilina)
  function bandaInterior(src, dx, dy, blur, color) {
    const W = src.width, H = src.height;
    const inv = nuevo(W, H), ig = inv.getContext('2d');
    ig.fillStyle = '#000'; ig.fillRect(0, 0, W, H);
    ig.globalCompositeOperation = 'destination-out'; ig.drawImage(src, 0, 0);
    const out = nuevo(W, H), og = out.getContext('2d');
    og.shadowColor = color; og.shadowBlur = blur; og.shadowOffsetX = W * 2 + dx; og.shadowOffsetY = dy;
    og.drawImage(inv, -W * 2, 0);
    og.shadowColor = 'transparent';
    og.globalCompositeOperation = 'destination-in'; og.drawImage(src, 0, 0);
    return out;
  }
  // Separa las piezas del muñeco: las líneas oscuras del dibujo hacen de juntas entre bolas de plastilina
  function mascaraPiezas(base) {
    const m = nuevo(base.width, base.height), g = m.getContext('2d');
    g.drawImage(base, 0, 0);
    const d = g.getImageData(0, 0, m.width, m.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const dr = p[i] - 61, dg = p[i + 1] - 36, db = p[i + 2] - 24;
      if (dr * dr + dg * dg + db * db < 2600) p[i + 3] = 0;
    }
    g.putImageData(d, 0, 0);
    return m;
  }
  function modelar(base, k, bisel, sombra, piezas) {
    texturizar(base.getContext('2d'), base.width, base.height);
    const b = bisel * k;
    const m = piezas === false ? base : mascaraPiezas(base);
    const luz = bandaInterior(m, b * 1.3, b * 1.3, b * 2.4, 'rgba(255,248,230,.45)');
    const osc = bandaInterior(m, -b * 1.4, -b * 1.4, b * 2.6, 'rgba(30,10,5,.6)');
    const bri = bandaInterior(m, b * 0.9, b * 0.9, b * 0.6, 'rgba(255,255,255,.3)');
    const c = nuevo(base.width, base.height), g = c.getContext('2d');
    if (sombra) { g.shadowColor = 'rgba(15,8,30,.55)'; g.shadowBlur = 5 * k; g.shadowOffsetX = 2 * k; g.shadowOffsetY = 4 * k; }
    g.drawImage(base, 0, 0); g.shadowColor = 'transparent';
    g.drawImage(osc, 0, 0); g.drawImage(luz, 0, 0); g.drawImage(bri, 0, 0);
    return c;
  }
  function arcilla(s, o) {
    o = o || {};
    const sombra = o.sombra !== false, bisel = o.bisel || 1.2;
    const pad = sombra ? 8 : 0;
    const base = nuevo(Math.ceil((s.w + 2 * pad) * S), Math.ceil((s.h + 2 * pad) * S));
    base.getContext('2d').drawImage(s.img, pad * S, pad * S, s.w * S, s.h * S);
    const r = spr(modelar(base, S, bisel, sombra)); r.pad = pad; return r;
  }
  function arcillaCapa(canvas, escala, sombra, bisel) {
    const base = nuevo(canvas.width, canvas.height);
    base.getContext('2d').drawImage(canvas, 0, 0);
    return modelar(base, escala, bisel || 2.4, sombra);
  }
  // Rectángulo con bordes de tijera (ligeramente irregulares)
  function corte(g, x, y, w, h, rnd, j) {
    j = j || 2.2;
    const p = [];
    const lado = (x1, y1, x2, y2) => {
      const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 14));
      for (let i = 0; i < n; i++) { const t = i / n; p.push([x1 + (x2 - x1) * t + (rnd() - 0.5) * j, y1 + (y2 - y1) * t + (rnd() - 0.5) * j]); }
    };
    lado(x, y, x + w, y); lado(x + w, y, x + w, y + h); lado(x + w, y + h, x, y + h); lado(x, y + h, x, y);
    g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath();
  }

  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function circulo(g, x, y, r, relleno, borde, grosor) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    if (relleno) { g.fillStyle = relleno; g.fill(); }
    if (borde) { g.lineWidth = grosor || 2; g.strokeStyle = borde; g.stroke(); }
  }
  function elipse(g, x, y, rx, ry, rot, relleno, borde, grosor) {
    g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (relleno) { g.fillStyle = relleno; g.fill(); }
    if (borde) { g.lineWidth = grosor || 2; g.strokeStyle = borde; g.stroke(); }
  }
  function trazo(g, puntos, relleno, borde, grosor, cerrar) {
    g.beginPath();
    puntos.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    if (cerrar !== false) g.closePath();
    if (relleno) { g.fillStyle = relleno; g.fill(); }
    if (borde) { g.lineWidth = grosor || 2; g.strokeStyle = borde; g.stroke(); }
  }
  function linea(g, x1, y1, x2, y2, color, grosor) {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
    g.lineWidth = grosor; g.strokeStyle = color; g.stroke();
  }
  function brillo(g, x, y, rx, ry, rot, a) {
    elipse(g, x, y, rx, ry, rot, 'rgba(255,255,255,' + (a || 0.55) + ')');
  }
  // Pierna o brazo desde (x,y) con un ángulo respecto a la vertical (positivo = hacia delante)
  function extremidad(g, x, y, ang, largo, color, grosor) {
    const ex = x + Math.sin(ang) * largo, ey = y + Math.cos(ang) * largo;
    linea(g, x, y, ex, ey, TINTA, grosor + 2.4);
    linea(g, x, y, ex, ey, color, grosor);
    return [ex, ey];
  }

  // ---------- Protagonista: niño de perfil mirando a la derecha ----------
  // pose: piernas [delante, detrás], brazos [delante, detrás] en radianes
  function nino(pose, marca, opts) {
    opts = opts || {};
    const { c, g } = lienzo(40, 48);
    const piel = '#ffd8b0', abrigo = '#2f8fd8', abrigoOsc = '#1f6aa8', panta = '#2c3e6b', rojo = '#e8343a';
    // brazo de detrás
    extremidad(g, 19, 25, pose.br[1], 9, abrigoOsc, 4.2);
    // pierna de detrás
    let p = extremidad(g, 19, 35, pose.pi[1], 9, '#22315a', 4.6);
    elipse(g, p[0] + 1.6, p[1] + 0.6, 3.6, 2.2, 0, '#2a1a12', TINTA, 1.2);
    // saco de caramelos a la espalda con la marca
    elipse(g, 9.5, 27, 7, 8.6, -0.15, marca, TINTA, 1.8);
    g.fillStyle = '#ffd23f'; g.font = '900 9px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('T', 9.5, 28);
    linea(g, 8, 19, 10, 18, TINTA, 2.2);
    // cuerpo
    rrect(g, 12.5, 20, 14, 16, 5); g.fillStyle = abrigo; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    linea(g, 13, 25, 14, 33, 'rgba(0,0,0,.15)', 2);
    circulo(g, 23, 27, 1.1, '#ffd23f'); circulo(g, 23, 31, 1.1, '#ffd23f');
    // pierna de delante
    p = extremidad(g, 20, 35, pose.pi[0], 9, panta, 4.6);
    elipse(g, p[0] + 1.6, p[1] + 0.6, 3.8, 2.3, 0, '#3a2418', TINTA, 1.2);
    // bufanda con la punta al viento
    trazo(g, [[13, 21], [6, opts.viento ? 19 : 25], [5, opts.viento ? 22 : 28], [13, 24]], rojo, TINTA, 1.4);
    rrect(g, 12, 18.5, 14, 5, 2.5); g.fillStyle = rojo; g.fill(); g.lineWidth = 1.4; g.strokeStyle = TINTA; g.stroke();
    // cabeza
    circulo(g, 20.5, 11.5, 8.5, piel, TINTA, 2);
    if (opts.dolor) {
      linea(g, 22.5, 10, 25.5, 13, TINTA, 1.4); linea(g, 25.5, 10, 22.5, 13, TINTA, 1.4);
      circulo(g, 25, 16, 1.6, '#7a2a1a');
    } else {
      circulo(g, 24.5, 11.2, 1.25, TINTA); circulo(g, 24.9, 10.7, 0.45, '#fff');
      g.beginPath(); g.arc(25, 13.6, 2.4, 0.1 * Math.PI, 0.75 * Math.PI); g.lineWidth = 1.3; g.strokeStyle = TINTA; g.stroke();
    }
    elipse(g, 21.5, 14.5, 2.2, 1.3, 0, 'rgba(255,110,110,.5)');
    elipse(g, 29, 12.2, 1.2, 1.4, 0, piel, TINTA, 1.1); // nariz
    circulo(g, 16, 12, 2, piel, TINTA, 1.2); // oreja
    // gorro de lana
    g.beginPath(); g.moveTo(12, 7.5); g.quadraticCurveTo(13, 0.8, 21, 1); g.quadraticCurveTo(28.5, 1.5, 28.8, 7); g.closePath();
    g.fillStyle = rojo; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    rrect(g, 11.2, 5.4, 18.6, 3.6, 1.8); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.3; g.stroke();
    circulo(g, opts.viento ? 9.5 : 12.5, opts.viento ? 3 : 2.8, 2.6, '#fff', TINTA, 1.3);
    // brazo de delante
    p = extremidad(g, 21, 24.5, pose.br[0], 9, abrigo, 4.2);
    circulo(g, p[0], p[1], 2.4, piel, TINTA, 1.2);
    return spr(c);
  }

  function framesNino(marca) {
    const f = (pi, br, o) => nino({ pi: pi, br: br }, marca, o);
    return {
      quieto: f([0.08, -0.08], [-0.15, 0.15]),
      correr: [
        f([0.75, -0.6], [-0.7, 0.7], { viento: true }),
        f([0.25, -0.15], [-0.25, 0.25], { viento: true }),
        f([-0.6, 0.75], [0.7, -0.7], { viento: true }),
        f([-0.15, 0.25], [0.25, -0.25], { viento: true })
      ],
      salto: f([0.9, -0.4], [-2.6, -0.4], { viento: true }),
      caida: f([0.4, -0.2], [-1.9, 1.2]),
      dolor: f([0.5, -0.5], [-2.3, 2.3], { dolor: true }),
      fiesta: f([0.1, -0.1], [-2.8, -2.6])
    };
  }

  // ---------- Abuela que roba caramelos (de perfil, mirando a la derecha) ----------
  function abuela(fase, enfado) {
    const { c, g } = lienzo(40, 46);
    const abrigo = '#7b4fa8', medias = '#d8b08a', piel = '#f7cfa6';
    const a = fase ? 0.35 : -0.35;
    // piernas
    let p = extremidad(g, 18, 36, -a, 7, medias, 4);
    elipse(g, p[0] + 1.5, p[1] + 1, 3.6, 2, 0, '#222', TINTA, 1.1);
    p = extremidad(g, 22, 36, a, 7, medias, 4);
    elipse(g, p[0] + 1.5, p[1] + 1, 3.6, 2, 0, '#222', TINTA, 1.1);
    // abrigo largo, algo encorvada
    trazo(g, [[13, 38], [15, 19], [26, 18], [30, 38]], abrigo, TINTA, 2);
    g.fillStyle = '#ffd23f'; [24, 29, 34].forEach(y => circulo(g, 27, y, 1.2, '#ffd23f'));
    rrect(g, 14, 16, 13, 5, 2.5); g.fillStyle = '#2e9d6b'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = TINTA; g.stroke();
    // cabeza
    circulo(g, 13.5, 6, 4.2, '#cfd3da', TINTA, 1.4); // moño
    circulo(g, 21, 10, 8, piel, TINTA, 2);
    g.beginPath(); g.arc(20.5, 9, 8.4, Math.PI * 0.95, Math.PI * 1.75); g.lineWidth = 4.5; g.strokeStyle = '#cfd3da'; g.stroke();
    circulo(g, 25, 9.5, 3, 'rgba(200,230,255,.5)', TINTA, 1.2); // gafas
    circulo(g, 25.5, 9.6, 1, TINTA);
    if (enfado) linea(g, 22.5, 5.5, 27.5, 7, TINTA, 1.4);
    elipse(g, 29.4, 11.4, 1.8, 2.1, 0, piel, TINTA, 1.1);
    g.beginPath(); g.arc(26, 15, 2.3, 1.15 * Math.PI, 1.9 * Math.PI, enfado ? false : true);
    g.lineWidth = 1.3; g.strokeStyle = TINTA; g.stroke();
    // brazo con el bolso, que se balancea
    const ab = fase ? 0.5 : 0.2;
    extremidad(g, 22, 21, -0.1 + ab, 9, abrigo, 4);
    const bx = 22 + Math.sin(-0.1 + ab) * 9, by = 21 + Math.cos(-0.1 + ab) * 9;
    circulo(g, bx, by, 2.2, piel, TINTA, 1.1);
    g.beginPath(); g.arc(bx + 1, by + 4, 3.5, Math.PI, 0); g.lineWidth = 1.4; g.strokeStyle = TINTA; g.stroke();
    rrect(g, bx - 4, by + 4, 11, 8, 2.5); g.fillStyle = '#c2272d'; g.fill(); g.lineWidth = 1.5; g.stroke();
    circulo(g, bx + 1.5, by + 6.5, 1, '#ffd23f');
    return spr(c);
  }

  // ---------- Paje de los Reyes (de perfil, mirando a la derecha) ----------
  function paje(c1, c2, piel, lanza) {
    const { c, g } = lienzo(42, 50);
    // piernas con mallas de dos colores y zapato de punta
    let p = extremidad(g, 18, 36, -0.12, 9, c2, 4.2);
    trazo(g, [[p[0] - 2.5, p[1] - 1], [p[0] + 6, p[1] + 0.5], [p[0] - 2.5, p[1] + 2]], '#3a2418', TINTA, 1.1);
    p = extremidad(g, 22, 36, 0.12, 9, c1, 4.2);
    trazo(g, [[p[0] - 2.5, p[1] - 1], [p[0] + 6, p[1] + 0.5], [p[0] - 2.5, p[1] + 2]], '#3a2418', TINTA, 1.1);
    // saco de caramelos detrás
    elipse(g, 10, 29, 6, 7, 0.2, '#e6d3a3', TINTA, 1.6);
    circulo(g, 9, 23, 1.6, '#ff5fa8'); circulo(g, 12, 22.6, 1.6, '#ffd23f');
    // túnica de dos colores con cinturón dorado
    trazo(g, [[13, 38], [15, 20], [20.5, 20], [20.5, 38]], c1, TINTA, 2);
    trazo(g, [[20.5, 38], [20.5, 20], [26, 20], [28, 38]], c2, TINTA, 2);
    g.fillStyle = '#ffd23f'; g.fillRect(14.2, 29, 13.5, 2.6);
    g.strokeStyle = TINTA; g.lineWidth = 1; g.strokeRect(14.2, 29, 13.5, 2.6);
    for (let x = 15; x < 28; x += 3.3) trazo(g, [[x, 38], [x + 1.6, 41], [x + 3.3, 38]], x % 2 > 1 ? c1 : c2, TINTA, 1);
    // cabeza
    circulo(g, 22, 12, 7.5, piel, TINTA, 2);
    circulo(g, 25.8, 11.6, 1.2, TINTA); circulo(g, 26.1, 11.1, 0.45, '#fff');
    g.beginPath(); g.arc(25.5, 14, 2.4, 0.1 * Math.PI, 0.8 * Math.PI); g.lineWidth = 1.3; g.strokeStyle = TINTA; g.stroke();
    elipse(g, 29.6, 12.6, 1.4, 1.6, 0, piel, TINTA, 1);
    // gorro con pluma
    g.beginPath(); g.moveTo(14, 9); g.quadraticCurveTo(15, 2, 23, 2.5); g.quadraticCurveTo(31, 3.5, 30, 8.5); g.closePath();
    g.fillStyle = c1; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    rrect(g, 13.5, 7, 17.5, 3.2, 1.6); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 1.2; g.stroke();
    g.beginPath(); g.moveTo(16, 4); g.quadraticCurveTo(8, -1, 4, 3); g.quadraticCurveTo(10, 3, 16, 6);
    g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = TINTA; g.stroke();
    // brazo: en alto al lanzar
    p = extremidad(g, 23, 23, lanza ? -2.6 : 0.5, 9, c2, 4);
    circulo(g, p[0], p[1], 2.3, piel, TINTA, 1.1);
    if (!lanza) { circulo(g, p[0] + 1.5, p[1] + 2, 2.6, '#fff', '#6e0b12', 1); }
    return spr(c);
  }

  // ---------- Golosinas y objetos ----------
  function caramelo(color, raya) {
    const { c, g } = lienzo(26, 16);
    trazo(g, [[7, 8], [1, 3], [3, 8], [1, 13]], '#fff', color, 1.4);
    trazo(g, [[19, 8], [25, 3], [23, 8], [25, 13]], '#fff', color, 1.4);
    elipse(g, 13, 8, 7.5, 6, 0, color, TINTA, 1.6);
    g.save(); g.beginPath(); g.ellipse(13, 8, 6.8, 5.3, 0, 0, TAU); g.clip();
    g.strokeStyle = raya; g.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(10 + i * 5, 1); g.lineTo(16 + i * 5, 15); g.stroke(); }
    g.restore();
    brillo(g, 10.5, 5.5, 2.6, 1.2, -0.3, 0.7);
    return spr(c);
  }

  function duro() {
    const { c, g } = lienzo(20, 20), cx = 10, cy = 10, r = 7;
    circulo(g, cx, cy, r + 2.5, 'rgba(255,40,40,.3)');
    circulo(g, cx, cy, r, '#fff');
    g.fillStyle = '#d61f2c';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + Math.PI / 6); g.closePath(); g.fill();
    }
    circulo(g, cx, cy, r, null, '#6e0b12', 1.6);
    brillo(g, cx - 2.4, cy - 3, 2, 1, -0.6, 0.8);
    return spr(c);
  }

  function roscon() {
    const { c, g } = lienzo(34, 22);
    elipse(g, 17, 12, 15, 8.5, 0, '#d98b3a', TINTA, 2);
    elipse(g, 17, 11, 13, 6.5, 0, '#e8a453');
    elipse(g, 17, 12, 5.5, 2.6, 0, '#7a4a1f', TINTA, 1.4);
    // azúcar
    g.fillStyle = '#fff';
    [[7, 9], [11, 6.5], [23, 6.5], [27, 9], [9, 14], [25, 14], [17, 5.5]].forEach(q => g.fillRect(q[0], q[1], 1.8, 1.4));
    // fruta escarchada
    [[10, 8, '#e8343a'], [17, 7, '#2e9d6b'], [24, 8, '#f0a020'], [13, 15, '#2e9d6b'], [21, 15.5, '#e8343a']].forEach(q => elipse(g, q[0], q[1], 2.4, 1.5, 0.3, q[2], TINTA, 0.8));
    return spr(c);
  }

  function regalo(caja, cinta) {
    const { c, g } = lienzo(30, 32);
    rrect(g, 3, 12, 24, 18, 3); g.fillStyle = caja; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    rrect(g, 1.5, 8, 27, 7, 2.5); g.fill(); g.stroke();
    g.fillStyle = cinta; g.fillRect(12.5, 8, 5, 22);
    g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeRect(12.5, 8, 5, 22);
    elipse(g, 10, 5, 5, 3, -0.5, cinta, TINTA, 1.3);
    elipse(g, 20, 5, 5, 3, 0.5, cinta, TINTA, 1.3);
    circulo(g, 15, 7, 2.3, cinta, TINTA, 1.1);
    brillo(g, 7, 18, 1.6, 4, 0, 0.35);
    return spr(c);
  }

  function corazon(lleno) {
    const { c, g } = lienzo(24, 22);
    g.beginPath();
    g.moveTo(12, 20); g.bezierCurveTo(2, 13, 0, 7, 3, 4); g.bezierCurveTo(6, 0, 11, 2, 12, 6);
    g.bezierCurveTo(13, 2, 18, 0, 21, 4); g.bezierCurveTo(24, 7, 22, 13, 12, 20); g.closePath();
    g.fillStyle = lleno ? '#ff3b55' : 'rgba(20,15,50,.55)'; g.fill();
    g.lineWidth = 2; g.strokeStyle = lleno ? '#8a0f22' : 'rgba(255,255,255,.6)'; g.stroke();
    if (lleno) brillo(g, 7, 7, 2.5, 1.5, -0.6, 0.7);
    return spr(c);
  }

  function corona(w) {
    w = w || 40;
    const h = w * 0.75;
    const { c, g } = lienzo(w, h);
    const k = w / 40;
    g.scale(k, k);
    const gr = g.createLinearGradient(0, 0, 0, 30);
    gr.addColorStop(0, '#fff09a'); gr.addColorStop(1, '#e0a020');
    trazo(g, [[4, 26], [3, 8], [12, 17], [20, 3], [28, 17], [37, 8], [36, 26]], gr, '#8a5a00', 2);
    rrect(g, 4, 23, 32, 6, 2); g.fillStyle = '#f2b730'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#8a5a00'; g.stroke();
    circulo(g, 20, 17, 2.6, '#e8343a', '#8a1218', 1);
    circulo(g, 11, 22, 1.8, '#2e9d6b'); circulo(g, 29, 22, 1.8, '#2f8fd8');
    [[3, 8], [20, 3], [37, 8]].forEach(p => circulo(g, p[0], p[1], 2.4, '#fff4b0', '#8a5a00', 1));
    return spr(c);
  }

  // ---------- Bloques del nivel (32x32) ----------
  function bloqueSuelo(superior, variante) {
    const { c, g } = lienzo(32, 32);
    g.fillStyle = '#8d8478'; g.fillRect(0, 0, 32, 32);
    // adoquines
    g.strokeStyle = '#5d564d'; g.lineWidth = 1.4;
    for (let f = 0; f < 4; f++) {
      const y = f * 8, off = f % 2 ? 8 : 0;
      linea(g, 0, y, 32, y, '#5d564d', 1.4);
      for (let x = off; x <= 32; x += 16) linea(g, x, y, x, y + 8, '#5d564d', 1.4);
    }
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let f = 0; f < 4; f++) for (let x = (f % 2 ? 8 : 0); x < 32; x += 16) g.fillRect(x + 1.5, f * 8 + 1.5, 12, 2);
    if (superior) {
      g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, 32, 6);
      g.fillStyle = '#e6e0d2'; g.fillRect(0, 0, 32, 2);
      linea(g, 0, 6, 32, 6, '#4e483f', 1.6);
      linea(g, 16, 0, 16, 6, '#a39a8a', 1);
      if (variante === 1) { // tapa de alcantarilla
        elipse(g, 16, 18, 10, 6.5, 0, '#5d5650', TINTA, 1.4);
        g.save(); g.beginPath(); g.ellipse(16, 18, 9, 5.5, 0, 0, TAU); g.clip();
        g.strokeStyle = '#3e3833'; g.lineWidth = 1;
        for (let i = 6; i < 28; i += 3) linea(g, i, 10, i, 26, '#3e3833', 1);
        g.restore();
      } else if (variante === 2) { // envoltorio de caramelo pisado
        trazo(g, [[8, 17], [5, 14], [6, 18], [5, 21]], '#ff8ac6');
        trazo(g, [[18, 17], [21, 14], [20, 18], [21, 21]], '#ff8ac6');
        elipse(g, 13, 17.5, 5, 3, 0.1, '#ff5fa8', TINTA, 1);
      } else if (variante === 3) { // estrella pintada con tiza
        const q = [];
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; q.push([16 + Math.cos(a) * r, 19 + Math.sin(a) * r * 0.7]); }
        trazo(g, q, null, 'rgba(255,240,200,.7)', 1.2);
      }
    } else {
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 32, 32);
    }
    return spr(c);
  }

  function bloqueGranito() {
    const { c, g } = lienzo(32, 32);
    g.fillStyle = '#a8a2b8'; g.fillRect(0, 0, 32, 32);
    trazo(g, [[0, 0], [32, 0], [28, 4], [4, 4]], '#d4d0e0');
    trazo(g, [[0, 0], [4, 4], [4, 28], [0, 32]], '#c2bdd0');
    trazo(g, [[32, 0], [32, 32], [28, 28], [28, 4]], '#7c7590');
    trazo(g, [[0, 32], [32, 32], [28, 28], [4, 28]], '#686180');
    g.strokeStyle = '#3d3852'; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, 30.5, 30.5);
    g.fillStyle = 'rgba(60,55,80,.35)';
    [[10, 11], [19, 16], [13, 21], [22, 9]].forEach(p => g.fillRect(p[0], p[1], 2, 2));
    return spr(c);
  }

  function bloqueCaja() {
    const { c, g } = lienzo(32, 32);
    g.fillStyle = '#c98f52'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#b07a42'; g.fillRect(0, 0, 32, 4); g.fillRect(0, 28, 32, 4);
    g.fillStyle = '#e8c48a'; g.fillRect(13, 0, 6, 32); // cinta de embalar
    g.strokeStyle = '#6e4620'; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, 30.5, 30.5);
    linea(g, 4, 16, 10, 16, '#8a5a2a', 1.2); linea(g, 22, 12, 28, 12, '#8a5a2a', 1.2);
    // flecha "este lado arriba"
    trazo(g, [[24, 24], [24, 19], [22, 21]], null, '#6e4620', 1.2, false);
    return spr(c);
  }

  function bloqueSorpresa(fase) {
    const { c, g } = lienzo(32, 32);
    const gr = g.createLinearGradient(0, 0, 32, 32);
    gr.addColorStop(0, fase ? '#ffe680' : '#ffd84a'); gr.addColorStop(1, fase ? '#f0a51c' : '#d98a10');
    rrect(g, 1, 1, 30, 30, 4); g.fillStyle = gr; g.fill(); g.lineWidth = 2; g.strokeStyle = '#7a4a00'; g.stroke();
    // lazo rojo en cruz
    g.fillStyle = '#e8343a'; g.fillRect(13, 1.5, 6, 29); g.fillRect(1.5, 13, 29, 6);
    g.strokeStyle = '#8a1218'; g.lineWidth = 1; g.strokeRect(13, 1.5, 6, 29); g.strokeRect(1.5, 13, 29, 6);
    // estrellita
    const p = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.4 : 5.6; p.push([16 + Math.cos(a) * r, 16 + Math.sin(a) * r]); }
    trazo(g, p, '#fff4b0', '#8a5a00', 1);
    if (fase) { brillo(g, 7, 6, 3, 1.4, -0.6, 0.9); brillo(g, 25, 26, 1.6, 1, -0.6, 0.8); }
    else brillo(g, 7, 6, 2.4, 1.1, -0.6, 0.6);
    return spr(c);
  }

  function bloqueUsado() {
    const { c, g } = lienzo(32, 32);
    rrect(g, 1, 1, 30, 30, 4); g.fillStyle = '#9a6a3a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#4e2e10'; g.stroke();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(13, 1.5, 6, 29); g.fillRect(1.5, 13, 29, 6);
    [[5, 5], [27, 5], [5, 27], [27, 27]].forEach(q => circulo(g, q[0], q[1], 1.5, '#4e2e10'));
    return spr(c);
  }

  function bloqueTablon() {
    const { c, g } = lienzo(32, 14);
    rrect(g, 0.5, 1, 31, 9, 2); g.fillStyle = '#b5713a'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#5a3412'; g.stroke();
    linea(g, 2, 4, 30, 4, 'rgba(255,255,255,.25)', 1.2);
    linea(g, 6, 7, 12, 7, '#7a4a20', 1); linea(g, 18, 6, 27, 6, '#7a4a20', 1);
    circulo(g, 4, 5.5, 1, '#3a2010'); circulo(g, 28, 5.5, 1, '#3a2010');
    linea(g, 6, 10, 9, 14, '#5a3412', 2); linea(g, 26, 10, 23, 14, '#5a3412', 2);
    return spr(c);
  }

  function farola() {
    const { c, g } = lienzo(30, 150);
    rrect(g, 12, 30, 6, 116, 2); g.fillStyle = '#2b2a3a'; g.fill();
    rrect(g, 7, 140, 16, 8, 2); g.fill();
    g.strokeStyle = '#2b2a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(15, 32); g.quadraticCurveTo(15, 20, 24, 18); g.stroke();
    trazo(g, [[4, 14], [26, 14], [22, 30], [8, 30]], '#ffe7a3', '#2b2a3a', 2);
    trazo(g, [[2, 14], [15, 4], [28, 14]], '#2b2a3a');
    circulo(g, 15, 3, 2.5, '#2b2a3a');
    linea(g, 15, 14, 15, 30, '#2b2a3a', 1.2);
    // lazo rojo de Navidad
    trazo(g, [[15, 60], [8, 55], [8, 65]], '#d8263a'); trazo(g, [[15, 60], [22, 55], [22, 65]], '#d8263a');
    trazo(g, [[14, 61], [11, 74], [14, 72]], '#b81d30'); trazo(g, [[16, 61], [19, 74], [16, 72]], '#b81d30');
    circulo(g, 15, 60, 2.4, '#f5c542');
    return spr(c);
  }

  function vallaObra() {
    const { c, g } = lienzo(34, 34);
    linea(g, 5, 12, 5, 33, '#555', 2.5); linea(g, 29, 12, 29, 33, '#555', 2.5);
    rrect(g, 1, 12, 32, 10, 1.5); g.fillStyle = '#fff'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#e8343a';
    for (let x = -10; x < 40; x += 10) trazo(g, [[x, 22], [x + 5, 22], [x + 15, 12], [x + 10, 12]], '#e8343a');
    g.restore();
    rrect(g, 1, 12, 32, 10, 1.5); g.lineWidth = 1.3; g.strokeStyle = TINTA; g.stroke();
    circulo(g, 17, 7, 4.2, '#ff9a1f', TINTA, 1.3); brillo(g, 15.5, 5.5, 1.5, 1, -0.5, 0.8);
    linea(g, 17, 11, 17, 12, TINTA, 2);
    return spr(c);
  }

  function estrellaColgante(r, color) {
    const { c, g } = lienzo(r * 2 + 4, r * 2 + 4);
    const q = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; q.push([r + 2 + Math.cos(a) * rr, r + 2 + Math.sin(a) * rr]); }
    trazo(g, q, color || '#f7d35a', 'rgba(120,80,0,.5)', 1);
    trazo(g, q.slice(0, 6).concat([[r + 2, r + 2]]), 'rgba(255,255,255,.18)');
    return spr(c);
  }

  // Siluetas de la cabalgata que pasa por la calle de atrás
  function siluetaCamello(color, linterna) {
    const { c, g } = lienzo(80, 76);
    g.fillStyle = color; g.strokeStyle = color;
    g.beginPath();
    g.moveTo(10, 52); g.quadraticCurveTo(8, 40, 16, 38); g.quadraticCurveTo(21, 22, 28, 36); g.quadraticCurveTo(35, 20, 43, 36);
    g.quadraticCurveTo(50, 36, 52, 42); g.lineTo(58, 26); g.quadraticCurveTo(62, 20, 70, 22); g.lineTo(72, 28); g.lineTo(62, 30); g.lineTo(56, 50);
    g.quadraticCurveTo(30, 58, 10, 52); g.fill();
    [14, 20, 42, 48].forEach(x => g.fillRect(x, 50, 4.5, 24));
    // jinete
    circulo(g, 33, 12, 5.5, color);
    rrect(g, 27, 16, 12, 20, 4); g.fill();
    trazo(g, [[28, 8], [28, 2], [31, 5], [33, 0], [35, 5], [38, 2], [38, 8]], color);
    if (linterna) { linea(g, 37, 20, 46, 10, color, 2.5); circulo(g, 47, 12, 3.4, '#ffd36b'); }
    return spr(c);
  }
  function siluetaPaje(color) {
    const { c, g } = lienzo(30, 60);
    g.fillStyle = color;
    circulo(g, 14, 9, 5.5, color);
    trazo(g, [[8, 7], [12, 2], [21, 4], [20, 8]], color);
    trazo(g, [[8, 16], [20, 16], [23, 40], [5, 40]], color);
    g.fillRect(8, 40, 4, 18); g.fillRect(15, 40, 4, 18);
    linea(g, 20, 20, 26, 6, color, 2.4);
    circulo(g, 26, 4, 3, '#ffd36b');
    return spr(c);
  }

  // ---------- Carroza (sin el Rey, que se dibuja aparte para que salude) ----------
  // Ancho 176. El suelo de la carroza está en y=40; las ruedas tocan el suelo en y=136.
  function carroza(c1, c2, nombre) {
    const { c, g } = lienzo(176, 138);
    const P = 40;
    // arco decorativo con bombillas
    g.strokeStyle = '#f5c542'; g.lineWidth = 5;
    g.beginPath(); g.arc(88, P + 6, 74, Math.PI, 0); g.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + i * Math.PI / 10;
      circulo(g, 88 + Math.cos(a) * 74, P + 6 + Math.sin(a) * 74, 4, i % 2 ? '#fff4b0' : '#ff8a3d');
    }
    // trono
    rrect(g, 64, P - 34, 48, 36, 8); g.fillStyle = c2; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    rrect(g, 71, P - 27, 34, 30, 6); g.fillStyle = 'rgba(0,0,0,.2)'; g.fill();
    // plataforma
    rrect(g, 4, P, 168, 58, 10); g.fillStyle = c1; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    const gr = g.createLinearGradient(0, P, 0, P + 58);
    gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.3)');
    rrect(g, 4, P, 168, 58, 10); g.fillStyle = gr; g.fill();
    // borde dorado del suelo de la carroza
    rrect(g, 2, P - 3, 172, 8, 4); g.fillStyle = '#f5c542'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#8a5a00'; g.stroke();
    // faldón
    g.fillStyle = c2;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(14.5 + i * 21, P + 56, 10.5, 0, Math.PI); g.fill(); }
    // nombre
    g.fillStyle = '#fff'; g.font = '900 17px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(nombre.toUpperCase(), 88, P + 28);
    g.fillText(nombre.toUpperCase(), 88, P + 28);
    // estrellas doradas
    [[22, P + 28], [154, P + 28]].forEach(q => {
      const p = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; p.push([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r]); }
      trazo(g, p, '#ffd23f', '#8a5a00', 1);
    });
    // ruedas
    [36, 140].forEach(x => {
      circulo(g, x, 120, 16, '#1c1c22', '#000', 2);
      circulo(g, x, 120, 9, '#c9a227');
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; linea(g, x, 120, x + Math.cos(a) * 13, 120 + Math.sin(a) * 13, '#c9a227', 2); }
      circulo(g, x, 120, 3.5, '#7a5a10');
    });
    return spr(c);
  }

  // Rey Mago sentado en su trono, saludando. (x, y) = centro del asiento.
  function rey(ctx, k, x, y, tiempo, alegre) {
    ctx.save(); ctx.translate(x - 90, y - 66);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(78, 36); ctx.lineTo(102, 36); ctx.lineTo(110, 66); ctx.lineTo(70, 66); ctx.closePath();
    ctx.fillStyle = k.capa; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = TINTA; ctx.stroke();
    rrect(ctx, 77, 36, 26, 30, 8); ctx.fillStyle = k.manto; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(88, 38, 4, 28);
    ctx.lineWidth = 5; ctx.strokeStyle = k.manto;
    ctx.beginPath(); ctx.moveTo(80, 42); ctx.lineTo(76, 56); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(74, 60, 7, 6, 0, 0, TAU); ctx.fillStyle = '#c98a4b'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = TINTA; ctx.stroke();
    ctx.beginPath(); ctx.arc(90, 26, 10, 0, TAU); ctx.fillStyle = k.piel; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = TINTA; ctx.stroke();
    ctx.beginPath();
    if (k.barbaLarga) { ctx.moveTo(81, 28); ctx.quadraticCurveTo(82, 50, 90, 54); ctx.quadraticCurveTo(98, 50, 99, 28); ctx.quadraticCurveTo(90, 36, 81, 28); }
    else { ctx.moveTo(81, 28); ctx.quadraticCurveTo(83, 41, 90, 42); ctx.quadraticCurveTo(97, 41, 99, 28); ctx.quadraticCurveTo(90, 35, 81, 28); }
    ctx.fillStyle = k.barba; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = TINTA; ctx.stroke();
    ctx.fillStyle = TINTA;
    ctx.beginPath(); ctx.arc(86.5, 24.5, 1.3, 0, TAU); ctx.arc(93.5, 24.5, 1.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(90, 29, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.lineWidth = 1.4; ctx.strokeStyle = k.barbaLarga ? '#8a6a5a' : '#fff'; ctx.stroke();
    ctx.drawImage(k.corona.img, 78, 4, 24, 18);
    const ang = -1.55 + Math.sin(tiempo * (alegre ? 14 : 6)) * 0.45;
    const hx = 101 + Math.cos(ang) * 17, hy = 42 + Math.sin(ang) * 17;
    ctx.lineWidth = 5.5; ctx.strokeStyle = k.manto;
    ctx.beginPath(); ctx.moveTo(100, 42); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = TINTA;
    ctx.beginPath(); ctx.arc(hx, hy, 3.6, 0, TAU); ctx.fillStyle = k.piel; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ---------- Público ----------
  const PIELES = ['#ffd8b0', '#f1c08e', '#d9a066', '#a86f45', '#7a4a2a'];
  const PELOS = ['#3a2418', '#1c1c1c', '#7a4a1f', '#d9a441', '#9aa0a8', '#b0462a'];
  const ROPAS = ['#e8343a', '#2f8fd8', '#2e9d6b', '#f0a020', '#7b4fa8', '#e2589b', '#3c4a6b'];
  function persona(g, x, y, esc, rnd, fase) {
    const pick = a => a[Math.floor(rnd() * a.length)];
    g.save(); g.translate(x, y); g.scale(esc, esc);
    rrect(g, -11, 6, 22, 24, 8); g.fillStyle = pick(ROPAS); g.fill(); g.lineWidth = 1.5; g.strokeStyle = TINTA; g.stroke();
    const piel = pick(PIELES);
    circulo(g, 0, 0, 8, piel, TINTA, 1.5);
    circulo(g, -2.8, 0, 1, TINTA); circulo(g, 2.8, 0, 1, TINTA);
    g.beginPath(); g.arc(0, 2, 2.6, 0.2 * Math.PI, 0.8 * Math.PI); g.lineWidth = 1.1; g.stroke();
    const t = rnd();
    if (t < 0.3) {
      g.beginPath(); g.arc(0, -1, 8.4, Math.PI, 0); g.closePath(); g.fillStyle = pick(ROPAS); g.fill(); g.lineWidth = 1.5; g.stroke();
      circulo(g, 0, -9.5, 2.4, '#fff', TINTA, 1);
    } else if (t < 0.45) {
      trazo(g, [[-7, -5], [-7, -11], [-3.5, -7], [0, -12], [3.5, -7], [7, -11], [7, -5]], '#ffd23f', '#8a5a00', 1.2);
    } else {
      g.beginPath(); g.arc(0, -1, 8.6, Math.PI * 1.02, Math.PI * 1.98); g.lineWidth = 4; g.strokeStyle = pick(PELOS); g.stroke();
    }
    let brazo = rnd() < 0.4;
    const lado = rnd() < 0.5 ? -1 : 1;
    if (fase) brazo = !brazo;
    if (brazo) {
      g.lineWidth = 3.5; g.strokeStyle = TINTA;
      g.beginPath(); g.moveTo(lado * 9, 10); g.lineTo(lado * 15, -8); g.stroke();
      circulo(g, lado * 15, -9, 2.6, piel, TINTA, 1);
    }
    g.restore();
  }

  function construir(marca) {
    return {
      nino: framesNino(marca),
      abuela: [abuela(0), abuela(1)], abuelaEnfado: [abuela(0, true), abuela(1, true)],
      caramelos: [caramelo('#ff5fa8', '#ffe36b'), caramelo('#2e9d6b', '#fff'), caramelo('#f0a020', '#e8343a'), caramelo('#2f8fd8', '#fff')],
      duro: duro(), roscon: roscon(),
      regalos: [regalo('#c9302c', '#ffd23f'), regalo('#23805a', '#ffd23f'), regalo('#6a3fb5', '#ffd23f')],
      corazon: corazon(true), corazonVacio: corazon(false),
      corona: corona(40), coronaGrande: corona(90),
      suelos: [bloqueSuelo(true, 0), bloqueSuelo(true, 1), bloqueSuelo(true, 2), bloqueSuelo(true, 3)],
      farola: farola(), vallaObra: vallaObra(),
      estrella: estrellaColgante(9), estrellaGrande: estrellaColgante(20, '#fff1a8'),
      camello: siluetaCamello('#3b2a6e', true), camello2: siluetaCamello('#3b2a6e', false), pajeSil: siluetaPaje('#3b2a6e'),
      suelo: bloqueSuelo(true), sueloFondo: bloqueSuelo(false), granito: bloqueGranito(), caja: bloqueCaja(),
      sorpresa: [bloqueSorpresa(0), bloqueSorpresa(1)], usado: bloqueUsado(), tablon: bloqueTablon()
    };
  }

  window.CabalgataDibujos = {
    construir: construir, paje: paje, carroza: carroza, rey: rey, persona: persona,
    papel: papel, papelCapa: papelCapa, arcilla: arcilla, arcillaCapa: arcillaCapa, corte: corte, textura: textura, lienzo: lienzo, spr: spr, S: S,
    rrect: rrect, circulo: circulo, trazo: trazo, linea: linea, TINTA: TINTA
  };
})();
