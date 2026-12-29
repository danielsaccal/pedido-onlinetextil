// Envios: carga, etiqueta QR, seguimiento del retiro, hoja guia y fleteros autorizados.
// envios/{id al azar}: todos los datos. El id viaja en el QR. envios_pub/{numero}: lo unico que ve un fletero antes de escanear.
// envios_fotos/{id}: foto del remito firmado (aparte, para no bajarla en las listas). guias/{numero}: copia fija de lo impreso.
const EV = (() => {
  const URL_RETIRO = 'https://danielsaccal.github.io/pedido-onlinetextil/retiro/?e=';
  const $ = id => document.getElementById(id), H = t => escaparHtml(String(t == null ? '' : t)), A = t => H(t).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const yo = () => String((firebase.auth().currentUser || {}).email || '').toLowerCase();
  const F = v => { const d = v && v.toDate ? v.toDate() : v ? new Date(v) : null; return d && !isNaN(d) ? d : null; };
  const dia = v => { const d = F(v); return d ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''; };
  const hora = v => { const d = F(v); return d ? d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : ''; };
  const plata = n => n === null || n === undefined || n === '' ? '' : '$ ' + (+n).toLocaleString('es-AR', { minimumFractionDigits: +n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const nGuia = n => String(n).padStart(6, '0'), claveRto = t => (String(t || '').toLowerCase().match(/[a-z]+|\d+/g) || []).map(x => x.replace(/^0+(?=\d)/, '')).join('-');
  const inp = 'padding:9px;border:1px solid var(--line);border-radius:8px;width:100%;box-sizing:border-box;font-size:16px;';
  let clientes = [], pend = new Map(), ult = new Map(), guias = [], fleteros = [], oir = [], filtro = 'todos', busca = '', vista = '', abierto = null, sel = new Set(), quitados = new Set();
  const lista = () => { const m = new Map([...ult, ...pend]); return [...m.values()].sort((a, b) => b.numero - a.numero); };
  const uno = id => pend.get(id) || ult.get(id);
  const nombreCli = c => c.razonSocial || `${c.nombre || ''} ${c.apellido || ''}`.trim();
  const cortar = () => { oir.forEach(f => { try{ f(); } catch(e){} }); oir = []; };
  const visible = () => $('step-envios').classList.contains('active');
  const mal = e => alert('No se pudo guardar: ' + (e && e.code === 'permission-denied' ? 'su usuario no tiene permiso, o el envío cambió mientras tanto. Vuelva a entrar en la pantalla.' : e && e.code === 'unavailable' ? 'no hay conexión.' : (e && e.message) || e));
  const LUGAR = { cargar: 'Cargar envío', ver: 'Envíos', guias: 'Hojas guía', fleteros: 'Fleteros autorizados' };

  function abrir(v){
    vista = LUGAR[v] ? v : 'ver'; cortar(); abierto = null;
    $('ev-caja').innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">${Object.entries(LUGAR).filter(([k]) => k !== 'fleteros' || esDueno()).map(([k, t]) => `<button type="button" class="btn ${k === vista ? 'btn-gold' : 'btn-ghost'}" style="width:auto;" onclick="EV.abrir('${k}')">${k === 'ver' ? 'Ver envíos' : k === 'fleteros' ? 'Fleteros' : t}</button>`).join('')}</div><h2 style="margin:0 0 10px;">${LUGAR[vista]}</h2><div id="ev-cuerpo"><p class="empty-msg">Cargando…</p></div>`;
    ({ cargar: () => formulario(), ver, guias: verGuias, fleteros: verFleteros })[vista]();
  }
  const falla = e => { console.error(e); if($('ev-cuerpo')) $('ev-cuerpo').innerHTML = `<p class="error" style="display:block;">No se pudo leer: ${H(e.code === 'permission-denied' ? 'faltan publicar las reglas de acceso, o su usuario no tiene permiso.' : e.message)}</p>`; };

  // ---------- Cargar ----------
  async function formulario(e){
    const cu = $('ev-cuerpo');
    try{ const s = await db.collection('clientes').get(); clientes = s.docs.map(d => d.data()).filter(nombreCli); } catch(x){ clientes = []; }
    const conGuia = e && e.guia, bloq = conGuia ? 'disabled' : '', campo = (id, t, v, x, nota) => `<label style="display:block;font-size:.85rem;font-weight:600;">${t}<input id="ev-${id}" value="${A(v)}" autocomplete="off" style="${inp}margin-top:4px;" ${x || ''}><small id="ev-${id}-n" class="note" style="font-weight:400;display:block;text-align:left;margin:3px 0 0;">${nota || ''}</small></label>`;
    e = e || {};
    cu.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;max-width:640px;">
      ${campo('remito', 'N.º de remito', e.remito, bloq + ' onchange="EV.repetido()"')}
      ${campo('cliente', 'Cliente', e.cliente, bloq + ' list="ev-clientes" onchange="EV.elegirCliente()"')}
      ${campo('factura', 'N.º de factura', e.factura, '', 'Opcional: puede completarse después')}
      ${campo('valor', 'Valor declarado', e.valor == null ? '' : String(e.valor).replace('.', ','), bloq + ' inputmode="decimal"')}
      ${campo('bultos', 'Cantidad de bultos', e.bultos, bloq + ' inputmode="numeric"')}
      <div id="ev-suc"></div>
      ${campo('direccion', 'Dirección de entrega', e.direccion, bloq, 'La trae del cliente')}
      ${campo('localidad', 'Localidad', e.localidad, bloq, 'Es lo que ve el fletero antes de escanear')}
      </div><datalist id="ev-clientes">${clientes.map(c => `<option value="${A(nombreCli(c))}">${H([c.fantasia, c.localidad].filter(Boolean).join(' · '))}</option>`).join('')}</datalist>
      <p id="ev-error" class="error" style="display:none;"></p>
      <button type="button" id="ev-ok" class="btn btn-gold" style="margin-top:14px;width:auto;" onclick="EV.guardar(${e._id ? `'${e._id}'` : ''})">${e._id ? 'Guardar cambios' : 'Guardar y generar QR'}</button>${e._id ? ` <button type="button" class="btn btn-ghost" style="margin-top:14px;width:auto;" onclick="EV.abrir('ver')">Cancelar</button>` : ''}
      ${conGuia ? `<p class="note" style="text-align:left;">Ya figura en la guía ${nGuia(e.guia)}: solo puede completarse la factura.</p>` : ''}`;
    $(conGuia ? 'ev-factura' : 'ev-remito').focus();
  }
  function elegirCliente(){
    const n = normBusqueda($('ev-cliente').value.trim()); $('ev-suc').innerHTML = ''; if(!n) return;
    const c = clientes.find(x => normBusqueda(nombreCli(x)) === n || normBusqueda(x.fantasia) === n);
    $('ev-cliente-n').textContent = c ? '' : 'No está en su lista de clientes: complete la dirección.';
    if(!c) return; $('ev-cliente').value = nombreCli(c);
    const pon = o => { $('ev-direccion').value = o.direccion || ''; $('ev-localidad').value = o.localidad || ''; }; pon(c);
    const S = c.sucursales || []; if(!S.length) return;
    $('ev-suc').innerHTML = `<label style="display:block;font-size:.85rem;font-weight:600;">Sucursal<select id="ev-suc-s" style="${inp}margin-top:4px;"><option value="">Casa central</option>${S.map((s, i) => `<option value="${i}">${H(s.nombre || s.comoFactura || 'Sucursal ' + (i + 1))}</option>`).join('')}</select></label>`;
    $('ev-suc-s').onchange = ev => pon(ev.target.value === '' ? c : S[+ev.target.value]);
  }
  async function repetido(){
    const n = $('ev-remito-n'), k = claveRto($('ev-remito').value); if(n) n.innerHTML = ''; if(!k) return null;
    try{ const s = await db.collection('envios').where('remitoClave', '==', k).get(); const d = s.docs.map(x => ({ _id: x.id, ...x.data() })).filter(x => x.estado !== 'anulado' && x._id !== (abierto || ''))[0];
      if(d && $('ev-remito-n')) $('ev-remito-n').innerHTML = `<b style="color:#A6432F;">Ya cargado el ${dia(d.creado)}, envío ${d.numero}.</b>`; return d || null; } catch(e){ return null; }
  }
  async function guardar(id){
    const v = k => $('ev-' + k).value.trim(), er = $('ev-error'), no = t => { er.textContent = t; er.style.display = 'block'; }; er.style.display = 'none';
    const bultos = /^\d+$/.test(v('bultos')) ? +v('bultos') : 0, valor = numAr(v('valor'));
    if(!v('remito')) return no('Falta el número de remito.'); if(!v('cliente')) return no('Falta el cliente.');
    if(!(valor >= 0)) return no('Complete el valor declarado con un número.'); if(!bultos) return no('Complete la cantidad de bultos con un número entero.');
    const d = { remito: v('remito'), remitoClave: claveRto(v('remito')), cliente: v('cliente'), factura: v('factura'), valor: Math.round(valor * 100) / 100, bultos, direccion: v('direccion'), localidad: v('localidad') };
    const b = $('ev-ok'); b.disabled = true;
    try{
      if(!id){ const r = await repetido(); if(r && !await dsConfirm(`El remito ${d.remito} ya está en el envío ${r.numero}\n${r.cliente} · ${dia(r.creado)}. ¿Cargar otro envío con el mismo remito?`)){ b.disabled = false; return; } }
      const pub = { bultos, zona: d.localidad };
      if(id){
        const ref = db.collection('envios').doc(id);
        await db.runTransaction(async tx => { const x = (await tx.get(ref)).data(); if(!x) throw new Error('el envío ya no existe.');
          const pr = db.collection('envios_pub').doc(String(x.numero)), p = await tx.get(pr);
          if(x.guia){ tx.update(ref, { factura: d.factura }); return; }
          tx.update(ref, d); if(p.exists && x.estado === 'disponible') tx.update(pr, pub); });
        dsToast('Envío guardado'); abrir('ver'); return;
      }
      const ref = db.collection('envios').doc(), cn = db.collection('config').doc('envios_num'); let numero = 0;
      await db.runTransaction(async tx => { const c = await tx.get(cn); numero = ((c.exists && +c.data().n) || 0) + 1;
        tx.set(cn, { n: numero });
        tx.set(ref, { numero, ...d, estado: 'disponible', retiroMail: '', retiroNombre: '', retiroFecha: null, guia: null, papel: false, creado: new Date().toISOString(), creadoPor: yo() });
        tx.set(db.collection('envios_pub').doc(String(numero)), { numero, ...pub, estado: 'disponible' }); });
      etiqueta({ _id: ref.id, numero, ...d }, true);
    } catch(e){ mal(e); b.disabled = false; }
  }

  // ---------- Etiqueta ----------
  function lienzo(e){
    const q = qrcode(0, 'M'); q.addData(URL_RETIRO + e._id); q.make();
    const n = q.getModuleCount(), m = Math.floor(560 / (n + 8)), lado = m * (n + 8), W = 600, x0 = Math.floor((W - lado) / 2), c = document.createElement('canvas'); c.width = W; c.height = lado + 100;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#000';
    for(let f = 0; f < n; f++) for(let k = 0; k < n; k++) if(q.isDark(f, k)) g.fillRect(x0 + (k + 4) * m, (f + 4) * m, m, m);
    g.textAlign = 'center'; const t = (txt, tam, y) => { do{ g.font = `bold ${tam}px Arial`; tam--; } while(g.measureText(txt).width > W - 30 && tam > 12); g.fillText(txt, W / 2, y); };
    t('Envío ' + e.numero, 44, lado + 24); t('Remito ' + e.remito, 34, lado + 72); return c;
  }
  const png = c => new Promise(r => c.toBlob(r, 'image/png'));
  function etiqueta(e, nuevo){
    if(typeof e === 'string') e = uno(e); if(!e) return;
    const c = lienzo(e); c.id = 'ev-qr'; c.style.cssText = 'width:210px;height:auto;border:1px solid var(--line);border-radius:6px;';
    pvModal('Etiqueta del envío ' + e.numero, `<div style="text-align:center;"><div id="ev-qr-caja"></div><p style="margin:8px 0;"><b>${H(e.cliente)}</b> · ${e.bultos} ${e.bultos === 1 ? 'bulto' : 'bultos'}</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;"><button type="button" class="btn btn-gold" style="width:auto;" id="ev-copiar">Copiar imagen</button><button type="button" class="btn btn-ghost" style="width:auto;" id="ev-bajar">Descargar imagen</button></div>
      ${nuevo ? '<p style="margin:14px 0 0;"><button type="button" class="btn-mini" onclick="cerrarPublicar();EV.abrir(\'cargar\')">Cargar otro envío</button></p>' : ''}</div>`);
    $('ev-qr-caja').appendChild(c); if(nuevo) abrir('ver');
    $('ev-copiar').onclick = async () => { try{ await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(c) })]); dsToast('Imagen copiada'); } catch(x){ console.error(x); alert('Este navegador no permite copiar la imagen. Use «Descargar imagen».'); } };
    $('ev-bajar').onclick = async () => bajar(await png(c), `envio-${e.numero}.png`);
  }
  function bajar(blob, nombre){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }

  // ---------- Ver ----------
  function escuchar(q, mapa){ let primera = true; const f = q.onSnapshot(s => { mapa.clear(); s.docs.forEach(d => mapa.set(d.id, { _id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })); if(!visible()){ if(!primera) cortar(); primera = false; return; } primera = false; pintar(); }, falla); oir.push(f); }
  function ver(){
    pend = new Map(); ult = new Map();
    escuchar(db.collection('envios').where('estado', 'in', ['disponible', 'retirado']), pend);
    escuchar(db.collection('envios').orderBy('numero', 'desc').limit(200), ult);
  }
  const dias = v => { const d = F(v); return d ? Math.floor((Date.now() - d) / 864e5) : 0; };
  function estadoHtml(e){
    if(e.estado === 'anulado') return '<span class="meta">Anulado</span>';
    if(e.estado === 'disponible') return 'Disponible' + (dias(e.creado) > 1 ? ` <span class="meta">hace ${dias(e.creado)} días</span>` : '');
    if(e.estado === 'retirado'){ const n = dias(e.retiroFecha); return `<b style="color:${n > 1 ? '#A6432F' : '#96610A'};">Falta el remito${n > 1 ? ` hace ${n} días` : ''}</b>`; }
    return `<b style="color:#4F6B3C;">✓ Remito subido</b><br><span class="meta">${dia(e.fotoFecha)} ${hora(e.fotoFecha)} · Original en papel: ${e.papel ? 'recibido' : 'pendiente'}</span>`;
  }
  function pintar(){
    if(vista !== 'ver' || !$('ev-cuerpo')) return;
    const L = lista(), n = f => L.filter(FILTRO[f]).length, foco = document.activeElement && document.activeElement.id === 'ev-busca';
    const sinGuia = new Map(); L.filter(e => !e.guia && (e.estado === 'retirado' || e.estado === 'entregado')).forEach(e => { if(!sinGuia.has(e.retiroMail)) sinGuia.set(e.retiroMail, []); sinGuia.get(e.retiroMail).push(e); });
    const q = normBusqueda(busca), V = L.filter(FILTRO[filtro]).filter(e => !q || normBusqueda([e.numero, e.remito, e.cliente, e.factura, e.retiroNombre, e.guia && nGuia(e.guia)].join(' ')).includes(q));
    $('ev-cuerpo').innerHTML = `${[...sinGuia].map(([m, E]) => `<div style="border:1px solid #3D2B4E;background:#F7F3FA;border-radius:12px;padding:10px 12px;margin-bottom:10px;"><b>${H(E[0].retiroNombre)}</b> retiró, sin guía:<div style="display:grid;gap:4px;margin:6px 0;">${E.map(e => `<label style="display:flex;gap:8px;align-items:center;font-size:.88rem;"><input type="checkbox" ${quitados.has(e._id) ? '' : 'checked'} data-e="${e._id}" onchange="EV.tildar('${e._id}',this.checked)"> ${e.numero} · ${H(e.cliente)} · ${e.bultos} b. · ${dia(e.retiroFecha)} ${hora(e.retiroFecha)}</label>`).join('')}</div><button type="button" class="btn btn-gold" style="width:auto;" data-m="${A(m)}" onclick="EV.emitir(this.dataset.m, this)">Emitir guía e imprimir</button></div>`).join('')}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">${[['todos', 'Todos'], ['disp', 'Disponibles'], ['falta', 'Falta el remito']].map(([k, t]) => `<button type="button" class="btn-mini" style="${filtro === k ? 'background:#F1ECF5!important;border-color:#3D2B4E!important;font-weight:700;' : ''}" onclick="EV.filtrar('${k}')">${t}${k === 'todos' ? '' : ` (${n(k)})`}</button>`).join('')}<input id="ev-busca" placeholder="Buscar remito, cliente, fletero o guía" value="${A(busca)}" oninput="EV.buscar(this.value)" style="flex:1 1 200px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;"></div>
      ${V.length ? `<div class="tw"><table style="width:100%;border-collapse:collapse;font-size:.87rem;"><tr style="text-align:left;"><th style="padding:6px;">Envío</th><th style="padding:6px;">Destino</th><th style="padding:6px;">Quién lo retiró</th><th style="padding:6px;">Estado</th><th></th></tr>${V.map(e => `<tr style="border-top:1px solid var(--line);vertical-align:top;${e.estado === 'anulado' ? 'opacity:.5;' : ''}"><td style="padding:6px;"><b>${e.numero}</b><br><span class="meta">${dia(e.creado)}<br>Rto. ${H(e.remito)}</span></td><td style="padding:6px;">${H(e.cliente)}<br><span class="meta">${H(e.localidad)} · ${e.bultos} b.</span></td><td style="padding:6px;">${e.retiroMail ? `${H(e.retiroNombre)}<br><span class="meta">${dia(e.retiroFecha)} ${hora(e.retiroFecha)}${e.guia ? ' · Guía ' + nGuia(e.guia) : ''}</span>` : '—'}</td><td style="padding:6px;">${estadoHtml(e)}</td><td style="padding:6px;text-align:right;"><button type="button" class="btn-mini" onclick="EV.detalle('${e._id}')">Abrir</button></td></tr>`).join('')}</table></div>` : '<p class="empty-msg">No hay envíos en esta vista.</p>'}
      ${esDueno() ? espacio(L) : ''}`;
    if(foco){ const b = $('ev-busca'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
  }
  const FILTRO = { todos: () => true, disp: e => e.estado === 'disponible', falta: e => e.estado === 'retirado' };
  function detalle(id){
    const e = uno(id); if(!e) return; const due = esDueno(), b = (t, f, g) => `<button type="button" class="btn ${g ? 'btn-gold' : 'btn-ghost'}" style="width:auto;" onclick="${f}">${t}</button>`;
    pvModal('Envío ' + e.numero, `<div id="ev-foto">${e.estado === 'entregado' ? (e.fotoArchivada ? '<p class="note">La foto se descargó y se quitó de la app.</p>' : '<p class="empty-msg">Cargando foto…</p>') : ''}</div>
      <p style="line-height:1.6;margin:8px 0;"><b>${H(e.cliente)}</b><br>${H([e.direccion, e.localidad].filter(Boolean).join(', '))}<br>Remito ${H(e.remito)} · Factura ${H(e.factura || 'pendiente')}<br>Valor declarado ${plata(e.valor)} · ${e.bultos} ${e.bultos === 1 ? 'bulto' : 'bultos'}${e.guia ? '<br>Guía ' + nGuia(e.guia) : ''}${e.retiroMail ? `<br>Retiró: ${H(e.retiroNombre)}, ${dia(e.retiroFecha)} ${hora(e.retiroFecha)}` : ''}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">${e.estado === 'entregado' ? b(e.papel ? 'Original en papel: marcar pendiente' : 'Original en papel recibido', `EV.papel('${id}',${!e.papel})`, !e.papel) : ''}${e.estado !== 'anulado' ? b('Ver etiqueta', `EV.etiqueta('${id}')`) + b(e.guia ? 'Completar factura' : 'Modificar', `EV.modificar('${id}')`) : ''}
      ${e.estado === 'disponible' ? b('Anular envío', `EV.anular('${id}')`) : ''}${due && e.retiroMail && e.estado !== 'anulado' ? b('Anular el retiro', `EV.anularRetiro('${id}')`) : ''}${due && e.estado === 'entregado' && !e.fotoArchivada ? b('Pedir otra foto', `EV.otraFoto('${id}')`) : ''}</div>`);
    if(e.estado === 'entregado' && !e.fotoArchivada) db.collection('envios_fotos').doc(id).get().then(d => { const x = d.exists && String(d.data().img || ''); if(!$('ev-foto')) return;
      if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x || '')){ $('ev-foto').innerHTML = '<p class="note">No se encontró la foto.</p>'; return; }
      $('ev-foto').innerHTML = '<img alt="Remito firmado" style="max-width:100%;max-height:420px;display:block;margin:0 auto;border-radius:8px;cursor:zoom-in;"><p style="text-align:center;margin:6px 0;"><a href="#">Descargar foto</a></p>';
      const im = $('ev-foto').querySelector('img'); im.src = x; im.onclick = () => verImagenGrandeAC(x);
      $('ev-foto').querySelector('a').onclick = async ev => { ev.preventDefault(); bajar(await (await fetch(x)).blob(), `remito-${e.remito.replace(/[^\w-]/g, '_')}-envio-${e.numero}.jpg`); }; }).catch(x => { if($('ev-foto')) $('ev-foto').innerHTML = `<p class="note">No se pudo leer la foto: ${H(x.message)}</p>`; });
  }
  const cambiar = async (id, d, txt) => { try{ await db.collection('envios').doc(id).update(d); cerrarPublicar(); dsToast(txt); } catch(e){ mal(e); } };
  const papel = (id, v) => cambiar(id, { papel: v }, v ? 'Original recibido' : 'Original pendiente');
  function modificar(id){ const e = uno(id); cerrarPublicar(); abrir('cargar'); abierto = id; formulario(e); }
  async function anular(id){ const e = uno(id); if(!await dsConfirm(`¿Anular el envío ${e.numero}?\nLa etiqueta deja de servir. El número no se reutiliza.`)) return;
    try{ await db.runTransaction(async tx => { const r = db.collection('envios').doc(id), x = (await tx.get(r)).data(); if(x.estado !== 'disponible') throw new Error('ya fue retirado.'); tx.update(r, { estado: 'anulado' }); tx.update(db.collection('envios_pub').doc(String(x.numero)), { estado: 'anulado' }); }); cerrarPublicar(); dsToast('Envío anulado'); } catch(x){ mal(x); } }
  async function anularRetiro(id){ const e = uno(id); if(e.guia){ alert(`El envío figura en la guía ${nGuia(e.guia)}. Anule primero esa guía.`); return; }
    if(!await dsConfirm(`¿Anular el retiro del envío ${e.numero}?\nDeja de figurar a nombre de ${e.retiroNombre} y vuelve a estar disponible.${e.estado === 'entregado' ? ' Se borra la foto del remito.' : ''}`)) return;
    try{ await db.runTransaction(async tx => { const r = db.collection('envios').doc(id), x = (await tx.get(r)).data(); if(x.guia) throw new Error('ya tiene una guía.');
        tx.update(r, { estado: 'disponible', retiroMail: '', retiroNombre: '', retiroFecha: null, fotoFecha: null, fotoBytes: 0, papel: false }); tx.update(db.collection('envios_pub').doc(String(x.numero)), { estado: 'disponible', envio: '' }); tx.delete(db.collection('envios_fotos').doc(id)); });
      await ccLog('Retiro anulado', `Envío ${e.numero} · ${e.retiroNombre}`); cerrarPublicar(); dsToast('Retiro anulado'); } catch(x){ mal(x); } }
  async function otraFoto(id){ const e = uno(id); if(!await dsConfirm(`¿Pedir otra foto del envío ${e.numero}?\nSe borra la actual y ${e.retiroNombre} vuelve a tenerla pendiente.`)) return;
    try{ const b = db.batch(); b.update(db.collection('envios').doc(id), { estado: 'retirado', fotoFecha: null, fotoBytes: 0 }); b.delete(db.collection('envios_fotos').doc(id)); await b.commit(); cerrarPublicar(); dsToast('Foto pendiente'); } catch(x){ mal(x); } }

  // ---------- Hoja guia ----------
  async function emitir(m, boton){
    const E = lista().filter(e => e.retiroMail === m && !e.guia && e.estado !== 'anulado' && !quitados.has(e._id)); if(!E.length){ alert('Tilde al menos un envío.'); return; }
    if(E.length > 100){ alert('Son más de 100 envíos: destilde algunos y emita dos guías.'); return; }
    const w = window.open('', '_blank'); if(!w){ alert('Permita las ventanas emergentes para imprimir la guía.'); return; }
    w.document.write('<p style="font-family:Arial">Preparando la guía…</p>'); boton.disabled = true;
    try{
      const cn = db.collection('config').doc('guias_num'); let G;
      await db.runTransaction(async tx => {
        const c = await tx.get(cn), n = ((c.exists && +c.data().n) || 0) + 1, X = [];
        for(const e of E){ const r = db.collection('envios').doc(e._id), d = (await tx.get(r)).data(); if(!d || d.guia || d.retiroMail !== m || d.estado === 'anulado') throw new Error(`el envío ${e.numero} cambió mientras tanto. Vuelva a intentar.`); X.push([r, d]); }
        X.sort((a, b) => a[1].numero - b[1].numero);
        G = { numero: n, fecha: new Date().toISOString(), mail: m, nombre: X[0][1].retiroNombre, envios: X.map(([r, d]) => ({ id: r.id, numero: d.numero, remito: d.remito, cliente: d.cliente, factura: d.factura || '', valor: d.valor, bultos: d.bultos })), anulada: false, emitidaPor: yo() };
        tx.set(cn, { n }); tx.set(db.collection('guias').doc(String(n)), G); X.forEach(([r]) => tx.update(r, { guia: n }));
      });
      imprimir(G, w); dsToast(`Guía ${nGuia(G.numero)} emitida`);
    } catch(e){ w.close(); boton.disabled = false; mal(e); }
  }
  function imprimir(g, w){
    if(typeof g === 'number') g = guias.find(x => x.numero === g); if(!g) return; w = w || window.open('', '_blank'); if(!w){ alert('Permita las ventanas emergentes para imprimir la guía.'); return; }
    const E = g.envios, tot = E.reduce((s, e) => s + (+e.valor || 0), 0), bu = E.reduce((s, e) => s + (+e.bultos || 0), 0);
    w.document.open(); w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Guía ${nGuia(g.numero)}</title><style>@page{size:A4;margin:14mm}body{font-family:Arial,sans-serif;color:#222;font-size:13px;margin:0}table{width:100%;border-collapse:collapse;margin-top:14px}td,th{border:1px solid #777;padding:7px;text-align:left;overflow-wrap:anywhere}tr{break-inside:avoid}.r{text-align:right;white-space:nowrap}.f{display:flex;gap:50px;margin-top:80px;text-align:center;break-inside:avoid}.f div{flex:1;border-top:1px solid #333;padding-top:6px}</style></head><body>
      <div style="display:flex;justify-content:space-between;border-bottom:2px solid #3D2B4E;padding-bottom:10px;"><div><b style="font-size:20px;color:#3D2B4E;">OnLineTextil</b><br>Retiró: <b>${H(g.nombre)}</b></div><div style="text-align:right;"><b style="font-size:19px;">GUÍA N.º ${nGuia(g.numero)}</b><br>Fecha: ${dia(g.fecha)}${g.anulada ? '<br><b style="color:#A6432F;font-size:17px;">ANULADA</b>' : ''}</div></div>
      <table><thead><tr><th>N.º de remito</th><th>Cliente</th><th>N.º de factura</th><th class="r">Valor declarado</th><th class="r">Bultos</th></tr></thead><tbody>${E.map(e => `<tr><td>${H(e.remito)}</td><td>${H(e.cliente)}</td><td>${H(e.factura || 'Pendiente')}</td><td class="r">${plata(e.valor)}</td><td class="r">${e.bultos}</td></tr>`).join('')}<tr><td colspan="3" class="r"><b>Total</b></td><td class="r"><b>${plata(tot)}</b></td><td class="r"><b>${bu}</b></td></tr></tbody></table>
      <p>Recibí los envíos detallados.</p><div class="f"><div>Firma</div><div>Aclaración</div></div></body></html>`); w.document.close(); setTimeout(() => { try{ w.focus(); w.print(); } catch(e){} }, 400);
  }
  async function verGuias(){
    try{ guias = (await db.collection('guias').orderBy('numero', 'desc').limit(200).get()).docs.map(d => d.data()); } catch(e){ return falla(e); } if(vista !== 'guias') return;
    $('ev-cuerpo').innerHTML = guias.length ? `<div class="tw"><table style="width:100%;border-collapse:collapse;font-size:.87rem;">${guias.map(g => `<tr style="border-top:1px solid var(--line);${g.anulada ? 'opacity:.6;' : ''}"><td style="padding:7px;"><b>N.º ${nGuia(g.numero)}</b>${g.anulada ? ' <b style="color:#A6432F;">ANULADA</b>' : ''}<br><span class="meta">${dia(g.fecha)}</span></td><td style="padding:7px;">${H(g.nombre)}<br><span class="meta">${g.envios.length} ${g.envios.length === 1 ? 'envío' : 'envíos'}: ${H(g.envios.map(e => e.remito).join(', '))}</span></td><td style="padding:7px;text-align:right;white-space:nowrap;"><button type="button" class="btn-mini" onclick="EV.imprimir(${g.numero})">Imprimir</button>${esDueno() && !g.anulada ? ` <button type="button" class="btn-mini" onclick="EV.anularGuia(${g.numero})">Anular</button>` : ''}</td></tr>`).join('')}</table></div>` : '<p class="empty-msg">Todavía no se emitió ninguna guía. Se emiten desde «Ver envíos», después del escaneo.</p>';
  }
  async function anularGuia(n){
    if(!await dsConfirm(`¿Anular la guía ${nGuia(n)}?\nEl número no se reutiliza y sus envíos pueden pasar a otra guía.`)) return;
    try{ await db.runTransaction(async tx => { const r = db.collection('guias').doc(String(n)), g = (await tx.get(r)).data(); if(g.anulada) throw new Error('ya estaba anulada.'); const X = []; for(const e of g.envios){ const q = db.collection('envios').doc(e.id), d = await tx.get(q); if(d.exists && d.data().guia === n) X.push(q); }
      tx.update(r, { anulada: true, anuladaFecha: new Date().toISOString(), anuladaPor: yo() }); X.forEach(q => tx.update(q, { guia: null })); }); dsToast('Guía anulada'); verGuias(); } catch(e){ mal(e); }
  }

  // ---------- Fleteros ----------
  async function verFleteros(){
    if(!esDueno()) return abrir('ver');
    try{ fleteros = (await db.collection('fleteros').get()).docs.map(d => ({ mail: d.id, ...d.data() })).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre))); } catch(e){ return falla(e); } if(vista !== 'fleteros') return;
    $('ev-cuerpo').innerHTML = `<p class="note" style="text-align:left;">Solo estas personas, además de su equipo, pueden retirar envíos. No entran a la app: ven únicamente la página de retiro.</p><div style="display:grid;gap:6px;margin-bottom:12px;">${fleteros.map((f, i) => `<div style="display:flex;gap:8px;align-items:center;background:var(--cream);border-radius:10px;padding:8px 10px;"><div style="flex:1;min-width:0;overflow-wrap:anywhere;"><b>${H(f.nombre)}</b>${f.activo ? '' : ' <span class="meta">sin acceso</span>'}<br><span class="meta">${H(f.mail)}</span></div><button type="button" class="btn-mini" onclick="EV.activar(${i})">${f.activo ? 'Quitar acceso' : 'Dar acceso'}</button></div>`).join('') || '<p class="empty-msg">Todavía no autorizó a nadie.</p>'}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;"><input id="ev-f-nom" placeholder="Nombre y apellido" style="${inp}flex:1 1 180px;width:auto;"><input id="ev-f-mail" type="email" placeholder="Correo de Google" style="${inp}flex:1 1 200px;width:auto;"><button type="button" class="btn btn-gold" style="width:auto;" onclick="EV.agregar()">Autorizar</button></div>
      <p class="note" style="text-align:left;">Página de retiro: <a href="retiro/" target="_blank">${URL_RETIRO.replace('?e=', '')}</a></p>`;
  }
  async function agregar(){ const nombre = $('ev-f-nom').value.trim().slice(0, 80), m = $('ev-f-mail').value.trim().toLowerCase(); if(!nombre || !/^[^@\s\/]+@[^@\s\/]+\.[^@\s\/]+$/.test(m)){ alert('Complete el nombre y un correo de Google válido.'); return; }
    if(fleteros.some(f => f.mail === m)){ alert('Ese correo ya está en la lista.'); return; }
    try{ await db.collection('fleteros').doc(m).set({ nombre, activo: true, alta: new Date().toISOString() }); dsToast('Fletero autorizado'); verFleteros(); } catch(e){ mal(e); } }
  async function activar(i){ const f = fleteros[i]; if(f.activo && !await dsConfirm(`¿Quitarle el acceso a ${f.nombre}?\nSus retiros anteriores se conservan.`)) return; try{ await db.collection('fleteros').doc(f.mail).update({ activo: !f.activo }); verFleteros(); } catch(e){ mal(e); } }

  // ---------- Espacio de las fotos (el plan gratuito de Firebase tiene 1 GB para toda la app) ----------
  function espacio(L){ const V = viejas(L); return V.length ? `<p class="note" style="text-align:left;margin-top:14px;">Hay ${V.length} fotos de remitos de más de 6 meses. <a href="#" onclick="event.preventDefault();EV.archivar()">Descargarlas y liberar espacio</a></p>` : ''; }
  const viejas = L => L.filter(e => e.estado === 'entregado' && e.fotoFecha && !e.fotoArchivada && dias(e.fotoFecha) > 180);
  async function archivar(){
    const V = viejas(lista()).slice(0, 150); if(!V.length) return;
    try{ await cargarJSZip(); const z = new JSZip(), ok = [];
      for(const e of V){ const d = await db.collection('envios_fotos').doc(e._id).get(); if(!d.exists) continue; z.file(`envio-${e.numero}-remito-${e.remito.replace(/[^\w-]/g, '_')}.jpg`, String(d.data().img).split(',')[1], { base64: true }); ok.push(e); }
      if(!ok.length){ alert('No se encontraron fotos para descargar.'); return; }
      bajar(await z.generateAsync({ type: 'blob' }), `remitos-firmados-${new Date().toISOString().slice(0, 10)}.zip`);
      if(!await dsConfirm(`¿Borrar de la app las ${ok.length} fotos descargadas?\nCompruebe antes que el archivo .zip esté en su computadora y se abra. No se puede deshacer.`)) return;
      const b = db.batch(); ok.forEach(e => { b.delete(db.collection('envios_fotos').doc(e._id)); b.update(db.collection('envios').doc(e._id), { fotoArchivada: true }); }); await b.commit(); dsToast(`${ok.length} fotos quitadas de la app`);
    } catch(e){ mal(e); }
  }
  return { abrir, elegirCliente, repetido, guardar, etiqueta, detalle, papel, modificar, anular, anularRetiro, otraFoto, emitir, imprimir, anularGuia, agregar, activar, archivar,
    filtrar: k => { filtro = k; pintar(); }, buscar: t => { busca = t; pintar(); }, tildar: (id, v) => v ? quitados.delete(id) : quitados.add(id) };
})();
