// ===== Crear video con los SKU elegidos (Difundir → Redes y videos) =====
// Tres pasos: elegir productos, revisar pantallas, video listo. Arma un MP4 vertical (1080 × 1920) en el
// navegador, con las fotos y los datos del catálogo. No guarda nada: los cambios de texto o de foto valen
// solo para el video. Se carga recién al entrar a la pantalla (abrirVideoSkus en index.html).
const CVD = (() => {
  const W = 1080, H = 1920, FPS = 30, APERTURA = 2.6, PANTALLA = 3.4, CIERRE = 3.2, MAX_PANTALLAS = 12, POR_VEZ = 48;
  const V = '#3D2B4E', GRIS = '#5B4B69', ORO = '#F5D470', CREMA = '#FFF9EC', FONDO = '#F5F3EF', LINEA = '#D9D0E0';
  const TIT = "'Young Serif', Georgia, serif", TXT = "'Figtree', 'Work Sans', Arial, sans-serif";
  // color del paño, color del título y dibujo de cada pantalla (visual comercial)
  const COLORES = [['#137F8C', '#fff', 'cuad'], ['#D9583B', '#fff', 'raya'], ['#34508F', '#fff', 'flor'], ['#B8436A', '#fff', 'punto'], ['#3D6B5C', '#fff', 'raya'], ['#F2B63C', V, 'flor'], ['#6B4A8E', '#fff', 'cuad'], ['#B23A48', '#fff', 'punto']];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = id => document.getElementById(id);
  const nuevo = () => ({ paso: 1, sel: [], grupos: [], armado: false, q: '', cat: -1, ver: POR_VEZ, visual: 'comercial', titulo: '', frase: '', tituloMio: false, fraseMia: false, med: true, comp: true, precio: false, abierto: null });
  let S = nuevo(), blobUrl = null, archivo = null, generando = false, cancelar = false, repro = 0, uid = 0;

  // ---------- datos del catálogo ----------
  // las tildes que suelen faltar en el catálogo (solo para mostrar: no cambia el producto)
  const TILDES = { algodon: 'algodón', poliester: 'poliéster', fantasia: 'fantasía', sabana: 'sábana', sabanas: 'sábanas', bano: 'baño', toallon: 'toallón', edredon: 'edredón', pique: 'piqué', manteleria: 'mantelería', acrilico: 'acrílico', plastico: 'plástico', plastica: 'plástica', futbol: 'fútbol', corazon: 'corazón', rapido: 'rápido', seduccion: 'seducción', sillon: 'sillón', colchon: 'colchón' };
  const tildar = t => String(t || '').replace(/[a-záéíóúñ]+/gi, w => { const r = TILDES[w.toLowerCase()]; if(!r) return w; return w === w.toUpperCase() ? r.toUpperCase() : w[0] === w[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r; });
  const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
  const nombreCat = ci => mayus(tildar(String((CATALOGO[ci] || {}).categoria || '').split('/')[0].trim().toLowerCase()));
  function composicion(p){
    const t = tildar(String(p.composicion || '').trim()); if(!t || /^[—-]+$/.test(t)) return '';
    return t.replace(/\s+—\s+/g, ' · ').replace(/(\d+)\s*(?:grs?\.?|gramos)(?![a-z])/gi, '$1 g').replace(/(\d+\s?%)\s+([A-ZÁÉÍÓÚ])/g, (m, a, b) => a + ' ' + b.toLowerCase()).replace(/([a-záéíóú])\s+(\d+\s?%)/g, '$1 · $2');
  }
  function medidas(vars){
    let L = tildar(medidasCortas({ nombre: '', composicion: '', variantes: vars })).split(' • ').filter(Boolean);
    const plaza = /^(\d½|\d) ?plazas?|^(twin|full|queen|king)\b/i;
    if(L.length > 1 && L.every(x => plaza.test(x))){
      L = [...new Set(L.map(x => x.replace(/\s*\d+(?:[.,]\d+)?×.*$/, '').replace(/\s+size\b/i, '').toLowerCase().replace(/^[a-z]/, c => c.toUpperCase())))];
      if(L.length > 2) L = L.map(x => x.replace(/\s*plazas?/i, ''));
    }
    return L.join(' · ').replace(/×/g, ' × ');
  }
  function precioDe(p, vars){
    const n = vars.map(v => parsePrice(v.precio)).filter(x => x > 0).sort((a, b) => a - b);
    return n.length ? (n[n.length - 1] > n[0] ? 'Desde ' : '') + formatPrice(Math.round(n[0])) + sufijoPrecio(p) : '';
  }
  const variantesDe = it => it.p.variantes.filter(v => it.skus.includes(String(v.sku)));
  // textos de un producto en el video: los escritos a mano ganan sobre los del catálogo
  function textos(it){
    const vs = variantesDe(it), m = it.mio || {};
    return { n: m.n != null ? m.n : tildar(it.p.nombre), c: S.comp ? (m.c != null ? m.c : composicion(it.p)) : '', m: S.med ? (m.m != null ? m.m : medidas(vs)) : '', $: S.precio ? precioDe(it.p, vs) : '' };
  }
  function fotosDe(it){
    const L = []; it.skus.forEach(s => (fotosSku[String(s).toUpperCase()] || []).forEach(f => { if(!L.includes(f)) L.push(f); }));
    imagenesEfectivas(it.ci, it.pi, it.p).forEach(f => { if(!L.includes(f)) L.push(f); }); return L;
  }
  const fotoDe = it => it.foto || fotosDe(it)[0] || '';

  // ---------- fotos: carga y recorte del blanco que sobra ----------
  const FOTOS = new Map();
  function foto(src){
    if(!src) return null; let f = FOTOS.get(src);
    if(!f){ f = { ok: false, caja: null }; FOTOS.set(src, f); const im = new Image(); f.im = im;
      f.lista = new Promise(res => { im.onload = () => { try{ f.caja = recorte(im); } catch(e){ f.caja = [0, 0, im.naturalWidth, im.naturalHeight]; } f.ok = im.naturalWidth > 0; res(); }; im.onerror = () => res(); }); im.src = src; }
    return f;
  }
  function recorte(im){
    const e = Math.min(1, 400 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * e)), h = Math.max(1, Math.round(im.naturalHeight * e));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data; let a = w, b = h, r = -1, s = -1;
    for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const o = (j * w + i) * 4; if(Math.min(d[o], d[o + 1], d[o + 2]) < 232){ if(i < a) a = i; if(i > r) r = i; if(j < b) b = j; if(j > s) s = j; } }
    if(r < a) return [0, 0, im.naturalWidth, im.naturalHeight];
    const X = Math.max(0, Math.floor((a - 1) / e)), Y = Math.max(0, Math.floor((b - 1) / e));
    return [X, Y, Math.min(im.naturalWidth - X, Math.ceil((r - a + 3) / e)), Math.min(im.naturalHeight - Y, Math.ceil((s - b + 3) / e))];
  }
  const itemsVideo = () => S.grupos.flatMap(g => g.items);
  const esperarFotos = () => Promise.all([foto('logo-video.png'), ...itemsVideo().map(it => foto(fotoDe(it)))].filter(Boolean).map(f => f.lista));

  // ---------- dibujo ----------
  let g = null; // contexto del canvas en uso
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pr = (t, a, d) => 1 - Math.pow(1 - cl((t - a) / d), 3), io = v => { v = cl(v); return v * v * (3 - 2 * v); };
  const pop = v => { v = cl(v); return 1 + 2.3 * Math.pow(v - 1, 3) + 1.3 * Math.pow(v - 1, 2); };
  const con = (a, f) => { g.save(); g.globalAlpha *= cl(a); f(); g.restore(); };
  const fnt = (z, w, f) => `${w} ${z}px ${f}`;
  const ancho = (s, z, w, f) => { g.font = fnt(z, w, f); return g.measureText(s).width; };
  function T(s, x, y, z, col, w = 400, f = TXT, a = 'left'){ g.font = fnt(z, w, f); g.fillStyle = col; g.textAlign = a; g.fillText(s, x, y); }
  function TA(s, x, y, z, col, w, f, a, mx){ while(z > 16 && ancho(s, z, w, f) > mx) z -= 2; T(s, x, y, z, col, w, f, a); }
  function caja(x, y, w, h, r, col){ g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = col; g.fill(); }
  function borde(x, y, w, h, r){ g.strokeStyle = LINEA; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); }
  // reparte un texto en renglones: primero achica la letra hasta zMin; si no entra, usa hasta "max" renglones
  function renglones(s, z, zMin, w, mx, max){
    s = String(s || '').trim(); if(!s) return { L: [], z: 0 };
    for(let n = 1; n <= max; n++) for(let q = z; q >= zMin; q -= 2){
      const P = s.replace(/ · /g, '\u00a0· ').replace(/ × /g, '\u00a0×\u00a0').split(/ +/), L = [''];  let bien = true;
      for(const p of P){ const j = L[L.length - 1], x = j ? j + ' ' + p : p; if(ancho(x, q, w, TXT) <= mx) L[L.length - 1] = x; else if(!j){ bien = false; break; } else { L.push(p); if(ancho(p, q, w, TXT) > mx){ bien = false; break; } } if(L.length > n){ bien = false; break; } }
      if(bien) return { L, z: q };
    }
    let q = zMin, x = s; while(x.length > 3 && ancho(x + '…', q, w, TXT) > mx) x = x.slice(0, -1); return { L: [x + '…'], z: q };
  }
  function dibFoto(src, x, y, w, h, max = 1.7){
    const f = foto(src); if(!f || !f.ok) return; const [a, b, cw, ch] = f.caja, e = Math.min(w / cw, h / ch, max), w2 = cw * e, h2 = ch * e;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(f.im, a, b, cw, ch, x + (w - w2) / 2, y + (h - h2) / 2, w2, h2);
  }
  function logo(x, y, w){ const f = foto('logo-video.png'); if(f && f.ok){ g.imageSmoothingQuality = 'high'; g.drawImage(f.im, x, y, w, w * f.im.naturalHeight / f.im.naturalWidth); } return f && f.ok ? w * f.im.naturalHeight / f.im.naturalWidth : 0; }
  // celdas de una pantalla según cuántos productos lleva
  function celdas(n, x, y, w, h, s){ const a = (w - s) / 2, b = (h - s) / 2;
    if(n <= 1) return [[x, y, w, h]]; if(n === 2) return [[x, y, w, b], [x, y + b + s, w, b]];
    if(n === 3) return [[x, y, a, b], [x + a + s, y, a, b], [x, y + b + s, w, b]];
    return [[x, y, a, b], [x + a + s, y, a, b], [x, y + b + s, a, b], [x + a + s, y + b + s, a, b]]; }
  // foto arriba y textos abajo, dentro de una celda
  function ficha(it, x, y, w, h, izq){
    const t = textos(it), p = izq ? 28 : 22, mx = w - p * 2, gr = w > 700 ? 1.2 : 1, B = [];
    const add = (s, z, zm, peso, col, max) => { const r = renglones(s, Math.round(z * gr), Math.round(zm * gr), peso, mx, max); if(r.L.length) B.push({ ...r, peso, col }); };
    add(t.n, izq ? 38 : 44, 34, 800, V, 2); add(t.c, izq ? 31 : 34, 28, izq ? 500 : 600, GRIS, 2); add(t.m, izq ? 35 : 40, 30, izq ? 700 : 800, V, 2); add(t.$, izq ? 38 : 44, 32, 800, izq ? V : '#B23A48', 1);
    let alto = 0; B.forEach((b, i) => { b.a = b.L.length * b.z * 1.12; alto += b.a + (i ? 10 : 0); });
    dibFoto(fotoDe(it), x + p, y + 24, w - p * 2, h - alto - 24 - 22 - 24);
    let yy = y + h - 24 - alto; B.forEach((b, i) => { if(i) yy += 10; b.L.forEach(l => { T(l, izq ? x + p : x + w / 2, yy + b.z * .88, b.z, b.col, b.peso, TXT, izq ? 'left' : 'center'); yy += b.z * 1.12; }); });
  }
  // título de la apertura: un renglón si entra con letra de zUno o más; si no, dos renglones parejos
  function tituloEn2(z, mx, zUno){
    const s = S.titulo.trim(), P = s.split(/\s+/).filter(Boolean), a = ancho(s, 100, 400, TIT) || 1, uno = Math.min(z, Math.floor(mx / a * 100));
    if(P.length < 2 || (zUno && uno >= zUno)) return [[s], uno];
    let L = null, d = 1e9; for(let i = 1; i < P.length; i++){ const A = P.slice(0, i).join(' '), B = P.slice(i).join(' '), q = Math.max(ancho(A, 100, 400, TIT), ancho(B, 100, 400, TIT)); if(q < d){ d = q; L = [A, B]; } }
    return [L, Math.min(z, Math.floor(mx / d * 100))];
  }
  // --- comercial
  function motivo(mo, x, y, w, h, m){ g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)';
    if(mo === 'cuad'){ for(let i = x - 120 + m % 120; i < x + w; i += 120) g.fillRect(i, y, 60, h); for(let j = y - 120; j < y + h; j += 120) g.fillRect(x, j, w, 60); }
    else if(mo === 'raya'){ for(let i = x - 160 + m % 160; i < x + w; i += 160){ g.fillRect(i, y, 70, h); g.fillRect(i + 92, y, 10, h); g.fillRect(i + 132, y, 10, h); } }
    else if(mo === 'punto'){ for(let j = 0; j < h / 70 + 1; j++) for(let i = -1; i < w / 90 + 1; i++){ g.beginPath(); g.arc(x + i * 90 + (j % 2) * 45 + m % 90, y + j * 70, 15, 0, 7); g.fill(); } }
    else for(let j = 0; j < h / 150 + 1; j++) for(let i = -1; i < w / 190 + 1; i++){ const cx = x + i * 190 + (j % 2) * 95 + m % 190, cy = y + j * 150 + 30; for(let k = 0; k < 6; k++){ g.beginPath(); g.ellipse(cx + 26 * Math.cos(k * 1.047), cy + 26 * Math.sin(k * 1.047), 20, 13, k * 1.047, 0, 7); g.fill(); } g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill(); }
    g.restore(); }
  function pano(h, col, mo, t){ const hw = 108, r = hw / 2, wv = i => 7 * Math.sin(t * 2.2 + i * .7), forma = () => { g.beginPath(); g.moveTo(0, -20); g.lineTo(0, h); for(let i = 0; i < W / hw; i++) g.ellipse(i * hw + r, h, r, 34 + wv(i) * .5, 0, Math.PI, 0, true); g.lineTo(W, -20); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(30,15,40,.38)'; g.shadowBlur = 30; g.shadowOffsetY = 12; forma(); g.fillStyle = col; g.fill(); g.restore();
    g.save(); forma(); g.clip(); motivo(mo, 0, -10, W, h + 70, t * 8); g.restore();
    g.save(); g.setLineDash([14, 10]); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); for(let i = 0; i < W / hw; i++){ g.moveTo(i * hw + 5, h - 14); g.ellipse(i * hw + r, h - 14, r - 5, 30 + wv(i) * .5, 0, Math.PI, 0, true); } g.stroke(); g.restore(); }
  function marca(){ const f = foto('logo-video.png'); if(!f || !f.ok) return; const w = 236, h = w * f.im.naturalHeight / f.im.naturalWidth; caja(W / 2 - w / 2 - 26, 42, w + 52, h + 28, 26, CREMA); logo(W / 2 - w / 2, 56, w); }
  const colorDe = n => COLORES[(S.grupos[n] || { color: 0 }).color % COLORES.length];
  function aperturaC(t){ const [col, , mo] = colorDe(0); g.fillStyle = CREMA; g.fillRect(0, 0, W, H); const L = portada(), d = APERTURA / L.length, k = Math.min(L.length - 1, Math.floor(t / d)), p = pop((t - k * d) / .4);
    if(L.length){ g.save(); g.translate(540, 1270); g.scale(.8 + .2 * p, .8 + .2 * p); caja(-450, -470, 900, 940, 60, '#fff'); dibFoto(fotoDe(L[k]), -410, -430, 820, 860, 2.4); g.restore(); }
    pano(560, col, mo, t); marca(); const c = colorDe(0)[1]; const [R, z] = tituloEn2(190, 960, 92), z2 = R.length > 1 ? Math.min(z, 124) : z; R.forEach((s, i) => T(s, 540, R.length > 1 ? 318 + i * 112 : 384, z2, c, 400, TIT, 'center')); TA(S.frase, 540, 508, 64, c === V ? V : ORO, 800, TXT, 'center', 940); }
  function pantallaC(n, t){ const G = S.grupos[n], [col, tx, mo] = colorDe(n); g.fillStyle = CREMA; g.fillRect(0, 0, W, H);
    celdas(G.items.length, 34, 396, 1012, 1476, 20).forEach(([x, y, w, h], i) => { if(!G.items[i]) return; const p = pr(t, .02 + i * .13, .5), dx = (1 - p) * (i % 2 ? 1 : -1) * 1100; caja(x + dx, y, w, h, 36, '#fff'); ficha(G.items[i], x + dx, y, w, h, false); });
    pano(-60 + 390 * pr(t, -.12, .5), col, mo, t); marca(); con(pr(t, .12, .35), () => TA(G.titulo, 540, 298, 108, tx, 400, TIT, 'center', 960)); }
  function cierreC(t){ const a = colorDe(0), b = COLORES[(S.grupos[0].color + 1) % COLORES.length]; g.fillStyle = a[0]; g.fillRect(0, 0, W, H); motivo('cuad', 0, 0, W, H, t * 8); const p = pr(t, 0, .45), d = 60 * (1 - p);
    con(p, () => { g.save(); g.shadowColor = 'rgba(20,20,40,.35)'; g.shadowBlur = 40; caja(70, 360 + d, 940, 1180, 56, CREMA); g.restore(); logo(170, 430 + d, 740); TA(fraseCierre(), 540, 850, 58, V, 700, TXT, 'center', 860); });
    con(pr(t, .3, .35), () => { caja(120, 920, 840, 165, 83, ORO); T('WhatsApp', 176, 1020, 44, V, 700); T('11 7363-4464', 904, 1027, 68, V, 800, TXT, 'right'); });
    con(pr(t, .45, .35), () => ['onlinetextil.com.ar', 'Paso 540, CABA', 'Envíos a todo el país'].forEach((s, i) => T(s, 540, 1190 + i * 76, 48, V, i ? 500 : 800, TXT, 'center')));
    pano(190, b[0], 'cuad', t); }
  // --- institucional
  function cabecera(n, t){ g.fillStyle = FONDO; g.fillRect(0, 0, W, H); logo(76, 84, 300); const N = S.grupos.length, q = (920 - (N - 1) * 14) / N; for(let i = 0; i < N; i++){ const x = 80 + i * (q + 14), f = i < n ? 1 : i === n ? cl(t / PANTALLA) : 0; caja(x, 236, q, 8, 4, LINEA); if(f > .02) caja(x, 236, q * f, 8, 4, V); } }
  function pie(){ g.fillStyle = V; g.fillRect(0, 1790, W, 130); T('onlinetextil.com.ar', 80, 1868, 40, '#fff', 700); T('WhatsApp 11 7363-4464', 1000, 1868, 36, '#E6DDF0', 500, TXT, 'right'); }
  function aperturaI(t){ cabecera(-1, 0); const [L, z] = tituloEn2(150, 920, 0);
    // el primer cuadro es la portada que muestran las redes: el título ya está puesto
    L.forEach((s, i) => T(s, 80, (L.length > 1 ? 420 : 500) + i * 150, z, V, 400, TIT)); TA(S.frase, 80, 660, 56, GRIS, 500, TXT, 'left', 920);
    const F = portada(); celdas(F.length, 80, 740, 920, 1000, 20).forEach(([x, y, w, h], i) => { if(!F[i]) return; const p = pr(t, -.35 + i * .14, .5), d = 24 * (1 - p); con(p, () => { caja(x, y + d, w, h, 20, '#fff'); borde(x, y + d, w, h, 20); dibFoto(fotoDe(F[i]), x + 26, y + d + 26, w - 52, h - 52, 2.2); }); }); pie(); }
  function pantallaI(n, t){ const G = S.grupos[n]; cabecera(n, t); con(pr(t, .05, .45), () => TA(G.titulo, 80, 374, 100, V, 400, TIT, 'left', 920));
    celdas(G.items.length, 80, 430, 920, 1320, 20).forEach(([x, y, w, h], i) => { if(!G.items[i]) return; const p = pr(t, .15 + i * .16, .55), d = 24 * (1 - p); con(p, () => { caja(x, y + d, w, h, 20, '#fff'); borde(x, y + d, w, h, 20); ficha(G.items[i], x, y + d, w, h, true); }); }); pie(); }
  function cierreI(t){ g.fillStyle = FONDO; g.fillRect(0, 0, W, H); con(pr(t, 0, .5), () => { logo(80, 420 + 24 * (1 - pr(t, 0, .5)), 620); TA(fraseCierre(), 80, 860, 60, GRIS, 500, TXT, 'left', 920); });
    con(pr(t, .25, .45), () => { g.fillStyle = V; g.fillRect(80, 930, 920, 4); T('WhatsApp', 80, 1040, 44, GRIS, 500); T('11 7363-4464', 80, 1140, 96, V, 800); });
    con(pr(t, .45, .45), () => ['onlinetextil.com.ar', 'Paso 540, CABA', 'Envíos a todo el país'].forEach((s, i) => T(s, 80, 1270 + i * 78, 48, V, i ? 500 : 700))); g.fillStyle = V; g.fillRect(0, 1790, W, 130); }
  // "para tu local" cierra como "Textiles para tu local"; cualquier otra frase va tal cual
  const fraseCierre = () => /^para\s/i.test(S.frase.trim()) ? 'Textiles ' + S.frase.trim() : S.frase.trim();
  // fotos de la apertura: una de cada pantalla y, si faltan, se completan con las siguientes
  function portada(){ const L = []; for(let k = 0; k < 4 && L.length < 4; k++) S.grupos.forEach(G => { if(L.length < 4 && G.items[k] && fotoDe(G.items[k])) L.push(G.items[k]); }); return L; }
  const duracion = () => APERTURA + S.grupos.length * PANTALLA + CIERRE;
  let copia = null;
  function dibujar(ctx, t){
    g = ctx; const N = S.grupos.length, C = S.visual === 'comercial', fin = APERTURA + N * PANTALLA; t = cl(t, 0, duracion() - .001);
    const cual = t => t < APERTURA ? [0, t, () => (C ? aperturaC : aperturaI)(t)] : t < fin - 1e-6 ? (n => { const l = Math.max(0, t - APERTURA - n * PANTALLA); return [n + 1, l, () => (C ? pantallaC : pantallaI)(n, l)]; })(Math.min(N - 1, Math.floor((t - APERTURA) / PANTALLA + 1e-6))) : [N + 1, Math.max(0, t - fin), () => (C ? cierreC : cierreI)(Math.max(0, t - fin))];
    const X = .34, [n, l, f] = cual(t); g.save(); g.globalAlpha = 1;
    if(n && l < X){ cual(t - l - .01)[2]();
      if(C){ const y = -60 + 2040 * io((l + .02) / X); g.save(); g.beginPath(); g.moveTo(0, -9); g.lineTo(0, y); for(let i = 0; i < 10; i++) g.ellipse(i * 108 + 54, y, 54, 40, 0, Math.PI, 0, true); g.lineTo(W, -9); g.clip(); f(); g.restore(); }
      else { if(!copia){ copia = document.createElement('canvas'); copia.width = W; copia.height = H; } copia.getContext('2d').drawImage(g.canvas, 0, 0); f(); g.globalAlpha = 1 - io((l + .02) / X); g.drawImage(copia, 0, 0); } }
    else f();
    g.restore();
  }

  // ---------- armado de las pantallas ----------
  const nuevoGrupo = (titulo, items, color) => ({ id: ++uid, titulo, items, color });
  function repartir(items, desde){
    const porCat = new Map(); items.forEach(it => { if(!porCat.has(it.ci)) porCat.set(it.ci, []); porCat.get(it.ci).push(it); });
    const out = []; porCat.forEach((L, ci) => { const k = Math.ceil(L.length / 4); let i = 0; for(let j = 0; j < k; j++){ const n = Math.ceil((L.length - i) / (k - j)), nom = nombreCat(ci), ya = j > 0 || S.grupos.some(G => G.titulo === nom); out.push(nuevoGrupo(ya ? 'Más ' + nom.toLowerCase() : nom, L.slice(i, i + n), desde + out.length)); i += n; } });
    return out;
  }
  function armarGrupos(){
    if(!S.armado){ S.grupos = []; S.grupos = repartir(S.sel, 0); }
    else { S.grupos.forEach(G => { G.items = G.items.filter(it => S.sel.includes(it)); }); S.grupos = S.grupos.filter(G => G.items.length); const ya = itemsVideo(), faltan = S.sel.filter(it => !ya.includes(it)); if(faltan.length) S.grupos.push(...repartir(faltan, S.grupos.length)); }
    const cats = [...new Set(S.sel.map(it => it.ci))].map(nombreCat);
    if(!S.tituloMio) S.titulo = cats.length === 1 ? cats[0] : cats.length === 2 && (cats[0] + cats[1]).length < 26 ? cats[0] + ' y ' + cats[1].toLowerCase() : 'Textiles para el hogar';
    if(!S.fraseMia) S.frase = S.visual === 'comercial' ? 'para tu local' : 'para tu hotel';
  }

  // ---------- pantalla ----------
  const CSS = `
  #step-video-skus .cv-caja{background:#fff;border:1px solid var(--ds-ln);border-radius:14px;padding:16px;}
  #step-video-skus .cv-pasos{display:flex;gap:6px;margin:10px 0 16px;}#step-video-skus .cv-pasos i{flex:1;height:5px;border-radius:3px;background:#E6DDF0;}#step-video-skus .cv-pasos i.on{background:#3D2B4E;}
  #step-video-skus h2{margin:0;color:#3D2B4E;}#step-video-skus .cv-l{display:block;font-weight:700;font-size:.86rem;color:#3D2B4E;margin-bottom:5px;}
  #step-video-skus .cv-in{width:100%;height:44px;box-sizing:border-box;padding:0 12px;border:1.5px solid #A89E90!important;border-radius:10px!important;font:500 16px 'Work Sans',Arial,sans-serif;background:#fff;color:#2B2622;}
  #step-video-skus .cv-in.cv-tit{border:2px solid #3D2B4E!important;font-weight:600;}
  #step-video-skus .cv-chips{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 14px;}
  #step-video-skus .cv-chip{min-height:36px;padding:0 13px;border-radius:999px;border:1px solid var(--ds-ln);background:#fff;font:500 .82rem 'Work Sans',Arial,sans-serif;color:#2B2622;cursor:pointer;}
  #step-video-skus .cv-chip[aria-pressed=true]{background:#3D2B4E;border-color:#3D2B4E;color:#fff;font-weight:700;}
  #step-video-skus .cv-prods{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px;}
  #step-video-skus .cv-prod{position:relative;display:flex;flex-direction:column;gap:5px;padding:0;border:0;background:none;text-align:left;cursor:pointer;font:500 .8rem/1.25 'Work Sans',Arial,sans-serif;color:#2B2622;min-width:0;}
  #step-video-skus .cv-prod span.f{display:flex;align-items:center;justify-content:center;aspect-ratio:1;border:1px solid var(--ds-ln);border-radius:12px;overflow:hidden;background:#fff;color:#6B6258;}
  #step-video-skus .cv-prod img,#step-video-skus .cv-mini img{width:100%;height:100%;object-fit:contain;display:block;}
  #step-video-skus .cv-prod[aria-pressed=true] span.f{outline:3px solid #3D2B4E;outline-offset:-1px;}
  #step-video-skus .cv-prod[aria-pressed=true]::after{content:'✓';position:absolute;top:7px;right:7px;width:24px;height:24px;border-radius:50%;background:#3D2B4E;color:#fff;font:700 14px/24px Arial;text-align:center;}
  #step-video-skus .cv-prod small{color:#6B6258;font-size:.74rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  #step-video-skus .cv-pie{position:sticky;bottom:0;z-index:5;background:linear-gradient(#F5F3EF00,#F5F3EF 22%);padding:20px 0 12px;margin-top:6px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
  #step-video-skus .cv-pie .btn{min-height:44px;}#step-video-skus .cv-pie .btn:disabled{opacity:.45;cursor:default;}#step-video-skus .cv-pie .btn-gold{flex:1;max-width:360px;margin-left:auto;}
  #step-video-skus .cv-rev{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:18px;align-items:start;}
  #step-video-skus .cv-a{grid-column:1;display:flex;flex-direction:column;gap:14px;}#step-video-skus .cv-b{grid-column:1;display:flex;flex-direction:column;gap:12px;}
  #step-video-skus .cv-v{grid-column:2;grid-row:1/span 2;position:sticky;top:12px;display:flex;flex-direction:column;gap:8px;align-items:center;}
  #step-video-skus canvas{width:100%;max-width:270px;aspect-ratio:9/16;border-radius:16px;box-shadow:0 6px 22px rgba(43,38,34,.22);background:#F5F3EF;display:block;}
  #step-video-skus .cv-dos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
  #step-video-skus .cv-vis{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 12px;border:1px solid var(--ds-ln);border-radius:12px;background:#fff;text-align:left;cursor:pointer;font:600 .88rem 'Work Sans',Arial,sans-serif;color:#2B2622;}
  #step-video-skus .cv-vis[aria-pressed=true]{border:2px solid #3D2B4E;background:#F1ECF5;}#step-video-skus .cv-vis small{display:block;font-weight:400;color:#6B6258;font-size:.76rem;}
  #step-video-skus .cv-vis i{flex:none;width:26px;height:40px;border-radius:5px;border:1px solid #D9D0E0;}
  #step-video-skus .cv-g{background:#fff;border:1px solid var(--ds-ln);border-radius:14px;padding:12px;}
  #step-video-skus .cv-gc{display:flex;gap:8px;align-items:center;margin-bottom:10px;}#step-video-skus .cv-gc .cv-in{height:40px;font-weight:600;flex:1;min-width:0;}
  #step-video-skus .cv-ib{flex:none;width:38px;height:40px;border:1px solid var(--ds-ln);border-radius:9px;background:#fff;color:#3D2B4E;font:700 16px Arial;cursor:pointer;padding:0;}#step-video-skus .cv-ib:disabled{opacity:.3;cursor:default;}
  #step-video-skus .cv-col{flex:none;width:34px;height:34px;border-radius:50%;border:2px solid #fff;outline:1px solid #A89E90;cursor:pointer;padding:0;}
  #step-video-skus .cv-minis{display:grid;grid-template-columns:repeat(4,minmax(0,92px));gap:8px;}
  #step-video-skus .cv-mini{aspect-ratio:1;border:1px solid var(--ds-ln);border-radius:10px;background:#fff;overflow:hidden;padding:2px;cursor:pointer;font:500 .72rem Arial;color:#6B6258;}#step-video-skus .cv-mini[aria-expanded=true]{outline:3px solid #3D2B4E;outline-offset:-1px;}
  #step-video-skus .cv-ed{margin-top:12px;border-top:1px solid var(--ds-ln);padding-top:12px;display:grid;gap:10px;}
  #step-video-skus .cv-ed label.k{display:inline-flex;gap:7px;align-items:center;min-height:32px;margin-right:14px;font-size:.84rem;}
  #step-video-skus .cv-fotos{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}#step-video-skus .cv-fotos .cv-mini{width:64px;}
  #step-video-skus button:focus-visible,#step-video-skus .cv-in:focus-visible{outline:3px solid #8A6BB0;outline-offset:1px;}
  #step-video-skus .cv-fin{display:flex;flex-direction:column;align-items:center;gap:14px;}#step-video-skus video{height:min(533px,calc(100vh - 330px));min-height:300px;aspect-ratio:9/16;border-radius:16px;background:#2B2622;box-shadow:0 6px 22px rgba(43,38,34,.22);}
  #step-video-skus .cv-barra{width:min(360px,100%);height:9px;border-radius:5px;background:#E6DDF0;overflow:hidden;}#step-video-skus .cv-barra i{display:block;height:100%;width:0;background:#3D2B4E;}
  @media(max-width:820px){#step-video-skus .cv-rev{grid-template-columns:minmax(0,1fr);}#step-video-skus .cv-v{grid-column:1;grid-row:auto;position:static;}#step-video-skus canvas{max-width:190px;}#step-video-skus .cv-prods{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}#step-video-skus .cv-pie .btn-gold{max-width:none;}#step-video-skus{padding-bottom:84px;}#step-video-skus .cv-pie{position:fixed;left:0;right:0;bottom:0;padding:18px 12px 10px;flex-wrap:nowrap;}#step-video-skus .cv-pie .btn{padding-left:12px;padding-right:12px;}body.con-barra #step-video-skus .cv-pie{bottom:var(--cv-barra,0px);}}
  @media(max-width:480px){#step-video-skus .cv-caja{padding:12px;}#step-video-skus .cv-vis{padding:8px;gap:8px;}}`;
  function montar(){
    if($('step-video-skus')) return;
    if(!$('cv-letras')){ const l = document.createElement('link'); l.id = 'cv-letras'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Young+Serif&family=Figtree:wght@400;500;600;700;800&display=swap'; document.head.appendChild(l); }
    const e = document.createElement('style'); e.textContent = CSS; document.head.appendChild(e);
    const st = document.createElement('div'); st.className = 'step'; st.id = 'step-video-skus'; const ref = $('step-nuevo-ingreso'); ref.parentNode.insertBefore(st, ref);
    st.addEventListener('click', alTocar); st.addEventListener('input', alEscribir); st.addEventListener('change', alCambiar);
    st.addEventListener('error', ev => { if(ev.target.tagName === 'IMG'){ const s = document.createElement('span'); s.textContent = 'Sin foto'; ev.target.replaceWith(s); } }, true);
  }
  async function abrir(){ montar(); if(mostrarPaso('step-video-skus') === false) return; const b = $('barra-cel'); if(b) $('step-video-skus').style.setProperty('--cv-barra', b.offsetHeight + 'px'); if(!generando) pintar(); letras(); }
  let letrasListas = null;
  function letras(){ return letrasListas = letrasListas || Promise.race([new Promise(r => { const l = $('cv-letras'); if(l.sheet) r(); else { l.onload = r; l.onerror = r; } }).then(() => Promise.all([document.fonts.load("40px 'Young Serif'", 'Áñ½'), ...[400, 500, 600, 700, 800].map(w => document.fonts.load(w + " 40px 'Figtree'", 'Áñ½'))])).catch(() => {}), new Promise(r => setTimeout(r, 6000))]); }
  function encabezado(t, sub){ return `<h2>${t}</h2><p class="note" style="text-align:left;margin:4px 0 0;">${sub}</p><div class="cv-pasos" role="img" aria-label="Paso ${S.paso} de 3">${[1, 2, 3].map(i => `<i class="${i <= S.paso ? 'on' : ''}"></i>`).join('')}</div>`; }
  function pintar(){ parar(); ({ 1: pintar1, 2: pintar2, 3: pintar3 })[S.paso](); }
  function ir(n){ S.paso = n; pintar(); window.scrollTo({ top: 0 }); }

  // paso 1: elegir
  const clave = (ci, pi) => ci + '-' + pi;
  const elegido = p => S.sel.find(it => it.p === p);
  // varios SKU juntos (pegados de una lista): muestra todos esos productos
  const listaSku = () => { const L = S.q.toUpperCase().split(/[\s,;]+/).filter(Boolean); return L.length && L.some(s => buscarProductoPorSku(s)) && (L.length > 1 ? L.every(s => buscarProductoPorSku(s)) : true) ? L : null; };
  function encontrados(){ const out = [], L = listaSku();
    CATALOGO.forEach((c, ci) => (c.productos || []).forEach((p, pi) => { if(!Array.isArray(p.variantes) || !p.variantes.length) return; const suyos = L ? p.variantes.map(v => String(v.sku)).filter(s => L.includes(s.toUpperCase())) : [];
      if(S.q.trim()){ if(L ? !suyos.length : !coincideBusqueda(p.nombre + ' ' + c.categoria + ' ' + p.variantes.map(v => v.sku + ' ' + (v.desc || '')).join(' '), S.q)) return; } else if(S.cat >= 0 && S.cat !== ci) return;
      out.push({ ci, pi, p, suyos }); })); return out; }
  function agregar(x){ if(!elegido(x.p)) S.sel.push({ ci: x.ci, pi: x.pi, p: x.p, skus: x.suyos.length ? x.suyos : x.p.variantes.map(v => String(v.sku)), foto: '', mio: null }); }
  function pintar1(){
    $('step-video-skus').innerHTML = encabezado('Crear video', 'Elija los productos. La app los reparte en pantallas de hasta 4.') + `<div class="cv-caja"><label class="cv-l" for="cv-q">Buscar por SKU o nombre</label><input id="cv-q" class="cv-in" type="search" autocomplete="off" placeholder="También puede pegar varios SKU juntos" value="${esc(S.q)}"><div id="cv-lista"></div></div>
      <div class="cv-pie"><button type="button" class="btn btn-ghost" data-a="salir">← Volver</button><button type="button" class="btn btn-ghost" data-a="vaciar" id="cv-vaciar">Quitar todos</button><button type="button" class="btn btn-gold" data-a="seguir" id="cv-seguir"></button></div>`; pintarLista(); }
  function pintarLista(){
    const R = encontrados(), ver = R.slice(0, S.ver), cats = CATALOGO.map((c, i) => [i, (c.productos || []).length]).filter(x => x[1]);
    $('cv-lista').innerHTML = (S.q.trim() ? (R.length > 1 && R.length <= 40 && R.some(x => !elegido(x.p)) ? `<div class="cv-chips"><button type="button" class="cv-chip" data-a="todos">Agregar los ${R.length} encontrados</button></div>` : '<div style="height:14px"></div>') : `<div class="cv-chips">${[[-1]].concat(cats).map(([i]) => `<button type="button" class="cv-chip" data-a="cat" data-i="${i}" aria-pressed="${S.cat === i}">${i < 0 ? 'Todos' : esc(nombreCat(i))}</button>`).join('')}</div>`)
      + (ver.length ? `<div class="cv-prods">${ver.map(x => { const f = fotosDe({ ...x, skus: x.suyos.length ? x.suyos : x.p.variantes.map(v => String(v.sku)) })[0]; return `<button type="button" class="cv-prod" data-a="prod" data-k="${clave(x.ci, x.pi)}" aria-pressed="${!!elegido(x.p)}"><span class="f">${f ? `<img src="${esc(f)}" alt="" loading="lazy">` : 'Sin foto'}</span>${esc(tildar(x.p.nombre))}<small>${esc((x.suyos.length ? x.suyos : x.p.variantes.map(v => v.sku)).join(', '))}</small></button>`; }).join('')}</div>` : '<p class="empty-msg">Ningún producto coincide.</p>')
      + (R.length > ver.length ? `<div style="text-align:center;margin-top:14px;"><button type="button" class="btn btn-ghost" data-a="mas">Ver más (${R.length - ver.length})</button></div>` : ''); contar(); }
  function contar(){ const n = S.sel.length, b = $('cv-seguir'); b.disabled = !n; b.textContent = n ? `Seguir con ${n} producto${n === 1 ? '' : 's'}` : 'Elija al menos un producto'; $('cv-vaciar').style.display = n ? '' : 'none'; }

  // paso 2: revisar
  function pintar2(){
    $('step-video-skus').innerHTML = encabezado('Revisar el video', 'Toque una foto para cambiar sus medidas, sus textos, la foto o la pantalla.') + `<div class="cv-rev"><div class="cv-a cv-caja">
        <div><label class="cv-l" for="cv-titulo">✏️ Título del video</label><input id="cv-titulo" class="cv-in cv-tit" maxlength="40" autocomplete="off" placeholder="Escriba el título" value="${esc(S.titulo)}"></div>
        <div><label class="cv-l" for="cv-frase">✏️ Frase debajo del título</label><input id="cv-frase" class="cv-in" maxlength="50" autocomplete="off" placeholder="Ej.: para tu local" value="${esc(S.frase)}"></div>
        <div><span class="cv-l">Visual</span><div class="cv-dos">${[['comercial', 'Comercial', 'Color y movimiento', 'linear-gradient(#137F8C 32%,#FFF9EC 32%)'], ['institucional', 'Institucional', 'Sobria, fondo claro', 'linear-gradient(#F5F3EF 84%,#3D2B4E 84%)']].map(([k, t, s, f]) => `<button type="button" class="cv-vis" data-a="visual" data-v="${k}" aria-pressed="${S.visual === k}"><i style="background:${f}"></i><span>${t}<small>${s}</small></span></button>`).join('')}</div></div>
        <div><span class="cv-l">Mostrar</span><div class="cv-chips" style="margin:0;">${[['med', 'Medidas'], ['comp', 'Composición'], ['precio', 'Precio']].map(([k, t]) => `<button type="button" class="cv-chip" data-a="ver" data-v="${k}" aria-pressed="${S[k]}">${t}</button>`).join('')}</div></div></div>
      <div class="cv-v"><canvas id="cv-lienzo" width="${W}" height="${H}" role="img" aria-label="Vista previa del video"></canvas><button type="button" class="btn btn-ghost" data-a="play" id="cv-play">▶ Ver en movimiento</button><span class="note" id="cv-dur"></span></div>
      <div class="cv-b" id="cv-grupos"></div></div>
      <div class="cv-pie"><button type="button" class="btn btn-ghost" data-a="paso1">← Productos</button><button type="button" class="btn btn-gold" data-a="generar" id="cv-gen">Generar video</button></div>`;
    pintarGrupos(); cuadro(1.7); esperarFotos().then(letras).then(() => { if(S.paso === 2 && !repro) cuadro(ultimo); }); }
  function pintarGrupos(){
    const N = S.grupos.length; $('cv-grupos').innerHTML = `<span class="cv-l" style="margin:0;">${N} pantalla${N === 1 ? '' : 's'}</span>` + S.grupos.map((G, i) => `<div class="cv-g" data-g="${G.id}"><div class="cv-gc">${S.visual === 'comercial' ? `<button type="button" class="cv-col" data-a="color" style="background:${COLORES[G.color % COLORES.length][0]}" aria-label="Cambiar color de la pantalla ${i + 1}" title="Cambiar color"></button>` : ''}<input class="cv-in" data-c="gtitulo" maxlength="34" aria-label="Título de la pantalla ${i + 1}" value="${esc(G.titulo)}"><button type="button" class="cv-ib" data-a="subir" aria-label="Subir pantalla" ${i ? '' : 'disabled'}>↑</button><button type="button" class="cv-ib" data-a="bajar" aria-label="Bajar pantalla" ${i < N - 1 ? '' : 'disabled'}>↓</button></div>
        <div class="cv-minis">${G.items.map((it, j) => `<button type="button" class="cv-mini" data-a="item" data-j="${j}" aria-expanded="${S.abierto === it}" aria-label="Editar ${esc(it.p.nombre)}">${fotoDe(it) ? `<img src="${esc(fotoDe(it))}" alt="">` : 'Sin foto'}</button>`).join('')}</div>${G.items.includes(S.abierto) ? editor(S.abierto, G) : ''}</div>`).join('');
    $('cv-dur').textContent = `${Math.round(duracion())} segundos`; const b = $('cv-gen'), mal = N > MAX_PANTALLAS; b.disabled = !N || mal; b.textContent = mal ? `Máximo ${MAX_PANTALLAS} pantallas` : 'Generar video'; }
  function editor(it, G){ const t = { ...textosPlenos(it) }, F = fotosDe(it); if(it.foto && !F.includes(it.foto)) F.unshift(it.foto);
    return `<div class="cv-ed"><div>${it.p.variantes.length > 1 ? `<span class="cv-l">SKU que se muestran</span>${it.p.variantes.map(v => `<label class="k"><input type="checkbox" data-c="sku" value="${esc(v.sku)}" ${it.skus.includes(String(v.sku)) ? 'checked' : ''}>${esc(v.sku)} · ${esc(String(v.desc || '').slice(0, 44))}</label>`).join('')}` : `<span class="note">SKU ${esc(it.skus.join(', '))}</span>`}</div>
      ${[['n', 'Nombre'], ['c', 'Composición'], ['m', 'Medidas']].map(([k, l]) => `<label><span class="cv-l">${l}</span><input class="cv-in" data-c="texto" data-k="${k}" maxlength="80" value="${esc(t[k])}"></label>`).join('')}
      <div><span class="cv-l">Foto</span><div class="cv-fotos">${F.map((f, i) => `<button type="button" class="cv-mini" data-a="foto" data-i="${i}" aria-expanded="${fotoDe(it) === f}" aria-label="Usar foto ${i + 1}"><img src="${esc(f)}" alt=""></button>`).join('')}<label class="btn btn-ghost" style="cursor:pointer;">Usar otra foto<input type="file" accept="image/*" data-c="archivo" style="display:none;"></label></div></div>
      <div class="cv-dos"><label><span class="cv-l">Pantalla</span><select class="cv-in" data-c="mover">${S.grupos.map((X, i) => `<option value="${X.id}" ${X === G ? 'selected' : ''} ${X !== G && X.items.length >= 4 ? 'disabled' : ''}>${i + 1} · ${esc(X.titulo)}${X !== G && X.items.length >= 4 ? ' (completa)' : ''}</option>`).join('')}${G.items.length > 1 ? '<option value="nueva">Pantalla nueva</option>' : ''}</select></label><div style="align-self:end;"><button type="button" class="btn btn-ghost" data-a="quitar" style="min-height:44px;">Quitar del video</button></div></div>
      <p class="note" style="text-align:left;margin:0;">Estos cambios valen solo para este video: el catálogo no se modifica.</p></div>`; }
  function textosPlenos(it){ const c = S.comp, m = S.med; S.comp = S.med = true; const t = textos(it); S.comp = c; S.med = m; return t; }

  // vista previa
  let ultimo = 1.7, turno = 0;
  function cuadro(t){ ultimo = t; const c = $('cv-lienzo'); if(!c || !S.grupos.length) return; dibujar(c.getContext('2d'), t); }
  function refrescar(t){ parar(); if(t != null) ultimo = t; clearTimeout(turno); turno = setTimeout(() => esperarFotos().then(() => { if(S.paso === 2) cuadro(ultimo); }), 60); }
  const tiempoDe = G => APERTURA + S.grupos.indexOf(G) * PANTALLA + 2.2;
  function parar(){ if(repro) cancelAnimationFrame(repro); repro = 0; const b = $('cv-play'); if(b) b.textContent = '▶ Ver en movimiento'; }
  async function reproducir(){ if(repro){ parar(); return; } repro = -1; $('cv-play').textContent = '⏸ Detener'; await esperarFotos(); await letras(); if(repro !== -1) return; const t0 = performance.now(); const paso = () => { if(S.paso !== 2 || !$('step-video-skus').classList.contains('active')) return parar(); const t = (performance.now() - t0) / 1000; if(t >= duracion()){ parar(); cuadro(1.7); return; } cuadro(t); repro = requestAnimationFrame(paso); }; paso(); }

  // paso 3: generar
  function pintar3(){ const listo = archivo && blobUrl;
    $('step-video-skus').innerHTML = encabezado(listo ? 'Video listo' : 'Generando el video', listo ? `${Math.round(duracion())} segundos · MP4 vertical · ${(archivo.size / 1048576).toFixed(1).replace('.', ',')} MB` : 'Deje esta pantalla abierta hasta que termine.') + `<div class="cv-caja cv-fin">${listo ? `<video src="${blobUrl}" controls playsinline loop></video>` : `<div class="cv-barra"><i id="cv-av"></i></div><b id="cv-avt" aria-live="polite">Preparando…</b><button type="button" class="btn btn-ghost" data-a="cancelar">Cancelar</button>`}</div>
      ${listo ? '<div class="cv-pie"><button type="button" class="btn btn-ghost" data-a="paso2">← Corregir</button><button type="button" class="btn btn-ghost" data-a="otro">Otro video</button>' + (navigator.canShare && navigator.canShare({ files: [archivo] }) ? '<button type="button" class="btn btn-ghost" data-a="compartir">Compartir</button>' : '') + '<button type="button" class="btn btn-gold" data-a="guardar">Guardar</button></div>' : ''}`; }
  function cargarMuxer(){ if(window.Mp4Muxer) return Promise.resolve(); return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.min.js'; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('no se pudo descargar el armador de video; revise la conexión')); }; document.head.appendChild(s); }); }
  async function generar(){
    if(generando) return; parar();
    if(typeof VideoEncoder === 'undefined'){ alert('Este navegador no puede generar videos. Use Chrome o Edge actualizados (o Safari en un iPhone actualizado).'); return; }
    generando = true; cancelar = false; soltar(); ir(3); let enc = null;
    try{
      await Promise.all([cargarMuxer(), letras(), esperarFotos()]);
      let cfg = null; for(const [codec, bitrate] of [['avc1.640033', 12e6], ['avc1.640028', 10e6], ['avc1.4d0028', 10e6], ['avc1.42003e', 10e6], ['avc1.42e028', 8e6]]){ const c = { codec, width: W, height: H, bitrate, framerate: FPS }; try{ if((await VideoEncoder.isConfigSupported(c)).supported){ cfg = c; break; } } catch(e){} }
      if(!cfg) throw new Error('este equipo no puede codificar video en alta definición; pruebe con Chrome o Edge en la computadora');
      const mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H }, fastStart: 'in-memory' }); let mal = null;
      enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => { mal = e; } }); enc.configure(cfg);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { alpha: false }), n = Math.round(duracion() * FPS); let resp = performance.now();
      for(let i = 0; i < n; i++){ if(mal) throw mal; if(cancelar) break; dibujar(ctx, i / FPS); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close();
        while(enc.encodeQueueSize > 6 && !mal) await new Promise(r => setTimeout(r, 4));
        if(performance.now() - resp > 80){ const p = Math.round(i / n * 100), a = $('cv-av'); if(a){ a.style.width = p + '%'; $('cv-avt').textContent = p + ' %'; } await new Promise(r => setTimeout(r, 0)); resp = performance.now(); } }
      if(cancelar){ generando = false; try{ enc.close(); } catch(e){} S.paso = 2; if($('step-video-skus').classList.contains('active')) pintar(); return; }
      await enc.flush(); if(mal) throw mal; enc.close(); mux.finalize();
      const nom = 'onlinetextil_' + (normBusqueda(S.titulo).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'video') + '_' + S.visual + '.mp4';
      archivo = new File([mux.target.buffer], nom, { type: 'video/mp4' }); blobUrl = URL.createObjectURL(archivo); generando = false; pintar();
    } catch(e){ generando = false; try{ if(enc && enc.state !== 'closed') enc.close(); } catch(x){} console.error('Crear video:', e); S.paso = 2; pintar(); alert('No se pudo generar el video: ' + ((e && e.message) || e)); }
  }
  function soltar(){ if(blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = null; archivo = null; }
  function guardar(){ const a = document.createElement('a'); a.href = blobUrl; a.download = archivo.name; document.body.appendChild(a); a.click(); a.remove(); }
  async function compartir(){ try{ await navigator.share({ files: [archivo], title: S.titulo }); } catch(e){ if(e && e.name !== 'AbortError') guardar(); } }

  // ---------- acciones ----------
  const grupoDe = el => { const d = el.closest('[data-g]'); return d && S.grupos.find(G => G.id === +d.dataset.g); };
  function sacar(it){ S.sel = S.sel.filter(x => x !== it); S.grupos.forEach(G => { G.items = G.items.filter(x => x !== it); }); S.grupos = S.grupos.filter(G => G.items.length); if(S.abierto === it) S.abierto = null; }
  function alTocar(ev){
    const b = ev.target.closest('[data-a]'); if(!b || b.disabled) return; const a = b.dataset.a, G = grupoDe(b), i = S.grupos.indexOf(G);
    if(a === 'salir') irAtras();
    else if(a === 'cat'){ S.cat = +b.dataset.i; S.ver = POR_VEZ; pintarLista(); }
    else if(a === 'mas'){ S.ver += POR_VEZ; pintarLista(); }
    else if(a === 'prod'){ const [ci, pi] = b.dataset.k.split('-').map(Number), p = CATALOGO[ci].productos[pi], it = elegido(p); if(it) sacar(it); else agregar(encontrados().find(x => x.p === p)); b.setAttribute('aria-pressed', !it); contar(); }
    else if(a === 'todos'){ encontrados().forEach(agregar); S.q = ''; $('cv-q').value = ''; pintarLista(); }
    else if(a === 'vaciar'){ const q = S; S = nuevo(); S.cat = q.cat; pintar(); }
    else if(a === 'seguir'){ armarGrupos(); S.abierto = null; ir(2); }
    else if(a === 'paso1') ir(1);
    else if(a === 'paso2') ir(2);
    else if(a === 'otro'){ soltar(); S = nuevo(); ir(1); }
    else if(a === 'visual'){ S.visual = b.dataset.v; if(!S.fraseMia){ S.frase = S.visual === 'comercial' ? 'para tu local' : 'para tu hotel'; $('cv-frase').value = S.frase; } b.parentNode.querySelectorAll('.cv-vis').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarGrupos(); refrescar(); }
    else if(a === 'ver'){ S[b.dataset.v] = !S[b.dataset.v]; b.setAttribute('aria-pressed', S[b.dataset.v]); refrescar(S.abierto ? null : APERTURA + 2.2); }
    else if(a === 'play') reproducir();
    else if(a === 'color'){ G.color++; S.armado = true; pintarGrupos(); refrescar(tiempoDe(G)); }
    else if(a === 'subir' || a === 'bajar'){ const j = i + (a === 'subir' ? -1 : 1); [S.grupos[i], S.grupos[j]] = [S.grupos[j], S.grupos[i]]; S.armado = true; pintarGrupos(); refrescar(tiempoDe(G)); }
    else if(a === 'item'){ const it = G.items[+b.dataset.j]; S.abierto = S.abierto === it ? null : it; pintarGrupos(); refrescar(tiempoDe(G)); }
    else if(a === 'foto'){ const it = S.abierto, F = fotosDe(it); if(it.foto && !F.includes(it.foto)) F.unshift(it.foto); it.foto = F[+b.dataset.i]; pintarGrupos(); refrescar(tiempoDe(G)); }
    else if(a === 'quitar'){ sacar(S.abierto); S.armado = true; if(!S.grupos.length){ S.armado = false; return ir(1); } pintarGrupos(); refrescar(1.7); }
    else if(a === 'generar') generar();
    else if(a === 'cancelar') cancelar = true;
    else if(a === 'guardar') guardar();
    else if(a === 'compartir') compartir();
  }
  let espera = 0;
  function alEscribir(ev){ const e = ev.target;
    if(e.id === 'cv-q'){ S.q = e.value; S.ver = POR_VEZ; clearTimeout(espera); espera = setTimeout(() => { if(S.paso === 1) pintarLista(); }, 180); }
    else if(e.id === 'cv-titulo'){ S.titulo = e.value; S.tituloMio = !!e.value.trim(); refrescar(1.7); }
    else if(e.id === 'cv-frase'){ S.frase = e.value; S.fraseMia = true; refrescar(1.7); }
    else if(e.dataset.c === 'gtitulo'){ const G = grupoDe(e); G.titulo = e.value; S.armado = true; refrescar(tiempoDe(G)); }
    else if(e.dataset.c === 'texto'){ S.abierto.mio = { ...(S.abierto.mio || {}), [e.dataset.k]: e.value }; refrescar(tiempoDe(grupoDe(e))); } }
  function alCambiar(ev){ const e = ev.target, c = e.dataset.c, it = S.abierto, G = grupoDe(e); if(!c || !it || !G) return;
    if(c === 'sku'){ const L = it.p.variantes.map(v => String(v.sku)).filter(s => s === e.value ? e.checked : it.skus.includes(s)); if(!L.length){ e.checked = true; dsToast('Tiene que quedar al menos un SKU.'); return; } it.skus = L; if(it.mio) delete it.mio.m; pintarGrupos(); refrescar(tiempoDe(G)); }
    else if(c === 'archivo' && e.files[0]){ it.foto = URL.createObjectURL(e.files[0]); foto(it.foto).lista.then(() => { if(!foto(it.foto).ok){ it.foto = ''; alert('No se pudo abrir esa foto. Use JPG, PNG o WebP.'); } if(S.paso === 2){ pintarGrupos(); refrescar(tiempoDe(G)); } }); }
    else if(c === 'mover'){ let D; if(e.value === 'nueva'){ D = nuevoGrupo(nombreCat(it.ci), [], G.color + 1); S.grupos.splice(S.grupos.indexOf(G) + 1, 0, D); } else D = S.grupos.find(x => x.id === +e.value); if(!D || D === G || D.items.length >= 4) return; G.items = G.items.filter(x => x !== it); D.items.push(it); S.grupos = S.grupos.filter(x => x.items.length); S.armado = true; pintarGrupos(); refrescar(tiempoDe(D)); } }
  return { abrir, _estado: () => S, _dibujar: dibujar, _archivo: () => archivo };
})();
