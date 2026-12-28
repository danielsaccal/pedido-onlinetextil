// ===== Lista de precios para clientes (Excel) =====
// Se genera sola con el catalogo de la app: no hay que subir nada. Los productos que no estan en el catalogo
// tambien salen, como "Consultar" hasta que se les cargue un precio aca; se pueden quitar uno por uno (config/lista_clientes).
// Desde aca tambien se publican juntos en el catalogo los que ya esten completos (publicar): es lo unico que escribe en el catalogo.
// ExcelJS (exceljs.min.js) se usa porque la libreria XLSX de la app no guarda colores, logo ni anchos de fila.
const LPC = (() => {
// descripciones que en el catalogo estan cortadas o traen el SKU adelante; se usan solo mientras sigan asi
const DESC={IND4802:'Toalla — 30 × 50 cm',ARE4802:'Toalla — 30 × 50 cm',IC3500L:'Cortina ambiente large — 2 paños de 150 × 240 cm',SF9041:'Juego 1½ plaza — Liso',ALD109:'Colcha King — 250 × 290 cm',ALD14:'Manta 1 plaza',ALD16:'Manta 2 plazas',GR200:'Mantel antimancha — 150 × 200 cm',GR250:'Mantel antimancha — 150 × 250 cm',TOA200:'Mantel — 150 × 200 cm',TOA250:'Mantel — 150 × 250 cm',ALD8325:'Mantel — 150 × 250 cm',ALD8302:'Mantel redondo — 185 cm',DEL1:'Delantal con bolsillo',ET201:'Cortina de ambiente cruda — ancho 300 cm',IC201V:'Cortina cruda — 280 × 150 cm',IC201:'Cortina cruda — 310 × 210 cm',ALD10102:'Cortina de baño de teflón',IM10102:'Cortina de baño de teflón con ganchos',ELI012:'Cortina de baño con ganchos',DBHSET:'Combo cortina, alfombra y ganchos',IM10201:'Alfombra shaggy — 40 × 60 cm',DEC501:'Alfombra antideslizante — 35 × 65 cm',ELI001:'180 × 180 cm — 50 micrones',ELI003:'100 micrones',INDN1:'N.º 1 — ancho 140 cm',INDN15:'N.º 1,5 — ancho 140 cm',INDN2:'N.º 2',INDN3:'N.º 3',VIC640L:'Lisa — ancho 140 cm',VIC640E:'Estampada con felpa',HULE:'Estampada — ancho 140 cm',LI160:'Ancho 160 cm',LI320:'Ancho 320 cm',MIC240L:'Lisa — ancho 240 cm',PLA300:'Blanca — ancho 140 cm',KA299:'Verde Indanthren',IND3020C:'Color firme — ancho 150 cm',TROP:'Liso — ancho 150 cm',ALD140:'Con elástico — 140 × 190 cm',ALD160:'Matelassé — 160 × 200 cm',PA2485:'130 × 150 cm',NY2485:'130 × 150 cm',GR905:'Bata de toalla — Medium a L / Bata + cinturón',IA905:'Bata secado rápido — Small a L / Bata + cinturón',KA905:'Bata waffle — Small a L / Bata + cinturón'};
const TEXTO=[[/Sabanas Plaas/i,'Sábanas Planas'],[/Algodo\b(?!n)/g,'Algodón'],[/Hiilos/g,'Hilos'],[/200% Hilos/,'200 Hilos'],[/Alcoyaa/,'Alcoyana'],[/\bSiz\b/g,'Size'],[/\bcorteses\b/g,'cortes'],[/GRamos/g,'gramos'],[/POliester/g,'Poliéster'],[/Grsm2/gi,'g/m²'],[/grsm\b/gi,'g/m²'],[/gr\/m2/g,'g/m²'],[/\bSabanas?\b/gi,m=>m.length>6?'Sábanas':'Sábana'],[/\bpoliester\b/gi,'poliéster'],[/\balgodon\b/gi,'algodón'],[/\bToallon\b/g,'Toallón'],[/\bEdredon\b/gi,'Edredón'],[/\bcolchon\b/gi,'colchón'],[/\bBano\b/g,'Baño'],[/\bRapido\b/gi,'Rápido'],[/\bnordica\b/g,'nórdica'],[/\bplasticas?\b/gi,m=>m.replace(/pla/i,x=>x[0]+'lá')],[/\bPique\b/g,'Piqué'],[/\b1 1 ?\/ ?2/g,'1½'],[/\b2 1 ?\/ ?2/g,'2½'],[/1½ Plaza —/g,'1½ plaza —'],[/2½ Plazas? —/g,'2½ plazas —'],[/(\d) [xX] (?=\d)/g,'$1 × '],[/(\d)x(?=\d)/g,'$1 × '],[/\bCM\b/g,'cm'],[/\s*-\s*$/,''],[/ {2,}/g,' '],[/HILOS/g,'hilos'],[/PEINADO/g,'peinado'],[/^MICROFIBRA \/ CORDERITO$/,'Microfibra / Corderito'],[/\b1 Fundas/g,'1 Funda'],[/2 Funda /g,'2 Fundas '],[/\( Envasado al Vacio\)/,'(envasado al vacío)'],[/Seduccion/g,'Seducción'],[/Futbol/g,'Fútbol']];
const NOM={'Toalla Importado':'Toalla Importada','ARCO IRIS SATEN LISA':'Arco Iris Satén Lisa','SABANAS PLANAS HOTELERAS 168':'Sábanas Planas Hoteleras 168 hilos','AJUSTABLES HOTELERAS 168':'Ajustables Hoteleras 168 hilos','TOALLA DE PISO SECLAR HOTELERA':'Toalla de Piso Seclar Hotelera','EDREDON ALCOYANA NORWAY':'Edredón Alcoyana Norway','BATA SECADO RAPIDO HOTELERA':'Bata Secado Rápido Hotelera','CAMISOLIN CIRUGIA':'Camisolín de Cirugía'};
const CATN={SABANAS:'SÁBANAS','CUBRECAMAS / EDREDONES / FRAZADAS':'CUBRECAMAS, EDREDONES Y FRAZADAS','TOALLAS / TOALLONES / BATAS':'TOALLAS, TOALLONES Y BATAS',MANTELERIA:'MANTELERÍA','CORTINAS DE BANO / ACCESORIOS':'CORTINAS DE BAÑO Y ACCESORIOS','PROTECCION DE COLCHON':'PROTECCIÓN DE COLCHÓN',DECORACION:'DECORACIÓN'};
// datos confirmados por el duenio el 28/12/2026 (el gramaje de Blanca Dobby quedo sin confirmar: no se imprime)
const CORREGIR = [
  [/^SF[23]012$/, s => s.replace(/132 hilos/i, '128 hilos')],
  [/^BAR904\d$/, s => s.replace(/100 grs/i, '90 grs')],
  [/^PB653\d$/, s => s.replace(/152 hilos/i, '144 hilos')],
  [/^SIM12[12]J$/, s => s.replace(/(Microfibra) \d+ grs/i, '$1')],
];
const lim=s=>{s=String(s||'').trim();if(s==='—')return'';for(const[a,b]of TEXTO)s=s.replace(a,b);s=s.trim();return s?s[0].toUpperCase()+s.slice(1):''};
const sub=(c,n,d)=>c==='SABANAS'?(/funda (para|de almohada)/i.test(n)?'4Fundas de almohada':/ajustable/i.test(n)?'2Sábanas ajustables':/^plana|planas|plaas/i.test(n)?'3Sábanas planas':'1Juegos de sábanas'):/^CUBRE/.test(c)?(/edred|acolchado|n[oó]rdica/i.test(n)?'2Edredones y fundas nórdicas':/fraz/i.test(n)?'3Frazadas y mantas':'1Cubrecamas y colchas'):/^TOALLAS/.test(c)?(/bata/i.test(n)?'3Batas':/\bset\b/i.test(d+n)||/PA161J/.test(d)?'2Sets de toalla y toallón':'1Toallas y toallones'):'1';
const corregir = (S, s) => CORREGIR.reduce((a, [re, f]) => re.test(S) ? f(a) : a, s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const cortada = (S, d) => d.toUpperCase().startsWith(S + ' ') || /×\s+×/.test(d) || (S === 'GR250' && /^GR25 /.test(d)) || /^toalla 30 x 50 —/i.test(d) || /^CORTINA AMBIENTE LARGE/.test(d);
const OTROS = 'OTROS PRODUCTOS';
let extra = null, falla = false, timer = null;

async function cargarExtra(){
  if(extra) return;
  const d = await db.collection('config').doc('lista_clientes').get(); // si falla, el error corta la generacion: no se entrega una lista incompleta
  extra = d.exists ? (d.data().extra || {}) : {};
}
const enCatalogo = () => { const s = new Set(); CATALOGO.forEach(c => (c.productos || []).forEach(p => (p.variantes || []).forEach(v => s.add(String(v.sku).toUpperCase())))); return s; };
const precioExtra = t => /^\s*consultar\s*$/i.test(t || '') ? 'Consultar' : (n => n > 0 ? n : null)(parsePrice(String(t || '').trim() || null));

function filas(cat){
  const F = [];
  CATALOGO.forEach((c, ci) => (c.productos || []).forEach((p, pi) => (p.variantes || []).forEach(v => {
    const S = String(v.sku).toUpperCase(), d0 = String(v.desc || '');
    // la toalla de piso esta cargada en SABANAS: en la lista va con las toallas
    const dest = c.categoria === 'SABANAS' && /^toalla/i.test(p.nombre) ? CATALOGO.findIndex(x => /^TOALLAS/.test(x.categoria)) : ci;
    const k = dest >= 0 ? dest : ci, categoria = CATALOGO[k].categoria;
    const un = p.metros ? 'metro' : unidadVentaSku(S), q = (d0.match(/(\d+) Unidades/i) || [])[1];
    const d = cortada(S, d0) ? (DESC[S] || d0.replace(new RegExp('^' + S.replace(/[^A-Z0-9]/g, '\\$&') + '\\s+', 'i'), '')) : d0;
    const pr = parsePrice(v.precio);
    F.push({ cat: categoria, ci: k, s: sub(categoria, p.nombre, d0), pi: k * 1000 + pi, sku: S, nom: corregir(S, NOM[p.nombre] || lim(p.nombre).replace(' (variante)', '')), desc: lim(d.replace(/\s*\/?\s*\d+ Unidades/i, '')), comp: corregir(S, lim(p.composicion)), un: un || (q ? q + ' unidades' : 'unidad'), pr: pr > 0 ? pr : null });
  })));
  const ya = enCatalogo();
  Object.entries(fuera).forEach(([S, x], i) => { if(x.no || ya.has(S)) return; const pr = precioExtra(x.p) || 'Consultar'; // sin precio (o mal escrito): Consultar
    const k = CATALOGO.findIndex(c => c.categoria === x.c), categoria = k >= 0 ? x.c : OTROS;
    F.push({ cat: categoria, ci: k >= 0 ? k : 999, s: sub(categoria, x.n || '', x.n || ''), pi: 1e6 + i, sku: S, nom: x.n || S, desc: [x.d, x.dif].filter(Boolean).join(' · '), comp: '', un: x.u || unidadVentaSku(S) || 'unidad', pr: pr === 'Consultar' ? null : pr, fuera: true }); });
  return F.filter(x => !cat || x.cat === cat).sort((a, b) => a.ci - b.ci || a.s.localeCompare(b.s) || a.pi - b.pi || (a.pr ?? 1e12) - (b.pr ?? 1e12));
}

async function libro(F,fecha,logo){
 const wb=new ExcelJS.Workbook();wb.creator='OnLineTextil';const w=wb.addWorksheet('Lista de precios',{views:[{state:'frozen',ySplit:4,showGridLines:false}],pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'4:4',margins:{left:.4,right:.4,top:.4,bottom:.5,header:.2,footer:.25}},headerFooter:{oddFooter:'&L&8www.onlinetextil.com.ar&R&8Página &P de &N'}});
 const f=(o={})=>({name:'Arial',size:10,color:{argb:'FF2B2433'},...o}),fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
 w.columns=[18,42,64,46,14,17].map(width=>({width}));
 w.getRow(1).height=34;w.getRow(2).height=18;w.getRow(3).height=8;
 if(logo) w.addImage(wb.addImage({base64:logo,extension:'png'}),{tl:{col:0.1,row:0.1},ext:{width:125,height:48}});
 w.mergeCells('C1:F1');w.mergeCells('C2:F2');Object.assign(w.getCell('C1'),{value:'Lista de precios',font:f({size:18,bold:true,color:{argb:'FF533A56'}}),alignment:{horizontal:'right',vertical:'bottom'}});
 Object.assign(w.getCell('C2'),{value:`Precios al ${fecha} · IVA incluido · www.onlinetextil.com.ar`,font:f({size:9,color:{argb:'FF6F6678'}}),alignment:{horizontal:'right',vertical:'middle'}});
 const h=w.getRow(4);h.values=['SKU','Producto','Medida y presentación','Composición','Se vende por','Precio de lista'];h.height=22;h.eachCell((c,i)=>{c.font=f({bold:true,color:{argb:'FFFFFFFF'}});c.fill=fill('FF533A56');c.alignment={vertical:'middle',horizontal:i===6?'right':'left'}});
 let cat,s,r=5;const band=(t,a)=>{w.mergeCells(r,1,r,6);const c=w.getCell(r,1);c.value=t;c.font=f(a?{size:12,bold:true,color:{argb:'FF533A56'}}:{bold:true,color:{argb:'FF533A56'}});c.fill=fill(a?'FFFFDF85':'FFF6F1F7');c.alignment={vertical:'middle'};w.getRow(r).height=a?22:18;r++};
 for(const x of F){if(x.cat!==cat){cat=x.cat;s=null;band(CATN[cat]||cat,1)}if(x.s!==s){s=x.s;if(s.length>1)band(s.slice(1),0)}
  const R=w.getRow(r++);R.values=[x.sku,x.nom,x.desc,x.comp,x.un,x.pr??'Consultar'];
  const li=Math.max(Math.ceil(x.nom.length/44),Math.ceil(x.desc.length/68),Math.ceil(x.comp.length/54));R.height=Math.max(16,li*13+4);
  for(let i=1;i<=6;i++){const c=R.getCell(i);c.font=f(i===6?{bold:true}:i===4?{size:9,color:{argb:'FF6F6678'}}:{});c.alignment={vertical:'middle',wrapText:true,horizontal:i===6?'right':'left'};c.border={bottom:{style:'hair',color:{argb:'FFCFC6D3'}}}}
  R.getCell(1).numFmt='@';R.getCell(6).numFmt='"$" #,##0.00'}
 return wb}

let libCarga = null;
function cargarLib(){
  if(window.ExcelJS) return Promise.resolve();
  if(!libCarga) libCarga = new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'exceljs.min.js?v=4.4.0'; s.onload = ok; s.onerror = () => { s.remove(); libCarga = null; mal(new Error('falta el archivo exceljs.min.js o no hay conexión')); }; document.head.appendChild(s); });
  return libCarga;
}
async function leerLogo(){
  try{ const r = await fetch('logo-video.png'); if(!r.ok) return null; const b = await r.blob(); return await new Promise((ok, mal) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.onerror = mal; f.readAsDataURL(b); }); } catch(e){ return null; }
}
async function generar(compartir){
  const bs = [...document.querySelectorAll('.lpc-gen')]; bs.forEach(b => b.disabled = true);
  try{
    if(window.__catFalla){ dsToast('No se pudieron leer los precios actuales del catálogo. Actualice la página y vuelva a generar la lista.', { err: true }); return; }
    if(!window.__catListo){ dsToast('El catálogo todavía se está cargando. Pruebe en unos segundos.', { err: true }); return; }
    if(timer) await guardar(); await cargarFuera(true);
    const cat = document.getElementById('lpc-cat').value, F = filas(cat);
    if(!F.length){ dsToast('No hay productos en esa categoría.', { err: true }); return; }
    await cargarLib();
    const h = new Date(), dd = String(h.getDate()).padStart(2, '0'), mm = String(h.getMonth() + 1).padStart(2, '0');
    const wb = await libro(F, `${dd}/${mm}/${h.getFullYear()}`, await leerLogo());
    const nombre = `Lista de precios OnLineTextil ${dd}-${mm}-${h.getFullYear()}${cat ? ' - ' + (CATN[cat] || cat).toLowerCase().replace(/[\\/:*?"<>|]/g, '-') : ''}.xlsx`;
    const f = new File([await wb.xlsx.writeBuffer()], nombre, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    if(compartir){ try{ await navigator.share({ files: [f], title: 'Lista de precios OnLineTextil' }); return; } catch(e){ if(e.name === 'AbortError') return; } } // si el telefono no deja compartir, se descarga
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    const n = F.filter(x => x.fuera).length, sp = F.filter(x => x.pr == null).length;
    dsToast(`Lista generada: ${F.length} productos${n ? `, ${n} de fuera del catálogo` : ''}${sp ? ` (${sp} como "Consultar")` : ''}.`);
  } catch(e){ console.error(e); dsToast('No se pudo generar la lista: ' + e.message, { err: true }); }
  finally{ bs.forEach(b => b.disabled = false); }
}

// ----- productos que no estan en el catalogo (solo el duenio) -----
function categoriaSugerida(S, n){
  const busca = re => (CATALOGO.find(c => re.test(c.categoria)) || {}).categoria || '';
  if(/acolchado|cubrecama|n[oó]rdica|edred|frazada/i.test(n)) return busca(/^CUBRECAMAS/);
  if(/zalea/i.test(n)) return busca(/^PROTECCION/);
  if(/cortina/i.test(n)) return busca(/AMBIENTE/);
  if(/juego|plana|ajustable|funda de almohada/i.test(n)) return busca(/^SABANAS/);
  return ''; // sin datos suficientes: la elige el duenio
}
// Ficha del catalogo que le corresponde a cada uno: misma tela y mismo tipo (juego, plana, ajustable, funda...).
// sugerenciasPublicar mira solo la tela y mezclaria planas con juegos; aca se separan.
const baseCal = c => String(c || '').split('#')[0];
const tipoDe = d => normBusqueda(String(d || '').trim().split(' ')[0]).replace(/s$/, '');
const letras = S => (String(S).match(/^[A-Z]+/) || [''])[0];
const limpio = d => normBusqueda(lim(d)).replace(/[^a-z0-9½]+/g, ' ').trim();
const cabeza = d => String(d || '').split(' — ')[0], cola = d => String(d || '').split(' — ').slice(1).join(' — ');
const fichaPorClave = k => { for(const c of CATALOGO) for(const p of (c.productos || [])) if(p._editKey === k) return { p, c }; return null; };
function indiceFichas(){ // una sola pasada por el catalogo
  const L = []; CATALOGO.forEach(c => (c.productos || []).forEach(p => { const vs = p.variantes || []; const m = {};
    vs.forEach(v => { const cal = baseCal(calidadDeSku(v.sku)); if(!cal) return; const k = cal + '|' + tipoDe(v.desc); (m[k] = m[k] || []).push(letras(String(v.sku).toUpperCase())); });
    if(Object.keys(m).length) L.push({ p, m, n: vs.length }); })); return L;
}
function fichaSugerida(S, dv, tela, sub, idx){
  const cal = baseCal(calidadDeSku(S)), k = cal + '|' + tipoDe(dv), pre = letras(S);
  const cand = !cal || !dv ? [] : idx.filter(x => x.m[k]).map(x => ({ p: x.p, pts: (x.m[k].includes(pre) ? 10 : 0) + x.m[k].length / x.n })).sort((a, b) => b.pts - a.pts);
  if(cand.length) return { f: 'e:' + cand[0].p._editKey, fn: '' };
  if(!dv) return { f: '', fn: '' };
  const h = lim(cabeza(dv)), t = tipoDe(dv), T = tela ? ' ' + tela : '';
  const fn = t === 'plana' ? 'Sábanas planas' + T : /^funda de almohada/i.test(h) ? 'Fundas de almohada' + T : t === 'acolchado' ? 'Acolchado' + T : t === 'cubrecama' ? 'Cubrecama ' + lim(sub).replace(' · ', ' ') : t === 'cortina' ? 'Cortina de ambiente' + T : h + (/^funda n/i.test(h) ? '' : T);
  return { f: 'n', fn: fn.replace(/\s+/g, ' ').trim() };
}
function datosFuera(){
  const ya = enCatalogo(), m = skusSinPublicarPresu(), L = {}, idx = indiceFichas();
  Object.entries(m).forEach(([S, nombre]) => { let sg = {}; try{ sg = sugerenciasPublicar(S); } catch(e){}
    const d = sg.desc || '', tl = String(nombre).split(' · ')[1] || '', tela = /^Sku:/i.test(tl) ? '' : lim(tl), generico = /^Producto/.test(nombre);
    let dv = ''; try{ dv = descripcionVarianteFab(S) || ''; } catch(e){}
    const n = generico ? '' : lim((d ? cabeza(d) : nombre.split(' · ')[0]) + (tela ? ' · ' + tela : ''));
    L[S] = { n, d: lim(cola(d)), c: categoriaSugerida(S, nombre + ' ' + d), p: '', dif: '', dv, sub: lim(sg.sub || ''), ...fichaSugerida(S, dv, tela, sg.sub || '', idx) }; });
  Object.entries(extra).forEach(([S, x]) => { if(ya.has(S)) return; const b = L[S] || { n: '', d: '', c: '', p: '', dif: '', dv: '', sub: '', f: '', fn: '' };
    L[S] = { ...b, ...x, dv: b.dv, sub: b.sub };
    if(!x.f){ L[S].f = b.f; L[S].fn = b.fn; L[S].c = x.c || b.c; } // guardado con la version anterior, que no tenia ficha
    if(L[S].f.startsWith('e:') && !fichaPorClave(L[S].f.slice(2))){ L[S].f = b.f; L[S].fn = b.fn; } }); // la ficha elegida se borro
  // los de reventa a los que ya se les puso nombre y categoria: ficha nueva con ese nombre
  Object.values(L).forEach(x => { if(!x.f && !x.dv && x.n && x.c){ x.f = 'n'; x.fn = x.n; } });
  return L;
}
let fuera = {}, fueraCarga = null;
function cargarFuera(otraVez){
  if(otraVez) fueraCarga = null; // lo que ya se leyo no se vuelve a pedir: solo se rearma la lista
  if(!fueraCarga) fueraCarga = (async () => { await cargarExtra(); await prepararCostosFacturas(); if(stockDatos === null) await cargarStock();
    // esas lecturas no avisan si fallan: si vienen vacias, no se entrega una lista incompleta
    if(!Object.keys((fabricacion || {}).vinculos || {}).length || !Object.keys(costosReventa || {}).length) throw new Error('no se pudieron leer los productos que no están en el catálogo. Actualice la página.');
    fuera = datosFuera(); })().catch(e => { fueraCarga = null; throw e; });
  return fueraCarga;
}
async function abrirFuera(det){
  if(!det.open) return; const box = document.getElementById('lpc-fuera'); box.innerHTML = '<p class="empty-msg">Cargando…</p>';
  try{ if(timer) await guardar(); await cargarFuera(true); pintarFuera(); }
  catch(e){ box.innerHTML = `<p class="error" style="display:block;">No se pudieron leer: ${esc(e.message)}</p>`; }
}
// ----- pantalla por ficha y publicacion conjunta -----
const noPub = new Set(); // destildados: quedan listos pero no se publican ahora (solo mientras la pantalla esta abierta)
const descDe = x => x.dv ? x.dv + (x.dif ? ' · ' + x.dif : '') : [x.n, x.d].filter(Boolean).join(' — ');
const claveFicha = x => x.f === 'n' ? 'n:' + x.c + ':' + x.fn : x.f;
function repetidas(){ // misma descripcion que otra medida de la ficha, publicada o por publicar
  const vis = {}, R = {};
  Object.entries(fuera).forEach(([S, x]) => { if(!x.f || !descDe(x)) return; const k = claveFicha(x), d = limpio(descDe(x));
    if(!vis[k]){ vis[k] = {}; const r = x.f.startsWith('e:') && fichaPorClave(x.f.slice(2)); if(r) r.p.variantes.forEach(v => { vis[k][limpio(v.desc)] = String(v.sku).toUpperCase(); }); }
    if(vis[k][d]){ R[S] = vis[k][d]; if(fuera[vis[k][d]] && !R[vis[k][d]]) R[vis[k][d]] = S; } else vis[k][d] = S; });
  return R;
}
function faltantes(S, x, rep){
  const F = []; if(!x.f || (x.f === 'n' && (!x.fn || !x.c))) F.push('Falta ficha'); if(!descDe(x)) F.push('Falta nombre y medida'); if(!(precioExtra(x.p) > 0)) F.push('Falta precio'); if(rep[S]) F.push('Igual a ' + rep[S]); return F;
}
const listos = () => { const rep = repetidas(); return Object.entries(fuera).filter(([S, x]) => !faltantes(S, x, rep).length && !noPub.has(S)).map(([S]) => S); };
function estados(){
  const rep = repetidas(); let n = 0, listo = 0;
  document.querySelectorAll('#lpc-fuera .lpc-f').forEach(f => { const S = f.dataset.s, x = fuera[S]; if(!x) return; const F = faltantes(S, x, rep), ok = !F.length;
    const ch = f.querySelector('[data-c=pub]'); ch.disabled = !ok; ch.checked = ok && !noPub.has(S); if(ch.checked) listo++;
    f.querySelector('.lpc-st').innerHTML = (ok ? '<i class="ok">Listo</i>' : F.map(t => `<i>${esc(t)}</i>`).join('')) + `<a href="#" data-a="lista">${x.no ? 'No sale en la lista · volver' : 'Quitar de la lista'}</a>`; });
  Object.values(fuera).forEach(x => { if(!x.no) n++; });
  const c = document.getElementById('lpc-cuenta'); if(c) c.textContent = `Salen ${n} de ${Object.keys(fuera).length} · ${Object.values(fuera).filter(x => !x.no && precioExtra(x.p) > 0).length} con precio.`;
  const b = document.getElementById('lpc-pub'); if(b){ b.disabled = !listo; b.style.opacity = listo ? '' : '.5'; b.textContent = !listo ? 'Publicar en el catálogo (ninguno está completo)' : listo === 1 ? 'Publicar en el catálogo el que está listo' : `Publicar en el catálogo los ${listo} listos`; }
}
function pintarFuera(){
  const box = document.getElementById('lpc-fuera'); if(!box) return; const G = {}, rep = repetidas();
  Object.entries(fuera).forEach(([S, x]) => { const k = x.f ? claveFicha(x) : ''; (G[k] = G[k] || []).push([S, x]); });
  const orden = k => k.startsWith('e:') ? 0 : k ? 1 : 2;
  const fila = ([S, x]) => `<div class="lpc-f" data-s="${esc(S)}"><label><input type="checkbox" data-c="pub" aria-label="Publicar ${esc(S)}"><b>${esc(S)}</b></label>
      <div class="lpc-d">${x.dv ? `<span>${esc(lim(x.dv))}</span>${rep[S] || x.dif ? `<input data-c="dif" value="${esc(x.dif)}" placeholder="En qué se diferencia (ej.: color)" aria-label="Diferencia de ${esc(S)}">` : ''}` : `<input data-c="v" value="${esc(descDe(x))}" placeholder="Nombre — medida" aria-label="Nombre y medida de ${esc(S)}">`}</div>
      <input data-c="p" value="${esc(x.p)}" placeholder="Precio" aria-label="Precio de ${esc(S)}"><div class="lpc-st"></div>${x.f ? '' : '<button type="button" class="btn-mini" data-a="ficha">Elegir ficha</button>'}</div>`;
  box.innerHTML = `<p style="font-size:.85rem;margin:0 0 10px;">Salen en la lista aunque no estén publicados; sin precio, como “Consultar”. Precios con IVA; se guarda solo. <b id="lpc-cuenta"></b></p>`
    + Object.keys(G).sort((a, b) => orden(a) - orden(b) || G[b].length - G[a].length || a.localeCompare(b)).map(k => { const L = G[k].sort((a, b) => a[0].localeCompare(b[0])), x = L[0][1], r = k.startsWith('e:') ? fichaPorClave(k.slice(2)) : null;
      return `<div class="lpc-g" data-k="${esc(L.map(y => y[0]).join('\n'))}"><div class="lpc-h"><i class="${r ? 'su' : k ? 'nu' : ''}">${r ? 'Se suma a una ficha que ya existe' : k ? 'Ficha nueva' : 'Solo código'}</i><b>${esc(r ? NOM[r.p.nombre] || lim(r.p.nombre) : k ? x.fn : 'Sin ficha')}</b>${k ? `<small>${esc(CATN[r ? r.c.categoria : x.c] || (r ? r.c.categoria : x.c) || 'Sin categoría')}</small><button type="button" class="btn-mini" data-a="ficha">Cambiar ficha</button>` : ''}</div>${L.map(fila).join('')}</div>`; }).join('')
    + '<button type="button" class="btn btn-gold" id="lpc-pub" style="width:100%;margin-top:6px;" onclick="LPC.publicar()"></button>';
  estados();
  box.oninput = e => { const f = e.target.closest('.lpc-f'), k = e.target.dataset.c; if(!f || !k) return; const S = f.dataset.s, x = fuera[S], t = e.target.value.trim();
    if(k === 'pub'){ e.target.checked ? noPub.delete(S) : noPub.add(S); estados(); return; }
    if(k === 'v'){ x.n = cabeza(t).trim(); x.d = cola(t).trim(); } else x[k] = t;
    if(k === 'p') e.target.style.borderColor = t && precioExtra(t) === null ? '#A6432F' : '';
    anotar(S); estados(); };
  box.onclick = e => { const b = e.target.closest('[data-a]'); if(!b) return; e.preventDefault(); const f = b.closest('.lpc-f');
    if(b.dataset.a === 'lista'){ const S = f.dataset.s; fuera[S].no = !fuera[S].no; anotar(S); estados(); }
    else elegirFicha(f ? [f.dataset.s] : b.closest('.lpc-g').dataset.k.split('\n')); };
}
function anotar(S){ const x = fuera[S]; extra[S] = { n: x.n || '', d: x.d || '', c: x.c || '', p: x.p || '', no: !!x.no, dif: x.dif || '', f: x.f || '', fn: x.fn || '' };
  clearTimeout(timer); timer = setTimeout(() => guardar().catch(() => {}), 900); }

function elegirFicha(skus){
  const x = fuera[skus[0]], r = x.f.startsWith('e:') ? fichaPorClave(x.f.slice(2)) : null, cat0 = r ? r.c.categoria : x.c;
  pvModal('Ficha del catálogo', `<p style="font-size:.85rem;margin:0 0 10px;">Para ${esc(skus.join(', '))}.</p>
    <div class="field"><label>Categoría</label><select id="lpc-fc"><option value="">Elija la categoría</option>${CATALOGO.map(c => `<option value="${esc(c.categoria)}" ${c.categoria === cat0 ? 'selected' : ''}>${esc(CATN[c.categoria] || c.categoria)}</option>`).join('')}</select></div>
    <div class="field"><label>Ficha</label><select id="lpc-ff"></select></div>
    <div class="field" id="lpc-fnw"><label>Nombre de la ficha nueva</label><input id="lpc-fn" value="${esc(x.fn || (x.dv ? '' : x.n) || '')}" placeholder="Ej.: Sábanas planas Percal 160 hilos"></div>
    <p class="error" id="lpc-fe" style="display:none;"></p><button type="button" class="btn btn-gold" id="lpc-fok" style="width:100%;">Aplicar</button>`);
  const $ = i => document.getElementById(i), pintarF = () => { const c = CATALOGO.find(y => y.categoria === $('lpc-fc').value);
    $('lpc-ff').innerHTML = '<option value="n">Crear una ficha nueva</option>' + ((c && c.productos) || []).filter(p => p._editKey && Array.isArray(p.variantes)).map(p => `<option value="${esc(p._editKey)}" ${r && r.p === p ? 'selected' : ''}>${esc(p.nombre)}</option>`).join(''); verN(); };
  const verN = () => { $('lpc-fnw').style.display = $('lpc-ff').value === 'n' ? '' : 'none'; };
  $('lpc-fc').onchange = pintarF; $('lpc-ff').onchange = verN; pintarF();
  $('lpc-fok').onclick = () => { const c = $('lpc-fc').value, f = $('lpc-ff').value, fn = $('lpc-fn').value.trim(), err = t => { $('lpc-fe').textContent = t; $('lpc-fe').style.display = 'block'; };
    if(!c) return err('Elija la categoría.'); if(f === 'n' && !fn) return err('Escriba el nombre de la ficha nueva.');
    skus.forEach(S => { if(fuera[S]){ Object.assign(fuera[S], { c, f: f === 'n' ? 'n' : 'e:' + f, fn: f === 'n' ? fn : '' }); anotar(S); } });
    cerrarPublicar(); pintarFuera(); };
}

let publicando = false;
async function publicar(){
  if(publicando) return;
  if(!esDueno()){ dsToast('Solo el dueño puede publicar desde acá.', { err: true }); return; }
  if(window.__catFalla || !window.__catListo){ dsToast('No se pudo leer el catálogo actual. Actualice la página antes de publicar.', { err: true }); return; }
  const L = listos().filter(S => !buscarProductoPorSku(S)); if(!L.length) return;
  const G = {}; L.forEach(S => { const k = claveFicha(fuera[S]); (G[k] = G[k] || []).push(S); });
  const nomF = k => { const r = k.startsWith('e:') && fichaPorClave(k.slice(2)); return r ? r.p.nombre : fuera[G[k][0]].fn; };
  const bajo = L.map(S => { const x = fuera[S], r = x.f.startsWith('e:') && fichaPorClave(x.f.slice(2)); let k = null; try{ k = costoPorUnidadVenta(S, r ? r.p : null); } catch(e){} return k && precioExtra(x.p) < k.costo ? `• ${S}: ${formatPrice(precioExtra(x.p))}, y su costo por ${k.u} es ${formatPrice(k.costo)}` : ''; }).filter(Boolean);
  if(!await dsConfirm(`¿Publicar ${L.length} producto${L.length === 1 ? '' : 's'} en el catálogo?\n\n` + Object.keys(G).map(k => `• ${k.startsWith('e:') ? 'Se suma a' : 'Ficha nueva'} "${nomF(k)}": ${G[k].map(S => S + ' (' + formatPrice(precioExtra(fuera[S].p)) + ')').join(', ')}`).join('\n') + (bajo.length ? `\n\nATENCIÓN, precio por debajo del costo:\n${bajo.join('\n')}` : '') + '\n\nQuedan a la vista de los clientes en el link del catálogo.')) return;
  publicando = true; const b = document.getElementById('lpc-pub'); if(b){ b.disabled = true; b.textContent = 'Publicando…'; }
  const hechos = [], fichas = []; let error = null;
  for(const k of Object.keys(G)){
    try{
      const nuevas = G[k].map(S => ({ sku: S, desc: descDe(fuera[S]), precio: precioExtra(fuera[S].p).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }));
      const r = k.startsWith('e:') ? fichaPorClave(k.slice(2)) : null; let nombre;
      if(k.startsWith('e:')){
        if(!r) throw new Error('la ficha elegida ya no existe');
        const p = r.p, nv = p._editKey.startsWith('nuevo-'), ref = db.collection(nv ? 'productos_nuevos' : 'productos_editados').doc(nv ? p._docId : p._editKey);
        const act = await ref.get(), dv = act.exists ? act.data().variantes : null, base = Array.isArray(dv) && dv.length ? dv : p.variantes; // lo guardado ahora, por si se cambio desde otro equipo
        const variantes = [...base, ...nuevas.filter(n => !base.some(v => String(v.sku).toUpperCase() === n.sku))];
        if(nv) await ref.update({ variantes }); else await ref.set({ nombre: p.nombre, composicion: p.composicion || '', variantes, metros: p.metros || null }, { merge: true });
        p.variantes = variantes; nombre = p.nombre;
      } else {
        const x = fuera[G[k][0]], c = CATALOGO.find(y => y.categoria === x.c); if(!c) throw new Error('falta la categoría');
        nombre = x.fn; const ref = await db.collection('productos_nuevos').add({ categoria: x.c, nombre, composicion: x.sub || '', variantes: nuevas, imagenBase64: null, metros: null, creado: new Date().toISOString() });
        c.productos.push({ nombre, composicion: x.sub || '', variantes: nuevas, imagen: null, _editKey: 'nuevo-' + ref.id, _docId: ref.id });
      }
      hechos.push(...G[k]); fichas.push(nombre);
      if(fabricacion && G[k].some(S => fuera[S].dv)) fabricacion.propios[nombre] = true;
    } catch(e){ console.error('publicar', e); error = `No se pudo publicar ${G[k].join(', ')}: ${e.message}`; break; }
  }
  try{ if(hechos.some(S => fuera[S].dv)) await guardarFabricacion(); } catch(e){ console.error(e); }
  publicando = false;
  if(hechos.length){ try{ renderCatalogo(document.getElementById('buscador').value); } catch(e){} registrarPublicacion(hechos, fichas.join(', ')); }
  await refrescar();
  if(error) dsToast(error + (hechos.length ? `. Sí se publicaron: ${hechos.join(', ')}.` : ''), { err: true, ms: 15000 });
}
// tambien la llama "Deshacer", para que los que salen del catalogo vuelvan a esta pantalla
async function refrescar(){ if(!document.getElementById('lpc-pub')) return; if(timer) await guardar(); await cargarFuera(true); pintarFuera(); }
async function guardar(){
  clearTimeout(timer); timer = null;
  try{ await db.collection('config').doc('lista_clientes').set({ extra: JSON.parse(JSON.stringify(extra)) }); falla = false; }
  catch(e){ if(!falla) dsToast('No se pudieron guardar los precios de fuera del catálogo: ' + e.message, { err: true }); falla = true; } // la lista se genera igual con lo escrito
}

function pintar(){
  const box = document.getElementById('lpc-caja'); if(!box) return;
  let movil = false; try{ movil = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })] })); } catch(e){}
  box.innerHTML = `<style>.lpc-g{border:1px solid var(--line);border-radius:12px;margin-bottom:10px;overflow:hidden}.lpc-h{background:#F6F1F7;padding:9px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:.88rem}.lpc-h small{color:#8A8072}.lpc-h button{margin-left:auto}
    .lpc-h i,.lpc-st i{font-style:normal;font-size:.7rem;font-weight:700;border-radius:20px;padding:3px 9px;background:#F9E1DC;color:#97341F}.lpc-h i.su{background:#E3F1E7;color:#2F6B43}.lpc-h i.nu{background:#FFE9B0;color:#6B4E00}.lpc-st i.ok{background:#2F6B43;color:#fff}
    .lpc-f{display:grid;grid-template-columns:124px minmax(0,1fr) 112px 200px;gap:8px;align-items:center;padding:8px 12px;border-top:1px solid var(--line);font-size:.82rem}.lpc-f label{display:flex;gap:6px;align-items:center;margin:0;cursor:pointer;color:inherit}.lpc-f b{overflow-wrap:anywhere}.lpc-f label input{width:16px!important;flex:none}.lpc-f input{width:100%;min-width:0;box-sizing:border-box;padding:8px;border:1px solid var(--line);border-radius:8px;font-size:.85rem;background:#fff;margin:0}.lpc-d input{margin-top:0}.lpc-d span+input{margin-top:5px}.lpc-f>[data-c=p]{text-align:right}.lpc-st{display:flex;gap:4px;flex-wrap:wrap;align-items:center}.lpc-st a{font-size:.72rem;color:#8A8072;width:100%}.lpc-f>button{grid-column:2;justify-self:start}
    @media(max-width:760px){.lpc-f{grid-template-columns:minmax(0,1fr) 120px}.lpc-d,.lpc-st{grid-column:1/-1}.lpc-f label{order:0}.lpc-f>[data-c=p]{order:1}.lpc-d{order:2}.lpc-st{order:3}.lpc-f>button{order:4;grid-column:1/-1}.lpc-f input{font-size:16px}.lpc-h button{margin-left:0}}</style>
    <p class="note" style="margin-bottom:10px;">Todos los productos, estén o no en el catálogo, por categoría y con IVA incluido.</p>
    <div class="field"><select id="lpc-cat" aria-label="Categoría"><option value="">Todas las categorías</option>${CATALOGO.filter(c => (c.productos || []).length).map(c => `<option value="${esc(c.categoria)}">${esc(CATN[c.categoria] || c.categoria)}</option>`).join('')}<option value="${OTROS}">${OTROS}</option></select></div>
    <div class="actions"><button class="btn btn-gold lpc-gen" onclick="LPC.generar(false)">Descargar Excel</button>${movil ? '<button class="btn btn-ghost lpc-gen" onclick="LPC.generar(true)">Compartir</button>' : ''}</div>
    ${esDueno() ? '<details style="margin-top:14px;border-top:1px solid var(--line);padding-top:10px;" ontoggle="LPC.abrirFuera(this)"><summary style="cursor:pointer;font-weight:700;">Productos que no están en el catálogo</summary><div id="lpc-fuera" style="margin-top:8px;"></div></details>' : ''}`;
}
return { pintar, generar, abrirFuera, filas, publicar, refrescar };
})();
