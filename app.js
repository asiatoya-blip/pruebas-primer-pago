import { PROPUESTAS, TAREAS, MUNICIPIOS, DOMINIOS, TIPOS_VIA, RURAL, CAMPOS, CAMPOS_DOC, DECISIONES, ESTORBOS, causa, codigoNuevo, tareas, validar, celular, cifras, interpretarDireccion, referencias, error } from './logica.js?v=20261216d';
import { prepararLector, desdeArchivo, leerCedula, leerTexto } from './lector.js?v=20261216d';
import { escanear } from './escaner.js?v=20261216d';
import { ENVIO } from './config.js?v=20261216d';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), dlg = $('#dialogo'), CLAVE = 'pruebas-primer-pago-v4';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
const guardar = f => {
  const t = leer(), i = t.findIndex(x => x.sesion === f.sesion && x.posicion === f.posicion);
  if (i < 0) t.push(f); else t[i] = f;
  localStorage.setItem(CLAVE, JSON.stringify(t)); sincronizar();
};
const ahora = () => performance.now(), seg = ms => Math.round(ms / 100) / 10;
const crear = (texto, clase, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = clase; b.textContent = texto; b.onclick = fn; return b; };
let S = null, T = null; // sesión e intento en curso

// Cada tarea sale al empezar y al terminar. Si no hay conexión, espera en el equipo y se reintenta.
let enviando = false;
const enviar1 = f => fetch(ENVIO + '/tareas', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
async function sincronizar() {
  if (enviando) return; enviando = true;
  try {
    for (let f; (f = leer().find(x => !x.enviado));) {
      const { enviado, ...fila } = f, x = await enviar1(fila);
      if (!x.ok && x.status !== 400) throw 0; // 400: la fila no sirve; reintentar no la arregla
      const t = leer(), y = t.find(q => q.sesion === f.sesion && q.posicion === f.posicion);
      if (JSON.stringify({ ...y, enviado: undefined }) === JSON.stringify({ ...f, enviado: undefined })) { y.enviado = x.ok ? 'sí' : 'rechazada'; localStorage.setItem(CLAVE, JSON.stringify(t)); }
    }
  } catch { setTimeout(sincronizar, 15000); } finally { enviando = false; estadoEnvio(); }
}
function estadoEnvio() {
  const z = $('#envio'), n = leer().filter(f => !f.enviado).length;
  if (z) z.textContent = n ? 'Enviando los resultados. No cierre esta página.' : 'Resultados guardados.';
}
addEventListener('online', sincronizar);

function vista(titulo, bajada, html, barra = false) {
  $('#titulo').textContent = titulo; $('#bajada').textContent = bajada; app.innerHTML = html; $('#barra').hidden = !barra;
  scrollTo(0, 0); $('#titulo').focus({ preventScroll: true });
}

// ---------- Inicio ----------
const LEJOS = new URLSearchParams(location.search).has('remoto');
const rasgos = p => [p.pasos ? 'Tres pasos' : 'Una página', p.doble ? 'Correo dos veces' : 'Correo una vez', p.abierta ? 'Dirección en un campo' : 'Dirección en casillas'];
function inicio() {
  T = null;
  vista('Ayúdenos a mejorar un formulario', 'Es el primer pago del pasaporte. Probamos el formulario, no a usted.', `<div class="tarjeta">
  <div class="bloque"><h2>Antes de empezar</h2>
    <ul class="lista"><li><b>Tenga su cédula a la mano.</b> La va a escanear con la cámara.</li><li><b>Reserve 10 minutos.</b> Va a llenar el formulario cinco veces, de distintas maneras.</li><li><b>No se hace ningún pago ni trámite.</b> Puede salir cuando quiera.</li></ul>
    <div class="acciones"><button type="button" class="boton grande-b" id="iniciar">Iniciar prueba</button>${LEJOS ? '' : '<button type="button" class="boton claro" id="ensayo">Hacer un ensayo</button>'}</div>
    ${LEJOS ? '' : '<p class="ayuda">El ensayo es igual a la prueba, pero no cuenta en los resultados.</p>'}</div>
  ${LEJOS ? '' : `<section class="bloque"><h2>Vista previa de los formularios</h2><p class="ayuda">Para el equipo. Se abren completos, con el escáner, y no guardan nada.</p>
    <div class="previas">${Object.entries(PROPUESTAS).map(([k, p]) => `<button type="button" class="previa" data-ver="${k}"><b>Propuesta ${k}</b>${rasgos(p).map(x => `<span>${x}</span>`).join('')}</button>`).join('')}</div></section>`}</div>
  ${LEJOS ? '' : '<p class="pie"><a href="panel.html">Acceso de administradores</a></p>'}`);
  $('#iniciar').onclick = () => sesion(LEJOS ? 'a distancia' : 'presencial');
  if (!LEJOS) $('#ensayo').onclick = () => sesion('ensayo');
  $$('[data-ver]').forEach(b => { b.onclick = () => verSinMedir(b.dataset.ver); });
  prepararLector().catch(() => {});
}
function sesion(modalidad) {
  S = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), codigo: codigoNuevo(), modalidad, versiones: [], cola: [], i: 0, medir: true };
  // El servidor dice qué orden de tareas se ha usado menos, para que quede equilibrado sin numerar a nadie. Sin conexión, se sortea.
  S.turno = fetch(`${ENVIO}/turno?equipo=${EQUIPO}`, { signal: AbortSignal.timeout?.(4000) }).then(x => x.json()).then(x => x.orden).catch(() => 0).then(o => Number.isInteger(o) && o >= 1 && o <= 8 ? o : 1 + Math.floor(Math.random() * 8));
  permiso();
}
// Autorización previa y expresa: la cédula amarilla incluye la huella, que es un dato sensible. Nadie está obligado.
function permiso() {
  vista('Vamos a usar su cédula', 'Sus datos no salen de este equipo.', `<div class="tarjeta"><form class="bloque" novalidate>
    <p>Va a escanear su cédula y a llenar el formulario con sus datos reales.</p>
    <ul class="lista"><li><b>Las fotos y sus datos no se envían ni se guardan.</b> Se usan en este equipo y se borran al terminar.</li>${S.medir ? '<li>Solo guardamos cuánto tardó, qué tipo de error hubo y sus opiniones, con un código al azar. No pedimos su nombre.</li>' : ''}<li>La cédula puede mostrar su huella, que es un dato sensible. Participar es voluntario.</li></ul>
    <div class="campo"><label class="casilla"><input type="checkbox" id="si"><span>Autorizo que esta página lea mi cédula en este equipo, solo para esta prueba.</span></label><p class="error" id="e-si" role="alert"></p></div>
    <button class="boton ancha">Continuar</button><button type="button" class="enlace" id="sin">No quiero participar</button></form></div>`);
  $('form', app).onsubmit = async e => { e.preventDefault(); if (!$('#si').checked) { $('#e-si').textContent = 'Marque la autorización para continuar.'; $('#si').focus(); } else if (S.medir) { S.orden = await S.turno; S.cola = tareas(S.orden); ficha(); } else formulario(); };
  $('#sin').onclick = () => gracias();
}
function verSinMedir(k) { S = { id: 'vista', modalidad: 'vista', versiones: [], cola: [k], i: 0, medir: false }; prepararLector().catch(() => {}); permiso(); }

const bonito = n => n.replace(/\B(?=(\d{3})+$)/g, ' ');
const cel = n => n.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
function ficha() {
  const mano = !!TAREAS[S.cola[S.i]];
  vista(`Tarea ${S.i + 1} de ${S.cola.length}`, 'Tenga su cédula a la mano.', `<div class="tarjeta"><div class="bloque"><h2>${mano ? 'Escriba sus datos' : 'Escanee su cédula'}</h2>
    <p>${mano ? 'Esta vez <b>no escanee</b>. Toque «Escriba sus datos manualmente», llene los datos de su cédula y toque «Terminar».' : 'Toque «Escanear documento», revise sus datos, complete el formulario y toque «Pagar».'}</p>
    ${mano ? '' : '<p>Use su celular, correo y dirección reales. No se hace ningún pago.</p>'}<p class="ayuda">El tiempo empieza al tocar el botón. Hágalo a su ritmo normal.</p><button class="boton ancha" id="ya" disabled>Preparando el escáner…</button></div></div>`);
  // El lector se descarga antes de que corra el tiempo.
  Promise.race([prepararLector().catch(() => {}), new Promise(x => setTimeout(x, 45000))]).then(() => { const y = $('#ya'); if (y) { y.disabled = false; y.textContent = 'Empezar tarea'; y.onclick = formulario; } });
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
  const k = S.cola[S.i], P = PROPUESTAS[k] || TAREAS[k], oculto = P.pasos ? 'hidden' : '', paso = n => P.pasos ? `<span class="ayuda">Paso ${n} de 3</span><br>` : '';
  T = { k, P, t0: ahora(), inicio: new Date().toISOString(), paso: 1, metodo: '', leyendo: false, leidos: null, trasFalla: '', codigo: null, previo: {}, fuente: '', fallos: 0, escaneo: 0, lectura: 0, doc0: 0, documento: 0, intento: false, camaraFallo: false, captura: '', resolucion: '', ms: {}, ultimoMs: {}, fallasEsc: [], teclas: 0, borra: {}, fallidos: 0, sug: 0, usadas: 0, saltos: 0, regresos: 0, salto: null, pegado: false, via: '', foco: {}, avisos: {}, vistos: {}, eventos: [], correoAceptado: '', direccionAceptada: '', fin: false, soltar() {} };
  vista('Realice el primer pago de su pasaporte', P.doc ? 'Solo los datos del documento.' : `${P.pasos ? 'Son tres pasos.' : 'Todo en una sola página.'} Tenga a mano el documento del titular.`, `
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
      <div class="campo"><label for="via">Tipo de vía</label><select id="via" aria-describedby="e-direccion"><option value="">Elija</option>${[...TIPOS_VIA, RURAL].map(v => `<option>${v}</option>`).join('')}</select></div>
      ${[['via1', 'Número'], ['via2', '# Número'], ['placa', '- Placa']].map(([i, r]) => `<div class="campo"><label for="${i}">${r}</label><input id="${i}" type="text" maxlength="10" autocomplete="off" enterkeyhint="next" aria-describedby="a-dir e-direccion"></div>`).join('')}</div>
      <div class="campo" id="caja-otra" hidden><label for="otra">¿Cómo se llega?</label><input id="otra" type="text" maxlength="120" autocomplete="off" enterkeyhint="next" aria-describedby="e-direccion" placeholder=""></div>
      <div class="campo" id="caja-extra"><label for="extra">Apartamento, torre o barrio (opcional)</label><input id="extra" type="text" maxlength="60" autocomplete="off" enterkeyhint="next"></div><p class="error" id="e-direccion"></p></div>`}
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
  if (S.medir) enviar1({ ...base(), completo: 'en curso' }).catch(() => {});
}

const TEXTOS = ['numero', 'nombres', 'apellidos', 'dia', 'mes', 'anio', 'lugar', 'celular', 'correo', 'correo2', 'direccion', 'via', 'via1', 'via2', 'placa', 'otra', 'extra'];
const datos = () => ({ ...Object.fromEntries(TEXTOS.map(i => [i, $('#' + i)?.value ?? ''])), pasaporte: $('[name=pasaporte]:checked')?.value || '', medio: $('[name=medio]:checked')?.value || '', autoriza: $('#autoriza').checked ? 'sí' : '', abierta: !!T.P.abierta, metodo: T.metodo, leyendo: T.leyendo, correoAceptado: T.correoAceptado, direccionAceptada: T.direccionAceptada });
const DE = { dia: 'fecha', mes: 'fecha', anio: 'fecha', via: 'direccion', via1: 'direccion', via2: 'direccion', placa: 'direccion', otra: 'direccion', extra: 'direccion' };
const PASO = { 1: ['autoriza', 'metodo', 'numero', 'nombres', 'apellidos', 'fecha', 'lugar'], 2: ['celular', 'correo', 'correo2', 'direccion'], 3: ['pasaporte'] };
const NOMBRE = { autoriza: 'autorización', metodo: 'documento', numero: 'número', nombres: 'nombres', apellidos: 'apellidos', fecha: 'nacimiento', lugar: 'expedición', celular: 'celular', correo: 'correo', correo2: 'confirmación del correo', direccion: 'dirección', pasaporte: 'pasaporte' };
const controles = c => c === 'direccion' && T.P.abierta ? [c] : Object.keys(DE).filter(i => DE[i] === c).concat(Object.values(DE).includes(c) ? [] : c);

// Valida un campo, pinta el aviso y lo cuenta una vez mientras no cambie su mensaje. Devuelve true si está bien.
function mostrar(c, contar = true) {
  if (c === 'correo2' && !T.P.doble) return true;
  if (PASO[1].slice(2).includes(c) && $('#datos').hidden) return true;
  const d = datos(), r = validar(c, d[c], d), e = $('#e-' + c);
  e.textContent = r?.msg || ''; $(`[data-campo="${c}"]`).classList.toggle('bien', !r);
  controles(c).forEach(i => { const x = $('#' + i); if (r && i !== 'extra' && x.matches('input:not([type=checkbox]),select')) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
  if (r?.poner) {
    e.append(crear(r.sugerencia, 'enlace', () => { Object.entries(r.poner).forEach(([i, v]) => { $('#' + i).value = v; }); T.usadas++; mostrar(c); if (c === 'correo' && $('#correo2')?.value) mostrar('correo2'); refrescar(); }));
    if (c === 'correo') e.append(crear('Dejar así', 'enlace', () => { T.correoAceptado = $('#correo').value.trim(); mostrar('correo'); refrescar(); }));
  }
  r?.opciones?.forEach(([t, poner]) => e.append(crear(t, 'enlace', () => { Object.entries(poner).forEach(([i, v]) => { $('#' + i).value = v; }); T.usadas++; mostrar(c); refrescar(); })));
  if (r && c === 'direccion' && T.P.abierta && r.tipo !== 'vacío') e.append(crear('Dejar así', 'enlace', () => { T.direccionAceptada = $('#direccion').value.trim(); mostrar(c); refrescar(); }));
  if (r && contar && r.tipo !== 'espera' && T.vistos[c] !== r.msg) { T.avisos[c] = (T.avisos[c] || 0) + 1; T.eventos.push({ c, tipo: r.tipo, t: ahora() }); if (r.poner || r.opciones) T.sug++; }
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
  const soltar = T.soltar = () => { if (activo) { T.foco[activo] = (T.foco[activo] || 0) + ahora() - desde; if (T.metodo === 'mano' && CAMPOS_DOC.includes(activo)) T.documento = ahora() - T.doc0; activo = null; } };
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
    // En fecha y dirección por casillas, el celular suelta el foco al cerrar la lista o el teclado: no se avisa hasta que pase a otro dato.
    const d = datos(), sigue = DE[e.target.id] && !e.relatedTarget && validar(c, d[c], d);
    if (!sigue && controles(c).some(i => $('#' + i).value.trim())) { mostrar(c); if (c === 'correo' && $('#correo2')?.value) mostrar('correo2'); }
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
  f.addEventListener('change', e => { if (e.target.name === 'pasaporte') mostrar('pasaporte'); if (e.target.id === 'autoriza') mostrar('autoriza', false); if (e.target.id === 'via') { const otra = e.target.value === RURAL; $$('#via1,#via2,#placa', f).forEach(x => { x.parentElement.hidden = otra; }); $('#caja-otra').hidden = !otra; if (e.target.value) saltar(e.target, otra ? 'otra' : 'via1'); } });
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

// ---------- Captura: mismas opciones y textos del componente actual, con escáner real ----------
function marcar(m) { $$('.metodo').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); }
function metodo(m) {
  const no = t => { marcar(T.metodo); $('#e-metodo').textContent = t; };
  if (!mostrar('autoriza')) { $('#autoriza').focus(); return; }
  if (S.medir && T.P.doc && m !== 'mano') return no('En esta tarea escriba los datos a mano.');
  if (S.medir && !T.P.doc && m !== 'escanear' && !T.intento) return no('Primero escanee su cédula con «Escanear documento».');
  if (m === 'pdf') return no('Esta prueba no lee PDF. Use «Escanear documento» o «Adjuntar imágenes».');
  marcar(m); $('#carga').textContent = ''; $('#e-metodo').textContent = ''; T.doc0 ||= ahora();
  if (m === 'mano') { if (T.trasFalla === 'sin resolver') T.trasFalla = 'escribió a mano'; T.metodo = 'mano'; T.leyendo = false; T.leidos = null; T.fuente = ''; $('#lectura').hidden = true; $('#datos').hidden = false; mostrar('metodo', false); $('#numero').focus(); refrescar(); return; }
  if (m === 'escanear') camara([0, 1]); else adjuntar();
}
async function camara(caras) {
  const F = T, t = ahora(); caras.forEach(i => { F.previo[i] = undefined; });
  // El frente se empieza a leer mientras la persona gira la cédula: así espera menos al final.
  const r = await escanear(caras, (i, imagen) => i === 0 ? F.previo[0] = leerTexto(imagen).catch(() => '') : undefined);
  F.escaneo += ahora() - t; if (T !== F || F.fin) return;
  F.resolucion = r.resolucion || F.resolucion; F.ultimoMs = r.ms; Object.entries(r.ms).forEach(([k, v]) => { F.ms[k] = (F.ms[k] || 0) + v; });
  if (r.sinCamara) { F.fallasEsc.push('Cámara: ' + r.sinCamara); F.camaraFallo = F.intento = true; marcar(F.metodo); $('#e-metodo').textContent = 'No pudimos abrir la cámara. Permita su uso en el navegador e intente otra vez, o use «Adjuntar imágenes».'; return; }
  if (r.cancelado) { F.fallasEsc.push('Canceló el escaneo'); marcar(F.metodo); return; }
  if (F.trasFalla === 'sin resolver') F.trasFalla = 'repitió la foto';
  F.captura = r.manual || F.captura === 'manual' ? 'manual' : 'automática'; if (r.codigo) F.codigo = r.codigo;
  leerDocumento('escanear', r.fotos);
}
function adjuntar() {
  const F = T, t = ahora(), fotos = {}, cara = (i, a, b) => `<label class="cara"><b>${a}</b><small>${b}</small><input type="file" accept="image/*" data-cara="${i}"></label>`;
  $('#carga').innerHTML = `<p class="rotulo">Cargar imágenes del documento:</p><div class="caras">${cara(0, 'Parte frontal', 'Lado con su fotografía y sus datos')}${cara(1, 'Parte trasera', 'Lado con líneas de texto o código de barras')}</div>`;
  F.previo = {}; F.codigo = null;
  $$('#carga input').forEach(x => { x.onchange = async () => {
    const i = +x.dataset.cara, c = x.closest('.cara');
    try { fotos[i] = await desdeArchivo(x.files[0]); c.classList.add('lista'); $('small', c).textContent = 'Imagen cargada'; } catch { $('small', c).textContent = 'No es una imagen. Elija otra.'; return; }
    if (T === F && !F.fin && fotos[0] && fotos[1]) { $('#carga').textContent = ''; F.escaneo += ahora() - t; leerDocumento('imagenes', fotos); }
  }; });
}
async function leerDocumento(m, fotos) {
  const l = $('#lectura'), F = T, t = ahora();
  F.metodo = m; F.leyendo = F.intento = true; F.vistos.metodo = undefined; $('#datos').hidden = true;
  l.hidden = false; l.className = 'aviso leyendo'; l.textContent = F.P.pasos ? 'Leyendo su cédula…' : 'Leyendo su cédula. No espere: siga con su contacto.';
  const { datos: d, fuente, repetir } = await leerCedula(fotos, F.codigo, F.previo).catch(() => ({ datos: null, repetir: [0, 1] }));
  fotos[0] = fotos[1] = null; // las fotos se borran apenas se leen
  if (T !== F || F.fin || F.metodo !== m) return;
  F.lectura += ahora() - t; F.leyendo = false;
  if (repetir.length) {
    F.metodo = ''; F.fallos++; F.trasFalla = 'sin resolver'; if (m === 'escanear') F.fallasEsc.push(`${repetir.length === 2 ? 'Ambos lados' : repetir[0] ? 'Reverso' : 'Frente'}: ${causa(F.ultimoMs, F.resolucion)}`); F.eventos.push({ c: 'metodo', tipo: 'falló la lectura', t: ahora() }); F.avisos.metodo = (F.avisos.metodo || 0) + 1;
    l.className = 'aviso'; l.innerHTML = `<strong>No pudimos leer ${repetir.length === 2 ? 'su cédula' : repetir[0] ? 'la parte trasera' : 'la parte frontal'}.</strong> Acérquela, evite los reflejos y no la mueva.<br>`;
    l.append(crear(m === 'imagenes' ? 'Elegir otras imágenes' : repetir.length === 2 ? 'Escanear otra vez' : 'Repetir esa parte', 'boton', () => { if (m === 'imagenes') metodo(m); else camara(repetir); }), ' ', crear('Escribir los datos', 'enlace', () => metodo('mano')));
    return;
  }
  F.documento = ahora() - F.doc0; F.leidos = d; F.fuente = fuente; F.previo = {}; F.codigo = null;
  const foco = document.activeElement, antes = foco.getBoundingClientRect().top;
  Object.entries(d).forEach(([i, v]) => { $('#' + i).value = v; });
  $('#datos').hidden = false; l.className = 'aviso'; l.innerHTML = `<strong>Compare con su cédula.</strong> ${!d.lugar ? 'Falta el lugar de expedición: escríbalo.' : d.lugar.includes(',') ? 'Corrija aquí lo que no coincida.' : `Hay varios municipios llamados ${d.lugar}: elija el suyo.`}`;
  mostrar('metodo', false); if (d.lugar) mostrar('lugar', false); else F.eventos.push({ c: 'lugar', tipo: 'el escáner no lo leyó', t: ahora() }); refrescar();
  scrollBy(0, foco.getBoundingClientRect().top - antes); // los datos aparecen arriba: evita que salte lo que está escribiendo
}

// ---------- Cierre y resultados ----------
// Por el sistema y el tamaño de la pantalla, no de la ventana: una ventana angosta en un computador sigue siendo un computador. El iPad se presenta como Mac, pero es táctil.
const UA = navigator.userAgent, SISTEMA = /android/i.test(UA) ? 'Android' : /iphone|ipad/i.test(UA) || (/mac/i.test(UA) && navigator.maxTouchPoints > 1) ? 'iOS' : /windows/i.test(UA) ? 'Windows' : /mac/i.test(UA) ? 'macOS' : 'Otro';
const EQUIPO = !['Android', 'iOS'].includes(SISTEMA) ? 'computador' : Math.min(screen.width, screen.height) < 600 ? 'celular' : 'tableta';
const base = () => ({ sesion: S.id, participante: S.codigo, orden: S.orden, inicio: T.inicio, propuesta: T.k, posicion: S.i + 1, modalidad: S.modalidad, dispositivo: EQUIPO, sistema: SISTEMA });
const DATOS = ['numero', 'nombres', 'apellidos', 'dia', 'mes', 'anio', 'lugar', 'celular', 'correo', 'direccion', 'via', 'via1', 'via2', 'placa', 'otra', 'abierta'];
function terminar(completo) {
  if (!T || T.fin) return;
  T.fin = true; T.soltar();
  const d = datos(), total = ahora() - T.t0, suma = o => Object.values(o).reduce((a, b) => a + b, 0), si = b => b ? 'sí' : 'no';
  if (!S.medir) { S = null; inicio(); return; }
  // Escanear: abrir la cámara, leer y corregir. A mano: hasta salir del último campo.
  const documento = T.documento + (T.leidos ? CAMPOS_DOC.reduce((a, c) => a + (T.foco[c] || 0), 0) : 0);
  const fila = {
    ...base(), metodo: T.metodo || 'ninguno', completo: si(completo), s_neto: seg(total), s_documento: completo ? seg(documento) : '', s_escaneo: seg(T.escaneo), s_lectura: seg(T.lectura), s_tecleo: seg(suma(T.foco)),
    teclas: T.teclas, borrados: suma(T.borra), avisos: suma(T.avisos), intentos_fallidos: T.fallidos, sugerencias: T.sug, sugerencias_usadas: T.usadas, saltos: T.saltos, regresos: T.regresos,
    correo2_pegado: T.P.doble ? si(T.pegado) : '', via_abreviada: T.via, via_lectura: T.fuente, fallos_lectura: T.intento ? T.fallos : '', tras_falla: T.trasFalla, camara_fallo: T.P.doc ? '' : si(T.camaraFallo), captura: T.captura, resolucion: T.resolucion, fallas_escaneo: T.fallasEsc.join('|'), ...Object.fromEntries(ESTORBOS.map(([k]) => ['esc_' + k, T.resolucion ? seg(T.ms[k] || 0) : ''])),
    datos_malos: '', doc_malos: '', cuales_malos: '', correo_bien: '', direccion_bien: '', error_lectura_corregido: '', facilidad: '',
    errores: T.eventos.map(x => [x.c, x.tipo, 'aviso', x.s ?? ''].join('~')).join('|'),
  };
  CAMPOS.forEach(c => { fila['s_' + c] = seg(T.foco[c] || 0); fila['borrados_' + c] = T.borra[c] || 0; fila['avisos_' + c] = T.avisos[c] || 0; });
  // Lo escrito queda solo en memoria hasta comparar las tareas entre sí.
  if (completo) S.versiones.push({ fila, campos: T.P.doc ? CAMPOS_DOC : [...CAMPOS_DOC, 'celular', 'correo', 'direccion'], final: Object.fromEntries(DATOS.map(k => [k, d[k]])), leidos: T.leidos, fuente: T.fuente });
  guardar({ ...fila });
  vista('¿Qué tan fácil fue?', 'Piense solo en la tarea que acaba de hacer.', `<div class="tarjeta"><div class="bloque"><div class="escala" role="group" aria-label="De 1, muy difícil, a 7, muy fácil">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button type="button">${n}</button>`).join('')}</div><div class="extremos"><span>1 = muy difícil</span><span>7 = muy fácil</span></div></div></div>`);
  $$('.escala button').forEach(b => { b.onclick = () => { fila.facilidad = +b.textContent; guardar({ ...fila }); S.i++; if (S.i < S.cola.length) ficha(); else confirmar(); }; });
}
// Al terminar se comparan las tareas entre sí y se completa la calidad de cada una. Solo se envía el tipo de error.
function calificar(confirmadas) {
  const { ref } = referencias(S.versiones, confirmadas);
  for (const { fila, campos, final, leidos } of S.versiones) {
    const e = Object.fromEntries(campos.map(c => [c, error(c, final, ref)])), sabe = campos.filter(c => e[c] !== undefined), malos = campos.filter(c => e[c]);
    if (!sabe.length) continue;
    const malLeidos = leidos ? CAMPOS_DOC.filter(c => (c !== 'lugar' || leidos.lugar) && error(c, leidos, ref)) : [], igual = c => !error(c, final, referenciaDe(leidos, c));
    malLeidos.filter(c => e[c] && igual(c)).forEach(c => { e[c] = 'lectura sin corregir'; });
    guardar({ ...fila, datos_malos: malos.length, doc_malos: malos.filter(c => CAMPOS_DOC.includes(c)).length, cuales_malos: malos.join(' '), correo_bien: e.correo === undefined ? '' : e.correo ? 'no' : 'sí', direccion_bien: e.direccion === undefined ? '' : e.direccion ? 'no' : 'sí', error_lectura_corregido: malLeidos.length ? (malLeidos.some(c => e[c]) ? 'no' : 'sí') : '',
      errores: [fila.errores, ...malos.map(c => `${c}~${e[c]}~quedó~`), ...malLeidos.map(c => `${c}~mal leído por el escáner~aviso~`)].filter(Boolean).join('|') });
  }
}
const referenciaDe = (d, c) => ({ [c]: referencias([{ final: d }]).ref[c] });
// Si las tareas no coinciden y la cédula no trae el dato en el código de barras, la persona dice cuál es el correcto.
function confirmar() {
  const { dudas } = referencias(S.versiones);
  if (!dudas.length) { opinion(); return; }
  vista('Confirme sus datos', 'Una última ayuda: díganos cuál está bien.', `<div class="tarjeta"><form class="bloque" novalidate></form></div>`);
  const f = $('form', app);
  dudas.forEach(({ c, opciones }) => {
    const g = document.createElement('fieldset'); g.className = 'campo'; g.append(Object.assign(document.createElement('legend'), { textContent: NOMBRE[c].replace(/^./, x => x.toUpperCase()) }));
    [...opciones, null].forEach(o => { // textContent: son datos escritos por la persona
      const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'radio', name: 'd-' + c }), t = document.createElement('span');
      l.className = 'opcion baja'; i.dato = o; t.textContent = o === null ? 'Ninguno' : c === 'celular' ? cel(o) : c === 'numero' ? bonito(o) : o; l.append(i, t); g.append(l);
    });
    f.append(g);
  });
  f.insertAdjacentHTML('beforeend', '<p class="error" id="e-conf" role="alert"></p><button class="boton ancha">Terminar</button>');
  f.onsubmit = e => {
    e.preventDefault(); const el = Object.fromEntries(dudas.map(({ c }) => [c, $(`[name="d-${c}"]:checked`, f)]));
    if (Object.values(el).some(x => !x)) { $('#e-conf').textContent = 'Elija una opción en cada dato.'; return; }
    opinion(Object.fromEntries(Object.entries(el).filter(([, x]) => x.dato !== null).map(([c, x]) => [c, x.dato])));
  };
}
// La preferencia se pregunta por bloque: a alguien le puede gustar la dirección de una propuesta y el correo de otra.
const PREGUNTA = { documento: '¿Cómo prefiere dar los datos de su cédula?', correo: '¿Cómo prefiere escribir su correo?', direccion: '¿Cómo prefiere escribir su dirección?', pasos: '¿Cómo prefiere ver el formulario?' };
const MUESTRA = { 'Campo abierto': 'En un solo campo, que la organiza solo', Casillas: 'En casillas separadas', 'Una página': 'Todo en una página', 'Tres pasos': 'En tres pasos' };
function opinion(confirmadas) {
  const ultima = S.versiones.at(-1)?.fila; if (!ultima) { gracias(confirmadas); return; }
  vista('¿Qué le gustó más?', 'Última pantalla. Responda cada parte.', `<div class="tarjeta"><form class="bloque" novalidate>${DECISIONES.map(d => `<fieldset class="campo"><legend>${PREGUNTA[d.id]}</legend><div class="opciones">${[d.a[0], d.b[0]].map(o => `<label class="opcion baja"><input type="radio" name="p-${d.id}" value="${o}"><span>${MUESTRA[o] || o}</span></label>`).join('')}</div></fieldset>`).join('')}
    <fieldset class="campo"><legend>¿Qué tan fácil fue escanear su cédula en este ${EQUIPO}?</legend><div class="escala notas">${[1, 2, 3, 4, 5, 6, 7].map(n => `<label><input type="radio" name="p-escaneo" value="${n}"><span>${n}</span></label>`).join('')}</div><div class="extremos"><span>1 = muy difícil</span><span>7 = muy fácil</span></div></fieldset>
    <div class="campo"><label for="comentario">Comentarios adicionales (opcional)</label><span class="ayuda" id="a-com">¿Qué le estorbó, qué le gustó o qué cambiaría? No escriba datos personales.</span><textarea id="comentario" rows="4" maxlength="1000" aria-describedby="a-com"></textarea></div>
    <p class="error" id="e-op" role="alert"></p><button class="boton ancha">Terminar</button></form></div>`);
  const f = $('form', app);
  f.onsubmit = e => {
    e.preventDefault(); const v = [...DECISIONES, { id: 'escaneo' }].map(d => [d.id, $(`[name="p-${d.id}"]:checked`, f)?.value]), falta = v.find(x => !x[1]);
    if (falta) { $('#e-op').textContent = 'Falta responder una parte.'; $(`[name="p-${falta[0]}"]`, f).focus(); return; }
    v.forEach(([id, x]) => { if (id === 'escaneo') ultima.facil_escaneo = +x; else ultima['prefiere_' + id] = x; }); ultima.comentario = $('#comentario').value.trim(); guardar({ ...ultima }); gracias(confirmadas);
  };
}
function gracias(confirmadas) {
  const { modalidad, medir, codigo } = S, lejos = modalidad === 'a distancia';
  if (medir) calificar(confirmadas);
  T = null; S = null; // aquí se borran de la memoria los datos de la persona
  if (!medir) { inicio(); return; }
  vista('Terminó. Gracias.', lejos ? 'Su ayuda mejora este formulario.' : 'Entregue el equipo a la persona que dirige la prueba.', `<div class="tarjeta"><div class="bloque"><p>Código de esta sesión: <b>${codigo}</b></p><p id="envio" role="status"></p>${lejos ? '' : '<div class="acciones"><button class="boton" id="otra">Nueva sesión</button></div>'}</div></div>`);
  if (!lejos) $('#otra').onclick = inicio;
  estadoEnvio(); sincronizar();
}

$('#abandonar').onclick = () => { if (!S.medir || confirm('¿Abandonar este formulario?')) terminar(false); };
addEventListener('pagehide', () => { if (S?.medir) { if (T && !T.fin) terminar(false); calificar(); S.versiones = []; } });
sincronizar();

const directa = new URLSearchParams(location.search).get('ver') ?? '';
if (Object.hasOwn(PROPUESTAS, directa)) verSinMedir(directa); else inicio();
