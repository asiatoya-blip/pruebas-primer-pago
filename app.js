import { PROPUESTAS, TAREAS, PERSONAS, MUNICIPIOS, DOMINIOS, TIPOS_VIA, CAMPOS, orden, ordenDoc, validar, celular, cifras, interpretarDireccion, datosDistintos, aCSV, deCSV, resumen, eventos, frecuencias, equilibrio, comparar } from './logica.js';

// Dirección de la aplicación web de Google (ver hoja-google.gs). Vacía: los resultados solo quedan en el equipo.
const ENVIO = '';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), dlg = $('#dialogo'), CLAVE = 'pruebas-primer-pago-v2';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
const guardar = f => {
  const t = leer(), i = t.findIndex(x => x.sesion === f.sesion && x.posicion === f.posicion);
  if (i < 0) t.push(f); else t[i] = f;
  localStorage.setItem(CLAVE, JSON.stringify(t));
};
const ahora = () => performance.now(), seg = ms => Math.round(ms / 100) / 10;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const crear = (texto, clase, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = clase; b.textContent = texto; b.onclick = fn; return b; };
let S = null, T = null, importadas = []; // sesión, intento en curso, resultados de otros equipos

function vista(titulo, bajada, html, barra = false) {
  $('#titulo').textContent = titulo; $('#bajada').textContent = bajada; app.innerHTML = html; $('#barra').hidden = !barra;
  scrollTo(0, 0); $('#titulo').focus({ preventScroll: true });
}

// ---------- Inicio ----------
function inicio() {
  T = null;
  vista('Prueba del formulario de primer pago', 'Mide el tiempo y los errores de cada opción.', `<div class="tarjeta">
  <form class="bloque" id="f-inicio" novalidate>
    <h2>Nueva sesión</h2>
    <div class="dos">
      <div class="campo"><label for="num">Número de participante</label><span class="ayuda">Del 1 al 999. No escriba nombres.</span><input id="num" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-describedby="e-num"><p class="error" id="e-num" role="alert"></p></div>
      <div class="campo"><label for="lectura-s">Segundos que tarda la lectura</label><span class="ayuda">Mídalos en preproducción y escríbalos aquí.</span><input id="lectura-s" type="text" inputmode="numeric" maxlength="2" value="3" autocomplete="off"></div>
    </div>
    <div class="campo"><label for="prueba">Prueba</label><select id="prueba"><option value="todo">Completa: documento y formulario</option><option value="doc">Solo documento: escanear o escribir</option><option value="form">Solo formulario: cuatro propuestas</option></select></div>
    <p class="ayuda">Para la prueba de documento, imprima antes los <a href="documentos.html" target="_blank">documentos ficticios</a>. Nunca use una cédula real.</p>
    <p class="ayuda">Se guardan tiempos, teclas y tipos de error. No se guardan fotos ni lo que la persona escribe.</p>
    <button class="boton ancha">Empezar</button>
  </form>
  <div class="bloque"><h2>Prueba a distancia</h2><p>Envíe a cada persona este enlace con su número al final: <b class="parte">${location.origin}${location.pathname}?p=1</b></p></div>
  <div class="bloque"><h2>Ver sin medir</h2><div class="acciones">${Object.entries(PROPUESTAS).map(([k, p]) => `<button type="button" class="enlace" data-ver="${k}">${k}. ${p.nombre}</button>`).join('')}</div></div>
  <div class="bloque"><h2>Resultados</h2><button type="button" class="boton claro" id="ir-res">Ver resultados</button></div></div>`);
  $('#f-inicio').onsubmit = e => {
    e.preventDefault();
    const n = +$('#num').value;
    if (!(Number.isInteger(n) && n >= 1)) { $('#e-num').textContent = 'Escriba un número del 1 al 999.'; $('#num').focus(); return; }
    sesion(n, $('#prueba').value, Math.min(60, Math.max(1, +$('#lectura-s').value || 3)));
  };
  $$('[data-ver]').forEach(b => { b.onclick = () => verSinMedir(b.dataset.ver); });
  $('#ir-res').onclick = resultados;
}
function sesion(n, prueba, lectura, modalidad = 'presencial') {
  const cola = [...(prueba === 'form' ? [] : ordenDoc(n).map((k, p) => ({ k, p }))), ...(prueba === 'doc' ? [] : orden(n).map((k, p) => ({ k, p })))];
  S = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n, modalidad, lectura, cola, i: 0, medir: true };
  ficha();
}
function bienvenida(n) {
  vista('Ayúdenos a mejorar un formulario', 'Toma cerca de 10 minutos.', `<div class="tarjeta"><div class="bloque"><p>Va a llenar cuatro versiones de un formulario con datos inventados. Probamos el formulario, no a usted.</p><p>Guardamos tiempos y tipos de error, no lo que escribe. Puede salir cuando quiera.</p><button class="boton ancha" id="ya">Empezar</button></div></div>`);
  $('#ya').onclick = () => sesion(n, 'form', 3, 'a distancia');
}
function verSinMedir(k) { S = { id: 'vista', n: 1, modalidad: 'vista', lectura: 3, cola: [{ k, p: 0 }], i: 0, medir: false }; formulario(); }

const bonito = n => n.replace(/\B(?=(\d{3})+$)/g, ' ');
const cel = n => n.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
// Fecha en palabras y dirección hablada: así cada persona las escribe a su manera y no copia el formato.
const fichaHTML = p => `<div class="ficha"><dl>${[['Nombres', p.nombres], ['Apellidos', p.apellidos], ['Cédula', bonito(p.numero)], ['Nacimiento', `${p.dia} de ${MESES[p.mes - 1]} de ${p.anio}`], ['Nacionalidad', 'Colombiana'], ['Expedición', p.lugar], ['Celular', cel(p.celular)], ['Correo', p.correo], ['Vive en', p.vive], ['Pasaporte', p.pasaporte], ['Medio de pago', 'PSE']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`;
function ficha() {
  const { k, p } = S.cola[S.i], d = TAREAS[k];
  vista(`Tarea ${S.i + 1} de ${S.cola.length}`, 'Imagine que usted es esta persona.', d
    ? `<div class="tarjeta"><div class="bloque"><h2>Tome el documento de prueba ${p + 1}</h2><p><b>Su tarea:</b> ${d.escanea ? 'use «Escanear documento» para llenar los datos.' : 'use «Escriba sus datos manualmente» y copie los datos del documento.'} Revise que queden iguales al documento y toque «Terminar».</p><p class="ayuda">El tiempo empieza al tocar el botón. Hágalo a su ritmo normal.</p><button class="boton ancha" id="ya">Empezar tarea</button></div></div>`
    : `<div class="tarjeta"><div class="bloque"><h2>Estos son sus datos</h2>${fichaHTML(PERSONAS[p])}</div><div class="bloque"><p><b>Su tarea:</b> haga el primer pago del pasaporte con estos datos. Use «Escanear documento». Escriba la dirección como lo hace siempre.</p><p class="ayuda">El tiempo empieza al tocar el botón. Puede volver a ver los datos con «Ver mis datos».</p><button class="boton ancha" id="ya">Empezar formulario</button></div></div>`);
  $('#ya').onclick = formulario;
}

// ---------- Formulario ----------
const ICONO = {
  escanear: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 10h1.500l1-1.500h3l1 1.500H16v5H8z"/><circle cx="12" cy="12.300" r="1.300"/>',
  imagenes: '<path d="M7 7h13v13H7zM4 17V4h13"/><path d="m8 18 4-5 3 3 2-2 3 4"/>',
  pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
};
const metodoHTML = (m, t, a) => `<button type="button" class="metodo" data-m="${m}" aria-pressed="false"><i><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO[m]}</svg></i><span><b>${t}</b><small>${a}</small></span></button>`;
const campo = (id, rotulo, extra = '', ayuda = '') => `<div class="campo" data-campo="${id}"><label for="${id}">${rotulo}</label>${ayuda ? `<span class="ayuda" id="a-${id}">${ayuda}</span>` : ''}<input id="${id}" type="text" autocomplete="off" enterkeyhint="next" aria-describedby="${ayuda ? `a-${id} ` : ''}e-${id}" ${extra}><p class="error" id="e-${id}"></p></div>`;
const correoHTML = (id, rotulo, ayuda) => `<div class="campo" data-campo="${id}"><label for="${id}">${rotulo}</label><span class="ayuda" id="a-${id}">${ayuda}</span><input id="${id}" type="email" inputmode="email" maxlength="254" spellcheck="false" autocapitalize="none" autocomplete="off" enterkeyhint="next" aria-describedby="a-${id} e-${id}"><div class="chips" data-para="${id}" role="group" aria-label="Completar el correo"></div><p class="error" id="e-${id}"></p></div>`;
const radio = (grupo, valor, ayuda) => `<label class="opcion"><input type="radio" name="${grupo}" value="${valor}" ${valor === 'PSE' ? 'checked' : ''}><span><b>${valor}</b><small>${ayuda}</small></span></label>`;
const AVISO = 'Revise bien que este sea su correo. Allí recibirá las notificaciones.';

function formulario() {
  const { k, p: quien } = S.cola[S.i], P = PROPUESTAS[k] || TAREAS[k], oculto = P.pasos ? 'hidden' : '', paso = n => P.pasos ? `<span class="ayuda">Paso ${n} de 3</span><br>` : '';
  T = { k, P, p: PERSONAS[quien], quien, t0: ahora(), inicio: new Date().toISOString(), paso: 1, metodo: '', leyendo: false, leido: false, falla: !!P.falla, trasFalla: '', camaraFallo: false, escaneo: 0, tarjeta: 0, teclas: 0, borra: {}, fallidos: 0, sug: 0, usadas: 0, saltos: 0, regresos: 0, salto: null, pegado: false, via: '', foco: {}, avisos: {}, vistos: {}, eventos: [], correoAceptado: '', fin: false, soltar() {} };
  vista('Realice el primer pago de su pasaporte', P.doc ? 'Primera parte: los datos del documento.' : `${P.pasos ? 'Son tres pasos.' : 'Todo en una sola página.'} Tenga a mano el documento del titular.`, `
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
      <fieldset class="campo" data-campo="fecha"><legend>Fecha de nacimiento</legend><span class="ayuda" id="a-fecha">El cursor pasa solo al mes y al año.</span><div class="fecha">${[['dia', 'Día', 2], ['mes', 'Mes', 2], ['anio', 'Año', 4]].map(([i, r, n]) => `<div><label for="${i}">${r}</label><input id="${i}" type="text" inputmode="numeric" maxlength="${n}" autocomplete="off" enterkeyhint="next" aria-describedby="a-fecha e-fecha"></div>`).join('')}</div><p class="error" id="e-fecha"></p></fieldset>
      <div class="campo"><label for="nacionalidad">Nacionalidad</label><select id="nacionalidad"><option>Colombiana</option><option>Otra</option></select></div></div>
      <div class="separado">${campo('lugar', 'Lugar de expedición', 'list="municipios"', 'Escriba las primeras letras del municipio y elíjalo.')}<datalist id="municipios">${MUNICIPIOS.map(m => `<option value="${m}">`).join('')}</datalist></div></div>
    ${P.pasos ? '<button type="button" class="boton ancha" data-ir="2">Continuar</button>' : ''}${P.doc ? '<button class="boton ancha">Terminar</button>' : ''}</section>
  ${P.doc ? '' : `<section class="bloque" data-paso="2" ${oculto}><h2>${paso(2)}Contacto</h2>
    <div class="campo" data-campo="celular"><label for="celular">Celular</label><div class="tel"><span class="fijo"><span class="bandera" role="img" aria-label="Colombia"></span>+57</span><input id="celular" class="numero" type="tel" inputmode="numeric" maxlength="18" autocomplete="off" enterkeyhint="next" aria-describedby="e-celular"></div><p class="error" id="e-celular"></p></div>
    ${P.doble ? `<p class="aviso"><strong>${AVISO}</strong> Por eso se lo pedimos dos veces.</p><div class="dos">${correoHTML('correo', 'Correo electrónico', 'Ejemplo: nombre@correo.com')}${correoHTML('correo2', 'Confirme su correo', 'Escríbalo otra vez.')}</div>`
    : `${correoHTML('correo', 'Correo electrónico', 'Ejemplo: nombre@correo.com')}<div class="aviso" id="repaso" role="status" hidden><strong>${AVISO}</strong><output id="repaso-correo"></output></div>`}
    ${P.abierta ? campo('direccion', 'Dirección', 'maxlength="120" spellcheck="false"', 'Escríbala como siempre. Nosotros la organizamos.') + '<p class="aviso" id="dir-lista" role="status" hidden></p>'
    : `<div class="campo" data-campo="direccion" role="group" aria-labelledby="l-dir"><span class="rotulo" id="l-dir">Dirección</span><span class="ayuda" id="a-dir">Con espacio, # o guion pasa a la casilla siguiente.</span><div class="cuatro">
      <div class="campo"><label for="via">Tipo de vía</label><select id="via" aria-describedby="e-direccion"><option value="">Elija</option>${TIPOS_VIA.map(v => `<option>${v}</option>`).join('')}</select></div>
      ${[['via1', 'Número'], ['via2', '# Número'], ['placa', '- Placa']].map(([i, r]) => `<div class="campo"><label for="${i}">${r}</label><input id="${i}" type="text" maxlength="10" autocomplete="off" enterkeyhint="next" aria-describedby="a-dir e-direccion"></div>`).join('')}</div><p class="error" id="e-direccion"></p></div>`}
    ${P.pasos ? '<div class="acciones"><button type="button" class="boton ancha" data-ir="3">Continuar</button><button type="button" class="enlace" data-ir="1">Volver</button></div>' : ''}</section>
  <section class="bloque" data-paso="3" ${oculto}><h2>${paso(3)}Pago</h2>
    <div class="dos"><fieldset class="campo" data-campo="pasaporte" id="pasaporte" tabindex="-1" aria-describedby="e-pasaporte"><legend>Pasaporte</legend><div class="opciones">${radio('pasaporte', 'Ordinario', '32 páginas<br>$121.000')}${radio('pasaporte', 'Ejecutivo', '48 páginas<br>$121.000')}</div><p class="error" id="e-pasaporte"></p></fieldset>
    <fieldset class="campo"><legend>Medio de pago</legend><div class="opciones">${radio('medio', 'PSE', 'En línea')}${radio('medio', 'Efectivo', 'En persona')}</div></fieldset></div>
    <div class="aviso revise" id="revise" hidden><strong>Revise antes de pagar</strong><dl><div><dt>Documento</dt><dd id="r-numero"></dd></div><div><dt>Celular</dt><dd id="r-celular"></dd></div><div><dt>Correo</dt><dd id="r-correo"></dd></div></dl></div>
    <p class="ayuda">Al pagar, confirma que los datos son del titular. También se usarán para su cita.</p>
    <div class="acciones"><button class="boton ancha">Pagar $121.000</button>${P.pasos ? '<button type="button" class="enlace" data-ir="2">Volver</button>' : ''}</div></section>`}</form>`, true);
  $('#avance').textContent = S.medir ? `Tarea ${S.i + 1} de ${S.cola.length}` : `Propuesta ${k}`;
  $('#abandonar').textContent = S.medir ? 'Abandonar' : 'Salir';
  conectar($('#f'));
}

const TEXTOS = ['numero', 'nombres', 'apellidos', 'dia', 'mes', 'anio', 'lugar', 'celular', 'correo', 'correo2', 'direccion', 'via', 'via1', 'via2', 'placa'];
const datos = () => ({ ...Object.fromEntries(TEXTOS.map(i => [i, $('#' + i)?.value ?? ''])), pasaporte: $('[name=pasaporte]:checked')?.value || '', medio: $('[name=medio]:checked')?.value || '', autoriza: $('#autoriza').checked ? 'sí' : '', abierta: !!T.P.abierta, metodo: T.metodo, leyendo: T.leyendo, correoAceptado: T.correoAceptado });
const DE = { dia: 'fecha', mes: 'fecha', anio: 'fecha', via: 'direccion', via1: 'direccion', via2: 'direccion', placa: 'direccion' };
const PASO = { 1: ['autoriza', 'metodo', 'numero', 'nombres', 'apellidos', 'fecha', 'lugar'], 2: ['celular', 'correo', 'correo2', 'direccion'], 3: ['pasaporte'] };
const NOMBRE = { autoriza: 'autorización', metodo: 'documento', numero: 'número', nombres: 'nombres', apellidos: 'apellidos', fecha: 'nacimiento', lugar: 'expedición', celular: 'celular', correo: 'correo', correo2: 'confirmación del correo', direccion: 'dirección', pasaporte: 'pasaporte' };
const controles = c => c === 'direccion' && T.P.abierta ? [c] : Object.keys(DE).filter(i => DE[i] === c).concat(Object.values(DE).includes(c) ? [] : c);

// Valida un campo, pinta el aviso y lo cuenta una vez mientras no cambie su mensaje. Devuelve true si está bien.
function mostrar(c, contar = true) {
  if (c === 'correo2' && !T.P.doble) return true;
  if (PASO[1].slice(2).includes(c) && $('#datos').hidden) return true;
  const d = datos(), r = validar(c, d[c], d), e = $('#e-' + c);
  e.textContent = r?.msg || ''; $(`[data-campo="${c}"]`).classList.toggle('bien', !r);
  controles(c).forEach(i => { const x = $('#' + i); if (r && x.matches('input:not([type=checkbox]),select')) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
  if (r?.poner) {
    e.append(crear(r.sugerencia, 'enlace', () => { Object.entries(r.poner).forEach(([i, v]) => { $('#' + i).value = v; }); T.usadas++; mostrar(c); if (c === 'correo' && $('#correo2')?.value) mostrar('correo2'); refrescar(); }));
    if (c === 'correo') e.append(crear('Dejar así', 'enlace', () => { T.correoAceptado = $('#correo').value.trim(); mostrar('correo'); refrescar(); }));
  }
  if (r && contar && r.tipo !== 'espera' && T.vistos[c] !== r.msg) { T.avisos[c] = (T.avisos[c] || 0) + 1; T.eventos.push({ c, tipo: r.tipo, t: ahora() }); if (r.poner) T.sug++; }
  if (!r) T.eventos.forEach(x => { if (x.c === c && x.s === undefined) x.s = seg(ahora() - x.t); });
  T.vistos[c] = r?.msg;
  return !r;
}
function refrescar() {
  if (!$$('#f .error').some(e => e.textContent)) $('#alerta').hidden = true;
  if (T.P.doc) return;
  const d = datos(), ok = c => !validar(c, d[c], d);
  if (!T.P.doble) { $('#repaso').hidden = !ok('correo'); $('#repaso-correo').textContent = d.correo.trim(); }
  const listo = !$('#datos').hidden && ['numero', 'celular', 'correo', ...(T.P.doble ? ['correo2'] : [])].every(ok);
  $('#revise').hidden = !listo;
  if (listo) { $('#r-numero').textContent = bonito(cifras(d.numero)); $('#r-celular').textContent = cel(celular(d.celular)); $('#r-correo').textContent = d.correo.trim(); }
}
function chips(i) {
  const z = $(`.chips[data-para="${i.id}"]`), [u, dom] = i.value.trim().split('@');
  z.textContent = '';
  if (!u || dom === undefined || DOMINIOS.includes(dom)) return;
  DOMINIOS.slice(0, 3).filter(x => x.startsWith(dom.toLowerCase())).forEach(x => {
    const b = crear('@' + x, '', () => { i.value = `${u}@${x}`; T.usadas++; z.textContent = ''; mostrar(i.id); refrescar(); saltar(i, i.id === 'correo' && T.P.doble ? 'correo2' : T.P.abierta ? 'direccion' : 'via'); });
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
// Pasa al campo siguiente solo si está vacío, para no estorbar a quien corrige.
function saltar(de, a) {
  const x = $('#' + a); if (!x || x.value) return;
  T.saltos++; T.salto = { de: de.id, t: ahora() }; x.focus();
}
function saltoPorCompleto(i) {
  if (i.type !== 'email' && i.selectionStart !== i.value.length) return;
  const v = i.value;
  if (i.id === 'dia' && (/^\d\d$/.test(v) || /^[4-9]$/.test(v))) saltar(i, 'mes');
  else if (i.id === 'mes' && (/^\d\d$/.test(v) || /^[2-9]$/.test(v))) saltar(i, 'anio');
  else if (i.id === 'anio' && v.length === 4 && !validar('fecha', '', datos())) saltar(i, 'lugar');
  else if (i.id === 'numero' && cifras(v).length === 10) saltar(i, 'nombres');
  else if (i.id === 'celular' && !validar('celular', v)) saltar(i, 'correo');
  else if ((i.id === 'via1' || i.id === 'via2') && /[\s#-]$/.test(v)) { i.value = v.replace(/[\s#-]+$/, ''); if (i.value) saltar(i, i.id === 'via1' ? 'via2' : 'placa'); }
}
function ordenarDireccion() {
  const i = $('#direccion'), r = interpretarDireccion(i.value), z = $('#dir-lista');
  z.hidden = !r.texto; if (!r.texto) return;
  if (r.via && r.escrita !== r.via.toLowerCase()) T.via = r.escrita;
  z.textContent = i.value.trim() === r.texto ? 'Dirección lista. Si algo no está bien, corríjala.' : `Escribió «${i.value.trim()}». La organizamos así; si no está bien, corríjala.`;
  i.value = r.texto;
}
function conectar(f) {
  let activo = null, desde = 0;
  const soltar = T.soltar = () => { if (activo) { T.foco[activo] = (T.foco[activo] || 0) + ahora() - desde; activo = null; } };
  const clave = i => DE[i] || (CAMPOS.includes(i) ? i : null);
  f.addEventListener('focusin', e => {
    const c = clave(e.target.id);
    if (T.salto?.de === e.target.id && ahora() - T.salto.t < 5000) T.regresos++; // volvió: el salto llegó antes de tiempo
    if (c !== activo) { soltar(); if (c) { activo = c; desde = ahora(); } }
  });
  f.addEventListener('focusout', e => {
    const c = clave(e.target.id);
    if (!c || T.fin || (e.relatedTarget && DE[e.relatedTarget.id] === c)) return;
    soltar();
    if (c === 'direccion' && T.P.abierta) ordenarDireccion();
    if (controles(c).some(i => $('#' + i).value.trim())) { mostrar(c); if (c === 'correo' && $('#correo2')?.value) mostrar('correo2'); }
    refrescar();
    if (c.startsWith('correo')) $(`.chips[data-para="${c}"]`).textContent = '';
  });
  f.addEventListener('input', e => {
    const tipo = e.inputType || '', c = DE[e.target.id] || e.target.id;
    if (e.target.matches('[type=text],[type=tel],[type=email]')) {
      if (tipo.startsWith('delete')) T.borra[c] = (T.borra[c] || 0) + 1;
      else if (tipo === 'insertFromPaste') { if (c === 'correo2') T.pegado = true; }
      else if (tipo.startsWith('insert')) T.teclas++;
    }
    if (c === 'correo' || c === 'correo2') chips(e.target);
    if (T.vistos[c] && CAMPOS.includes(c)) { const d = datos(); if (!validar(c, d[c], d)) mostrar(c); }
    refrescar();
    if (tipo.startsWith('insert')) saltoPorCompleto(e.target);
  });
  f.addEventListener('change', e => { if (e.target.name === 'pasaporte') mostrar('pasaporte'); if (e.target.id === 'autoriza') mostrar('autoriza', false); if (e.target.id === 'via' && e.target.value) saltar(e.target, 'via1'); });
  $$('[data-m]', f).forEach(b => { b.onclick = () => metodo(b.dataset.m); });
  $$('[data-ir]', f).forEach(b => { b.onclick = () => ir(+b.dataset.ir); });
  f.onkeydown = e => {
    if (!e.target.matches('[type=text],[type=tel],[type=email]')) return;
    const antes = { mes: 'dia', anio: 'mes', via2: 'via1', placa: 'via2' }[e.target.id];
    if (e.key === 'Backspace' && antes && !e.target.value) { e.preventDefault(); $('#' + antes).focus(); return; }
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault(); // Enter pasa al campo siguiente; antes enviaba el formulario a medias
    const l = $$('input:not([type=checkbox]),select', f).filter(x => x.offsetParent), sig = l[l.indexOf(e.target) + 1];
    if (sig) sig.focus(); else if (T.P.pasos && T.paso < 3) ir(T.paso + 1); else f.requestSubmit();
  };
  f.onsubmit = e => { e.preventDefault(); if (T.P.abierta) ordenarDireccion(); if (!T.fin && revisar(T.P.doc ? PASO[1] : T.P.pasos ? PASO[3] : [...PASO[1], ...PASO[2], ...PASO[3]])) terminar(true); };
}

// ---------- Captura: mismas opciones y textos del componente actual ----------
// En la prueba de documento la cámara es real; no se toma ni se guarda ninguna imagen. La lectura siempre es simulada.
function marcar(m) { $$('.metodo').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); }
function metodo(m) {
  if (!mostrar('autoriza')) { $('#autoriza').focus(); return; }
  marcar(m); $('#carga').textContent = '';
  if (m === 'mano') { if (T.trasFalla === 'sin resolver') T.trasFalla = 'escribió a mano'; T.metodo = 'mano'; T.leyendo = T.leido = false; $('#lectura').hidden = true; $('#datos').hidden = false; mostrar('metodo', false); $('#numero').focus(); refrescar(); return; }
  const t = ahora(), listo = () => { $('#carga').textContent = ''; T.escaneo += ahora() - t; leerDocumento(m); };
  if (m === 'escanear') { camara(0, t); return; }
  if (m === 'pdf') { $('#carga').innerHTML = '<button type="button" class="cara sola"><b>Documento de prueba.pdf</b><small>Toque para adjuntarlo</small></button>'; $('#carga button').onclick = listo; return; }
  $('#carga').innerHTML = '<p class="rotulo">Cargar imágenes del documento:</p><div class="caras"><button type="button" class="cara"><b>Parte frontal</b><small>Lado con su fotografía y sus datos</small></button><button type="button" class="cara"><b>Parte trasera</b><small>Lado con líneas de texto o código de barras</small></button></div>';
  $$('#carga .cara').forEach(b => { b.onclick = () => { b.classList.add('lista'); b.lastChild.textContent = 'Imagen de prueba cargada'; if ($$('#carga .lista').length === 2) listo(); }; });
}
async function camara(i, t) {
  const F = T, desde = i;
  let flujo = null, tomada = false;
  dlg.innerHTML = '<h2 id="dialogo-titulo"></h2><div class="camara"><video autoplay playsinline muted hidden></video><span id="guia"></span></div><p class="ayuda" id="nota"></p><div class="acciones"><button type="button" class="boton" id="tomar">Tomar foto</button><button type="button" class="enlace" id="cerrar">Cancelar</button></div>';
  const cara = () => { $('#dialogo-titulo').textContent = i ? 'Parte trasera' : 'Parte frontal'; $('#guia').textContent = (i ? 'Lado con líneas de texto o código de barras' : 'Lado con su fotografía y sus datos') + (F.P.doc ? '' : ' (cámara simulada)'); };
  cara(); dlg.showModal();
  dlg.onclose = () => {
    flujo?.getTracks().forEach(x => x.stop()); F.escaneo += ahora() - t;
    if (T !== F || F.fin) return;
    if (tomada) { if (desde === 1) F.trasFalla = 'repitió la foto'; leerDocumento('escanear'); } else marcar(F.metodo);
  };
  $('#cerrar').onclick = () => dlg.close();
  $('#tomar').onclick = () => { if (!i) { i = 1; cara(); } else { tomada = true; dlg.close(); } };
  if (F.P.doc) {
    $('#tomar').disabled = true; $('#nota').textContent = 'Use solo el documento de prueba. La foto no se guarda.';
    try {
      flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!dlg.open) { flujo.getTracks().forEach(x => x.stop()); return; }
      const v = $('video', dlg); v.srcObject = flujo; v.hidden = false; $('#tomar').disabled = false;
    } catch {
      if (!dlg.open) return;
      F.camaraFallo = true; $('#guia').textContent = 'No pudimos abrir la cámara.'; $('#nota').textContent = 'Revise el permiso de la cámara en el navegador, o cierre y escriba los datos.'; $('#tomar').hidden = true; $('#cerrar').textContent = 'Cerrar';
    }
  }
  if (!$('#tomar')?.hidden) $('#tomar')?.focus();
}
function leerDocumento(m) {
  const l = $('#lectura'), F = T, p = F.p;
  F.metodo = m; F.leyendo = true; $('#e-metodo').textContent = ''; F.vistos.metodo = undefined; $('#datos').hidden = true;
  l.hidden = false; l.className = 'aviso leyendo'; l.textContent = F.P.pasos || F.P.doc ? 'Leyendo el documento…' : 'Leyendo el documento. No espere: siga con su contacto.';
  setTimeout(() => {
    if (T !== F || F.fin || F.metodo !== m) return;
    if (F.falla) {
      F.falla = false; F.leyendo = false; F.metodo = ''; F.trasFalla = 'sin resolver'; F.eventos.push({ c: 'metodo', tipo: 'falló la lectura', t: ahora() }); F.avisos.metodo = (F.avisos.metodo || 0) + 1;
      l.className = 'aviso'; l.innerHTML = '<strong>No pudimos leer la parte trasera: tiene reflejos.</strong> La otra foto quedó guardada.<br>';
      l.append(crear('Repetir la foto', 'boton', () => camara(1, ahora())), ' ', crear('Escribir los datos', 'enlace', () => metodo('mano'))); return;
    }
    const foco = document.activeElement, antes = foco.getBoundingClientRect().top;
    // La lectura trae a propósito un apellido sin diéresis o sin eñe, para saber si la persona lo nota.
    Object.entries({ numero: p.numero, nombres: p.nombres, apellidos: p.leido, dia: p.dia, mes: p.mes, anio: p.anio, lugar: p.lugar }).forEach(([i, v]) => { $('#' + i).value = v; });
    F.leyendo = false; F.leido = true; $('#datos').hidden = false; l.className = 'aviso'; l.innerHTML = '<strong>Compare con el documento.</strong> Corrija aquí lo que no coincida.';
    mostrar('metodo', false); refrescar();
    scrollBy(0, foco.getBoundingClientRect().top - antes); // los datos aparecen arriba: evita que salte lo que está escribiendo
  }, S.lectura * 1000);
}

// ---------- Cierre y resultados ----------
function terminar(completo) {
  if (!T || T.fin) return;
  T.fin = true; T.soltar();
  const d = datos(), total = ahora() - T.t0, malos = completo ? datosDistintos(d, T.p, !!T.P.doc) : {}, cuales = Object.keys(malos), suma = o => Object.values(o).reduce((a, b) => a + b, 0), si = b => b ? 'sí' : 'no';
  // Apellido que llegó mal leído y se envió igual: no es error de escritura.
  if (T.leido && d.apellidos === T.p.leido && malos.apellidos) malos.apellidos = 'lectura sin corregir';
  if (dlg.open) dlg.close();
  if (!S.medir) { inicio(); return; }
  const fila = {
    sesion: S.id, participante: 'P' + String(S.n).padStart(3, '0'), inicio: T.inicio, propuesta: T.k, posicion: S.i + 1, persona: T.quien + 1, modalidad: S.modalidad, metodo: T.metodo || 'ninguno',
    dispositivo: matchMedia('(max-width:680px)').matches ? 'celular' : matchMedia('(pointer:coarse)').matches ? 'tableta' : 'computador', completo: si(completo),
    s_total: seg(total), s_escaneo: seg(T.escaneo), s_lectura: S.lectura, s_tarjeta: seg(T.tarjeta), s_neto: seg(total - (T.P.doc ? 0 : T.escaneo) - T.tarjeta), s_tecleo: seg(suma(T.foco)),
    teclas: T.teclas, borrados: suma(T.borra), avisos: suma(T.avisos), intentos_fallidos: T.fallidos, sugerencias: T.sug, sugerencias_usadas: T.usadas, saltos: T.saltos, regresos: T.regresos,
    correo2_pegado: T.P.doble ? si(T.pegado) : '', via_abreviada: T.via, tras_falla: T.trasFalla, camara_fallo: T.P.escanea ? si(T.camaraFallo) : '',
    datos_malos: completo ? cuales.length : '', cuales_malos: cuales.join(' '), correo_bien: completo && !T.P.doc ? si(!malos.correo) : '', direccion_bien: completo && !T.P.doc ? si(!malos.direccion) : '',
    error_lectura_corregido: completo && T.leido ? si(!malos.apellidos) : '', facilidad: '',
    errores: [...T.eventos.map(x => [x.c, x.tipo, 'aviso', x.s ?? ''].join('~')), ...Object.entries(malos).map(([c, t]) => [c, t, 'quedó', ''].join('~'))].join('|'),
  };
  CAMPOS.forEach(c => { fila['s_' + c] = seg(T.foco[c] || 0); fila['borrados_' + c] = T.borra[c] || 0; fila['avisos_' + c] = T.avisos[c] || 0; });
  guardar(fila);
  vista('¿Qué tan fácil fue?', 'Piense solo en la tarea que acaba de hacer.', `<div class="tarjeta"><div class="bloque"><div class="escala" role="group" aria-label="De 1, muy difícil, a 7, muy fácil">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button type="button">${n}</button>`).join('')}</div><div class="extremos"><span>1 = muy difícil</span><span>7 = muy fácil</span></div></div></div>`);
  $$('.escala button').forEach(b => { b.onclick = () => { guardar({ ...fila, facilidad: +b.textContent }); S.i++; if (S.i < S.cola.length) ficha(); else gracias(); }; });
}
const deSesion = () => leer().filter(f => f.sesion === S.id);
async function enviar() {
  const z = $('#envio'); z.textContent = 'Enviando los resultados…';
  try { const x = await fetch(ENVIO, { method: 'POST', body: JSON.stringify(deSesion()) }); if (!x.ok) throw 0; z.textContent = 'Resultados enviados. Ya puede cerrar esta página.'; }
  catch { z.textContent = 'No pudimos enviar los resultados. '; z.append(crear('Intentar otra vez', 'enlace', enviar)); }
}
function descargar(nombre, texto) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nombre}-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function compartir() {
  const texto = aCSV(deSesion()), archivo = new File([texto], `resultados-P${S.n}.csv`, { type: 'text/csv' });
  if (navigator.canShare?.({ files: [archivo] })) { try { await navigator.share({ files: [archivo], title: 'Resultados de la prueba' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  descargar(`resultados-P${S.n}`, texto);
}
function gracias() {
  T = null; const lejos = S.modalidad === 'a distancia';
  vista('Terminó. Gracias.', lejos ? 'Su ayuda mejora este formulario.' : 'Entregue el equipo a la persona que dirige la prueba.', `<div class="tarjeta"><div class="bloque"><p id="envio" role="status">${lejos && !ENVIO ? 'Falta un paso: envíe los resultados a quien lo invitó.' : ''}</p><div class="acciones">${lejos ? (ENVIO ? '' : '<button class="boton" id="compartir">Enviar resultados</button>') : '<button class="boton" id="otra">Nueva sesión</button><button class="boton claro" id="ver">Ver resultados</button>'}</div></div></div>`);
  if (ENVIO) enviar();
  if ($('#compartir')) $('#compartir').onclick = compartir;
  if (!lejos) { $('#otra').onclick = inicio; $('#ver').onclick = resultados; }
}
const CAMPO = { ...NOMBRE, metodo: 'escaneo', medio: 'medio de pago', correo2: 'segundo correo' };
function resultados() {
  T = null;
  const filas = [...new Map([...importadas, ...leer()].map(f => [f.sesion + '-' + f.posicion, f])).values()];
  const v = (x, u = '') => x === null ? '–' : String(Math.round(x * 10) / 10).replace('.', ',') + u, min = s => s === null ? '–' : `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
  const M = [['Tareas', r => v(r.n)], ['Completadas', r => v(r.completas, ' %')], ['Tiempo (mediana)', r => min(r.tiempo)], ['Avisos de error por tarea', r => v(r.avisos)], ['Borrados por tarea', r => v(r.borrados)], ['Todos los datos correctos', r => v(r.perfectos, ' %')], ['Corrigió el error de lectura', r => v(r.lectura, ' %')], ['Facilidad, de 1 a 7 (mediana)', r => v(r.facilidad)]];
  const MF = [...M.slice(0, 3), ['En menos de 2 minutos', r => v(r.menos2, ' %')], ...M.slice(3, 5), ['Correo correcto', r => v(r.correo, ' %')], ['Dirección correcta', r => v(r.direccion, ' %')], ...M.slice(5)];
  const tabla = (rotulo, cab, cuerpo) => `<div class="tabla" tabindex="0" role="region" aria-label="${rotulo}"><table><thead><tr>${cab.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${cuerpo.map(([a, ...l]) => `<tr><th scope="row">${a}</th>${l.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const porClave = (rotulo, N, m) => { const R = resumen(filas, Object.keys(N)); return tabla(rotulo, ['Medida', ...R.map(r => `${r.propuesta}<br><small>${N[r.propuesta].nombre}</small>`)], m.map(([n, f]) => [n, ...R.map(f)])); };
  const q = equilibrio(filas), D = [
    ['Tiempo total', 'pasos', 'Tres pasos', 'Una página', f => +f.s_neto, min], ['Datos malos por formulario', 'pasos', 'Tres pasos', 'Una página', f => +f.datos_malos, v, true],
    ['Tiempo en el correo', 'doble', 'Dos veces', 'Una vez', f => +f.s_correo + +f.s_correo2, x => v(x, ' s')], ['Correo mal enviado', 'doble', 'Dos veces', 'Una vez', f => f.correo_bien === 'sí' ? 0 : 100, x => v(x, ' %'), true],
    ['Tiempo en la dirección', 'abierta', 'Campo abierto', 'Casillas', f => +f.s_direccion, x => v(x, ' s')], ['Dirección mal enviada', 'abierta', 'Campo abierto', 'Casillas', f => f.direccion_bien === 'sí' ? 0 : 100, x => v(x, ' %'), true]];
  // Los textos de los errores pueden venir de un CSV externo: se escapan antes de pintarlos.
  const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), F = frecuencias(filas);
  const suma = k => filas.reduce((a, f) => a + (+f[k] || 0), 0), saltos = suma('saltos'), regresos = suma('regresos');
  vista('Resultados', `Tareas guardadas: ${filas.length}. Sesiones: ${new Set(filas.map(f => f.sesion)).size}.`, `<div class="tarjeta">
  <div class="bloque"><h2>1. ¿Escanear ahorra tiempo?</h2><p class="aviso">${!q ? 'Falta completar al menos una tarea de cada tipo: E, F y M.' : `Escanear toma <b>${min(q.e)}</b> si la lectura sale bien y <b>${min(q.f)}</b> si falla una vez. Escribir a mano toma <b>${min(q.m)}</b>. ${q.tasa === 0 ? '<b>Escanear no ahorra tiempo,</b> aunque la lectura salga bien.' : q.tasa === 100 ? '<b>Escanear ahorra tiempo</b> incluso si falla una vez.' : `<b>Escanear ahorra tiempo si fallan menos de ${q.tasa} de cada 100 lecturas.</b> Compárelo con las fallas reales de preproducción.`}${q.n < 8 ? ` Es solo un indicio: hay datos de ${q.n}.` : ''}`}</p>${porClave('Prueba de documento', TAREAS, M)}</div>
  <div class="bloque"><h2>2. Decisiones del formulario</h2>${tabla('Decisiones', ['Medida', 'Opción 1', 'Opción 2', 'Menor en más personas'], D.map(([n, rasgo, a, b, f, u, media]) => { const c = comparar(filas, rasgo, f); return [n, `${a}: <b>${u(media ? c.mediaSi : c.si)}</b>`, `${b}: <b>${u(media ? c.mediaNo : c.no)}</b>`, !c.pares ? '–' : c.ganaSi === c.ganaNo ? `Empate entre ${c.pares}` : `${c.ganaSi > c.ganaNo ? a : b}: ${Math.max(c.ganaSi, c.ganaNo)} de ${c.pares}`]; }))}<p class="ayuda">Menos es mejor. Los tiempos son medianas; los errores, promedios.</p>
  <p>Saltos automáticos: <b>${saltos}</b>. La persona se devolvió en <b>${saltos ? v(100 * regresos / saltos) : 0} %</b>.</p></div>
  <div class="bloque"><h2>3. Errores: cuáles y cuántos</h2>${F.length ? tabla('Errores', ['Campo', 'Tipo de error', 'Veces', 'Segundos para corregir'], F.map(x => [esc(CAMPO[x.campo] || x.campo), esc(x.tipo) + (x.etapa === 'quedó' ? ' <b>(se envió así)</b>' : ''), x.veces, v(x.s)])) : '<p>Aún no hay errores registrados.</p>'}</div>
  <div class="bloque"><h2>4. Las cuatro propuestas</h2>${porClave('Propuestas', PROPUESTAS, MF)}<p class="ayuda">Los tiempos descuentan «Ver mis datos» y, en las propuestas, la cámara simulada. Con pocas personas, tome las diferencias como indicios.</p>
  <div class="acciones"><button class="boton" id="csv" ${filas.length ? '' : 'disabled'}>Descargar tareas</button><button class="boton claro" id="csv-err" ${F.length ? '' : 'disabled'}>Descargar errores</button><button class="enlace" id="volver">Volver al inicio</button></div></div>
  <div class="bloque"><div class="campo"><label for="unir">Unir resultados de otros equipos</label><span class="ayuda">Elija los archivos de tareas de cada equipo o persona.</span><input type="file" id="unir" accept=".csv,text/csv" multiple><p class="error" id="e-unir" role="alert"></p></div><button class="enlace" id="borrar">Borrar los resultados de este equipo</button></div></div>`);
  $('#csv').onclick = () => descargar('tareas-primer-pago', aCSV(filas));
  $('#csv-err').onclick = () => { const K = ['sesion', 'participante', 'propuesta', 'campo', 'tipo', 'etapa', 's']; descargar('errores-primer-pago', '\uFEFF' + [K.join(';'), ...eventos(filas).map(e => K.map(k => `"${String(e[k]).replace(/"/g, '""')}"`).join(';'))].join('\r\n')); };
  $('#unir').onchange = async e => { try { for (const f of e.target.files) importadas.push(...deCSV(await f.text())); resultados(); } catch (x) { $('#e-unir').textContent = x.message; } };
  $('#borrar').onclick = () => { if (confirm('¿Borrar los resultados guardados en este equipo? No se pueden recuperar. Descargue antes las tareas.')) { localStorage.removeItem(CLAVE); importadas = []; resultados(); } };
  $('#volver').onclick = inicio;
}

$('#ver-datos').onclick = () => {
  const t = ahora(), F = T;
  dlg.innerHTML = `<h2 id="dialogo-titulo">Sus datos</h2>${fichaHTML(F.p)}<button type="button" class="boton" id="cerrar">Cerrar</button>`;
  dlg.onclose = () => { F.tarjeta += ahora() - t; }; dlg.showModal(); $('#cerrar').onclick = () => dlg.close();
};
$('#abandonar').onclick = () => { if (!S.medir || confirm('¿Abandonar este formulario?')) terminar(false); };
addEventListener('pagehide', () => { if (T && !T.fin && S.medir) { terminar(false); if (ENVIO) navigator.sendBeacon(ENVIO, JSON.stringify(deSesion())); } });

const url = new URLSearchParams(location.search), directa = url.get('ver') ?? '', num = +url.get('p');
if (Object.hasOwn(PROPUESTAS, directa)) verSinMedir(directa); else if (Number.isInteger(num) && num >= 1 && num <= 999) bienvenida(num); else inicio();
