import { MUNICIPIOS } from './municipios.js';
export { MUNICIPIOS };
// Validaciones, sugerencias y métricas. Sin DOM, para poder probarlo con `node --test`.
// Media fracción 2^(3-1): cuatro formularios responden tres decisiones (pasos, correo, dirección).
export const PROPUESTAS = {
  A: { nombre: 'Una página, correo una vez, dirección abierta', pasos: false, doble: false, abierta: true },
  B: { nombre: 'Una página, correo dos veces, dirección en casillas', pasos: false, doble: true, abierta: false },
  C: { nombre: 'Tres pasos, correo una vez, dirección en casillas', pasos: true, doble: false, abierta: false },
  D: { nombre: 'Tres pasos, correo dos veces, dirección abierta', pasos: true, doble: true, abierta: true },
};
// Solo el documento, cada una con su forma de captura.
export const TAREAS = { M: { nombre: 'Escribir a mano', doc: true, metodo: 'mano' }, I: { nombre: 'Adjuntar imágenes', doc: true, metodo: 'imagenes' }, P: { nombre: 'Adjuntar PDF', doc: true, metodo: 'pdf' } };
// Cuadrado latino balanceado: cada propuesta pasa por cada posición y sigue a cada otra una vez.
// Nadie escribe nombre ni número: cada sesión recibe un código al azar, sin letras que se confundan.
export const CODIGO = /^[A-Z0-9]{4,8}$/;
export const codigoNuevo = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x % 31]).join('');
const ORDENES = ['ABDC', 'BCAD', 'CDBA', 'DACB'];
export const orden = n => [...ORDENES[(((n - 1) % 4) + 4) % 4]];
// Escribir a mano va de primera para la mitad de las personas y de última para la otra mitad. Los archivos van en el otro extremo, y fotos y PDF se turnan.
export const tareas = n => { const archivos = n % 2 ? ['I', 'P'] : ['P', 'I']; return n % 8 < 4 ? ['M', ...orden(n), ...archivos] : [...archivos, ...orden(n), 'M']; };
export const RURAL = 'Rural u otra';
export const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com'];

const plano = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const NOMBRES_MUN = MUNICIPIOS.map(m => [plano(m.split(',')[0]), plano(m).replace(/[.,]/g, ''), m]);
// Nombre a medias: «San Vicente» puede ser de Chucurí o del Caguán; «Cartagena», de Indias o del Chairá.
const cortos = t => NOMBRES_MUN.filter(x => x[0].endsWith(' de ' + t) || x[0].startsWith(t + ' de ') || x[0].startsWith(t + ' del '));
// Reconoce el municipio con o sin departamento, y los nombres cortos (Cúcuta, Tumaco). Si hay varios iguales, no adivina.
export function municipio(v) {
  const t = plano(v || '').replace(/[.,()]/g, ' ').replace(/\bd ?c\b/, 'd c').replace(/\s+/g, ' ').trim(); if (!t) return undefined;
  const uno = l => l.length === 1 ? l[0][2] : undefined;
  return (NOMBRES_MUN.find(x => x[1].replace(/\s+/g, ' ') === t) || [])[2] || uno(NOMBRES_MUN.filter(x => x[0] === t)) || (NOMBRES_MUN.some(x => x[0] === t) ? undefined : uno(cortos(t)));
}
// Municipios que se llaman así (Florencia hay dos) o, si ninguno, el único que se escribe casi igual.
export function parecidos(v) {
  const t = plano(v || '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(), iguales = NOMBRES_MUN.filter(x => x[0] === t).map(x => x[2]), uno = municipio(t);
  if (iguales.length || uno) return uno ? [uno] : iguales;
  if (t.length > 3 && cortos(t).length) return cortos(t).map(x => x[2]);
  const tope = t.length < 5 ? 0 : t.length < 8 ? 1 : t.length < 13 ? 2 : 3; if (!tope) return [];
  const d = NOMBRES_MUN.map(x => [distancia(x[0], t), x]).filter(x => x[0] <= tope), min = Math.min(...d.map(x => x[0])), c = d.filter(x => x[0] === min).map(x => x[1]);
  return new Set(c.map(x => x[0])).size === 1 ? c.map(x => x[2]) : [];
}
const RUIDO = /^(fecha|lugar|expedicion|exped|exp|nacimiento|estatura|sexo|registrador|registraduria|nacional|indice|derecho|cedula|colombia|republica)$/;
// Busca un municipio dentro de un texto leído con ruido: «me paso SOPO exp» → Sopó. Prueba primero los grupos de palabras más largos.
export function buscarMunicipio(texto) {
  const w = plano(texto || '').split(/[^a-z0-9]+/).map(x => /[a-z]/.test(x) ? x.replace(/0/g, 'o').replace(/1/g, 'i').replace(/5/g, 's').replace(/8/g, 'b') : '').filter(x => x && !RUIDO.test(x));
  for (const prueba of [g => { const u = municipio(g); return u ? [u] : NOMBRES_MUN.filter(x => x[0] === g).map(x => x[2]); }, parecidos])
    for (let n = Math.min(6, w.length); n; n--) for (let i = 0; i + n <= w.length; i++) { const g = w.slice(i, i + n).join(' '); if (g.length > 3 || n > 1 || w.length === 1) { const c = prueba(g); if (c.length) return c; } }
  return [];
}
export const cifras = v => v.replace(/\D/g, '');
export const celular = v => { const d = cifras(v); return d.length > 10 && d.startsWith('57') ? d.slice(2) : d; };

function distancia(a, b) {
  const f = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let d = f[0]; f[0] = i; for (let j = 1; j <= b.length; j++) { const t = f[j]; f[j] = Math.min(f[j] + 1, f[j - 1] + 1, d + (a[i - 1] !== b[j - 1])); d = t; } }
  return f[b.length];
}
export function sugerirCorreo(v) {
  const [usuario, dominio = ''] = v.trim().toLowerCase().split('@');
  if (!usuario || !dominio || DOMINIOS.includes(dominio)) return null;
  const d = DOMINIOS.find(x => distancia(dominio, x) <= 2);
  return d ? `${usuario}@${d}` : null;
}
// Abreviaturas y errores frecuentes. Las palabras largas también se reconocen por parecido.
const VIAS = {
  Calle: 'calle c cal cla cll cl clle kll kl call cale caye kalle cllle',
  Carrera: 'carrera car crra cra kra cr kr k crr krr carr carera karrera carrea crra',
  Avenida: 'avenida av ave avda avd avn abenida',
  Diagonal: 'diagonal dg diag dig dgn dgl',
  Transversal: 'transversal tv tr trans transv trv tranv trasversal tvs',
  Circular: 'circular cir circ cq',
  Circunvalar: 'circunvalar ccv cv',
  Autopista: 'autopista aut autop au',
  Pasaje: 'pasaje pj psj', Callejón: 'callejon cjon clj', Troncal: 'troncal tc', Variante: 'variante vte', Bulevar: 'buleconst boulevard blvr bl', Paseo: 'paseo ps', Alameda: 'alameda alm'
};
export const TIPOS_VIA = Object.keys(VIAS);
// Las que se ofrecen en casillas.
export const LISTA_VIAS = ['Calle', 'Carrera', 'Avenida', 'Avenida Calle', 'Avenida Carrera', ...TIPOS_VIA.slice(3)];
export function tipoVia(palabra) {
  const w = plano(palabra).replace(/\./g, '');
  const exacta = TIPOS_VIA.find(v => VIAS[v].split(' ').includes(w));
  if (exacta || w.length < 4) return exacta || null;
  const d = TIPOS_VIA.map(v => [distancia(w, plano(v)), v]).sort((a, b) => a[0] - b[0]);
  return d[0][0] <= 2 && d[0][0] < d[1][0] ? d[0][1] : null;
}
// Avenida Carrera y Avenida Calle son un tipo de vía propio: «av kr 24», «avcra24», «AK 24», «AC 26».
let AVENIDA = /^(?:avenida|avda|avd|avn|ave|av)[.\s]*([a-z]+)[.\s]*(?=\d)/;
function viaDe(t) {
  let m = t.match(/^(ak|ac)[.\s]*(?=\d)/);
  if (m) return { via: m[1] === 'ak' ? 'Avenida Carrera' : 'Avenida Calle', largo: m[0].length };
  // Aquí no se acepta un parecido lejano: «av cali 80» es la Avenida Cali, no una Avenida Calle.
  m = t.match(AVENIDA);
  let dos = m && ['Calle', 'Carrera'].find(function (v) { return VIAS[v].split(' ').indexOf(m[1]) >= 0 || (m[1].length > 4 && distancia(m[1], plano(v)) <= 1); });
  if (dos) return { via: 'Avenida ' + dos, largo: m[0].length };
  m = t.match(/^([a-z]+)[.\s]*/);
  let una = m && tipoVia(m[1]);
  return una ? { via: una, largo: m[0].length } : null;
}
// Número de vía: 24 · 22A · 71G Bis A · 10 Sur · 50FF · 72F1. La «n» suelta es Norte solo si sigue # o guion; si sigue un número, es «número».
let ORD = '(?:ero|er|ro|ra|da|ta|ma|va|na|ª)(?![a-z])\\.?';
let LADO = '(?:\\s?(?:sur|norte|este|oeste)(?![a-z]))?';
let NUM = '\\d{1,3}(?!\\d)(?:' + ORD + '|[a-z]{1,2}\\d{1,2}(?=\\s*[-#])|(?!no\\W?\\d)[a-z]{1,2}(?![a-z])|\\s(?:[a-mo-xz]|n(?=\\s*[-#]))(?![a-z]))?' + LADO + '(?:\\s?bis(?:\\s?[a-mo-z](?![a-z]))?)?' + LADO;
let PLACA = '\\d{1,3}(?!\\d)(?:[a-z](?![a-z\\d]))?(?:\\s?(?:sur|norte|este|oeste)(?![a-z])|\\s[sne](?=\\s*(?:,|$)))?';
let SEP = '(?:[\\s#°º.,/-]|(?:numeral|numero|num|nro|no|n|con|guion)(?![a-z]))*';
let FORMA = new RegExp('^' + SEP + '(' + NUM + ')' + SEP + '(?:(?!bis|sur|norte|este|oeste)([a-z]+)[.\\s]*)?(' + NUM + ')' + SEP + '(' + PLACA + ')(?![\\da-z])[\\s,.-]*');
let CON_NOMBRE = new RegExp('^' + SEP + '(' + NUM + ')' + SEP + '(' + PLACA + ')(?![\\da-z])[\\s,.-]*');
// Fechas con nombre de vía, como las escriban: «1ero mayo», «1 de mayo», «primero de mayo», «20 julio».
let FECHA_VIA = /^(primero|\d{1,2})\s*(?:ero|er|ro|o|[°º])?\.?\s*(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?![a-z])/;
let ESQUINA = new RegExp('^' + SEP + '(' + NUM + ')[\\s,]*(?:con|y)?\\s*([a-z]+)[.\\s]*(' + NUM + ')[\\s,-]*(?:esquina|esq)(?![a-z])\\.?[\\s,]*');
let SIN_NUMERO = /(?:^|[\s,#-])(?:s\s?\/\s?n|sin numero)(?![a-z])/;
let LIBRE = /^(vereda|vda|finca|fca|hacienda|parcela|parcelacion|km|kilometro|via|corregimiento|inspeccion|manzana|mz|mza|supermanzana|barrio|urbanizacion|urb|ciudadela|cdla|caserio|resguardo|asentamiento|sector|lote)\b/;
let mayuscula = function (c) { return c.replace(/^./, function (x) { return x.toUpperCase(); }); };
let nombrePropio = function (x) { return x.trim().split(' ').map(function (p, k) { return /^(de|del|y)$/i.test(p) || (k && /^(la|las|los|el)$/i.test(p)) ? p.toLowerCase() : mayuscula(p.toLowerCase()); }).join(' '); };
// «7 a» → 7A · «71g bis a» → 71G Bis A · «10 s» → 10 Sur (solo en la placa)
function ordenarNumero(x, placa) {
  x = x.replace(new RegExp('^(\\d+)' + ORD), '$1');
  if (placa) x = x.replace(/\s?s$/, ' sur').replace(/\sn$/, ' norte').replace(/\se$/, ' este');
  return x.replace(/(\d)\s+(?=[a-z](?![a-z]))/, '$1').replace(/^\d+[a-z]{1,2}\d*(?![a-z])/, function (c) { return c.toUpperCase(); })
    .replace(/\s*(bis|sur|norte|este|oeste)(?![a-z]{2})/g, function (_, c) { return ' ' + mayuscula(c); }).replace(/ Bis\s?([a-z])$|( Bis)\s?([a-z])(?= )/, function (_, a, b, c) { return ' Bis ' + (a || c).toUpperCase(); }).trim();
}
// «cll 15 13 20 apto 301» → { texto: 'Calle 15 # 13 - 20, apto 301', via, via1, via2, placa, resto, escrita }. `escrita` es solo cómo abrevió el tipo de vía. Rural o manzana: { libre, texto }. Si no se entiende: { falta }.
export function interpretarDireccion(v) {
  v = (v || '').replace(/^\s*(?:mi\s+)?(?:direcci[oó]n|residencia)\s*:?\s+/i, '');
  // `t` y `limpio` tienen el mismo largo: se reconoce en `t` y los nombres y complementos se copian de `limpio`, con sus tildes.
  let limpio = (v || '').normalize('NFC').replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim(), t = plano(limpio);
  if (!t) return { falta: 'vacia' };
  if (t.length !== limpio.length) limpio = t;
  if (LIBRE.test(t)) return { libre: true, texto: limpio };
  let h = viaDe(t);
  if (!h) return { falta: 'via' };
  const escrita = t.slice(0, h.largo).replace(/[.\s]+/g, ' ').trim();
  let resto = t.slice(h.largo), original = limpio.slice(h.largo), f = resto.match(FORMA), uno, dos, placa, fin;
  // Entre los dos números solo puede ir otra vía («calle 72 cra 10 34»), nunca una palabra cualquiera.
  if (f && (!f[2] || tipoVia(f[2]))) { uno = ordenarNumero(f[1]); dos = f[3]; placa = f[4]; fin = f[0].length; }
  else {
    let q = resto.match(ESQUINA);
    if (q && tipoVia(q[2])) { let sigue = original.slice(q[0].length); return { libre: true, texto: h.via + ' ' + ordenarNumero(q[1]) + ' con ' + tipoVia(q[2]) + ' ' + ordenarNumero(q[3]) + ', esquina' + (sigue ? ' ' + sigue : '') }; }
    // Con nombre: «av boyacá 12 34», «avenida 1ero mayo # 12-24», «calle real 4 20». Si hay #, vale cualquier nombre antes de él.
    let nombres = [resto.match(FECHA_VIA), resto.match(/^[a-z][a-z .']*?(?=\s*[\d#,-]|\s+(?:numero|num|nro|no|n)[^a-z])/), resto.match(/^[^#]*[a-z][^#]*?(?=\s*#)/), h.via === 'Circunvalar' ? [''] : null], n = null, hasta = 0;
    f = null;
    for (let k = 0; k < nombres.length && !f; k++) if ((n = nombres[k])) { hasta = n[0].length; f = resto.slice(hasta).match(CON_NOMBRE); }
    if (f) { uno = n && n[2] ? (/^(1|01|primero)$/.test(n[1]) ? 'Primero' : +n[1]) + ' de ' + mayuscula(n[2]) : nombrePropio(original.slice(0, hasta)); dos = f[1]; placa = f[2]; fin = hasta + f[0].length; }
  }
  if (!placa) return /\b(km|kilometro)\b/.test(t) || SIN_NUMERO.test(t) || /\b(mz|mza|manzana)\b.*\b(casa|cs|lote|lt)\b/.test(t) ? { libre: true, texto: limpio } : { falta: 'numeros', via: h.via };
  let extra = original.slice(fin), via2 = ordenarNumero(dos); placa = ordenarNumero(placa, true);
  return { via: h.via, escrita, via1: uno, via2: via2, placa: placa, resto: extra, texto: h.via + (uno ? ' ' + uno : '') + ' # ' + via2 + ' - ' + placa + (extra ? ', ' + extra : '') };
}
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Devuelve { msg, sugerencia? } o null si el dato es válido.
const falla = (tipo, msg, mas) => ({ tipo, msg, ...mas });
export function validar(campo, v, todo = {}, hoy = new Date()) {
  const t = (v || '').trim();
  switch (campo) {
    case 'numero': {
      const d = cifras(t);
      if (!t) return falla('vacío', 'Escriba el número de documento.');
      if (/[^\d.\s]/.test(t)) return falla('letras en un número', 'Escriba solo números.');
      if (d.length < 6) return falla('faltan números', `Tiene ${d.length} números. Deben ser entre 6 y 10.`);
      return d.length > 10 ? falla('sobran números', `Tiene ${d.length} números. Deben ser entre 6 y 10.`) : null;
    }
    case 'nombres': case 'apellidos':
      if (!t) return falla('vacío', `Escriba los ${campo}.`);
      return /^[\p{L}\p{M}' -]+$/u.test(t) ? null : falla('números o signos en un nombre', 'Escriba solo letras.');
    case 'fecha': {
      const { dia, mes, anio } = todo;
      if (!dia && !mes && !anio) return falla('vacío', 'Escriba el día, el mes y el año.');
      if (!dia || !mes || !anio) return falla('fecha incompleta', 'Complete el día, el mes y el año.');
      const D = +dia, M = +mes, A = +anio, f = new Date(A, M - 1, D);
      if (!(M >= 1 && M <= 12)) return D >= 1 && D <= 12 && M <= 31 ? falla('día y mes invertidos', `¿Es el ${M} de ${MES[D - 1]}?`, { sugerencia: 'Sí, corregir', poner: { dia: String(M), mes: String(D) } }) : falla('mes que no existe', 'El mes va de 1 a 12.');
      if (String(anio).length !== 4) return falla('año incompleto', 'Escriba el año con 4 números.');
      if (f.getDate() !== D || f.getMonth() !== M - 1) return falla('día que no existe', `${MES[M - 1]} no tiene día ${D}.`.replace(/^./, c => c.toUpperCase()));
      if (f > hoy) return falla('año futuro', `Ese año no ha llegado. ¿Quiso decir ${A - 100}?`, { sugerencia: `Usar ${A - 100}`, poner: { anio: String(A - 100) } });
      return A < 1900 ? falla('año muy antiguo', 'Revise el año.') : null;
    }
    case 'lugar': {
      if (municipio(t)) return null;
      if (!t) return falla('vacío', 'Escriba el municipio de expedición.');
      const l = parecidos(t), poner = l.length < 7 ? l.map(m => [m, { lugar: m }]) : [];
      return l.length > 1 ? falla('varios municipios con ese nombre', '¿Cuál es el suyo?', poner.length && { opciones: poner }) : l.length ? falla('municipio mal escrito', '¿Quiso decir este?', { opciones: poner }) : falla('municipio no reconocido', 'Elija el municipio de la lista.');
    }
    case 'celular': {
      const d = celular(t);
      if (!d) return falla('vacío', 'Escriba el celular.');
      if (d.length < 10) return falla('faltan números', d.length === 9 ? 'Falta 1 número.' : `Faltan ${10 - d.length} números.`);
      if (d.length > 10) return falla('sobran números', 'Sobran números. Deben ser 10.');
      return d[0] === '3' ? null : falla('no es un celular', 'El celular debe empezar por 3.');
    }
    case 'correo': {
      if (!t) return falla('vacío', 'Escriba su correo.');
      const s = sugerirCorreo(t);
      if (s && todo.correoAceptado !== t) return falla('dominio mal escrito', `¿Quiso decir ${s}?`, { sugerencia: 'Sí, corregir', poner: { correo: s } });
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? null : falla('correo incompleto', 'Escríbalo completo, por ejemplo: nombre@correo.com');
    }
    case 'correo2':
      if (!t) return falla('vacío', 'Escriba otra vez su correo.');
      return t.toLowerCase() === (todo.correo || '').trim().toLowerCase() ? null : falla('los correos no coinciden', 'Los dos correos no son iguales. Revíselos.');
    case 'direccion': {
      if (todo.abierta) {
        if (t && todo.direccionAceptada === t) return null;
        const { falta } = interpretarDireccion(t);
        return !falta ? null : falta === 'vacia' ? falla('vacío', 'Escriba su dirección.') : falta === 'via' ? falla('tipo de vía no reconocido', 'No reconocimos el tipo de vía. Ejemplo: Calle 15 # 13 - 20') : falla('dirección incompleta', 'Faltan números. Ejemplo: Calle 15 # 13 - 20');
      }
      const c = ['via', 'via1', 'via2', 'placa'].map(k => (todo[k] || '').trim());
      if (c[0] === RURAL) return (todo.otra || '').trim().length > 4 ? null : falla('vacío', 'Escriba cómo se llega: vereda, finca o kilómetro.');
      if (c.every(x => !x)) return falla('vacío', 'Complete la dirección.');
      return c[0] && c.slice(2).every(x => /\d/.test(x)) && (/\d|\p{L}{3}/u.test(c[1]) || c[0] === 'Circunvalar') ? null : falla('dirección incompleta', 'Complete el tipo de vía y los tres números.');
    }
    case 'pasaporte': return t ? null : falla('vacío', 'Elija el pasaporte.');
    case 'metodo': if (todo.leyendo) return falla('espera', 'Espere un momento: aún leemos el documento.'); return t ? null : falla('vacío', 'Escanee el documento, adjúntelo o escriba los datos.');
  }
  return null;
}

// ---------- Cédula colombiana ----------
const renglones = t => t.split('\n').map(x => x.trim()).filter(Boolean);
const soloNombre = t => (t || '').toUpperCase().split(/\s+/).map(w => w.replace(/[^\p{L}\p{M}'-]/gu, '')).filter(w => w.length > 1).join(' ');
export const propio = t => (t || '').toLowerCase().split(/\s+/).map((w, i) => i && /^(de|del|la|las|los|y)$/.test(w) ? w : w.replace(/^./, c => c.toUpperCase())).join(' ');
const ABREV = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaValida = (a, m, d) => { const f = new Date(a, m - 1, d); return f.getMonth() === m - 1 && f.getDate() === +d && a > 1900 && f < new Date() ? { dia: String(+d), mes: String(+m), anio: String(a) } : null; };

// Código PDF417 de la cédula amarilla: texto en posiciones fijas. Después del byte 169 hay plantillas de huella: no se tocan.
export function leerCodigo(bytes) {
  const s = String.fromCharCode(...bytes.slice(0, 175)), m = s.slice(40).match(/(\d{10})(?=[A-ZÑÁÉÍÓÚÜ])/); if (!m) return null;
  const i = 40 + m.index + 10, campo = n => s.slice(i + 23 * n, i + 23 * (n + 1)).replace(/[^\p{L}' -]/gu, ' ').replace(/\s+/g, ' ').trim();
  const d = s.slice(i + 88, i + 112).match(/[MF](\d{4})(\d{2})(\d{2})/), fecha = d && fechaValida(+d[1], +d[2], +d[3]);
  const r = { numero: m[1].replace(/^0+/, ''), apellidos: `${campo(0)} ${campo(1)}`.trim(), nombres: `${campo(2)} ${campo(3)}`.trim(), ...fecha };
  return fecha && r.apellidos && r.nombres ? r : null;
}
// Zona MRZ de la cédula digital (tres renglones). Solo se acepta si cuadra el dígito de control de la fecha.
export function leerMRZ(texto) {
  const l = renglones(texto.toUpperCase()).map(x => x.replace(/[\s.,_-]/g, '').replace(/[«‹(]/g, '<')), num = x => x.replace(/[OQD]/g, '0').replace(/[IL]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
  for (const [i, x] of l.entries()) {
    const m = x.match(/([0-9OQDILSB]{7})([MF<])([0-9OQDILSB]{7})C[O0]L([0-9OQDILSB]{8,10})/); if (!m) continue;
    const f = num(m[1]), suma = [...f.slice(0, 6)].reduce((a, c, j) => a + c * [7, 3, 1][j % 3], 0) % 10; if (suma !== +f[6]) continue;
    const aa = +f.slice(0, 2), fecha = fechaValida(aa + (aa > new Date().getFullYear() % 100 ? 1900 : 2000), +f.slice(2, 4), +f.slice(4, 6)); if (!fecha) continue;
    const [ap, no = ''] = (l[i + 1] || '').replace(/[^A-Z<]/g, '').split('<<'), limpio = t => t.replace(/</g, ' ').trim();
    return { numero: num(m[4]).replace(/^0+/, ''), ...(ap.length > 2 && no.length > 2 && { apellidos: limpio(ap), nombres: limpio(no) }), ...fecha };
  }
  return null;
}
// El renglón de nombres sirve aunque no se haya podido validar el de fechas.
function nombresMRZ(texto) {
  const x = renglones(texto.toUpperCase()).map(t => t.replace(/\s/g, '')).find(t => /^[A-Z]{2,}(<[A-Z]{2,})*<<[A-Z]{2,}(<[A-Z]{2,})*<*$/.test(t)); if (!x) return null;
  const [a, n] = x.split('<<'); return { apellidos: a.replace(/</g, ' ').trim(), nombres: n.replace(/</g, ' ').trim() };
}
// Texto del frente. En la amarilla el rótulo va debajo del dato; en la digital, encima.
export function leerFrente(texto) {
  const l = renglones(texto), digital = /nuip/i.test(texto), es = (x, rotulo) => x.split(/\s+/).some(w => distancia(plano(w).replace(/[^a-z]/g, ''), rotulo) <= 1);
  const dato = rotulo => { const i = l.findIndex(x => es(x, rotulo)); return i < 0 ? '' : soloNombre(l[i + (digital ? 1 : -1)]); };
  const n = (texto.match(/\d[\d., ]{6,14}\d/g) || []).map(cifras).find(x => x.length >= 6 && x.length <= 10);
  const r = { numero: n || '', apellidos: dato('apellidos'), nombres: dato('nombres') };
  return r.numero && r.apellidos.length > 2 && r.nombres.length > 2 ? r : null;
}
const FECHA = /(\d{1,2})\s*[-\/. ]\s*([A-Z]{3})\s*[-\/. ]\s*(\d{4})/g;
// Fechas y lugar de expedición impresos: «12-ABR-2008 FLORENCIA» o «12 ABR 2021, FLORENCIA».
// El lugar nunca se copia como se leyó: solo se entrega si corresponde a un municipio del país.
export function leerImpreso(texto) {
  const t = texto.toUpperCase().normalize('NFC'), r = {}, f = [...t.matchAll(FECHA)].map(m => ({ fin: m.index + m[0].length, fecha: fechaValida(+m[3], ABREV.indexOf(m[2].toLowerCase()) + 1, +m[1]) })).filter(x => x.fecha);
  if (f[0]) r.nacimiento = f[0].fecha;
  const l = renglones(t), digital = /NUIP/.test(t), rotulo = x => plano(x).split(/[^a-z]+/).some(w => w.length > 6 && distancia(w, 'expedicion') <= 2);
  const zonas = f.slice(1).map(x => t.slice(x.fin).split('\n')[0]);
  l.forEach((x, i) => { if (rotulo(x)) zonas.push(...(digital ? [l[i + 1], x] : [x, l[i - 1]])); }); // en la amarilla el rótulo va debajo del dato; en la digital, encima
  for (const z of zonas) {
    const c = buscarMunicipio(z); if (!c.length) continue;
    // Varios con el mismo nombre: sirve el departamento del lugar de nacimiento, si es el mismo municipio. Si no, elige la persona.
    const nombre = c[0].split(',')[0], todo = plano(t).replace(/[^a-z]+/g, ' '), justo = c.length > 1 ? c.filter(m => todo.includes(plano(m).replace(/[^a-z]+/g, ' '))) : c;
    r.lugar = justo.length === 1 ? justo[0] : c.every(m => m.split(',')[0] === nombre) ? nombre : ''; if (r.lugar) break;
  }
  return r;
}
// Une todo lo leído. `repetir` dice qué cara falta (0 frente, 1 reverso).
export function unirLectura(codigo, frente, reverso) {
  const mrz = codigo ? null : leerMRZ(reverso), fr = leerFrente(frente), ir = leerImpreso(reverso), iF = leerImpreso(frente), n = codigo || mrz;
  const fecha = n || ir.nacimiento || iF.nacimiento, zona = codigo ? null : mrz?.nombres ? mrz : nombresMRZ(reverso);
  // El frente trae tildes y eñes; la MRZ no, pero se lee mejor. Se usa el frente solo si dice lo mismo.
  const igual = fr && zona && ['nombres', 'apellidos'].every(k => plano(fr[k]) === plano(zona[k])), quien = codigo || (igual || !zona ? fr : zona), numero = n?.numero || fr?.numero;
  if (!fecha || !quien || !numero) return { datos: null, repetir: n ? [0] : fr ? [1] : [0, 1] };
  return { datos: { numero, nombres: propio(quien.nombres), apellidos: propio(quien.apellidos), dia: fecha.dia, mes: fecha.mes, anio: fecha.anio, lugar: ir.lugar || iF.lugar || '' }, fuente: codigo ? 'código de barras' : mrz ? 'MRZ' : 'texto', repetir: [] };
}
// ---------- Calidad del dato, sin conocer la respuesta de antemano ----------
export const CAMPOS_DOC = ['numero', 'nombres', 'apellidos', 'fecha', 'lugar'];
const CONTACTO = ['celular', 'correo', 'direccion'];
// Deja cada dato en una forma comparable entre formularios distintos.
export function valor(d, c) {
  const t = k => (d[k] || '').trim().replace(/\s+/g, ' ');
  if (c === 'numero') return cifras(t(c));
  if (c === 'fecha') return ['dia', 'mes', 'anio'].map(k => +d[k] || '').join('/');
  if (c === 'lugar') return municipio(t(c)) || t(c);
  if (c === 'celular') return celular(t(c));
  // En casillas se lee igual que abierta: «12 a» y «12A» son el mismo dato.
  if (c === 'direccion') { const leida = interpretarDireccion(d.abierta ? d.direccion : d.via === RURAL ? '' : `${d.via} ${d.via1} # ${d.via2} - ${d.placa}`), x = d.abierta || leida.placa ? leida : d; return plano(x.via && x.via !== RURAL ? [x.via, x.via1, x.via2, x.placa].join(' ') : d.abierta ? t(c) : t('otra')); }
  return t(c);
}
// Las tildes no cuentan: el código de la cédula no las trae. La eñe sí, si la referencia la tiene.
const comparable = (t, sinEnie = true) => { const x = t.toLowerCase().normalize('NFD').replace(/(?!\u0303)\p{M}/gu, '').normalize('NFC'); return sinEnie ? x.replace(/ñ/g, 'n') : x; };
// La referencia es el código de barras de la cédula. Para lo demás, el valor en que coinciden todas las tareas o el que la persona confirma al final.
// No se decide por mayoría: si el lector se equivoca igual en todos los escaneos, la mayoría estaría mal.
export function referencias(versiones, confirmadas = {}) {
  const ref = {}, dudas = [], oro = versiones.find(v => v.fuente === 'código de barras')?.leidos;
  for (const c of [...CAMPOS_DOC, ...CONTACTO]) {
    if (oro && CAMPOS_DOC.includes(c) && c !== 'lugar') { ref[c] = valor(oro, c); continue; }
    const g = new Map(); versiones.map(v => valor(v.final, c)).filter(x => x && x !== '//').forEach(x => { const k = comparable(x, false); if (!g.has(k) || /[áéíóúü]/i.test(x)) g.set(k, x); });
    const l = [...g.values()]; if (l.length === 1) ref[c] = l[0]; else if (l.length) { if (confirmadas[c]) ref[c] = confirmadas[c]; else dudas.push({ c, opciones: l }); }
  }
  return { ref, dudas };
}
// Tipo de error, null si está bien, undefined si no hay con qué comparar.
export function error(c, d, ref) {
  if (ref[c] === undefined) return undefined;
  const n = !/ñ/i.test(ref[c]), x = comparable(valor(d, c), n), y = comparable(ref[c], n);
  return x === y ? null : x.replace(/ñ/g, 'n') === y.replace(/ñ/g, 'n') ? 'tilde, diéresis o eñe' : clasificar(x, y);
}

export function clasificar(escrito, correcto) {
  const a = (escrito || '').trim().replace(/\s+/g, ' ').toLowerCase(), b = correcto.toLowerCase();
  if (a === b) return null;
  if (!a) return 'vacío';
  const x = plano(a), y = plano(b);
  if (x === y) return 'tilde, diéresis o eñe';
  const i = [...x].findIndex((c, j) => c !== y[j]);
  if (x.length === y.length && i >= 0 && x.slice(0, i) + x[i + 1] + x[i] + x.slice(i + 2) === y) return 'dos caracteres invertidos';
  if (distancia(x, y) > 1) return 'dato distinto';
  return x.length < y.length ? 'falta un carácter' : x.length > y.length ? 'sobra un carácter' : 'un carácter cambiado';
}
export const CAMPOS = ['numero', 'nombres', 'apellidos', 'fecha', 'lugar', 'celular', 'correo', 'correo2', 'direccion'];
// Segundos que cada aviso del escáner tuvo detenida a la persona.
export const ESTORBOS = [['encuadre', 'Ubicarla en el marco'], ['giro', 'Girarla'], ['enfoque', 'Imagen borrosa'], ['movimiento', 'Movimiento'], ['luz', 'Poca luz'], ['reflejo', 'Reflejo'], ['codigo', 'Leer el código de barras']];
// Causa más probable de una lectura fallida: el problema que más tiempo estuvo en pantalla o, si no hubo, una cámara de poca resolución.
export function causa(ms, resolucion) {
  const [k, t] = ['luz', 'reflejo', 'movimiento', 'enfoque'].map(x => [x, ms[x] || 0]).sort((a, b) => b[1] - a[1])[0];
  return t > 800 ? ESTORBOS.find(x => x[0] === k)[1].toLowerCase() : Math.min(...resolucion.split('x').map(Number)) < 1080 ? 'cámara de baja resolución' : 'sin causa clara';
}
export const COLUMNAS = ['sesion', 'participante', 'orden', 'inicio', 'propuesta', 'posicion', 'modalidad', 'metodo', 'dispositivo', 'completo', 's_neto', 's_documento', 's_escaneo', 's_lectura', 's_tecleo', 'teclas', 'borrados', 'avisos', 'intentos_fallidos', 'sugerencias', 'sugerencias_usadas', 'saltos', 'regresos', 'correo2_pegado', 'via_abreviada', 'via_lectura', 'fallos_lectura', 'tras_falla', 'camara_fallo', 'captura', 'sistema', 'resolucion', 'fallas_escaneo', 'facil_escaneo', 'edad', 'ayuda', 'cedula', 'navegador', 'letra', 'archivo', 'archivo_color', 'fallas_archivo', ...ESTORBOS.map(x => 'esc_' + x[0]), 'datos_malos', 'doc_malos', 'cuales_malos', 'correo_bien', 'direccion_bien', 'error_lectura_corregido', 'facilidad', ...['documento', 'pasos', 'correo', 'direccion'].map(x => 'prefiere_' + x), 'orden_documento', 'eleccion_libre', 'comentario', ...CAMPOS.flatMap(c => ['s_' + c, 'borrados_' + c, 'avisos_' + c]), 'errores'];
export const aCSV = filas => '﻿' + [COLUMNAS, ...filas.map(f => COLUMNAS.map(c => f[c] ?? ''))].map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
export const mediana = a => { if (!a.length) return null; const s = a.map(Number).sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// `errores` guarda "campo~tipo~etapa~segundos" separados por |. Etapa: aviso (lo vio) o quedó (se envió mal).
export const eventos = filas => filas.flatMap(f => (f.errores || '').split('|').filter(Boolean).map(e => { const [campo, tipo, etapa, s] = e.split('~'); return { sesion: f.sesion, participante: f.participante, propuesta: f.propuesta, campo, tipo, etapa, s: s || '' }; }));
export function frecuencias(filas) {
  const g = new Map();
  for (const e of eventos(filas)) { const k = [e.campo, e.tipo, e.etapa].join('~'); if (!g.has(k)) g.set(k, { campo: e.campo, tipo: e.tipo, etapa: e.etapa, veces: 0, s: [] }); const x = g.get(k); x.veces++; if (e.s !== '') x.s.push(+e.s); }
  return [...g.values()].map(x => ({ ...x, s: mediana(x.s) })).sort((a, b) => b.veces - a.veces);
}
// Incluye a quien intentó escanear y terminó escribiendo: también es un escaneo que falló.
const intento = f => !!PROPUESTAS[f.propuesta] && f.fallos_lectura !== '', fallo = f => +f.fallos_lectura > 0 || !f.via_lectura;
const escaneadas = filas => filas.filter(f => intento(f) && f.completo === 'sí');
// Compara escanear (a la primera y con fallas) con escribir. `tasa`: fallas de cada 100 a partir de las cuales escanear deja de ahorrar tiempo.
export function escaneo(filas) {
  const l = escaneadas(filas), t = x => mediana(x.map(f => f.s_documento)), mal = l.filter(fallo), M = filas.filter(f => f.propuesta === 'M' && f.completo === 'sí');
  const bien = t(l.filter(f => !fallo(f))), con = t(mal), mano = t(M);
  const tasa = [bien, con, mano].includes(null) ? null : bien >= mano ? 0 : con <= mano ? 100 : Math.round(100 * (mano - bien) / (con - bien));
  return { bien, con, mano, todas: t(l), tasa, n: l.length, fallaron: l.length ? 100 * mal.length / l.length : null, personas: new Set(M.map(f => f.sesion)).size, sola: (c => c.length ? 100 * c.filter(f => f.captura === 'automática').length / c.length : null)(l.filter(f => f.captura)), codigo: l.length ? 100 * l.filter(f => f.via_lectura === 'código de barras').length / l.length : null };
}
export function resumen(filas, claves = Object.keys(PROPUESTAS)) {
  return claves.map(p => {
    const t = filas.filter(f => f.propuesta === p), ok = t.filter(f => f.completo === 'sí'), pct = fn => ok.length ? Math.round(100 * ok.filter(fn).length / ok.length) : null, prom = k => ok.length ? +(ok.reduce((s, f) => s + +f[k], 0) / ok.length).toFixed(1) : null;
    const leidos = ok.filter(f => f.error_lectura_corregido !== '');
    return { propuesta: p, n: t.length, completas: t.length ? Math.round(100 * ok.length / t.length) : null, tiempo: mediana(ok.map(f => f.s_neto)), menos2: pct(f => +f.s_neto < 120), tecleo: mediana(ok.map(f => f.s_tecleo)), avisos: prom('avisos'), borrados: prom('borrados'), correo: pct(f => f.correo_bien === 'sí'), direccion: pct(f => f.direccion_bien === 'sí'), perfectos: (l => l.length ? Math.round(100 * l.filter(f => +f.datos_malos === 0).length / l.length) : null)(ok.filter(f => f.datos_malos !== '')), lectura: leidos.length ? Math.round(100 * leidos.filter(f => f.error_lectura_corregido === 'sí').length / leidos.length) : null, facilidad: mediana(ok.filter(f => f.facilidad !== '').map(f => f.facilidad)) };
  });
}

// ---------- Bloques: cuánto pesa cada parte dentro de cada propuesta ----------
export const BLOQUES = [['documento', 'Documento', f => +f.s_documento], ['celular', 'Celular', f => +f.s_celular], ['correo', 'Correo', f => +f.s_correo + +f.s_correo2], ['direccion', 'Dirección', f => +f.s_direccion]];
const promedio = l => l.length ? l.reduce((x, y) => x + y, 0) / l.length : null;
// Promedios, para que las partes sumen. `resto`: elegir pasaporte, pasar de paso, revisar y pagar.
export const bloques = filas => Object.keys(PROPUESTAS).map(p => {
  const l = filas.filter(f => f.propuesta === p && f.completo === 'sí'), b = BLOQUES.map(([, , s]) => promedio(l.map(s))), total = promedio(l.map(f => +f.s_neto));
  return { propuesta: p, n: l.length, total, partes: l.length ? [...b, Math.max(0, total - b.reduce((x, y) => x + y, 0))] : [] };
});
// Tiempo según si fue el primero, segundo, tercer o cuarto formulario: muestra cuánto influye la práctica.
export function practica(filas) {
  const g = [[], [], [], []], s = new Map(); filas.filter(f => PROPUESTAS[f.propuesta]).forEach(f => s.set(f.sesion, [...(s.get(f.sesion) || []), f]));
  for (const l of s.values()) l.sort((a, b) => a.posicion - b.posicion).forEach((f, i) => { if (f.completo === 'sí') g[i]?.push(f.s_neto); });
  return g.map(mediana);
}

// ---------- Decisiones ----------
// Probabilidad de ver una diferencia así por azar (prueba de signos, dos colas).
export function azar(a, b) {
  const n = a + b, k = Math.min(a, b); if (!n) return 1;
  let c = 1, t = 0; for (let i = 0; i <= k; i++) { t += c; c = c * (n - i) / (i + 1); }
  return Math.min(1, 2 * t / 2 ** n);
}
const de = (rasgo, v) => f => PROPUESTAS[f.propuesta]?.[rasgo] === v, alguno = f => +f.datos_malos > 0;
const avisos = (...c) => f => c.some(x => +f['avisos_' + x] > 0);
// `malo`: se envió con error. `aviso`: el formulario tuvo que corregir a la persona.
export const DECISIONES = [
  { id: 'documento', titulo: 'Documento', a: ['Escanear', f => intento(f)], b: ['Escribir a mano', f => f.propuesta === 'M'], tiempo: f => +f.s_documento, malo: f => +f.doc_malos > 0, aviso: f => +f.fallos_lectura > 0 || avisos(...CAMPOS_DOC)(f) },
  { id: 'correo', titulo: 'Correo', a: ['Una vez', de('doble', false)], b: ['Dos veces', de('doble', true)], tiempo: f => +f.s_correo + +f.s_correo2, malo: f => f.correo_bien === 'no', aviso: avisos('correo', 'correo2') },
  { id: 'direccion', titulo: 'Dirección', a: ['Campo abierto', de('abierta', true)], b: ['Casillas', de('abierta', false)], tiempo: f => +f.s_direccion, malo: f => f.direccion_bien === 'no', aviso: avisos('direccion') },
  { id: 'pasos', titulo: 'Páginas', a: ['Una página', de('pasos', false)], b: ['Tres pasos', de('pasos', true)], tiempo: f => +f.s_neto, malo: alguno, aviso: f => +f.intentos_fallidos > 0 },
];
export const META = 12; // personas mínimas antes de decidir
// Primero calidad (10 puntos o más de diferencia), luego tiempo en la mayoría de las personas, luego lo que prefieren.
export function decidir(filas) {
  const ok = filas.filter(f => f.completo === 'sí'), prom = promedio;
  return DECISIONES.map(d => {
    const voto = new Map(filas.filter(f => f['prefiere_' + d.id]).map(f => [f.sesion, f['prefiere_' + d.id]])), votos = n => [...voto.values()].filter(x => x === n).length;
    const lado = ([nombre, es]) => { const l = ok.filter(es), con = l.filter(f => f.datos_malos !== ''), parte = (x, fn) => x.length ? Math.round(100 * x.filter(fn).length / x.length) : null; return { nombre, l, n: l.length, tiempo: mediana(l.map(d.tiempo)), malos: parte(con, d.malo), avisos: parte(l, d.aviso), votos: votos(nombre) }; };
    const a = lado(d.a), b = lado(d.b), conB = new Set(b.l.map(f => f.sesion)), personas = new Set(a.l.map(f => f.sesion).filter(x => conB.has(x)));
    const cuenta = m => { let x = 0, y = 0; for (const s of personas) { const p = prom(a.l.filter(f => f.sesion === s).map(m)), q = prom(b.l.filter(f => f.sesion === s).map(m)); if (p < q) x++; else if (p > q) y++; } return [x, y]; };
    const r = { id: d.id, titulo: d.titulo, a, b, personas: personas.size, gana: null, razon: '', estado: 'sin datos' };
    if (!personas.size) return r;
    let c = cuenta(d.malo ? f => +d.malo(f) : d.tiempo);
    if (a.malos !== null && b.malos !== null && Math.abs(a.malos - b.malos) >= 10) { r.gana = a.malos < b.malos ? a.nombre : b.nombre; r.razon = 'calidad'; }
    else if ((c = cuenta(d.tiempo))[0] !== c[1]) { r.gana = c[0] > c[1] ? a.nombre : b.nombre; r.razon = 'tiempo'; }
    else if (a.votos !== b.votos) { r.gana = a.votos > b.votos ? a.nombre : b.nombre; r.razon = 'preferencia'; }
    r.cuenta = c; r.estado = r.personas < META ? 'faltan personas' : !r.gana || r.razon === 'preferencia' ? 'empate' : azar(...c) < .05 ? 'clara' : 'dudosa';
    return r;
  });
}
// Arma el formulario con el ganador de cada bloque y dice si ya es una de las cuatro propuestas o una mezcla sin probar.
export function mezcla(D) {
  const g = id => D.find(r => r.id === id)?.gana, p = g('pasos'), c = g('correo'), d = g('direccion'); if (!p || !c || !d) return undefined;
  return (Object.entries(PROPUESTAS).find(([, x]) => x.pasos === (p === 'Tres pasos') && x.doble === (c === 'Dos veces') && x.abierta === (d === 'Campo abierto')) || [null])[0];
}

// ---------- Quién hizo la prueba ----------
export const EDADES = ['18 a 29', '30 a 44', '45 a 59', '60 o más', 'Prefiero no decir'], AYUDAS = ['Sin ayuda', 'A veces con ayuda', 'Casi siempre con ayuda'];
// Algunas aplicaciones abren los enlaces dentro de ellas y pueden bloquear la cámara: no es una falla del escáner.
export function navegador(ua) {
  const es = [[/FBAN|FBAV|FB_IAB/, 'Dentro de Facebook'], [/Instagram/, 'Dentro de Instagram'], [/BytedanceWebview|musical_ly|TikTok/i, 'Dentro de TikTok'], [/GSA\//, 'Dentro de Google'], [/; wv\)/, 'Dentro de otra aplicación'], [/Edg(e|A|iOS)?\//, 'Edge'], [/OPR\/|OPiOS|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari\//, 'Safari'], [/iPhone|iPad/, 'Dentro de otra aplicación']].find(([r]) => r.test(ua));
  return es ? es[1] : 'Otro';
}
export const LETRA_GRANDE = 115; // por ciento del tamaño normal
export const META_MAYORES = 5; // personas de 60 o más: para descubrir problemas, no para sacar porcentajes
const GRUPOS = [
  ['edad', 'Edad', ['Menores de 45', '45 o más'], l => ({ '18 a 29': 0, '30 a 44': 0, '45 a 59': 1, '60 o más': 1 })[l.edad]],
  ['ayuda', 'Cómo hace trámites por internet', AYUDAS, l => AYUDAS.indexOf(l.ayuda)],
  ['cedula', 'Tipo de cédula', ['Amarilla', 'Digital'], l => ['amarilla', 'digital'].indexOf(l.cedula)],
  ['letra', 'Tamaño de letra del equipo', ['Normal', 'Ampliada'], l => l.letra ? +(+l.letra >= LETRA_GRANDE) : -1],
  ['navegador', 'Navegador', ['Navegador del equipo', 'Dentro de otra aplicación'], l => l.navegador ? +l.navegador.startsWith('Dentro') : -1],
];
// Cada sesión entra completa en un grupo. El tipo de cédula se conoce si al menos un escaneo lo reconoció.
export function grupos(filas) {
  const s = new Map(); filas.forEach(f => s.set(f.sesion, [...(s.get(f.sesion) || []), f]));
  const sesiones = [...s.values()].map(l => ({ l, dato: Object.fromEntries(GRUPOS.map(([id]) => [id, l.find(f => f[id])?.[id] || ''])) }));
  return GRUPOS.map(([id, titulo, nombres, cual]) => {
    const de = i => sesiones.filter(x => { const g = cual(x.dato) ?? -1; return g === i; }), arma = (nombre, x) => ({ nombre, personas: x.length, ...medidas(x.flatMap(y => y.l)) });
    return { id, titulo, grupos: nombres.map((n, i) => arma(n, de(i))), sinDato: de(-1).length };
  });
}

// ---------- Celular o computador ----------
// «Lo logró» es con la cámara: si terminó adjuntando o escribiendo, el escaneo no le sirvió.
function medidas(t) {
  const l = t.filter(intento), parte = (x, fn) => x.length ? Math.round(100 * x.filter(fn).length / x.length) : null, pct = fn => parte(l, fn);
  const logro = f => f.metodo === 'escanear' && !!f.via_lectura, ok = l.filter(f => f.completo === 'sí');
  return { escaneos: l.length, primera: pct(f => logro(f) && +f.fallos_lectura === 0 && !f.fallas_escaneo), logro: pct(logro), tiempo: mediana(ok.map(f => f.s_documento)), mano: mediana(t.filter(f => f.propuesta === 'M' && f.completo === 'sí').map(f => f.s_documento)), total: mediana(ok.map(f => f.s_neto)),
    malLeidos: pct(f => /mal leído por el escáner|no lo leyó/.test(f.errores || '')), facil: mediana(t.filter(f => +f.facil_escaneo).map(f => f.facil_escaneo)), malos: parte(ok.filter(f => f.datos_malos !== ''), f => +f.datos_malos > 0), sinTerminar: t.filter(f => f.completo === 'no' && f.archivo !== SIN_ARCHIVO).length };
}
export function equipos(filas) {
  return ['celular', 'computador', 'tableta'].map(equipo => {
    const t = filas.filter(f => f.dispositivo === equipo && f.completo !== 'en curso'), l = t.filter(intento), medir = l.filter(f => f.resolucion), cuenta = new Map();
    l.flatMap(f => (f.fallas_escaneo || '').split('|').filter(Boolean)).forEach(x => cuenta.set(x, (cuenta.get(x) || 0) + 1));
    return { equipo, personas: new Set(l.map(f => f.sesion)).size, ...medidas(t),
      fallas: [...cuenta].sort((a, b) => b[1] - a[1]), estorbos: ESTORBOS.map(([k, n]) => [n, promedio(medir.map(f => +f['esc_' + k] || 0))]),
      camaras: [...medir.reduce((m, f) => m.set(f.resolucion, (m.get(f.resolucion) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]) };
  });
}
// ---------- Cámara, fotos, PDF o a mano ----------
export const ARCHIVO = ['Ya lo tenía', 'Lo preparé para esta prueba', 'No lo tengo'], SIN_ARCHIVO = ARCHIVO[2];
export const METODOS = [['Escanear', 'Cámara'], ['Subir fotos', 'Fotos'], ['Subir un PDF', 'PDF'], ['Escribir a mano', 'A mano']];
// «Lo logró» es con ese método: si terminó escribiendo, no le sirvió. El tiempo incluye los intentos fallidos, pero no preparar el archivo.
// shortcut: la facilidad de la cámara se pregunta al final y la de los demás al terminar su tarea; sirve para ubicar problemas, no para comparar décimas.
export function metodos(filas) {
  const t = filas.filter(f => f.completo !== 'en curso' && f.archivo !== SIN_ARCHIVO), parte = (l, fn) => l.length ? Math.round(100 * l.filter(fn).length / l.length) : null, gente = l => new Set(l.map(f => f.sesion)).size;
  // Puesto promedio de cada forma, una vez por persona (1 = la mejor). Las sesiones anteriores al orden solo dieron la favorita.
  const ordenes = [...new Map(filas.filter(f => f.orden_documento).map(f => [f.sesion, f.orden_documento.split(' > ')])).values()];
  return METODOS.map(([voto, nombre], i) => {
    const l = t.filter(i ? f => f.propuesta === 'IPM'[i - 1] && (i === 3 || f.fallos_lectura !== '' || f.completo === 'sí') : intento), ok = l.filter(f => f.completo === 'sí'), como = ['escanear', 'imagenes', 'pdf', 'mano'][i], logro = f => f.metodo === como && f.completo === 'sí' && (i === 3 || !!f.via_lectura);
    const todas = filas.filter(f => i && f.propuesta === 'IPM'[i - 1] && f.archivo), color = c => l.filter(f => f.archivo_color === c), fallas = new Map();
    l.flatMap(f => ((i ? f.fallas_archivo : f.fallas_escaneo) || '').split('|').filter(Boolean)).forEach(x => fallas.set(x, (fallas.get(x) || 0) + 1));
    return { nombre, personas: gente(l), n: l.length, primera: parte(l, f => logro(f) && !+f.fallos_lectura && !(i ? f.fallas_archivo : f.fallas_escaneo)), logro: parte(l, logro), tiempo: mediana(ok.map(f => f.s_documento)), malos: parte(ok.filter(f => f.doc_malos !== ''), f => +f.doc_malos > 0),
      facil: mediana(i ? ok.filter(f => +f.facilidad).map(f => f.facilidad) : t.filter(f => +f.facil_escaneo).map(f => f.facil_escaneo)), votos: gente(filas.filter(f => f.prefiere_documento === voto)), puesto: ordenes.length ? Math.round(10 * promedio(ordenes.map(o => o.indexOf(voto) + 1))) / 10 : null, ordenaron: ordenes.length,
      fallas: [...fallas].sort((a, b) => b[1] - a[1]), archivo: ARCHIVO.map(a => todas.filter(f => f.archivo === a).length), color: ['color', 'blanco y negro'].map(c => [color(c).length, parte(color(c), logro)]) };
  });
}
// Entre las formas que no obligan a escribir: la que más personas logran a la primera; si la diferencia es menor de 10 puntos, la más rápida.
export function mejorMetodo(M) {
  const l = M.slice(0, 3).filter(m => m.n); if (!l.length) return null;
  const tope = Math.max(...l.map(m => m.primera)), g = l.filter(m => tope - m.primera < 10).sort((a, b) => (a.tiempo ?? Infinity) - (b.tiempo ?? Infinity))[0];
  return { ...g, comparadas: l.length, faltan: Math.min(...M.slice(0, 3).map(m => m.personas)) < META };
}
// Primero quién lo logra a la primera (10 puntos o más), luego tiempo (10 % o más), luego facilidad.
export function mejorEquipo(E) {
  const [a, b] = E, r = (gana, razon) => ({ gana: gana?.equipo || null, razon, faltan: Math.min(a.personas, b.personas) < META });
  if (!a.escaneos || !b.escaneos) return null;
  if (Math.abs(a.primera - b.primera) >= 10) return r(a.primera > b.primera ? a : b, 'primera');
  if (a.tiempo !== null && b.tiempo !== null && Math.abs(a.tiempo - b.tiempo) >= .1 * Math.max(a.tiempo, b.tiempo)) return r(a.tiempo < b.tiempo ? a : b, 'tiempo');
  if (a.facil !== null && b.facil !== null && a.facil !== b.facil) return r(a.facil > b.facil ? a : b, 'facil');
  return r(null, '');
}
