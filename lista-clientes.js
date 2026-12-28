// ===== Lista de precios para clientes (Excel) =====
// Se genera sola con el catalogo de la app: no hay que subir nada. Los productos que no estan en el catalogo
// tambien salen, como "Consultar" hasta que se les cargue un precio aca; se pueden quitar uno por uno (config/lista_clientes). No escribe nunca en el catalogo.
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
  Object.entries(fuera).forEach(([S, x], i) => { if(x.no) return; const pr = precioExtra(x.p) || 'Consultar'; // sin precio (o mal escrito): Consultar
    const k = CATALOGO.findIndex(c => c.categoria === x.c), categoria = k >= 0 ? x.c : OTROS;
    F.push({ cat: categoria, ci: k >= 0 ? k : 999, s: sub(categoria, x.n || '', x.n || ''), pi: 1e6 + i, sku: S, nom: x.n || S, desc: x.d || '', comp: '', un: x.u || unidadVentaSku(S) || 'unidad', pr: pr === 'Consultar' ? null : pr, fuera: true }); });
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
    await cargarFuera(); if(timer) await guardar();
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
function datosFuera(){
  const ya = enCatalogo(), m = skusSinPublicarPresu(), L = {};
  Object.entries(m).forEach(([S, nombre]) => { let d = ''; try{ d = sugerenciasPublicar(S).desc || ''; } catch(e){}
    const generico = /^Producto/.test(nombre), tela = String(nombre).split(' · ')[1] || '';
    const n = generico ? '' : lim((d ? d.split(' — ')[0] : nombre.split(' · ')[0]) + (tela && !/^Sku:/i.test(tela) ? ' · ' + tela : ''));
    L[S] = { n, d: lim(d.split(' — ').slice(1).join(' — ')), c: categoriaSugerida(S, nombre + ' ' + d), p: '' }; });
  Object.entries(extra).forEach(([S, x]) => { if(!ya.has(S)) L[S] = { ...(L[S] || {}), ...x }; });
  return L;
}
let fuera = {}, fueraCarga = null;
function cargarFuera(){
  if(!fueraCarga) fueraCarga = (async () => { await cargarExtra(); await prepararCostosFacturas(); if(stockDatos === null) await cargarStock();
    // esas lecturas no avisan si fallan: si vienen vacias, no se entrega una lista incompleta
    if(!Object.keys((fabricacion || {}).vinculos || {}).length || !Object.keys(costosReventa || {}).length) throw new Error('no se pudieron leer los productos que no están en el catálogo. Actualice la página.');
    fuera = datosFuera(); })().catch(e => { fueraCarga = null; throw e; });
  return fueraCarga;
}
async function abrirFuera(det){
  if(!det.open) return; const box = document.getElementById('lpc-fuera'); box.innerHTML = '<p class="empty-msg">Cargando…</p>';
  try{ await cargarFuera(); pintarFuera(); }
  catch(e){ box.innerHTML = `<p class="error" style="display:block;">No se pudieron leer: ${esc(e.message)}</p>`; }
}
function contar(){ const e = document.getElementById('lpc-cuenta'), L = Object.values(fuera).filter(x => !x.no); if(e) e.textContent = `Salen ${L.length} de ${Object.keys(fuera).length} · ${L.filter(x => precioExtra(x.p) > 0).length} con precio.`; }
function pintarFuera(){
  const L = Object.entries(fuera).sort((a, b) => (b[1].n ? 1 : 0) - (a[1].n ? 1 : 0) || a[0].localeCompare(b[0]));
  document.getElementById('lpc-fuera').innerHTML = `<p style="font-size:.85rem;margin:0 0 8px;">Salen todos en la lista. Sin precio, figuran como “Consultar”. Para quitar uno, destíldelo. Precios con IVA; se guarda solo. <b id="lpc-cuenta"></b></p>` + L.map(([S, x]) => `<div class="lpc-f" data-s="${esc(S)}"${x.no ? ' style="opacity:.5"' : ''}><label><input type="checkbox" data-c="no" ${x.no ? '' : 'checked'} aria-label="Incluir ${esc(S)}"><b>${esc(S)}</b></label>
    <input data-c="n" value="${esc(x.n)}" placeholder="Nombre del producto" aria-label="Nombre de ${esc(S)}"><input data-c="d" value="${esc(x.d)}" placeholder="Medida" aria-label="Medida de ${esc(S)}">
    <select data-c="c" aria-label="Categoría de ${esc(S)}"><option value="">Otros productos</option>${CATALOGO.map(c => `<option value="${esc(c.categoria)}" ${c.categoria === x.c ? 'selected' : ''}>${esc(CATN[c.categoria] || c.categoria)}</option>`).join('')}</select>
    <input data-c="p" value="${esc(x.p)}" placeholder="Consultar" inputmode="text" aria-label="Precio de ${esc(S)}"></div>`).join('');
  contar();
  document.getElementById('lpc-fuera').oninput = e => { const f = e.target.closest('.lpc-f'), k = e.target.dataset.c; if(!f || !k) return; const S = f.dataset.s;
    if(k === 'no'){ fuera[S].no = !e.target.checked; f.style.opacity = e.target.checked ? '' : '.5'; } else fuera[S][k] = e.target.value.trim();
    if(k === 'p') e.target.style.borderColor = e.target.value.trim() && precioExtra(e.target.value) === null ? '#A6432F' : '';
    extra[S] = { n: fuera[S].n || '', d: fuera[S].d || '', c: fuera[S].c || '', p: fuera[S].p || '', no: !!fuera[S].no };
    contar(); clearTimeout(timer); timer = setTimeout(() => guardar().catch(() => {}), 900); };
}
async function guardar(){
  clearTimeout(timer); timer = null;
  try{ await db.collection('config').doc('lista_clientes').set({ extra: JSON.parse(JSON.stringify(extra)) }); falla = false; }
  catch(e){ if(!falla) dsToast('No se pudieron guardar los precios de fuera del catálogo: ' + e.message, { err: true }); falla = true; } // la lista se genera igual con lo escrito
}

function pintar(){
  const box = document.getElementById('lpc-caja'); if(!box) return;
  let movil = false; try{ movil = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })] })); } catch(e){}
  box.innerHTML = `<style>.lpc-f{display:grid;grid-template-columns:130px minmax(0,1.4fr) minmax(0,1.4fr) minmax(0,1.1fr) 110px;gap:6px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:.82rem}.lpc-f label{display:flex;gap:6px;align-items:center;margin:0;cursor:pointer;color:inherit}.lpc-f b{overflow-wrap:anywhere}.lpc-f label input{width:16px!important;flex:none}.lpc-f input,.lpc-f select{width:100%;min-width:0;box-sizing:border-box;padding:8px;border:1px solid var(--line);border-radius:8px;font-size:.85rem;background:#fff;margin:0}
    @media(max-width:640px){.lpc-f{grid-template-columns:1fr 1fr}.lpc-f label,.lpc-f [data-c=n],.lpc-f [data-c=d]{grid-column:1/-1}.lpc-f input,.lpc-f select{font-size:16px}}</style>
    <p class="note" style="margin-bottom:10px;">Todos los productos, estén o no en el catálogo, por categoría y con IVA incluido.</p>
    <div class="field"><select id="lpc-cat" aria-label="Categoría"><option value="">Todas las categorías</option>${CATALOGO.filter(c => (c.productos || []).length).map(c => `<option value="${esc(c.categoria)}">${esc(CATN[c.categoria] || c.categoria)}</option>`).join('')}<option value="${OTROS}">${OTROS}</option></select></div>
    <div class="actions"><button class="btn btn-gold lpc-gen" onclick="LPC.generar(false)">Descargar Excel</button>${movil ? '<button class="btn btn-ghost lpc-gen" onclick="LPC.generar(true)">Compartir</button>' : ''}</div>
    ${esDueno() ? '<details style="margin-top:14px;border-top:1px solid var(--line);padding-top:10px;" ontoggle="LPC.abrirFuera(this)"><summary style="cursor:pointer;font-weight:700;">Productos que no están en el catálogo</summary><div id="lpc-fuera" style="margin-top:8px;"></div></details>' : ''}`;
}
return { pintar, generar, abrirFuera, filas };
})();
