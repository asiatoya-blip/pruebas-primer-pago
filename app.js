import { PROPUESTAS, PERSONAS, MUNICIPIOS, DOMINIOS, CAMPOS, orden, validar, celular, cifras, datosDistintos, aCSV, deCSV, resumen } from './logica.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), dlg = $('#dialogo'), CLAVE = 'pruebas-primer-pago-v1';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
const guardar = f => {
  const t = leer(), i = t.findIndex(x => x.sesion === f.sesion && x.posicion === f.posicion);
  if (i < 0) t.push(f); else t[i] = f;
  localStorage.setItem(CLAVE, JSON.stringify(t));
};
const ahora = () => performance.now(), seg = ms => Math.round(ms / 100) / 10;
const crear = (texto, clase, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = clase; b.textContent = texto; b.onclick = fn; return b; };
let S = null, T = null, importadas = []; // sesión, intento en curso, resultados de otros equipos

function vista(titulo, bajada, html, barra = false) {
  $('#titulo').textContent = titulo; $('#bajada').textContent = bajada; app.innerHTML = html; $('#barra').hidden = !barra;
  scrollTo(0, 0); $('#titulo').focus({ preventScroll: true });
}

// ---------- Inicio ----------
function inicio() {
  T = null;
  vista('Prueba del formulario de primer pago', 'Mide cuánto tarda y cuántos errores tiene cada propuesta.', `<div class="tarjeta">
  <form class="bloque" id="f-inicio" novalidate>
    <h2>Nueva sesión</h2>
    <div class="dos">
      <div class="campo"><label for="num">Número de participante</label><span class="ayuda">Del 1 al 999. No escriba nombres.</span><input id="num" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-describedby="e-num"><p class="error" id="e-num" role="alert"></p></div>
      <div class="campo"><label for="tarea">Tarea</label><span class="ayuda">Use la misma con todas las personas.</span><select id="tarea"><option value="escaneo">Con escaneo del documento</option><option value="mano">Escribir todo a mano</option></select></div>
    </div>
    <div class="campo"><label for="cual">Propuestas</label><select id="cual"><option value="">Las cuatro, en orden rotado (recomendado)</option>${Object.entries(PROPUESTAS).map(([k, p]) => `<option value="${k}">Solo ${k}: ${p.nombre}</option>`).join('')}</select></div>
    <p class="ayuda">Se guardan tiempos, cantidad de teclas y aciertos. Nunca se guarda lo que la persona escribe.</p>
    <button class="boton ancha">Empezar</button>
  </form>
  <div class="bloque"><h2>Ver sin medir</h2><div class="acciones">${Object.entries(PROPUESTAS).map(([k, p]) => `<button type="button" class="enlace" data-ver="${k}">${k}. ${p.nombre}</button>`).join('')}</div></div>
  <div class="bloque"><h2>Resultados</h2><button type="button" class="boton claro" id="ir-res">Ver resultados</button></div></div>`);
  $('#f-inicio').onsubmit = e => {
    e.preventDefault();
    const n = +$('#num').value, una = $('#cual').value;
    if (!(Number.isInteger(n) && n >= 1)) { $('#e-num').textContent = 'Escriba un número del 1 al 999.'; $('#num').focus(); return; }
    S = { id: Date.now().toString(36), n, tarea: $('#tarea').value, cola: una ? [una] : orden(n), i: 0, medir: true };
    ficha();
  };
  $$('[data-ver]').forEach(b => { b.onclick = () => verSinMedir(b.dataset.ver); });
  $('#ir-res').onclick = resultados;
}
function verSinMedir(k) { S = { id: 'vista', n: 1, tarea: 'escaneo', cola: [k], i: 0, medir: false }; formulario(); }

const bonito = n => n.replace(/\B(?=(\d{3})+$)/g, ' ');
const cel = n => n.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
const fichaHTML = p => `<div class="ficha"><dl>${[['Nombres', p.nombres], ['Apellidos', p.apellidos], ['Cédula', bonito(p.numero)], ['Nacimiento', `${p.dia} / ${p.mes} / ${p.anio}`], ['Nacionalidad', 'Colombiana'], ['Expedición', p.lugar], ['Celular', cel(p.celular)], ['Correo', p.correo], ['Dirección', `${p.via} ${p.via1} # ${p.via2} - ${p.placa}`], ['Pasaporte', p.pasaporte], ['Medio de pago', 'PSE']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`;
function ficha() {
  vista(`Formulario ${S.i + 1} de ${S.cola.length}`, 'Imagine que usted es esta persona.', `<div class="tarjeta"><div class="bloque"><h2>Estos son sus datos</h2>${fichaHTML(PERSONAS[S.i])}</div>
  <div class="bloque"><p><b>Su tarea:</b> haga el primer pago del pasaporte con estos datos. ${S.tarea === 'escaneo' ? 'Use «Escanear documento».' : 'Escriba los datos a mano.'}</p><p class="ayuda">El tiempo empieza al tocar el botón. Hágalo a su ritmo normal.</p><button class="boton ancha" id="ya">Empezar formulario</button></div></div>`);
  $('#ya').onclick = formulario;
}

// ---------- Formulario ----------
const ICONO = {
  escanear: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 10h1.500l1-1.500h3l1 1.500H16v5H8z"/><circle cx="12" cy="12.300" r="1.300"/>',
  imagenes: '<path d="M7 7h13v13H7zM4 17V4h13"/><path d="m8 18 4-5 3 3 2-2 3 4"/>',
  pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
};
const metodoHTML = (m, t, a) => `<button type="button" class="metodo" data-m="${m}" aria-pressed="false"><i><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO[m]}</svg></i><span><b>${t}</b><small>${a}</small></span></button>`;
const campo = (id, rotulo, extra = '', ayuda = '') => `<div class="campo" data-campo="${id}"><label for="${id}">${rotulo}</label>${ayuda ? `<span class="ayuda" id="a-${id}">${ayuda}</span>` : ''}<input id="${id}" type="text" autocomplete="off" aria-describedby="${ayuda ? `a-${id} ` : ''}e-${id}" ${extra}><p class="error" id="e-${id}"></p></div>`;
const correoHTML = (id, rotulo, ayuda) => `<div class="campo" data-campo="${id}"><label for="${id}">${rotulo}</label><span class="ayuda" id="a-${id}">${ayuda}</span><input id="${id}" type="email" inputmode="email" maxlength="254" spellcheck="false" autocapitalize="none" autocomplete="off" aria-describedby="a-${id} e-${id}"><div class="chips" data-para="${id}" role="group" aria-label="Completar el correo"></div><p class="error" id="e-${id}"></p></div>`;
const radio = (grupo, valor, ayuda) => `<label class="opcion"><input type="radio" name="${grupo}" value="${valor}" ${valor === 'PSE' ? 'checked' : ''}><span><b>${valor}</b><small>${ayuda}</small></span></label>`;
const AVISO = 'Revise bien que este sea su correo. Allí recibirá las notificaciones.';

function formulario() {
  const k = S.cola[S.i], P = PROPUESTAS[k], oculto = P.pasos ? 'hidden' : '', paso = n => P.pasos ? `<span class="ayuda">Paso ${n} de 3</span><br>` : '';
  T = { k, P, p: PERSONAS[S.i], t0: ahora(), inicio: new Date().toISOString(), paso: 1, metodo: '', leyendo: false, leido: false, escaneo: 0, tarjeta: 0, teclas: 0, borrados: 0, fallidos: 0, sug: 0, usadas: 0, pegado: false, foco: {}, avisos: {}, vistos: {}, correoAceptado: '', fin: false, soltar() {} };
  vista('Realice el primer pago de su pasaporte', `${P.pasos ? 'Son tres pasos.' : 'Todo en una sola página.'} Tenga a mano el documento del titular.`, `
  <form class="tarjeta" id="f" novalidate><p class="alerta" id="alerta" role="alert" hidden></p>
  <section class="bloque" data-paso="1"><h2>${paso(1)}Documento del titular</h2>
    <div class="campo" data-campo="autoriza"><label class="casilla"><input type="checkbox" id="autoriza" aria-describedby="e-autoriza"><span>Autorizo el uso de mis datos para este trámite.</span></label><p class="error" id="e-autoriza"></p></div>
    <div class="campo" data-campo="metodo"><div class="metodos" id="metodo" tabindex="-1">${metodoHTML('escanear', 'Escanear documento', 'Tome fotos de la parte frontal y trasera')}${metodoHTML('imagenes', 'Adjuntar imágenes', 'Seleccione la parte frontal y trasera')}${metodoHTML('pdf', 'Adjuntar PDF', 'Cargar archivo')}</div>
      <button type="button" class="enlace" data-m="mano">¿No puede escanear su documento? Escriba sus datos manualmente</button><p class="error" id="e-metodo"></p></div>
    <div id="carga"></div><p id="lectura" class="aviso" role="status" hidden></p>
    <div id="datos" hidden><div class="dos">
      <div class="campo"><label for="tipo">Tipo de documento</label><select id="tipo"><option>Cédula de ciudadanía</option><option>Tarjeta de identidad</option><option>Registro civil</option></select></div>
      ${campo('numero', 'Número de documento', 'inputmode="numeric" maxlength="16"')}
      ${campo('nombres', 'Nombres', 'autocapitalize="words" spellcheck="false"')}${campo('apellidos', 'Apellidos', 'autocapitalize="words" spellcheck="false"')}
      <fieldset class="campo" data-campo="fecha"><legend>Fecha de nacimiento</legend><div class="fecha">${[['dia', 'Día', 2], ['mes', 'Mes', 2], ['anio', 'Año', 4]].map(([i, r, n]) => `<div><label for="${i}">${r}</label><input id="${i}" type="text" inputmode="numeric" maxlength="${n}" autocomplete="off" aria-describedby="e-fecha"></div>`).join('')}</div><p class="error" id="e-fecha"></p></fieldset>
      <div class="campo"><label for="nacionalidad">Nacionalidad</label><select id="nacionalidad"><option>Colombiana</option><option>Otra</option></select></div></div>
      <div class="separado">${campo('lugar', 'Lugar de expedición', 'list="municipios"', 'Escriba las primeras letras del municipio y elíjalo.')}<datalist id="municipios">${MUNICIPIOS.map(m => `<option value="${m}">`).join('')}</datalist></div></div>
    ${P.pasos ? '<button type="button" class="boton ancha" data-ir="2">Continuar</button>' : ''}</section>
  <section class="bloque" data-paso="2" ${oculto}><h2>${paso(2)}Contacto</h2>
    <div class="campo" data-campo="celular"><label for="celular">Celular</label><div class="tel"><span class="fijo"><span class="bandera" role="img" aria-label="Colombia"></span>+57</span><input id="celular" class="numero" type="tel" inputmode="numeric" maxlength="18" autocomplete="off" aria-describedby="e-celular"></div><p class="error" id="e-celular"></p></div>
    ${P.doble ? `<p class="aviso"><strong>${AVISO}</strong> Por eso se lo pedimos dos veces.</p><div class="dos">${correoHTML('correo', 'Correo electrónico', 'Ejemplo: nombre@correo.com')}${correoHTML('correo2', 'Confirme su correo', 'Escríbalo otra vez.')}</div>`
    : `${correoHTML('correo', 'Correo electrónico', 'Ejemplo: nombre@correo.com')}<div class="aviso" id="repaso" role="status" hidden><strong>${AVISO}</strong><output id="repaso-correo"></output></div>`}
    <div class="campo" data-campo="direccion" role="group" aria-labelledby="l-dir"><span class="rotulo" id="l-dir">Dirección</span><div class="cuatro">
      <div class="campo"><label for="via">Tipo de vía</label><select id="via" aria-describedby="e-direccion"><option value="">Elija</option>${['Calle', 'Carrera', 'Avenida', 'Diagonal', 'Transversal', 'Circular', 'Autopista'].map(v => `<option>${v}</option>`).join('')}</select></div>
      ${[['via1', 'Número'], ['via2', '# Número'], ['placa', '- Placa']].map(([i, r]) => `<div class="campo"><label for="${i}">${r}</label><input id="${i}" type="text" maxlength="10" autocomplete="off" aria-describedby="e-direccion"></div>`).join('')}</div><p class="error" id="e-direccion"></p></div>
    ${P.pasos ? '<div class="acciones"><button type="button" class="boton ancha" data-ir="3">Continuar</button><button type="button" class="enlace" data-ir="1">Volver</button></div>' : ''}</section>
  <section class="bloque" data-paso="3" ${oculto}><h2>${paso(3)}Pago</h2>
    <div class="dos"><fieldset class="campo" data-campo="pasaporte" id="pasaporte" tabindex="-1" aria-describedby="e-pasaporte"><legend>Pasaporte</legend><div class="opciones">${radio('pasaporte', 'Ordinario', '32 páginas<br>$121.000')}${radio('pasaporte', 'Ejecutivo', '48 páginas<br>$121.000')}</div><p class="error" id="e-pasaporte"></p></fieldset>
    <fieldset class="campo"><legend>Medio de pago</legend><div class="opciones">${radio('medio', 'PSE', 'En línea')}${radio('medio', 'Efectivo', 'En persona')}</div></fieldset></div>
    <div class="aviso revise" id="revise" hidden><strong>Revise antes de pagar</strong><dl><div><dt>Documento</dt><dd id="r-numero"></dd></div><div><dt>Celular</dt><dd id="r-celular"></dd></div><div><dt>Correo</dt><dd id="r-correo"></dd></div></dl></div>
    <p class="ayuda">Al pagar, confirma que los datos son del titular. También se usarán para su cita.</p>
    <div class="acciones"><button class="boton ancha">Pagar $121.000</button>${P.pasos ? '<button type="button" class="enlace" data-ir="2">Volver</button>' : ''}</div></section></form>`, true);
  $('#avance').textContent = S.medir ? `Formulario ${S.i + 1} de ${S.cola.length}` : `Propuesta ${k}`;
  $('#abandonar').textContent = S.medir ? 'Abandonar' : 'Salir';
  conectar($('#f'));
}

const TEXTOS = ['numero', 'nombres', 'apellidos', 'dia', 'mes', 'anio', 'lugar', 'celular', 'correo', 'correo2', 'via', 'via1', 'via2', 'placa'];
const datos = () => ({ ...Object.fromEntries(TEXTOS.map(i => [i, $('#' + i)?.value ?? ''])), pasaporte: $('[name=pasaporte]:checked')?.value || '', medio: $('[name=medio]:checked')?.value || '', autoriza: $('#autoriza').checked ? 'sí' : '', metodo: T.metodo, leyendo: T.leyendo, correoAceptado: T.correoAceptado });
const DE = { dia: 'fecha', mes: 'fecha', anio: 'fecha', via: 'direccion', via1: 'direccion', via2: 'direccion', placa: 'direccion' };
const PASO = { 1: ['autoriza', 'metodo', 'numero', 'nombres', 'apellidos', 'fecha', 'lugar'], 2: ['celular', 'correo', 'correo2', 'direccion'], 3: ['pasaporte'] };
const NOMBRE = { autoriza: 'autorización', metodo: 'documento', numero: 'número', nombres: 'nombres', apellidos: 'apellidos', fecha: 'nacimiento', lugar: 'expedición', celular: 'celular', correo: 'correo', correo2: 'confirmación del correo', direccion: 'dirección', pasaporte: 'pasaporte' };
const controles = c => Object.keys(DE).filter(i => DE[i] === c).concat(Object.values(DE).includes(c) ? [] : c);

// Valida un campo, pinta el aviso y lo cuenta una vez mientras no cambie su mensaje. Devuelve true si está bien.
function mostrar(c, contar = true) {
  if (c === 'correo2' && !T.P.doble) return true;
  if (PASO[1].slice(2).includes(c) && $('#datos').hidden) return true;
  const d = datos(), r = validar(c, d[c], d), e = $('#e-' + c);
  e.textContent = r?.msg || ''; $(`[data-campo="${c}"]`).classList.toggle('bien', !r);
  controles(c).forEach(i => { const x = $('#' + i); if (r && x.matches('input:not([type=checkbox]),select')) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
  if (r?.sugerencia) {
    e.append(crear(c === 'correo' ? 'Sí, corregir' : `Usar ${r.sugerencia}`, 'enlace', () => { $('#' + r.destino).value = r.sugerencia; T.usadas++; mostrar(c); if (c === 'correo' && $('#correo2')?.value) mostrar('correo2'); refrescar(); }));
    if (c === 'correo') e.append(crear('Dejar así', 'enlace', () => { T.correoAceptado = $('#correo').value.trim(); mostrar('correo'); refrescar(); }));
  }
  if (r && contar && T.vistos[c] !== r.msg) { T.avisos[c] = (T.avisos[c] || 0) + 1; if (r.sugerencia) T.sug++; }
  T.vistos[c] = r?.msg;
  return !r;
}
function refrescar() {
  const d = datos(), ok = c => !validar(c, d[c], d);
  if (!T.P.doble) { $('#repaso').hidden = !ok('correo'); $('#repaso-correo').textContent = d.correo.trim(); }
  const listo = !$('#datos').hidden && ['numero', 'celular', 'correo', ...(T.P.doble ? ['correo2'] : [])].every(ok);
  $('#revise').hidden = !listo;
  if (!$$('#f .error').some(e => e.textContent)) $('#alerta').hidden = true;
  if (listo) { $('#r-numero').textContent = bonito(cifras(d.numero)); $('#r-celular').textContent = cel(celular(d.celular)); $('#r-correo').textContent = d.correo.trim(); }
}
function chips(i) {
  const z = $(`.chips[data-para="${i.id}"]`), [u, dom] = i.value.trim().split('@');
  z.textContent = '';
  if (!u || dom === undefined || DOMINIOS.includes(dom)) return;
  DOMINIOS.slice(0, 3).filter(x => x.startsWith(dom.toLowerCase())).forEach(x => {
    const b = crear('@' + x, '', () => { i.value = `${u}@${x}`; T.usadas++; z.textContent = ''; mostrar(i.id); refrescar(); i.focus(); });
    b.onpointerdown = e => e.preventDefault(); // conserva el foco para no contar un aviso falso
    z.append(b);
  });
}
function revisar(cs) {
  const malos = cs.filter(c => !mostrar(c)), a = $('#alerta');
  a.hidden = !malos.length;
  if (!malos.length) return true;
  T.fallidos++;
  a.textContent = `Revise ${malos.length === 1 ? '1 dato' : malos.length + ' datos'}: ${malos.map(c => NOMBRE[c]).join(', ')}.`;
  const x = $('#' + controles(malos[0])[0]); x.focus({ preventScroll: true }); x.closest('.campo').scrollIntoView({ block: 'center' });
  return false;
}
function ir(n) {
  if (n > T.paso && !revisar(PASO[T.paso])) return;
  $('#alerta').hidden = true; T.paso = n; $$('[data-paso]').forEach(s => { s.hidden = +s.dataset.paso !== n; }); refrescar();
  const h = $(`[data-paso="${n}"] h2`); h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo(0, 0);
}
function conectar(f) {
  let activo = null, desde = 0;
  const soltar = T.soltar = () => { if (activo) { T.foco[activo] = (T.foco[activo] || 0) + ahora() - desde; activo = null; } };
  const clave = i => DE[i] || (CAMPOS.includes(i) ? i : null);
  f.addEventListener('focusin', e => { const c = clave(e.target.id); if (c !== activo) { soltar(); if (c) { activo = c; desde = ahora(); } } });
  f.addEventListener('focusout', e => {
    const c = clave(e.target.id);
    if (!c || T.fin || (e.relatedTarget && DE[e.relatedTarget.id] === c)) return;
    soltar();
    if (controles(c).some(i => $('#' + i).value.trim())) { mostrar(c); if (c === 'correo' && $('#correo2')?.value) mostrar('correo2'); }
    refrescar();
    if (c.startsWith('correo')) $(`.chips[data-para="${c}"]`).textContent = '';
  });
  f.addEventListener('input', e => {
    const tipo = e.inputType || '', c = DE[e.target.id] || e.target.id;
    if (e.target.matches('[type=text],[type=tel],[type=email]')) {
      if (tipo.startsWith('delete')) T.borrados++;
      else if (tipo === 'insertFromPaste') { if (c === 'correo2') T.pegado = true; }
      else if (tipo.startsWith('insert')) T.teclas++;
    }
    if (c === 'correo' || c === 'correo2') chips(e.target);
    if (T.vistos[c] && CAMPOS.includes(c)) { const d = datos(); if (!validar(c, d[c], d)) mostrar(c); }
    refrescar();
  });
  f.addEventListener('change', e => { if (e.target.name === 'pasaporte') mostrar('pasaporte'); if (e.target.id === 'autoriza') mostrar('autoriza', false); });
  $$('[data-m]', f).forEach(b => { b.onclick = () => metodo(b.dataset.m); });
  $$('[data-ir]', f).forEach(b => { b.onclick = () => ir(+b.dataset.ir); });
  f.onkeydown = e => { if (e.key === 'Enter' && T.P.pasos && T.paso < 3 && e.target.matches('input')) { e.preventDefault(); ir(T.paso + 1); } };
  f.onsubmit = e => { e.preventDefault(); if (!T.fin && revisar(T.P.pasos ? PASO[3] : [...PASO[1], ...PASO[2], ...PASO[3]])) terminar(true); };
}

// ---------- Escaneo simulado: mismas opciones y textos del componente actual ----------
function marcar(m) { $$('.metodo').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); }
function metodo(m) {
  if (!mostrar('autoriza')) { $('#autoriza').focus(); return; }
  marcar(m); $('#carga').textContent = '';
  if (m === 'mano') { T.metodo = 'mano'; T.leyendo = T.leido = false; $('#lectura').hidden = true; $('#datos').hidden = false; mostrar('metodo', false); $('#numero').focus(); refrescar(); return; }
  const t = ahora(), listo = () => { $('#carga').textContent = ''; T.escaneo += ahora() - t; leerDocumento(m); };
  if (m === 'escanear') { camara(0, t); return; }
  if (m === 'pdf') { $('#carga').innerHTML = '<button type="button" class="cara sola"><b>Documento de prueba.pdf</b><small>Toque para adjuntarlo</small></button>'; $('#carga button').onclick = listo; return; }
  $('#carga').innerHTML = '<p class="rotulo">Cargar imágenes del documento:</p><div class="caras"><button type="button" class="cara"><b>Parte frontal</b><small>Lado con su fotografía y sus datos</small></button><button type="button" class="cara"><b>Parte trasera</b><small>Lado con líneas de texto o código de barras</small></button></div>';
  $$('#carga .cara').forEach(b => { b.onclick = () => { b.classList.add('lista'); b.lastChild.textContent = 'Imagen de prueba cargada'; if ($$('#carga .lista').length === 2) listo(); }; });
}
function camara(i, t) {
  const F = T;
  dlg.innerHTML = `<h2 id="dialogo-titulo">${i ? 'Parte trasera' : 'Parte frontal'}</h2><div class="camara"><span>${i ? 'Lado con líneas de texto o código de barras' : 'Lado con su fotografía y sus datos'}<br>(cámara simulada)</span></div><div class="acciones"><button type="button" class="boton" id="tomar">Tomar foto</button><button type="button" class="enlace" id="cerrar">Cancelar</button></div>`;
  if (!dlg.open) dlg.showModal();
  $('#tomar').focus();
  let tomada = false;
  dlg.onclose = () => { F.escaneo += ahora() - t; if (T !== F || F.fin) return; if (tomada) leerDocumento('escanear'); else marcar(F.metodo); };
  $('#cerrar').onclick = () => dlg.close();
  $('#tomar').onclick = () => { if (!i) camara(1, t); else { tomada = true; dlg.close(); } };
}
function leerDocumento(m) {
  const l = $('#lectura'), F = T, p = F.p;
  F.metodo = m; F.leyendo = true; $('#e-metodo').textContent = ''; F.vistos.metodo = undefined; $('#datos').hidden = true;
  l.hidden = false; l.className = 'aviso leyendo'; l.textContent = F.P.pasos ? 'Leyendo el documento…' : 'Leyendo el documento. No espere: siga con su contacto.';
  setTimeout(() => {
    if (T !== F || F.fin || F.metodo !== m) return;
    const foco = document.activeElement, antes = foco.getBoundingClientRect().top;
    // La lectura trae a propósito un apellido sin diéresis o sin eñe, para saber si la persona lo nota.
    Object.entries({ numero: p.numero, nombres: p.nombres, apellidos: p.leido, dia: p.dia, mes: p.mes, anio: p.anio, lugar: p.lugar }).forEach(([i, v]) => { $('#' + i).value = v; });
    F.leyendo = false; F.leido = true; $('#datos').hidden = false; l.className = 'aviso'; l.innerHTML = '<strong>Compare con el documento.</strong> Corrija aquí lo que no coincida.';
    mostrar('metodo', false); refrescar();
    scrollBy(0, foco.getBoundingClientRect().top - antes); // los datos aparecen arriba: evita que salte lo que está escribiendo
  }, 3000);
}

// ---------- Cierre y resultados ----------
function terminar(completo) {
  if (!T || T.fin) return;
  T.fin = true; T.soltar();
  const total = ahora() - T.t0, malos = completo ? datosDistintos(datos(), T.p) : [], suma = o => Object.values(o).reduce((a, b) => a + b, 0), si = b => b ? 'sí' : 'no';
  if (dlg.open) dlg.close();
  if (!S.medir) { inicio(); return; }
  const fila = {
    sesion: S.id, participante: 'P' + String(S.n).padStart(3, '0'), inicio: T.inicio, propuesta: T.k, posicion: S.i + 1, persona: S.i + 1, tarea: S.tarea, metodo: T.metodo || 'ninguno',
    dispositivo: matchMedia('(max-width:680px)').matches ? 'celular' : matchMedia('(pointer:coarse)').matches ? 'tableta' : 'computador', completo: si(completo),
    s_total: seg(total), s_escaneo: seg(T.escaneo), s_tarjeta: seg(T.tarjeta), s_neto: seg(total - T.escaneo - T.tarjeta), s_tecleo: seg(suma(T.foco)),
    teclas: T.teclas, borrados: T.borrados, avisos: suma(T.avisos), intentos_fallidos: T.fallidos, sugerencias: T.sug, sugerencias_usadas: T.usadas, correo2_pegado: T.P.doble ? si(T.pegado) : '',
    datos_malos: completo ? malos.length : '', cuales_malos: malos.join(' '), correo_bien: completo ? si(!malos.includes('correo')) : '', error_lectura_corregido: completo && T.leido ? si(!malos.includes('apellidos')) : '', facilidad: '',
  };
  CAMPOS.forEach(c => { fila['s_' + c] = seg(T.foco[c] || 0); fila['avisos_' + c] = T.avisos[c] || 0; });
  guardar(fila);
  vista('¿Qué tan fácil fue?', 'Piense solo en el formulario que acaba de llenar.', `<div class="tarjeta"><div class="bloque"><div class="escala" role="group" aria-label="De 1, muy difícil, a 7, muy fácil">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button type="button">${n}</button>`).join('')}</div><div class="extremos"><span>1 = muy difícil</span><span>7 = muy fácil</span></div></div></div>`);
  $$('.escala button').forEach(b => { b.onclick = () => { guardar({ ...fila, facilidad: +b.textContent }); S.i++; if (S.i < S.cola.length) ficha(); else gracias(); }; });
}
function gracias() {
  T = null;
  vista('Terminó. Gracias.', 'Entregue el equipo a la persona que dirige la prueba.', '<div class="tarjeta"><div class="bloque"><div class="acciones"><button class="boton" id="otra">Nueva sesión</button><button class="boton claro" id="ver">Ver resultados</button></div></div></div>');
  $('#otra').onclick = inicio; $('#ver').onclick = resultados;
}
function resultados() {
  T = null;
  const filas = [...new Map([...importadas, ...leer()].map(f => [f.sesion + '-' + f.posicion, f])).values()], R = resumen(filas);
  const v = (x, u = '') => x === null ? '–' : String(x).replace('.', ',') + u, min = s => s === null ? '–' : `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
  const M = [['Formularios', r => v(r.n)], ['Completados', r => v(r.completas, ' %')], ['Tiempo neto (mediana)', r => min(r.tiempo)], ['En menos de 2 minutos', r => v(r.menos2, ' %')], ['Tiempo en los campos (mediana)', r => min(r.tecleo)], ['Avisos de error por formulario', r => v(r.avisos)], ['Borrados por formulario', r => v(r.borrados)], ['Correo correcto', r => v(r.correo, ' %')], ['Todos los datos correctos', r => v(r.perfectos, ' %')], ['Corrigió el error de lectura', r => v(r.lectura, ' %')], ['Facilidad, de 1 a 7 (mediana)', r => v(r.facilidad)]];
  vista('Resultados', `Formularios guardados: ${filas.length}. Sesiones: ${new Set(filas.map(f => f.sesion)).size}.`, `<div class="tarjeta"><div class="bloque"><div class="tabla" tabindex="0" role="region" aria-label="Resumen por propuesta"><table><thead><tr><th scope="col">Medida</th>${R.map(r => `<th scope="col">${r.propuesta}<br><small>${PROPUESTAS[r.propuesta].nombre}</small></th>`).join('')}</tr></thead><tbody>${M.map(([n, f]) => `<tr><th scope="row">${n}</th>${R.map(r => `<td>${f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="ayuda">El tiempo neto descuenta la captura simulada y el tiempo con «Ver mis datos» abierto. Con pocas personas, tome las diferencias como indicios.</p>
  <div class="acciones"><button class="boton" id="csv" ${filas.length ? '' : 'disabled'}>Descargar CSV</button><button class="enlace" id="volver">Volver al inicio</button></div></div>
  <div class="bloque"><div class="campo"><label for="unir">Unir resultados de otros equipos</label><span class="ayuda">Elija los archivos CSV descargados en cada equipo.</span><input type="file" id="unir" accept=".csv,text/csv" multiple><p class="error" id="e-unir" role="alert"></p></div><button class="enlace" id="borrar">Borrar los resultados de este equipo</button></div></div>`);
  $('#csv').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([aCSV(filas)], { type: 'text/csv;charset=utf-8' }));
    a.download = `resultados-primer-pago-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#unir').onchange = async e => { try { for (const f of e.target.files) importadas.push(...deCSV(await f.text())); resultados(); } catch (x) { $('#e-unir').textContent = x.message; } };
  $('#borrar').onclick = () => { if (confirm('¿Borrar los resultados guardados en este equipo? No se pueden recuperar. Descargue antes el CSV.')) { localStorage.removeItem(CLAVE); importadas = []; resultados(); } };
  $('#volver').onclick = inicio;
}

$('#ver-datos').onclick = () => {
  const t = ahora(), F = T;
  dlg.innerHTML = `<h2 id="dialogo-titulo">Sus datos</h2>${fichaHTML(F.p)}<button type="button" class="boton" id="cerrar">Cerrar</button>`;
  dlg.onclose = () => { F.tarjeta += ahora() - t; }; dlg.showModal(); $('#cerrar').onclick = () => dlg.close();
};
$('#abandonar').onclick = () => { if (!S.medir || confirm('¿Abandonar este formulario?')) terminar(false); };
addEventListener('pagehide', () => { if (T && !T.fin && S.medir) terminar(false); });

const directa = new URLSearchParams(location.search).get('ver');
if (Object.hasOwn(PROPUESTAS, directa ?? '')) verSinMedir(directa); else inicio();
