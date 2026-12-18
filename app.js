import { PROPUESTAS, TAREAS, MUNICIPIOS, DOMINIOS, LISTA_VIAS, RURAL, CAMPOS, CAMPOS_DOC, DECISIONES, ESTORBOS, EDADES, AYUDAS, ARCHIVO, SIN_ARCHIVO, METODOS, navegador, causa, codigoNuevo, tareas, validar, celular, cifras, interpretarDireccion, referencias, error } from './logica.js?v=20261218a';
import { prepararLector, prepararPdf, desdeArchivo, abrirPdf, leerCedula, leerArchivos, leerTexto } from './lector.js?v=20261218a';
import { escanear } from './escaner.js?v=20261218a';
import { ENVIO } from './config.js?v=20261218a';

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

function vista(titulo, bajada, html, barra = false, modo = '') {
  $('#titulo').textContent = titulo; $('#bajada').textContent = bajada; app.innerHTML = html; $('#control').hidden = !barra; document.body.className = modo;
  scrollTo(0, 0); $('#titulo').focus({ preventScroll: true });
}

// ---------- Inicio ----------
const LEJOS = new URLSearchParams(location.search).has('remoto');
const rasgos = p => [p.pasos ? 'Tres pasos' : 'Una página', p.doble ? 'Correo dos veces' : 'Correo una vez', p.abierta ? 'Dirección en un campo' : 'Dirección en casillas'];
// Esquema de cada propuesta: se ve de un vistazo en qué se diferencian.
const caja = (x, y, w, h, c = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" class="${c}"/>`;
const mini = { correo: (x, y, doble) => caja(x, y, 44, 7) + (doble ? caja(x, y + 10, 44, 7) : ''), direccion: (x, y, abierta) => abierta ? caja(x, y, 44, 7) : [0, 12, 23, 34].map((d, i) => caja(x + d, y, i ? 10 : 11, 7)).join('') };
function esquema(p) {
  const hoja = (x, y, h, dentro) => `<rect x="${x}" y="${y}" width="56" height="${h}" rx="4" class="hoja"/>${dentro}`, doc = (x, y) => [0, 15.5, 31].map(d => caja(x + d, y, 13, 13, 'tono')).join(''), pago = (x, y) => caja(x, y, 44, 6, 'tono') + caja(x, y + 8, 44, 6, 'tono'), boton = (x, y) => caja(x, y, 44, 8, 'lleno');
  return `<svg viewBox="0 0 200 104" aria-hidden="true">${p.pasos ? hoja(8, 18, 68, doc(14, 26) + boton(14, 72)) + hoja(72, 18, 68, mini.correo(78, 26, p.doble) + mini.direccion(78, p.doble ? 46 : 36, p.abierta) + boton(78, 72)) + hoja(136, 18, 68, pago(142, 26) + boton(142, 72))
    : hoja(72, 4, 96, doc(78, 10) + mini.correo(78, 27, p.doble) + mini.direccion(78, p.doble ? 47 : 37, p.abierta) + pago(78, p.doble ? 59 : 50) + boton(78, 86))}</svg>`;
}
function inicio() {
  T = null;
  vista('Ayúdenos a mejorar el pago del pasaporte', 'Probamos el formulario, no a usted. No hay respuestas malas.', `<div class="inicio">
  <section class="tarjeta bloque"><h2>Cómo funciona</h2>
    <ol class="guia"><li><b>Tenga su cédula a la mano</b><span>${EQUIPO === 'computador' ? 'Puede escanearla con la cámara, subir fotos o un PDF, o escribir los datos.' : 'La va a escanear con la cámara.'} Las fotos no salen de este equipo.</span></li><li><b>Si puede, tenga también los archivos</b><span>Una foto de cada lado y un PDF con los dos lados. Sirve una fotocopia en blanco y negro. Si no los tiene, se salta esa parte.</span></li><li><b>Haga siete tareas cortas</b><span>Cuatro formularios y tres formas de dar los datos de su cédula. En total son unos 13 minutos.</span></li><li><b>Díganos qué prefiere</b><span>Al final hay una pantalla corta y un espacio para comentarios.</span></li></ol>
    <div class="acciones"><button type="button" class="boton grande-b" id="iniciar">Iniciar prueba</button>${LEJOS ? '' : '<button type="button" class="boton claro grande-b" id="ensayo">Hacer un ensayo</button>'}</div>
    <p class="ayuda">No se hace ningún pago ni trámite.${LEJOS ? ' Puede salir cuando quiera.' : ' El ensayo no cuenta en los resultados.'}</p></section>
  ${LEJOS ? '' : `<section class="tarjeta bloque"><div class="titulo-fila"><h2>Los cuatro formularios</h2><a href="panel.html">Ver resultados</a></div><p class="ayuda">Vista previa para el equipo. No guarda datos.</p>
    <div class="previas">${Object.entries(PROPUESTAS).map(([k, p]) => `<button type="button" class="previa" data-ver="${k}">${esquema(p)}<span class="previa-t"><b>Propuesta ${k}</b>${rasgos(p).map(x => `<span>${x}</span>`).join('')}</span></button>`).join('')}</div></section>`}</div>`, false, 'portada');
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
  vista('Antes de escanear su cédula', 'Le contamos qué pasa con sus datos.', `<div class="tarjeta angosta"><form class="bloque" novalidate>
    <ul class="promesas"><li>${icono('escudo')}<span><b>Sus fotos, su PDF y sus datos no se envían</b>Se usan en este equipo y se borran al terminar.</span></li>${S.medir ? `<li>${icono('reloj')}<span><b>Guardamos tiempos, errores y opiniones</b>También su grupo de edad, su tipo de cédula y el equipo que usa. Con un código al azar, sin su nombre.</span></li>` : ''}<li>${icono('mano')}<span><b>Participar es voluntario</b>La cédula puede mostrar su huella, que es un dato sensible.</span></li></ul>
    <div class="campo"><label class="casilla"><input type="checkbox" id="si"><span>Autorizo que esta página lea mi cédula en este equipo, solo para esta prueba.</span></label><p class="error" id="e-si" role="alert"></p></div>
    <div class="acciones"><button class="boton ancha">Continuar</button><button type="button" class="enlace" id="sin">No quiero participar</button></div></form></div>`);
  $('form', app).onsubmit = async e => { e.preventDefault(); if (!$('#si').checked) { $('#e-si').textContent = 'Marque la autorización para continuar.'; $('#si').focus(); } else if (S.medir) perfil(); else formulario(); };
  $('#sin').onclick = () => gracias();
}
// Va antes de las tareas: si alguien abandona, también se sabe de qué grupo es. No cuenta en el tiempo.
function perfil() {
  const grupo = (id, pregunta, l) => `<fieldset class="campo"><legend>${pregunta}</legend><div class="pila-op">${l.map(o => `<label class="opcion"><input type="radio" name="${id}" value="${o}"><span>${o}</span></label>`).join('')}</div></fieldset>`;
  vista('Dos preguntas cortas', 'Nos ayudan a que el formulario le sirva a todo el mundo.', `<div class="tarjeta angosta"><form class="bloque" novalidate>${grupo('edad', '¿Cuántos años tiene?', EDADES)}${grupo('ayuda', '¿Cómo hace sus trámites por internet?', AYUDAS)}
    <p class="error" id="e-perfil" role="alert"></p><button class="boton ancha">Continuar</button></form></div>`);
  $('form', app).onsubmit = async e => {
    e.preventDefault(); const v = n => $(`[name="${n}"]:checked`, app)?.value, falta = ['edad', 'ayuda'].find(n => !v(n));
    if (falta) { $('#e-perfil').textContent = 'Falta responder una pregunta.'; $(`[name="${falta}"]`, app).focus(); return; }
    S.edad = v('edad'); S.ayuda = v('ayuda'); S.letra = letra(); $('.boton', app).disabled = true;
    S.orden = await S.turno; S.cola = tareas(S.orden); ficha();
  };
}
function verSinMedir(k) { S = { id: 'vista', modalidad: 'vista', versiones: [], cola: [k], i: 0, medir: false }; prepararLector().catch(() => {}); permiso(); }

const bonito = n => n.replace(/\B(?=(\d{3})+$)/g, ' ');
const cel = n => n.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
const avanceTareas = () => `<div class="tareas"><span>Tarea ${S.i + 1} de ${S.cola.length}</span><div aria-hidden="true">${S.cola.map((_, i) => `<i class="${i < S.i ? 'hecha' : i === S.i ? 'actual' : ''}"></i>`).join('')}</div></div>`;
// Las tareas con archivo preguntan primero si lo tiene: no tenerlo también es un resultado. Buscarlo o prepararlo no cuenta en el tiempo.
const FICHA = {
  I: ['Suba fotos de su cédula', '¿Tiene una foto de cada lado de su cédula en este equipo?', ['Toque <b>«Adjuntar imágenes»</b> y elija una foto de cada lado.', 'Revise los datos y corrija lo que esté mal.', 'Toque <b>«Terminar»</b>.']],
  P: ['Suba un PDF de su cédula', '¿Tiene un PDF de su cédula en este equipo?', ['Toque <b>«Adjuntar PDF»</b> y elija el archivo. Sirve a color o en blanco y negro.', 'Revise los datos y corrija lo que esté mal.', 'Toque <b>«Terminar»</b>.']],
};
function ficha() {
  const k = S.cola[S.i]; S.archivo = ''; if (FICHA[k]) { fichaArchivo(k); return; }
  const mano = !!TAREAS[k], libre = EQUIPO === 'computador'; // en computador escanear no es obligatorio: se mide qué elige la persona
  const pasos = mano ? ['Toque <b>«Escriba sus datos manualmente»</b>. Esta vez no escanee.', 'Llene los datos de su cédula.', 'Toque <b>«Terminar»</b>.'] : [libre ? 'Dé los datos de su cédula como prefiera: escanear, subir fotos o un PDF, o escribirlos.' : 'Toque <b>«Escanear documento»</b> y muestre su cédula.', 'Revise sus datos y escriba su celular, correo y dirección reales.', 'Toque <b>«Pagar»</b>. No se cobra nada.'];
  vista(mano ? 'Escriba los datos de su cédula' : libre ? 'Dé los datos de su cédula y pague' : 'Escanee su cédula y pague', 'Hágalo a su ritmo normal.', `<div class="tarjeta angosta"><div class="bloque">${avanceTareas()}
    <ol class="guia">${pasos.map(x => `<li><span>${x}</span></li>`).join('')}</ol><button class="boton ancha" id="ya" disabled>Preparando el escáner…</button><p class="ayuda">El tiempo empieza al tocar el botón.</p></div></div>`);
  // El lector se descarga antes de que corra el tiempo.
  Promise.race([prepararLector().catch(() => {}), new Promise(x => setTimeout(x, 45000))]).then(() => { const y = $('#ya'); if (y) { y.disabled = false; y.textContent = 'Empezar tarea'; y.onclick = formulario; } });
}
function fichaArchivo(k) {
  const [titulo, pregunta, pasos] = FICHA[k];
  vista(titulo, 'Hágalo a su ritmo normal.', `<div class="tarjeta angosta"><form class="bloque" novalidate>${avanceTareas()}<ol class="guia">${pasos.map(x => `<li><span>${x}</span></li>`).join('')}</ol>
    <fieldset class="campo"><legend>${pregunta}</legend><div class="pila-op">${ARCHIVO.map(o => `<label class="opcion"><input type="radio" name="archivo" value="${o}"><span>${o}</span></label>`).join('')}</div><p class="error" id="e-archivo" role="alert"></p></fieldset>
    <button class="boton ancha" disabled>Preparando el lector…</button><p class="ayuda">El tiempo empieza al tocar el botón. Si el equipo es prestado, borre sus archivos al terminar.</p></form></div>`);
  const f = $('form', app), b = $('.boton', f), elegido = () => $('[name=archivo]:checked', f)?.value;
  const rotulo = () => { if (!b.disabled) b.textContent = elegido() === SIN_ARCHIVO ? 'Saltar esta tarea' : 'Empezar tarea'; };
  f.onchange = rotulo;
  f.onsubmit = e => {
    e.preventDefault(); if (b.disabled) return; S.archivo = elegido() || ''; // Enter envía aunque el botón esté apagado
    if (!S.archivo) { $('#e-archivo').textContent = 'Elija una opción.'; $('[name=archivo]', f).focus(); return; }
    if (S.archivo !== SIN_ARCHIVO) { formulario(); return; }
    T = { k, inicio: new Date().toISOString(), fin: true }; guardar({ ...base(), completo: 'no', metodo: 'ninguno' }); siguiente();
  };
  Promise.race([Promise.all([prepararLector(), k === 'P' && prepararPdf()]).catch(() => {}), new Promise(x => setTimeout(x, 45000))]).then(() => { b.disabled = false; rotulo(); });
}
const siguiente = () => { S.i++; if (S.i < S.cola.length) ficha(); else confirmar(); };

// ---------- Formulario ----------
const ICONO = {
  escanear: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 10h1.500l1-1.500h3l1 1.500H16v5H8z"/><circle cx="12" cy="12.300" r="1.300"/>',
  imagenes: '<path d="M7 7h13v13H7zM4 17V4h13"/><path d="m8 18 4-5 3 3 2-2 3 4"/>',
  pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
};
Object.assign(ICONO, {
  escudo: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6zM9 12l2 2 4-4"/>', reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>', mano: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.5-4 3.5-6 7-6s6.500 2 7 6"/>', bien: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
});
const icono = n => `<svg class="icono" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO[n]}</svg>`;
const metodoHTML = (m, t, a) => `<button type="button" class="metodo" data-m="${m}" aria-pressed="false"><i><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO[m]}</svg></i><span><b>${t}</b><small>${a}</small></span></button>`;
const campo = (id, rotulo, extra = '', ayuda = '') => `<div class="campo" data-campo="${id}"><label for="${id}">${rotulo}</label>${ayuda ? `<span class="ayuda" id="a-${id}">${ayuda}</span>` : ''}<input id="${id}" type="text" autocomplete="off" enterkeyhint="next" aria-describedby="${ayuda ? `a-${id} ` : ''}e-${id}" ${extra}><p class="error" id="e-${id}"></p></div>`;
const correoHTML = (id, rotulo, ayuda) => `<div class="campo" data-campo="${id}"><label for="${id}">${rotulo}</label><span class="ayuda" id="a-${id}">${ayuda}</span><input id="${id}" type="email" inputmode="email" maxlength="254" spellcheck="false" autocapitalize="none" autocomplete="off" enterkeyhint="next" aria-describedby="a-${id} e-${id}"><div class="chips" data-para="${id}" role="group" aria-label="Completar el correo"></div><p class="error" id="e-${id}"></p></div>`;
const radio = (grupo, valor, ayuda, precio = '') => `<label class="fila-op"><input type="radio" name="${grupo}" value="${valor}" ${valor === 'PSE' ? 'checked' : ''}><span><b>${valor}</b><small>${ayuda}</small></span>${precio ? `<strong>${precio}</strong>` : ''}</label>`;
const AVISO = 'Revise bien que este sea su correo. Allí recibirá las notificaciones.';

function formulario() {
  const k = S.cola[S.i], P = PROPUESTAS[k] || TAREAS[k], oculto = P.pasos ? 'hidden' : '', num = n => P.pasos || P.doc ? '' : `<i class="num" data-num="${n}" aria-hidden="true">${n}</i>`;
  T = { k, P, autoriza: false, t0: ahora(), inicio: new Date().toISOString(), paso: 1, metodo: '', leyendo: false, leidos: null, trasFalla: '', codigo: null, previo: {}, fuente: '', fallos: 0, escaneo: 0, lectura: 0, doc0: 0, documento: 0, intento: false, camaraFallo: false, captura: '', resolucion: '', cedula: '', ms: {}, ultimoMs: {}, fallasEsc: [], fallasArch: [], color: '', teclas: 0, borra: {}, fallidos: 0, sug: 0, usadas: 0, saltos: 0, regresos: 0, salto: null, pegado: false, via: '', foco: {}, avisos: {}, vistos: {}, eventos: [], correoAceptado: '', direccionAceptada: '', fin: false, soltar() {} };
  const VALOR = '$121.000', pie = (b, volver, n) => `<div class="pie-paso"><div class="alerta" id="alerta-${n}" role="alert" hidden></div><div class="acciones">${b}${volver ? `<button type="button" class="enlace" data-ir="${volver}">Volver</button>` : ''}</div></div>`;
  vista('Primer pago de su pasaporte', P.doc ? 'Solo los datos del documento.' : 'Tenga a mano el documento del titular. Todo es obligatorio, salvo lo que dice «opcional».', `
  <div class="plano ${P.doc ? 'solo' : ''}"><form class="tarjeta" id="f" novalidate>
  ${P.pasos ? `<ol class="linea" id="linea" aria-label="Avance del formulario">${['Documento', 'Contacto', 'Pago'].map((t, i) => `<li><button type="button" data-ir="${i + 1}"><i>${i + 1}</i>${t}</button></li>`).join('')}</ol>` : ''}
  <section class="bloque" data-paso="1"><h2>${num(1)}Documento del titular</h2>
    <div id="captura"><div class="campo" data-campo="metodo"><div class="metodos" id="metodo" tabindex="-1">${metodoHTML('escanear', 'Escanear documento', 'Tome fotos de la parte frontal y trasera')}${metodoHTML('imagenes', 'Adjuntar imágenes', 'Seleccione la parte frontal y trasera')}${metodoHTML('pdf', 'Adjuntar PDF', 'Cargar archivo')}</div>
      <button type="button" class="enlace" data-m="mano">¿No puede escanear su documento? Escriba sus datos manualmente</button><p class="error" id="e-metodo"></p></div></div>
    <div id="carga"></div><div id="lectura" class="aviso" role="status" hidden></div>
    <div id="datos" hidden><div id="ficha-doc" class="ficha-doc" hidden></div>
      <div id="campos" class="pila">
      <div class="campo w-m"><label for="tipo">Tipo de documento</label><select id="tipo"><option>Cédula de ciudadanía</option><option>Tarjeta de identidad</option><option>Registro civil</option></select></div>
      ${campo('numero', 'Número de documento', 'inputmode="numeric" maxlength="16"').replace('"campo"', '"campo w-m"')}
      ${campo('nombres', 'Nombres', 'autocapitalize="words" spellcheck="false"')}${campo('apellidos', 'Apellidos', 'autocapitalize="words" spellcheck="false"')}
      <fieldset class="campo" data-campo="fecha"><legend>Fecha de nacimiento</legend><span class="ayuda" id="a-fecha">Por ejemplo: 27 3 1990. El cursor avanza solo.</span><div class="fecha">${[['dia', 'Día', 2], ['mes', 'Mes', 2], ['anio', 'Año', 4]].map(([i, r, n]) => `<div><label for="${i}">${r}</label><input id="${i}" type="text" inputmode="numeric" maxlength="${n}" autocomplete="off" enterkeyhint="next" aria-describedby="a-fecha e-fecha"></div>`).join('')}</div><p class="error" id="e-fecha"></p></fieldset>
      <div class="campo w-m"><label for="nacionalidad">Nacionalidad</label><select id="nacionalidad"><option>Colombiana</option><option>Otra</option></select></div></div>
      <div id="caja-lugar">${campo('lugar', 'Lugar de expedición de la cédula', 'role="combobox" aria-expanded="false" aria-controls="lista-lugar" aria-autocomplete="list" spellcheck="false"', 'Escriba el municipio y elíjalo de la lista.').replace('<p class="error"', '<ul class="lista-op" id="lista-lugar" role="listbox" aria-label="Municipios" hidden></ul><p class="error"')}</div></div>
    ${P.pasos ? pie('<button type="button" class="boton ancha" data-ir="2">Continuar</button>', 0, 1) : ''}${P.doc ? pie('<button class="boton ancha">Terminar</button>', 0, 1) : ''}</section>
  ${P.doc ? '' : `<section class="bloque" data-paso="2" ${oculto}><h2>${num(2)}Contacto</h2>
    <div class="campo w-m" data-campo="celular"><label for="celular">Celular</label><div class="tel"><span class="fijo"><span class="bandera" role="img" aria-label="Colombia"></span>+57</span><input id="celular" class="numero" type="tel" inputmode="numeric" maxlength="18" autocomplete="off" enterkeyhint="next" aria-describedby="e-celular"></div><p class="error" id="e-celular"></p></div>
    ${P.doble ? `${correoHTML('correo', 'Correo electrónico', AVISO)}${correoHTML('correo2', 'Escriba otra vez su correo', 'Así confirmamos que quedó bien.')}`
    : `${correoHTML('correo', 'Correo electrónico', 'Ejemplo: nombre@correo.com')}<div class="aviso" id="repaso" role="status" hidden><strong>${AVISO}</strong><output id="repaso-correo"></output></div>`}
    ${P.abierta ? campo('direccion', 'Dirección', 'maxlength="120" spellcheck="false"', 'Escríbala como siempre, por ejemplo: cll 15 13 20. Nosotros la organizamos.') + '<p class="nota-campo" id="dir-lista" role="status" hidden></p>'
    : `<div class="campo" data-campo="direccion" role="group" aria-labelledby="l-dir"><span class="rotulo" id="l-dir">Dirección</span><span class="ayuda" id="a-dir">Con espacio, # o guion pasa a la casilla siguiente.</span><div class="cuatro">
      <div class="campo"><label for="via">Tipo de vía</label><select id="via" aria-describedby="e-direccion"><option value="">Elija</option>${[...LISTA_VIAS, RURAL].map(v => `<option>${v}</option>`).join('')}</select></div>
      ${[['via1', 'Número'], ['via2', '# Número'], ['placa', '- Placa']].map(([i, r]) => `<div class="campo"><label for="${i}">${r}</label><input id="${i}" type="text" maxlength="10" autocomplete="off" enterkeyhint="next" aria-describedby="a-dir e-direccion"></div>`).join('')}</div>
      <div class="campo" id="caja-otra" hidden><label for="otra">¿Cómo se llega?</label><input id="otra" type="text" maxlength="120" autocomplete="off" enterkeyhint="next" aria-describedby="e-direccion"></div>
      <div class="campo" id="caja-extra"><label for="extra">Apartamento, torre o barrio (opcional)</label><input id="extra" type="text" maxlength="60" autocomplete="off" enterkeyhint="next"></div><p class="error" id="e-direccion"></p></div>`}
    ${P.pasos ? pie('<button type="button" class="boton ancha" data-ir="3">Continuar</button>', 1, 2) : ''}</section>
  <section class="bloque" data-paso="3" ${oculto}><h2>${num(3)}Pago</h2>
    <fieldset class="campo" data-campo="pasaporte" id="pasaporte" tabindex="-1" aria-describedby="e-pasaporte"><legend>Tipo de pasaporte</legend><div class="filas">${radio('pasaporte', 'Ordinario', '32 páginas', VALOR)}${radio('pasaporte', 'Ejecutivo', '48 páginas', VALOR)}</div><p class="error" id="e-pasaporte"></p></fieldset>
    <fieldset class="campo"><legend>Medio de pago</legend><div class="filas">${radio('medio', 'PSE', 'En línea')}${radio('medio', 'Efectivo', 'En persona')}</div></fieldset>
    <div class="revise" id="revise" hidden><h3>Revise antes de pagar</h3><dl></dl></div>
    ${pie(`<button class="boton ancha pagar">Pagar ${VALOR}</button>`, P.pasos ? 2 : 0, 3)}
    <p class="ayuda">Al pagar, confirma que los datos son del titular. También se usarán para su cita.</p></section>`}</form>
  ${P.doc ? '' : `<aside class="tarjeta resumen" aria-label="Resumen del pago"><h2>Su pago</h2><dl><div><dt>Pasaporte</dt><dd id="s-pasaporte">Sin elegir</dd></div><div><dt>Medio de pago</dt><dd id="s-medio">PSE</dd></div></dl><p class="total"><span>Total</span><b>${VALOR}</b></p></aside>`}</div>`, true, 'trabajo');
  $('#avance').textContent = S.medir ? `Tarea ${S.i + 1} de ${S.cola.length}` : `Propuesta ${k}`;
  conectar($('#f')); lineaAvance();
  if (S.medir) enviar1({ ...base(), completo: 'en curso' }).catch(() => {});
}

const TEXTOS = ['numero', 'nombres', 'apellidos', 'dia', 'mes', 'anio', 'lugar', 'celular', 'correo', 'correo2', 'direccion', 'via', 'via1', 'via2', 'placa', 'otra', 'extra'];
const datos = () => ({ ...Object.fromEntries(TEXTOS.map(i => [i, $('#' + i)?.value ?? ''])), pasaporte: $('[name=pasaporte]:checked')?.value || '', medio: $('[name=medio]:checked')?.value || '', abierta: !!T.P.abierta, metodo: T.metodo, leyendo: T.leyendo, correoAceptado: T.correoAceptado, direccionAceptada: T.direccionAceptada });
const DE = { dia: 'fecha', mes: 'fecha', anio: 'fecha', via: 'direccion', via1: 'direccion', via2: 'direccion', placa: 'direccion', otra: 'direccion', extra: 'direccion' };
const PASO = { 1: ['metodo', 'numero', 'nombres', 'apellidos', 'fecha', 'lugar'], 2: ['celular', 'correo', 'correo2', 'direccion'], 3: ['pasaporte'] };
const NOMBRE = { metodo: 'documento', numero: 'número', nombres: 'nombres', apellidos: 'apellidos', fecha: 'nacimiento', lugar: 'expedición', celular: 'celular', correo: 'correo', correo2: 'confirmación del correo', direccion: 'dirección', pasaporte: 'pasaporte' };
const controles = c => c === 'direccion' && T.P.abierta ? [c] : Object.keys(DE).filter(i => DE[i] === c).concat(Object.values(DE).includes(c) ? [] : c);

// Valida un campo, pinta el aviso y lo cuenta una vez mientras no cambie su mensaje. Devuelve true si está bien.
function mostrar(c, contar = true) {
  if (c === 'correo2' && !T.P.doble) return true;
  if (PASO[1].slice(1).includes(c) && $('#datos').hidden) return true;
  const d = datos(), r = validar(c, d[c], d), e = $('#e-' + c);
  e.textContent = r?.msg || ''; e.classList.toggle('sugiere', !!(r?.poner || r?.opciones)); $(`[data-campo="${c}"]`).classList.toggle('bien', !r);
  controles(c).forEach(i => { const x = $('#' + i); if (r && i !== 'extra' && x.matches('input:not([type=checkbox]),select')) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
  if (r?.poner) {
    e.append(crear(r.sugerencia, 'boton mini', () => { Object.entries(r.poner).forEach(([i, v]) => { $('#' + i).value = v; }); T.usadas++; mostrar(c); if (c === 'correo' && $('#correo2')?.value) mostrar('correo2'); refrescar(); }));
    if (c === 'correo') e.append(crear('Dejar así', 'enlace', () => { T.correoAceptado = $('#correo').value.trim(); mostrar('correo'); refrescar(); }));
  }
  r?.opciones?.forEach(([t, poner]) => e.append(crear(t, 'boton mini claro', () => { Object.entries(poner).forEach(([i, v]) => { $('#' + i).value = v; }); T.usadas++; mostrar(c); refrescar(); })));
  if (r && c === 'direccion' && T.P.abierta && r.tipo !== 'vacío') e.append(crear('Dejar así', 'enlace', () => { T.direccionAceptada = $('#direccion').value.trim(); mostrar(c); refrescar(); }));
  if (r && contar && r.tipo !== 'espera' && T.vistos[c] !== r.msg) { T.avisos[c] = (T.avisos[c] || 0) + 1; T.eventos.push({ c, tipo: r.tipo, t: ahora() }); if (r.poner || r.opciones) T.sug++; }
  if (!r) T.eventos.forEach(x => { if (x.c === c && x.s === undefined) x.s = seg(ahora() - x.t); });
  T.vistos[c] = r?.msg;
  return !r;
}
function refrescar() {
  const d = datos(), ok = c => !validar(c, d[c], d), doc = !$('#datos').hidden && PASO[1].every(ok);
  if (T.malos) pintarAlerta(T.malos.filter(c => !ok(c)));
  if (T.P.doc) return;
  const contacto = PASO[2].filter(c => c !== 'correo2' || T.P.doble).every(ok);
  $$('[data-num]').forEach(n => { const bien = [doc, contacto, ok('pasaporte')][n.dataset.num - 1]; if (n.classList.contains('listo') !== bien) { n.classList.toggle('listo', bien); n.innerHTML = bien ? icono('bien') : n.dataset.num; } });
  $('#s-pasaporte').textContent = d.pasaporte || 'Sin elegir'; $('#s-medio').textContent = d.medio;
  if (!T.P.doble) { $('#repaso').hidden = !ok('correo'); $('#repaso-correo').textContent = d.correo.trim(); }
  $('#revise').hidden = !(doc && contacto);
  if (doc && contacto) {
    const dir = d.abierta ? d.direccion.trim() : d.via === RURAL ? d.otra.trim() : `${d.via} ${d.via1} # ${d.via2} - ${d.placa}${d.extra.trim() ? ', ' + d.extra.trim() : ''}`;
    $('#revise dl').replaceChildren(...[['Titular', `${d.nombres.trim()} ${d.apellidos.trim()}`, 'nombres'], ['Documento', bonito(cifras(d.numero)), 'numero'], ['Celular', cel(celular(d.celular)), 'celular'], ['Correo', d.correo.trim(), 'correo'], ['Dirección', dir, d.abierta ? 'direccion' : 'via']].map(([t, v, i]) => {
      const f = renglon(t, v), b = crear('Cambiar', 'enlace', () => irACampo(i)); b.setAttribute('aria-label', `Cambiar ${t.toLowerCase()}`); f.append(b); return f;
    }));
  }
}
// textContent: son datos de la persona, nunca se insertan como HTML.
const renglon = (t, v) => { const f = document.createElement('div'); f.append(Object.assign(document.createElement('dt'), { textContent: t }), Object.assign(document.createElement('dd'), { textContent: v })); return f; };
// Lleva a un dato, abriendo el paso o los campos que lo tengan guardado.
function irACampo(id) {
  const c = DE[id] || id, p = +Object.keys(PASO).find(k => PASO[k].includes(c));
  if (T.P.pasos && p !== T.paso) ir(p);
  if (p === 1 && $('#' + id).closest('#campos')?.hidden) editarDoc();
  if (c === 'lugar') $('#caja-lugar').hidden = false;
  if (p === 1 && $('#captura').hidden && PASO[1].indexOf(c) < 2) $('#captura').hidden = false;
  const x = $('#' + id); x.focus({ preventScroll: true }); x.closest('.campo').scrollIntoView({ block: 'center' });
}
// Lista de lo que falta, junto al botón. Cada renglón lleva al dato y desaparece cuando se corrige.
function pintarAlerta(malos) {
  const a = $('#alerta-' + (T.P.pasos ? T.paso : T.P.doc ? 1 : 3)); T.malos = malos.length ? malos : null; a.hidden = !malos.length;
  if (!malos.length || a.dataset.v === malos.join()) { if (!malos.length) a.dataset.v = ''; return; } a.dataset.v = malos.join();
  a.replaceChildren(Object.assign(document.createElement('b'), { textContent: malos.length === 1 ? 'Falta corregir 1 dato' : `Falta corregir ${malos.length} datos` }), ...malos.map(c => crear(NOMBRE[c].replace(/^./, x => x.toUpperCase()), 'enlace', () => irACampo(controles(c)[0]))));
}
// Línea de avance del Kit UI de GOV.CO: gris lo hecho, azul el paso actual. Solo permite devolverse.
function lineaAvance() {
  const l = $('#linea'); if (!l) return; l.style.setProperty('--v', T.paso / 3);
  $$('button', l).forEach((b, i) => { b.disabled = i + 1 > T.paso; b.parentElement.className = i + 1 < T.paso ? 'hecho' : i + 1 === T.paso ? 'actual' : ''; if (i + 1 === T.paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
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
  const malos = cs.filter(c => !mostrar(c)); pintarAlerta(malos);
  if (!malos.length) return true;
  T.fallidos++; irACampo(controles(malos[0])[0]);
  return false;
}
function ir(n) {
  if (n === T.paso || (n > T.paso && !revisar(PASO[T.paso]))) return;
  T.malos = null; $$('.alerta').forEach(a => { a.hidden = true; a.dataset.v = ''; }); T.paso = n; $$('[data-paso]').forEach(s => { s.hidden = +s.dataset.paso !== n; }); refrescar(); lineaAvance();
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
  else if ((i.id === 'via1' || i.id === 'via2') && /\d.*[\s#-]$/.test(v)) { i.value = v.replace(/[\s#-]+$/, ''); if (i.value) saltar(i, i.id === 'via1' ? 'via2' : 'placa'); }
}
function ordenarDireccion() {
  const i = $('#direccion'), r = interpretarDireccion(i.value), z = $('#dir-lista');
  if (!r.texto) { z.hidden = true; return; } if (i.value.trim() === r.texto) return; z.hidden = false;
  if (r.via && r.escrita !== r.via.toLowerCase()) T.via = r.escrita;
  z.textContent = `Organizamos «${i.value.trim()}». Si algo no está bien, corríjalo.`;
  i.value = r.texto;
}
// Lista de municipios: hasta 5 opciones, con flechas, Enter o toque. La lista propia del navegador confundió a los evaluadores.
const llano = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const BUSCA = MUNICIPIOS.map(m => [llano(m), m]);
function listaLugar() {
  const i = $('#lugar'), l = $('#lista-lugar'); let sel = -1;
  const cerrar = () => { l.hidden = true; sel = -1; i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); };
  const elegir = m => { i.value = m; cerrar(); mostrar('lugar'); refrescar(); };
  const apuntar = n => { const o = [...l.children]; sel = (n + o.length) % o.length; o.forEach((x, k) => x.setAttribute('aria-selected', k === sel)); i.setAttribute('aria-activedescendant', o[sel].id); };
  i.addEventListener('input', () => {
    const q = llano(i.value.trim()).replace(/\s+/g, ' ');
    const op = q.length < 2 ? [] : [...BUSCA.filter(x => x[0].startsWith(q)), ...BUSCA.filter(x => !x[0].startsWith(q) && x[0].includes(' ' + q))].slice(0, 5);
    cerrar(); if (!op.length || (op.length === 1 && op[0][0] === q)) return;
    l.replaceChildren(...op.map(([, m], k) => { const o = Object.assign(document.createElement('li'), { id: 'op-' + k }), [a, b] = m.split(/, (.*)/); o.setAttribute('role', 'option'); o.setAttribute('aria-selected', 'false'); o.append(a, Object.assign(document.createElement('small'), { textContent: b })); o.onpointerdown = e => e.preventDefault(); o.onclick = () => elegir(m); return o; }));
    l.hidden = false; i.setAttribute('aria-expanded', 'true');
  });
  i.addEventListener('keydown', e => {
    if (l.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); apuntar(sel < 0 ? (e.key === 'ArrowDown' ? 0 : -1) : sel + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); l.children[Math.max(0, sel)].click(); }
    else if (e.key === 'Escape') { e.stopPropagation(); cerrar(); }
  });
  i.addEventListener('blur', cerrar);
}
function conectar(f) {
  listaLugar();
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
  f.addEventListener('change', e => { if (e.target.name === 'pasaporte') mostrar('pasaporte'); if (e.target.id === 'via') { const otra = e.target.value === RURAL; $$('#via1,#via2,#placa', f).forEach(x => { x.parentElement.hidden = otra; }); $('#caja-otra').hidden = !otra; if (e.target.value) saltar(e.target, otra ? 'otra' : 'via1'); } });
  $$('[data-m]', f).forEach(b => { b.onclick = () => { if (ahora() > pausa) metodo(b.dataset.m); }; });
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
  if (S.medir && T.P.doc && m !== T.P.metodo && !T.intento) return no({ mano: 'En esta tarea escriba los datos a mano.', imagenes: 'En esta tarea use «Adjuntar imágenes».', pdf: 'En esta tarea use «Adjuntar PDF».' }[T.P.metodo]);
  if (S.medir && !T.P.doc && EQUIPO !== 'computador' && m !== 'escanear' && !T.intento) return no('Primero escanee su cédula con «Escanear documento».');
  if (!T.autoriza) return autorizar(m);
  marcar(m); $('#carga').textContent = ''; $('#e-metodo').textContent = ''; T.doc0 ||= ahora();
  if (m === 'mano') { if (T.trasFalla === 'sin resolver') T.trasFalla = 'escribió a mano'; T.metodo = 'mano'; T.leyendo = false; T.leidos = null; T.fuente = ''; $('#lectura').hidden = $('#ficha-doc').hidden = true; $('#datos').hidden = $('#campos').hidden = $('#caja-lugar').hidden = false; mostrar('metodo', false); cerrarCaptura('Usar otra opción'); $('#numero').focus(); refrescar(); return; }
  if (m === 'escanear') camara([0, 1]); else if (m === 'pdf') adjuntarPdf(); else adjuntar();
}
// Se pide al tocar una opción y sigue con ella. Como casilla encima de las opciones nadie la veía y devolvía a la persona.
// pausa: el segundo toque de un doble clic no puede autorizar ni caer en la opción que queda debajo.
let pausa = 0;
function autorizar(m) {
  const F = T, cerrar = v => () => { if (ahora() > pausa) dlg.close(v); };
  dlg.innerHTML = `<h2 id="dialogo-titulo">¿Autoriza el uso de sus datos?</h2><p>Los usaremos solo para este trámite.</p><div class="acciones"><button type="button" class="boton ancha">Sí, autorizo</button><button type="button" class="enlace">No autorizo</button></div>`;
  $('.boton', dlg).onclick = cerrar('sí'); $('.enlace', dlg).onclick = cerrar('no');
  dlg.onclose = () => {
    pausa = ahora() + 400;
    if (T !== F || F.fin) return;
    if (dlg.returnValue === 'sí') { F.autoriza = true; metodo(m); return; }
    F.avisos.autoriza = (F.avisos.autoriza || 0) + 1; F.eventos.push({ c: 'autoriza', tipo: 'no autorizó', t: ahora() });
    $('#e-metodo').textContent = 'Sin su autorización no podemos seguir. Si cambia de opinión, elija una opción.';
  };
  dlg.returnValue = ''; pausa = ahora() + 400; dlg.showModal();
}
async function camara(caras) {
  const F = T, t = ahora(); S.camara = true; caras.forEach(i => { F.previo[i] = undefined; });
  // El frente se empieza a leer mientras la persona gira la cédula: así espera menos al final.
  const r = await escanear(caras, (i, imagen) => i === 0 ? F.previo[0] = leerTexto(imagen).catch(() => '').then(t => { if (/nuip/i.test(t)) F.cedula = 'digital'; return t; }) : undefined);
  F.escaneo += ahora() - t; if (T !== F || F.fin) return;
  F.cedula ||= r.elegida; F.resolucion = r.resolucion || F.resolucion; F.ultimoMs = r.ms; Object.entries(r.ms).forEach(([k, v]) => { F.ms[k] = (F.ms[k] || 0) + v; });
  if (r.sinCamara) { F.fallasEsc.push('Cámara: ' + r.sinCamara); F.camaraFallo = F.intento = true; marcar(F.metodo); $('#e-metodo').textContent = 'No pudimos abrir la cámara. Permita su uso en el navegador e intente otra vez, o adjunte imágenes o un PDF.'; return; }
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
    try { fotos[i] = await desdeArchivo(x.files[0]); c.classList.remove('mala'); c.classList.add('lista'); $('small', c).textContent = 'Imagen cargada'; } catch { if (!x.files[0] || T !== F) return; delete fotos[i]; c.classList.remove('lista'); noAbrio(c, 'formato no compatible', 'No pudimos abrir esta imagen. Use una en JPG o PNG.'); return; }
    if (T === F && !F.fin && fotos[0] && fotos[1]) { $('#carga').textContent = ''; F.escaneo += ahora() - t; leerDocumento('imagenes', fotos); }
  }; });
}
// Un archivo que no abre también es un intento: habilita las demás opciones.
function noAbrio(c, causa, texto) { T.fallasArch.push(causa); T.intento = true; c.classList.add('mala'); const s = $('small', c); s.setAttribute('role', 'alert'); s.textContent = texto; }
function adjuntarPdf() {
  const F = T, t = ahora(); F.previo = {}; F.codigo = null; prepararPdf().catch(() => {});
  $('#carga').innerHTML = '<p class="rotulo">Cargar PDF del documento:</p><label class="cara"><b>PDF con los dos lados</b><small>A color o en blanco y negro. Si tiene un PDF por lado, elija los dos.</small><input type="file" accept="application/pdf,.pdf" multiple></label>';
  const x = $('#carga input'), c = x.closest('.cara');
  x.onchange = async () => {
    const l = [...x.files]; if (!l.length) return; $('small', c).textContent = 'Abriendo el PDF…'; let hojas;
    try { hojas = await abrirPdf(l); } catch (e) { if (T === F && !F.fin) noAbrio(c, 'PDF ' + e.message, e.message === 'con clave' ? 'Este PDF tiene clave. Suba uno sin clave.' : 'No pudimos abrir este archivo. Revise que sea un PDF.'); return; }
    if (T !== F || F.fin || F.metodo === 'mano') return;
    $('#carga').textContent = ''; F.escaneo += ahora() - t; leerDocumento('pdf', hojas);
  };
}
// Con el dato listo, las opciones de captura se recogen: solo queda un enlace para volver a ellas.
function cerrarCaptura(texto) {
  const c = $('#captura'); c.hidden = true; $('#volver-captura')?.remove();
  const b = crear(texto, 'enlace', () => { b.remove(); c.hidden = false; $('#metodo').focus({ preventScroll: true }); c.scrollIntoView({ block: 'center' }); }); b.id = 'volver-captura';
  ($('#ficha-doc').hidden ? $('#datos') : $('#ficha-doc .acciones')).append(b);
}
// Lo leído se muestra como texto para comparar, no como siete campos abiertos. Solo se abre lo que falta o lo que la persona quiere corregir.
function fichaDoc(d) {
  const z = $('#ficha-doc'), listo = !validar('lugar', d.lugar), dl = document.createElement('dl'), pie = document.createElement('div');
  dl.append(renglon('Nombres', d.nombres), renglon('Apellidos', d.apellidos), renglon('Cédula de ciudadanía', bonito(d.numero)), renglon('Fecha de nacimiento', new Date(+d.anio, d.mes - 1, +d.dia).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })), ...(listo ? [renglon('Lugar de expedición', d.lugar)] : []), renglon('Nacionalidad', $('#nacionalidad').value));
  pie.className = 'acciones'; pie.append(crear('Corregir datos', 'boton mini claro', () => { editarDoc(); $('#numero').focus(); }));
  z.replaceChildren(Object.assign(document.createElement('h3'), { textContent: '¿Leímos bien su cédula?' }), Object.assign(document.createElement('p'), { className: 'ayuda', textContent: listo ? 'Compare cada dato con su documento.' : 'Compare cada dato y complete el lugar de expedición.' }), dl, pie);
  z.hidden = false; $('#campos').hidden = true; $('#caja-lugar').hidden = listo;
}
function editarDoc() { const b = $('#volver-captura'); $('#ficha-doc').hidden = true; $('#campos').hidden = $('#caja-lugar').hidden = false; if (b) $('#datos').append(b); }
async function leerDocumento(m, fotos) {
  const l = $('#lectura'), F = T, t = ahora();
  F.metodo = m; $('#captura').hidden = true; F.leyendo = F.intento = true; F.vistos.metodo = undefined; $('#datos').hidden = true;
  l.hidden = false; l.className = 'aviso leyendo'; l.textContent = F.P.pasos ? 'Leyendo su cédula…' : 'Leyendo su cédula. No espere: siga con su contacto.';
  const { datos: d, fuente, repetir, grises } = await (m === 'escanear' ? leerCedula(fotos, F.codigo, F.previo) : leerArchivos(Object.values(fotos))).catch(() => ({ datos: null, repetir: [0, 1] }));
  if (Array.isArray(fotos)) fotos.length = 0; else fotos[0] = fotos[1] = null; // las fotos se borran apenas se leen
  if (T !== F || F.fin || F.metodo !== m) return;
  if (grises !== undefined) F.color = grises ? 'blanco y negro' : 'color';
  F.lectura += ahora() - t; F.leyendo = false;
  if (fuente) F.cedula = fuente === 'código de barras' ? 'amarilla' : fuente === 'MRZ' ? 'digital' : F.cedula; // lo leído manda sobre lo que se tocó
  if (repetir.length) {
    $('#captura').hidden = false; F.metodo = ''; F.fallos++; F.trasFalla = 'sin resolver'; const lado = repetir.length === 2 ? 'Ambos lados' : repetir[0] ? 'Reverso' : 'Frente'; if (m === 'escanear') F.fallasEsc.push(`${lado}: ${causa(F.ultimoMs, F.resolucion)}`); else F.fallasArch.push(`${lado}: no se leyó`); F.eventos.push({ c: 'metodo', tipo: 'falló la lectura', t: ahora() }); F.avisos.metodo = (F.avisos.metodo || 0) + 1;
    l.className = 'aviso'; l.innerHTML = `<strong>No pudimos leer ${repetir.length === 2 ? 'su cédula' : repetir[0] ? 'la parte trasera' : 'la parte frontal'}.</strong> ${{ escanear: 'Acérquela, evite los reflejos y no la mueva.', imagenes: 'Use fotos nítidas, de cerca y sin reflejos.', pdf: 'Use un PDF más nítido, con los dos lados.' }[m]}<br>`;
    l.append(crear(m === 'imagenes' ? 'Elegir otras imágenes' : m === 'pdf' ? 'Elegir otro PDF' : repetir.length === 2 ? 'Escanear otra vez' : 'Repetir esa parte', 'boton mini', () => { if (m !== 'escanear') metodo(m); else camara(repetir); }), ' ', crear('Escribir los datos', 'enlace', () => metodo('mano')));
    return;
  }
  F.documento = ahora() - F.doc0; F.leidos = d; F.fuente = fuente; F.previo = {}; F.codigo = null;
  const foco = document.activeElement, antes = foco.getBoundingClientRect().top;
  Object.entries(d).forEach(([i, v]) => { $('#' + i).value = v; });
  $('#datos').hidden = false; l.hidden = true; fichaDoc(d); cerrarCaptura(m === 'escanear' ? 'Escanear otra vez' : 'Usar otro archivo');
  mostrar('metodo', false); if (d.lugar) mostrar('lugar', false); else F.eventos.push({ c: 'lugar', tipo: 'el escáner no lo leyó', t: ahora() }); refrescar();
  scrollBy(0, foco.getBoundingClientRect().top - antes); // los datos aparecen arriba: evita que salte lo que está escribiendo
}

// ---------- Cierre y resultados ----------
// Por el sistema y el tamaño de la pantalla, no de la ventana: una ventana angosta en un computador sigue siendo un computador. El iPad se presenta como Mac, pero es táctil.
const UA = navigator.userAgent, SISTEMA = /android/i.test(UA) ? 'Android' : /iphone|ipad/i.test(UA) || (/mac/i.test(UA) && navigator.maxTouchPoints > 1) ? 'iOS' : /windows/i.test(UA) ? 'Windows' : /mac/i.test(UA) ? 'macOS' : 'Otro';
const EQUIPO = !['Android', 'iOS'].includes(SISTEMA) ? 'computador' : Math.min(screen.width, screen.height) < 600 ? 'celular' : 'tableta';
// Tamaño de letra que la persona fijó en su equipo, en por ciento. El iPhone solo lo muestra en su propia letra; Android, en `preferred-text-scale`.
// shortcut: donde el navegador no lo informa queda en 100; no distingue «normal» de «no se sabe».
function letra() {
  const x = document.createElement('div'); x.style.cssText = 'position:absolute;visibility:hidden;font-size:medium;width:calc(100px * env(preferred-text-scale, 1))'; document.body.append(x);
  let n = Math.max(parseFloat(getComputedStyle(x).fontSize) / 16, x.offsetWidth / 100);
  if (SISTEMA === 'iOS') { x.style.font = '-apple-system-body'; n = Math.max(n, parseFloat(getComputedStyle(x).fontSize) / 17); }
  x.remove(); return Math.round(100 * n) || 100;
}
const base = () => ({ sesion: S.id, participante: S.codigo, orden: S.orden, inicio: T.inicio, propuesta: T.k, posicion: S.i + 1, modalidad: S.modalidad, dispositivo: EQUIPO, sistema: SISTEMA, navegador: navegador(UA), edad: S.edad, ayuda: S.ayuda, letra: S.letra, ...(S.archivo && { archivo: S.archivo }) });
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
    correo2_pegado: T.P.doble ? si(T.pegado) : '', via_abreviada: T.via, via_lectura: T.fuente, fallos_lectura: T.intento ? T.fallos : '', tras_falla: T.trasFalla, camara_fallo: T.P.doc ? '' : si(T.camaraFallo), eleccion_libre: T.P.doc ? '' : si(EQUIPO === 'computador'), captura: T.captura, cedula: T.cedula, resolucion: T.resolucion, fallas_escaneo: T.fallasEsc.join('|'), archivo_color: T.color, fallas_archivo: T.fallasArch.join('|'), ...Object.fromEntries(ESTORBOS.map(([k]) => ['esc_' + k, T.resolucion ? seg(T.ms[k] || 0) : ''])),
    datos_malos: '', doc_malos: '', cuales_malos: '', correo_bien: '', direccion_bien: '', error_lectura_corregido: '', facilidad: '',
    errores: T.eventos.map(x => [x.c, x.tipo, 'aviso', x.s ?? ''].join('~')).join('|'),
  };
  CAMPOS.forEach(c => { fila['s_' + c] = seg(T.foco[c] || 0); fila['borrados_' + c] = T.borra[c] || 0; fila['avisos_' + c] = T.avisos[c] || 0; });
  // Lo escrito queda solo en memoria hasta comparar las tareas entre sí.
  if (completo) S.versiones.push({ fila, campos: T.P.doc ? CAMPOS_DOC : [...CAMPOS_DOC, 'celular', 'correo', 'direccion'], final: Object.fromEntries(DATOS.map(k => [k, d[k]])), leidos: T.leidos, fuente: T.fuente });
  guardar({ ...fila });
  vista('¿Qué tan fácil fue?', 'Piense solo en la tarea que acaba de hacer.', `<div class="tarjeta angosta"><div class="bloque">${avanceTareas()}<div class="escala" role="group" aria-label="De 1, muy difícil, a 7, muy fácil">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button type="button">${n}</button>`).join('')}</div><div class="extremos"><span>1 = muy difícil</span><span>7 = muy fácil</span></div></div></div>`);
  $$('.escala button').forEach(b => { b.onclick = () => { fila.facilidad = +b.textContent; guardar({ ...fila }); siguiente(); }; });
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
  vista('Confirme sus datos', 'Una última ayuda: díganos cuál está bien.', `<div class="tarjeta angosta"><form class="bloque" novalidate></form></div>`);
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
const MUESTRA = { 'Campo abierto': 'En un solo campo, que la organiza solo', Casillas: 'En casillas separadas', 'Una página': 'Todo en una página', Escanear: 'Escanear con la cámara', 'Tres pasos': 'En tres pasos' };
// Dibujo corto de cada opción, para que la persona recuerde cuál era cuál.
const DIBUJO = (svg => ({
  Escanear: svg('<rect x="22" y="6" width="56" height="36" rx="4" class="hoja"/>' + caja(28, 13, 24, 4) + caja(28, 21, 18, 4) + caja(58, 13, 14, 20, 'tono')), 'Subir fotos': svg([10, 54].map(x => `<rect x="${x}" y="10" width="36" height="28" rx="3" class="hoja"/>` + caja(x + 5, 16, 10, 16, 'tono') + caja(x + 19, 16, 12, 4) + caja(x + 19, 24, 12, 4)).join('')), 'Subir un PDF': svg('<rect x="32" y="3" width="36" height="42" rx="3" class="hoja"/>' + caja(38, 9, 24, 13, 'tono') + caja(38, 26, 24, 13, 'tono')), 'Escribir a mano': svg([6, 19, 32].map(y => caja(12, y, 76, 9)).join('')),
  'Una vez': svg(caja(12, 19, 76, 10, 'tono')), 'Dos veces': svg(caja(12, 11, 76, 10, 'tono') + caja(12, 27, 76, 10, 'tono')),
  'Campo abierto': svg(caja(12, 19, 76, 10, 'tono')), Casillas: svg([12, 37, 55, 73].map((x, i) => caja(x, 19, i ? 15 : 22, 10, 'tono')).join('')),
  'Una página': svg('<rect x="34" y="3" width="32" height="42" rx="3" class="hoja"/>' + [8, 16, 24].map(y => caja(39, y, 22, 5)).join('') + caja(39, 35, 22, 5, 'lleno')),
  'Tres pasos': svg([8, 37, 66].map(x => `<rect x="${x}" y="10" width="26" height="28" rx="3" class="hoja"/>` + caja(x + 4, 15, 18, 5) + caja(x + 4, 29, 18, 5, 'lleno')).join('')),
}))(x => `<svg viewBox="0 0 100 48" aria-hidden="true">${x}</svg>`);
function opinion(confirmadas) {
  const ultima = S.versiones.at(-1)?.fila; if (!ultima) { gracias(confirmadas); return; }
  vista('¿Qué le gustó más?', 'Última pantalla. Responda cada parte.', `<div class="tarjeta angosta"><form class="bloque" novalidate><fieldset class="campo" id="f-orden"><legend>Ordene de la mejor a la peor: ¿cómo prefiere dar los datos de su cédula?</legend><span class="ayuda" id="a-orden">Toque primero la que más le gusta y siga en orden. Para quitar una, tóquela otra vez.</span><div class="opciones orden">${METODOS.map(x => `<button type="button" class="opcion baja" data-voto="${x[0]}" aria-pressed="false" aria-describedby="a-orden"><i class="puesto" aria-hidden="true"></i><span>${DIBUJO[x[0]]}${MUESTRA[x[0]] || x[0]}</span></button>`).join('')}</div><p class="ayuda" id="orden-dicho" aria-live="polite"></p></fieldset>
    ${DECISIONES.filter(d => d.id !== 'documento').map(d => `<fieldset class="campo"><legend>${PREGUNTA[d.id]}</legend><div class="opciones">${[d.a[0], d.b[0]].map(o => `<label class="opcion baja"><input type="radio" name="p-${d.id}" value="${o}"><span>${DIBUJO[o]}${MUESTRA[o] || o}</span></label>`).join('')}</div></fieldset>`).join('')}
    <fieldset class="campo" ${S.camara ? '' : 'hidden'}><legend>¿Qué tan fácil fue escanear su cédula en este ${EQUIPO}?</legend><div class="escala notas">${[1, 2, 3, 4, 5, 6, 7].map(n => `<label><input type="radio" name="p-escaneo" value="${n}"><span>${n}</span></label>`).join('')}</div><div class="extremos"><span>1 = muy difícil</span><span>7 = muy fácil</span></div></fieldset>
    <div class="campo"><label for="comentario">Comentarios adicionales (opcional)</label><span class="ayuda" id="a-com">¿Qué le estorbó, qué le gustó o qué cambiaría? No escriba datos personales.</span><textarea id="comentario" rows="4" maxlength="1000" aria-describedby="a-com"></textarea></div>
    <p class="error" id="e-op" role="alert"></p><button class="boton ancha">Terminar</button></form></div>`);
  const f = $('form', app), orden = [], todos = METODOS.map(x => x[0]);
  // Ordenar tocando: el primer toque es la favorita. Con tres puestas, la cuarta se pone sola.
  const pintar = () => $$('[data-voto]', f).forEach(b => { const i = orden.indexOf(b.dataset.voto); b.setAttribute('aria-pressed', i >= 0); $('.puesto', b).textContent = i >= 0 ? i + 1 : ''; b.setAttribute('aria-label', `${b.textContent.trim()}, ${i >= 0 ? 'puesto ' + (i + 1) : 'sin puesto'}`); });
  $$('[data-voto]', f).forEach(b => { b.onclick = () => {
    const v = b.dataset.voto, i = orden.indexOf(v);
    if (i >= 0) orden.splice(i, 1); else { orden.push(v); if (orden.length === 3) orden.push(todos.find(x => !orden.includes(x))); }
    pintar(); $('#orden-dicho').textContent = orden.length === 4 ? 'Listo: ' + orden.map((x, k) => `${k + 1}. ${MUESTRA[x] || x}`).join(', ') + '.' : orden.length ? `Puesto ${orden.length}: ${MUESTRA[orden.at(-1)] || orden.at(-1)}.` : '';
  }; });
  f.onsubmit = e => {
    e.preventDefault(); const v = [...DECISIONES.filter(d => d.id !== 'documento'), ...(S.camara ? [{ id: 'escaneo' }] : [])].map(d => [d.id, $(`[name="p-${d.id}"]:checked`, f)?.value]), falta = v.find(x => !x[1]);
    if (orden.length < 4) { $('#e-op').textContent = 'Falta ordenar las cuatro formas de dar los datos de la cédula.'; $('[data-voto]', f).focus(); return; }
    if (falta) { $('#e-op').textContent = 'Falta responder una parte.'; $(`[name="p-${falta[0]}"]`, f).focus(); return; }
    ultima.prefiere_documento = orden[0]; ultima.orden_documento = orden.join(' > ');
    v.forEach(([id, x]) => { if (id === 'escaneo') ultima.facil_escaneo = +x; else ultima['prefiere_' + id] = x; }); ultima.comentario = $('#comentario').value.trim(); guardar({ ...ultima }); gracias(confirmadas);
  };
}
function gracias(confirmadas) {
  const { modalidad, medir, codigo } = S, lejos = modalidad === 'a distancia';
  if (medir) calificar(confirmadas);
  T = null; S = null; // aquí se borran de la memoria los datos de la persona
  if (!medir) { inicio(); return; }
  vista('Terminó. Gracias.', lejos ? 'Su ayuda mejora este formulario.' : 'Entregue el equipo a la persona que dirige la prueba.', `<div class="tarjeta angosta"><div class="bloque"><div><p class="ayuda">Código de esta sesión</p><p class="codigo">${codigo}</p></div><p id="envio" role="status"></p>${lejos ? '' : '<div class="acciones"><button class="boton" id="otra">Nueva sesión</button></div>'}</div></div>`);
  if (!lejos) $('#otra').onclick = inicio;
  estadoEnvio(); sincronizar();
}

$('#abandonar').onclick = () => { if (!S.medir || confirm('¿Abandonar este formulario?')) terminar(false); };
addEventListener('pagehide', () => { if (S?.medir) { if (T && !T.fin) terminar(false); calificar(); S.versiones = []; } });
sincronizar();

const directa = new URLSearchParams(location.search).get('ver') ?? '';
if (Object.hasOwn(PROPUESTAS, directa)) verSinMedir(directa); else inicio();
