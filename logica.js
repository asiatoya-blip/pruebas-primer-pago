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
export const TAREAS = {
  E: { nombre: 'Escanear', doc: true, escanea: true },
  F: { nombre: 'Escanear cuando falla una lectura', doc: true, escanea: true, falla: true },
  M: { nombre: 'Escribir a mano', doc: true },
};
// Cuadrado latino balanceado: cada propuesta pasa por cada posición y sigue a cada otra una vez.
const ORDENES = ['ABDC', 'BCAD', 'CDBA', 'DACB'];
export const orden = n => [...ORDENES[(((n - 1) % 4) + 4) % 4]];
const ORDENES_DOC = ['EFM', 'FME', 'MEF', 'MFE', 'EMF', 'FEM'];
export const ordenDoc = n => [...ORDENES_DOC[(((n - 1) % 6) + 6) % 6]];

// Personas ficticias. Ninguna cédula colombiana empieza hoy por 9 con 10 cifras.
export const PERSONAS = [
  { nombres: 'Laura Marcela', apellidos: 'Argüello Díaz', leido: 'Arguello Díaz', numero: '9871234560', dia: '27', mes: '3', anio: '1990', lugar: 'Florencia, Caquetá', celular: '3000100247', correo: 'laura.prueba27@gmail.com', via: 'Calle', via1: '15', via2: '13', placa: '20', vive: 'la calle quince, número trece, veinte', pasaporte: 'Ordinario' },
  { nombres: 'Jorge Andrés', apellidos: 'Muñoz Peña', leido: 'Munoz Peña', numero: '9862345170', dia: '14', mes: '8', anio: '1985', lugar: 'Pitalito, Huila', celular: '3010200358', correo: 'jorge.prueba14@hotmail.com', via: 'Carrera', via1: '22', via2: '18', placa: '45', vive: 'la carrera veintidós, número dieciocho, cuarenta y cinco', pasaporte: 'Ejecutivo' },
  { nombres: 'Diana Lucía', apellidos: 'Núñez Ávila', leido: 'Nunez Ávila', numero: '9853416270', dia: '19', mes: '6', anio: '1992', lugar: 'Popayán, Cauca', celular: '3020300469', correo: 'diana.prueba19@gmail.com', via: 'Calle', via1: '34', via2: '21', placa: '62', vive: 'la calle treinta y cuatro, número veintiuno, sesenta y dos', pasaporte: 'Ordinario' },
  { nombres: 'Pedro Antonio', apellidos: 'Güiza Ríos', leido: 'Guiza Ríos', numero: '9844527310', dia: '11', mes: '4', anio: '1978', lugar: 'Ibagué, Tolima', celular: '3030400571', correo: 'pedro.prueba11@hotmail.com', via: 'Carrera', via1: '12', via2: '26', placa: '73', vive: 'la carrera doce, número veintiséis, setenta y tres', pasaporte: 'Ejecutivo' },
];
export const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com'];

const plano = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const NOMBRES_MUN = MUNICIPIOS.map(m => [plano(m.split(',')[0]), plano(m).replace(/[.,]/g, ''), m]);
// Reconoce el municipio con o sin departamento, y los nombres cortos (Cúcuta, Tumaco, Cartagena). Si hay varios iguales, no adivina.
export function municipio(v) {
  const t = plano(v || '').replace(/[.,()]/g, ' ').replace(/\bd ?c\b/, 'd c').replace(/\s+/g, ' ').trim(); if (!t) return undefined;
  const uno = l => l.length === 1 ? l[0][2] : undefined;
  return (NOMBRES_MUN.find(x => x[1].replace(/\s+/g, ' ') === t) || [])[2] || uno(NOMBRES_MUN.filter(x => x[0] === t)) || (NOMBRES_MUN.some(x => x[0] === t) ? undefined : uno(NOMBRES_MUN.filter(x => x[0].endsWith(' de ' + t) || x[0].startsWith(t + ' de '))));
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
  Calle: 'calle cll cl clle kll kl call cale caye kalle cllle',
  Carrera: 'carrera cra kra cr kr k crr krr carr carera karrera carrea crra',
  Avenida: 'avenida av ave avda avd avn abenida',
  Diagonal: 'diagonal dg diag dig dgn dgl',
  Transversal: 'transversal tv tr trans transv trv tranv trasversal tvs',
  Circular: 'circular cir circ cq',
  Circunvalar: 'circunvalar ccv cv',
  Autopista: 'autopista aut autop au',
};
export const TIPOS_VIA = Object.keys(VIAS);
export function tipoVia(palabra) {
  const w = plano(palabra).replace(/\./g, '');
  const exacta = TIPOS_VIA.find(v => VIAS[v].split(' ').includes(w));
  if (exacta || w.length < 4) return exacta || null;
  const d = TIPOS_VIA.map(v => [distancia(w, plano(v)), v]).sort((a, b) => a[0] - b[0]);
  return d[0][0] <= 2 && d[0][0] < d[1][0] ? d[0][1] : null;
}
const NUM = '(\\d{1,3}(?!\\d)(?:\\s?[a-z](?![a-z]))?(?:\\s?bis(?:\\s?[a-z](?![a-z]))?)?(?:\\s(?:sur|norte|este|oeste))?)';
const FORMA = new RegExp(`^${NUM}\\s*(?:#|-|con)?\\s*${NUM}\\s*-?\\s*(\\d{1,3}(?:\\s(?:sur|norte|este|oeste))?)(?!\\d)[\\s,.-]*(.*)$`);
// Devuelve { texto, via, via1, via2, placa, resto, escrita }, { texto, libre } si es rural, o { falta }.
export function interpretarDireccion(v) {
  const t = plano(v || ''), limpio = (v || '').trim().replace(/\s+/g, ' ');
  if (!t) return { falta: 'vacia' };
  if (/^(vereda|vda|finca|fca|km|kilometro|corregimiento|manzana|mz|barrio|caserio|resguardo)\b/.test(t)) return { libre: true, texto: limpio };
  const m = t.match(/^([a-z]+)\.?\s*(.*)$/), via = m && tipoVia(m[1]);
  if (!via) return { falta: 'via' };
  const resto = m[2].replace(/\b(?:numero|num|nro|no|n)\b\.?\s*[°º]?|[°º]/g, ' # ').replace(/[#\s]*#[#\s]*/g, ' # ').replace(/[–—]/g, '-').trim();
  const f = resto.match(FORMA);
  if (!f) return { falta: 'numeros', via };
  const n = x => x.replace(/(\d)\s+(?=[a-z](?![a-z]))/g, '$1').replace(/(\d)([a-z])(?![a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(bis|sur|norte|este|oeste)\b/g, c => c[0].toUpperCase() + c.slice(1)).trim();
  const r = { via, via1: n(f[1]), via2: n(f[2]), placa: n(f[3]), escrita: m[1] };
  const extra = f[4] ? limpio.slice(-f[4].length) : '';
  return { ...r, resto: extra, texto: `${via} ${r.via1} # ${r.via2} - ${r.placa}${extra ? ', ' + extra : ''}` };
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
    case 'lugar': return municipio(t) ? null : t ? falla('municipio no reconocido', 'Elija el municipio de la lista.') : falla('vacío', 'Escriba el municipio de expedición.');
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
        const { falta } = interpretarDireccion(t);
        return !falta ? null : falta === 'vacia' ? falla('vacío', 'Escriba su dirección.') : falta === 'via' ? falla('tipo de vía no reconocido', 'Empiece por calle, carrera, avenida o vereda.') : falla('dirección incompleta', 'Faltan números. Ejemplo: Calle 15 # 13 - 20');
      }
      const c = ['via', 'via1', 'via2', 'placa'].map(k => (todo[k] || '').trim());
      if (c.every(x => !x)) return falla('vacío', 'Complete la dirección.');
      return c[0] && c.slice(1).every(x => /\d/.test(x)) ? null : falla('dirección incompleta', 'Complete el tipo de vía y los tres números.');
    }
    case 'pasaporte': return t ? null : falla('vacío', 'Elija el pasaporte.');
    case 'autoriza': return t ? null : falla('vacío', 'Marque la autorización para continuar.');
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
  const l = renglones(texto.toUpperCase()).map(x => x.replace(/\s/g, '').replace(/[«‹(]/g, '<')), num = x => x.replace(/[OQD]/g, '0').replace(/[IL]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
  for (const [i, x] of l.entries()) {
    const m = x.match(/([0-9OQDILSB]{7})([MF<])([0-9OQDILSB]{7})C[O0]L([0-9OQDILSB]{8,10})/); if (!m) continue;
    const f = num(m[1]), suma = [...f.slice(0, 6)].reduce((a, c, j) => a + c * [7, 3, 1][j % 3], 0) % 10; if (suma !== +f[6]) continue;
    const aa = +f.slice(0, 2), fecha = fechaValida(aa + (aa > new Date().getFullYear() % 100 ? 1900 : 2000), +f.slice(2, 4), +f.slice(4, 6)); if (!fecha) continue;
    const [ap, no = ''] = (l[i + 1] || '').replace(/[^A-Z<]/g, '').split('<<'), limpio = t => t.replace(/</g, ' ').trim();
    return { numero: num(m[4]).replace(/^0+/, ''), ...(ap.length > 2 && no.length > 2 && { apellidos: limpio(ap), nombres: limpio(no) }), ...fecha };
  }
  return null;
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
export function leerImpreso(texto) {
  const t = texto.toUpperCase().normalize('NFC'), r = {}, f = [...t.matchAll(FECHA)].map(m => ({ i: m.index, fin: m.index + m[0].length, fecha: fechaValida(+m[3], ABREV.indexOf(m[2].toLowerCase()) + 1, +m[1]) })).filter(x => x.fecha);
  if (f[0]) r.nacimiento = f[0].fecha;
  for (const x of f.slice(1)) { const n = (t.slice(x.fin).match(/^[\s,.;:-]*([\p{L}][\p{L} .]{2,40})/u) || [])[1]?.split('\n')[0].trim(); if (n && !/^(FECHA|LUGAR|REGISTRADOR|EXPIRA)/.test(n)) { r.lugar = municipio(n) || parecido(n) || propio(n); break; } }
  return r;
}
function parecido(n) { const t = plano(n).replace(/[^a-z ]/g, '').trim(), c = NOMBRES_MUN.filter(x => distancia(x[0], t) <= (t.length > 7 ? 2 : 1)); return c.length === 1 ? c[0][2] : undefined; }
// Une todo lo leído. `repetir` dice qué cara falta (0 frente, 1 reverso).
export function unirLectura(codigo, frente, reverso) {
  const mrz = codigo ? null : leerMRZ(reverso), fr = leerFrente(frente), ir = leerImpreso(reverso), iF = leerImpreso(frente), n = codigo || mrz;
  const fecha = n || ir.nacimiento || iF.nacimiento, quien = codigo || fr || (mrz?.nombres ? mrz : null), numero = n?.numero || fr?.numero;
  if (!fecha || !quien || !numero) return { datos: null, repetir: n ? [0] : fr ? [1] : [0, 1] };
  return { datos: { numero, nombres: propio(quien.nombres), apellidos: propio(quien.apellidos), dia: fecha.dia, mes: fecha.mes, anio: fecha.anio, lugar: ir.lugar || iF.lugar || '' }, fuente: codigo ? 'código de barras' : mrz ? 'MRZ' : 'texto', repetir: [] };
}
// Sin datos ficticios no hay respuesta correcta previa. Se usa el código de barras y, si no hay, lo que coincide en dos de las tres tareas.
const CLAVES_DOC = { numero: ['numero'], nombres: ['nombres'], apellidos: ['apellidos'], fecha: ['dia', 'mes', 'anio'], lugar: ['lugar'] };
const texto = (d, c) => c === 'numero' ? cifras(d.numero || '') : c === 'fecha' ? CLAVES_DOC.fecha.map(k => +d[k]).join('/') : c === 'lugar' ? municipio(d.lugar) || d.lugar || '' : (d[c] || '').trim().replace(/\s+/g, ' ');
const base = (t, n = true) => { const x = t.toLowerCase().normalize('NFD').replace(/(?!\u0303)\p{M}/gu, '').normalize('NFC'); return n ? x.replace(/ñ/g, 'n') : x; };
export function referencia(versiones) {
  const oro = versiones.find(v => v.fuente === 'código de barras')?.leidos, r = {};
  for (const c of CAMPOS_DOC) {
    if (oro && c !== 'lugar') { CLAVES_DOC[c].forEach(k => { r[k] = oro[k]; }); continue; }
    const t = versiones.map(v => base(texto(v.final, c))), i = t.findIndex((x, j) => x && t.indexOf(x) !== t.lastIndexOf(x) && j === t.indexOf(x));
    if (i < 0) return null; // no hay dos versiones iguales: no se puede saber cuál está bien
    CLAVES_DOC[c].forEach(k => { r[k] = versiones[i].final[k]; });
  }
  return r;
}
// Compara con la referencia. Las tildes no cuentan (la cédula no las trae en el código); la eñe sí.
export function errorPropio(c, d, ref) {
  const b = texto(ref, c), n = !/ñ/i.test(b), x = base(texto(d, c), n), y = base(b, n);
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
export const CAMPOS_DOC = ['numero', 'nombres', 'apellidos', 'fecha', 'lugar'];
// Compara lo enviado con la ficha. Devuelve { campo: tipo de error }, nunca los valores.
export function datosDistintos(todo, p, soloDoc = false) {
  const d = todo.abierta ? interpretarDireccion(todo.direccion) : todo, f = x => ['dia', 'mes', 'anio'].map(k => +x[k]).join('/');
  const dir = x => ['via', 'via1', 'via2', 'placa'].map(k => x[k] || '').join(' ');
  const r = { numero: clasificar(cifras(todo.numero || ''), p.numero), nombres: clasificar(todo.nombres, p.nombres), apellidos: clasificar(todo.apellidos, p.apellidos), fecha: clasificar(f(todo), f(p)), lugar: clasificar(municipio(todo.lugar || ''), p.lugar) };
  if (!soloDoc) Object.assign(r, { celular: clasificar(celular(todo.celular || ''), p.celular), correo: clasificar(todo.correo, p.correo), direccion: clasificar(dir(d), dir(p)), pasaporte: todo.pasaporte === p.pasaporte ? null : 'opción distinta', medio: todo.medio === 'PSE' ? null : 'opción distinta' });
  return Object.fromEntries(Object.entries(r).filter(([, t]) => t));
}

export const CAMPOS = ['numero', 'nombres', 'apellidos', 'fecha', 'lugar', 'celular', 'correo', 'correo2', 'direccion'];
export const COLUMNAS = ['sesion', 'participante', 'inicio', 'propuesta', 'posicion', 'persona', 'modalidad', 'metodo', 'dispositivo', 'completo', 's_total', 's_escaneo', 's_lectura', 's_tarjeta', 's_neto', 's_tecleo', 'teclas', 'borrados', 'avisos', 'intentos_fallidos', 'sugerencias', 'sugerencias_usadas', 'saltos', 'regresos', 'correo2_pegado', 'via_abreviada', 'lector', 'via_lectura', 'fallos_lectura', 'tras_falla', 'camara_fallo', 'datos_malos', 'cuales_malos', 'correo_bien', 'direccion_bien', 'error_lectura_corregido', 'facilidad', ...CAMPOS.flatMap(c => ['s_' + c, 'borrados_' + c, 'avisos_' + c]), 'errores'];
export const aCSV = filas => '﻿' + [COLUMNAS, ...filas.map(f => COLUMNAS.map(c => f[c] ?? ''))].map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
export const mediana = a => { if (!a.length) return null; const s = a.map(Number).sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// `errores` guarda "campo~tipo~etapa~segundos" separados por |. Etapa: aviso (lo vio) o quedó (se envió mal).
export const eventos = filas => filas.flatMap(f => (f.errores || '').split('|').filter(Boolean).map(e => { const [campo, tipo, etapa, s] = e.split('~'); return { sesion: f.sesion, participante: f.participante, propuesta: f.propuesta, campo, tipo, etapa, s: s || '' }; }));
export function frecuencias(filas) {
  const g = new Map();
  for (const e of eventos(filas)) { const k = [e.campo, e.tipo, e.etapa].join('~'); if (!g.has(k)) g.set(k, { campo: e.campo, tipo: e.tipo, etapa: e.etapa, veces: 0, s: [] }); const x = g.get(k); x.veces++; if (e.s !== '') x.s.push(+e.s); }
  return [...g.values()].map(x => ({ ...x, s: mediana(x.s) })).sort((a, b) => b.veces - a.veces);
}
// Tasa de fallas de lectura a partir de la cual escanear deja de ahorrar tiempo frente a escribir.
export function equilibrio(filas) {
  const t = k => mediana(filas.filter(f => f.propuesta === k && f.completo === 'sí').map(f => f.s_neto)), [e, x, m] = ['E', 'F', 'M'].map(t);
  if ([e, x, m].includes(null)) return null;
  return { e, f: x, m, n: new Set(filas.filter(f => f.propuesta === 'M' && f.completo === 'sí').map(f => f.sesion)).size, tasa: e >= m ? 0 : x <= m ? 100 : Math.round(100 * (m - e) / (x - e)) };
}
export function resumen(filas, claves = Object.keys(PROPUESTAS)) {
  return claves.map(p => {
    const t = filas.filter(f => f.propuesta === p), ok = t.filter(f => f.completo === 'sí'), pct = fn => ok.length ? Math.round(100 * ok.filter(fn).length / ok.length) : null, prom = k => ok.length ? +(ok.reduce((s, f) => s + +f[k], 0) / ok.length).toFixed(1) : null;
    const leidos = ok.filter(f => f.error_lectura_corregido !== '');
    return { propuesta: p, n: t.length, completas: t.length ? Math.round(100 * ok.length / t.length) : null, tiempo: mediana(ok.map(f => f.s_neto)), menos2: pct(f => +f.s_neto < 120), tecleo: mediana(ok.map(f => f.s_tecleo)), avisos: prom('avisos'), borrados: prom('borrados'), correo: pct(f => f.correo_bien === 'sí'), direccion: pct(f => f.direccion_bien === 'sí'), perfectos: (l => l.length ? Math.round(100 * l.filter(f => +f.datos_malos === 0).length / l.length) : null)(ok.filter(f => f.datos_malos !== '')), lectura: leidos.length ? Math.round(100 * leidos.filter(f => f.error_lectura_corregido === 'sí').length / leidos.length) : null, facilidad: mediana(ok.filter(f => f.facilidad !== '').map(f => f.facilidad)) };
  });
}

// ---------- Decisiones ----------
// Probabilidad de ver una diferencia así por azar (prueba de signos, dos colas).
export function azar(a, b) {
  const n = a + b, k = Math.min(a, b); if (!n) return 1;
  let c = 1, t = 0; for (let i = 0; i <= k; i++) { t += c; c = c * (n - i) / (i + 1); }
  return Math.min(1, 2 * t / 2 ** n);
}
const de = (rasgo, v) => f => PROPUESTAS[f.propuesta]?.[rasgo] === v, alguno = f => +f.datos_malos > 0;
export const DECISIONES = [
  { id: 'documento', titulo: 'Documento', a: ['Escanear', f => f.propuesta === 'E'], b: ['Escribir a mano', f => f.propuesta === 'M'], tiempo: f => +f.s_neto, malo: alguno },
  { id: 'pasos', titulo: 'Formulario', a: ['Una página', de('pasos', false)], b: ['Tres pasos', de('pasos', true)], tiempo: f => +f.s_neto, malo: alguno },
  { id: 'correo', titulo: 'Correo', a: ['Una vez', de('doble', false)], b: ['Dos veces', de('doble', true)], tiempo: f => +f.s_correo + +f.s_correo2, malo: f => f.correo_bien === 'no' },
  { id: 'direccion', titulo: 'Dirección', a: ['Campo abierto', de('abierta', true)], b: ['Casillas', de('abierta', false)], tiempo: f => +f.s_direccion, malo: f => f.direccion_bien === 'no' },
];
export const META = 12; // personas mínimas antes de decidir
// Primero calidad (10 puntos o más de diferencia), luego tiempo en la mayoría de las personas, luego facilidad.
export function decidir(filas) {
  const ok = filas.filter(f => f.completo === 'sí'), prom = l => l.reduce((x, y) => x + y, 0) / l.length;
  return DECISIONES.map(d => {
    const lado = ([nombre, es]) => { const l = ok.filter(es), con = l.filter(f => f.datos_malos !== ''), facil = l.filter(f => f.facilidad !== '').map(f => +f.facilidad); return { nombre, l, n: l.length, tiempo: mediana(l.map(d.tiempo)), malos: con.length ? Math.round(100 * con.filter(d.malo).length / con.length) : null, facilidad: facil.length ? prom(facil) : null }; };
    const a = lado(d.a), b = lado(d.b), conB = new Set(b.l.map(f => f.sesion)), personas = new Set(a.l.map(f => f.sesion).filter(x => conB.has(x)));
    const cuenta = m => { let x = 0, y = 0; for (const s of personas) { const p = prom(a.l.filter(f => f.sesion === s).map(m)), q = prom(b.l.filter(f => f.sesion === s).map(m)); if (p < q) x++; else if (p > q) y++; } return [x, y]; };
    const r = { id: d.id, titulo: d.titulo, a, b, personas: personas.size, gana: null, razon: '', estado: 'sin datos' };
    if (!personas.size) return r;
    const facil = Math.abs((a.facilidad ?? 0) - (b.facilidad ?? 0)) >= .5;
    let c = cuenta(d.malo ? f => +d.malo(f) : d.tiempo);
    if (a.malos !== null && b.malos !== null && Math.abs(a.malos - b.malos) >= 10) { r.gana = a.malos < b.malos ? a.nombre : b.nombre; r.razon = 'calidad'; }
    else if ((c = cuenta(d.tiempo))[0] !== c[1]) { r.gana = c[0] > c[1] ? a.nombre : b.nombre; r.razon = 'tiempo'; }
    else if (facil) { r.gana = a.facilidad > b.facilidad ? a.nombre : b.nombre; r.razon = 'facilidad'; }
    r.cuenta = c; r.estado = r.personas < META ? 'faltan personas' : !r.gana || r.razon === 'facilidad' ? 'empate' : azar(...c) < .05 ? 'clara' : 'dudosa';
    return r;
  });
}
