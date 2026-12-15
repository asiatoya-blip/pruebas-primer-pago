// Validaciones, sugerencias y métricas. Sin DOM, para poder probarlo con `node --test`.
export const PROPUESTAS = {
  A: { nombre: 'Una página, correo una vez', pasos: false, doble: false },
  B: { nombre: 'Una página, correo dos veces', pasos: false, doble: true },
  C: { nombre: 'Tres pasos, correo una vez', pasos: true, doble: false },
  D: { nombre: 'Tres pasos, correo dos veces', pasos: true, doble: true },
};
// Cuadrado latino balanceado: cada propuesta pasa por cada posición y sigue a cada otra una vez.
const ORDENES = ['ABDC', 'BCAD', 'CDBA', 'DACB'];
export const orden = n => [...ORDENES[(((n - 1) % 4) + 4) % 4]];

// Personas ficticias. Ninguna cédula colombiana empieza hoy por 9 con 10 cifras.
export const PERSONAS = [
  { nombres: 'Laura Marcela', apellidos: 'Argüello Díaz', leido: 'Arguello Díaz', numero: '9871234560', dia: '27', mes: '3', anio: '1990', lugar: 'Florencia, Caquetá', celular: '3000100247', correo: 'laura.prueba27@gmail.com', via: 'Calle', via1: '15', via2: '13', placa: '20', pasaporte: 'Ordinario' },
  { nombres: 'Jorge Andrés', apellidos: 'Muñoz Peña', leido: 'Munoz Peña', numero: '9862345170', dia: '14', mes: '8', anio: '1985', lugar: 'Pitalito, Huila', celular: '3010200358', correo: 'jorge.prueba14@hotmail.com', via: 'Carrera', via1: '22', via2: '18', placa: '45', pasaporte: 'Ejecutivo' },
  { nombres: 'Diana Lucía', apellidos: 'Núñez Ávila', leido: 'Nunez Ávila', numero: '9853416270', dia: '19', mes: '6', anio: '1992', lugar: 'Popayán, Cauca', celular: '3020300469', correo: 'diana.prueba19@gmail.com', via: 'Calle', via1: '34', via2: '21', placa: '62', pasaporte: 'Ordinario' },
  { nombres: 'Pedro Antonio', apellidos: 'Güiza Ríos', leido: 'Guiza Ríos', numero: '9844527310', dia: '11', mes: '4', anio: '1978', lugar: 'Ibagué, Tolima', celular: '3030400571', correo: 'pedro.prueba11@hotmail.com', via: 'Carrera', via1: '12', via2: '26', placa: '73', pasaporte: 'Ejecutivo' },
];
// shortcut: lista corta para la prueba; en producción debe venir de la DIVIPOLA del DANE.
export const MUNICIPIOS = ['Armenia, Quindío', 'Barrancabermeja, Santander', 'Barranquilla, Atlántico', 'Belén de los Andaquíes, Caquetá', 'Bogotá, D. C.', 'Bucaramanga, Santander', 'Buenaventura, Valle del Cauca', 'Cali, Valle del Cauca', 'Cartagena, Bolívar', 'Cartagena del Chairá, Caquetá', 'Cúcuta, Norte de Santander', 'El Doncello, Caquetá', 'El Paujil, Caquetá', 'Florencia, Caquetá', 'Florencia, Cauca', 'Florida, Valle del Cauca', 'Floridablanca, Santander', 'Garzón, Huila', 'Ibagué, Tolima', 'Leticia, Amazonas', 'Manizales, Caldas', 'Medellín, Antioquia', 'Mocoa, Putumayo', 'Montería, Córdoba', 'Neiva, Huila', 'Palmira, Valle del Cauca', 'Pasto, Nariño', 'Pereira, Risaralda', 'Pitalito, Huila', 'Popayán, Cauca', 'Puerto Rico, Caquetá', 'Quibdó, Chocó', 'Riohacha, La Guajira', 'San José del Guaviare, Guaviare', 'San Vicente del Caguán, Caquetá', 'Santa Marta, Magdalena', 'Sincelejo, Sucre', 'Soacha, Cundinamarca', 'Tunja, Boyacá', 'Valledupar, Cesar', 'Villavicencio, Meta', 'Yopal, Casanare'];
export const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com'];

const plano = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const municipio = v => MUNICIPIOS.find(m => plano(m) === plano(v)) || (v.trim() && MUNICIPIOS.filter(m => plano(m.split(',')[0]) === plano(v)).length === 1 ? MUNICIPIOS.find(m => plano(m.split(',')[0]) === plano(v)) : undefined);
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
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Devuelve { msg, sugerencia? } o null si el dato es válido.
export function validar(campo, v, todo = {}, hoy = new Date()) {
  const t = (v || '').trim();
  switch (campo) {
    case 'numero': { const d = cifras(t); if (!d) return { msg: 'Escriba el número de documento.' }; if (/[^\d.\s]/.test(t)) return { msg: 'Escriba solo números.' }; return d.length < 6 || d.length > 10 ? { msg: `Tiene ${d.length} números. Deben ser entre 6 y 10.` } : null; }
    case 'nombres': case 'apellidos': if (!t) return { msg: `Escriba los ${campo}.` }; return /^[\p{L}\p{M}' -]+$/u.test(t) ? null : { msg: 'Escriba solo letras.' };
    case 'fecha': {
      const { dia, mes, anio } = todo; if (!dia || !mes || !anio) return { msg: 'Complete el día, el mes y el año.' };
      const D = +dia, M = +mes, A = +anio, f = new Date(A, M - 1, D);
      if (!(M >= 1 && M <= 12)) return { msg: 'El mes va de 1 a 12.' };
      if (String(anio).length !== 4) return { msg: 'Escriba el año con 4 números.' };
      if (f.getDate() !== D || f.getMonth() !== M - 1) return { msg: `${MES[M - 1]} no tiene día ${D}.`.replace(/^./, c => c.toUpperCase()) };
      if (f > hoy) return { msg: `Ese año no ha llegado. ¿Quiso decir ${A - 100}?`, sugerencia: String(A - 100), destino: 'anio' };
      return A < 1900 ? { msg: 'Revise el año.' } : null;
    }
    case 'lugar': return municipio(t) ? null : { msg: t ? 'Elija el municipio de la lista.' : 'Escriba el municipio de expedición.' };
    case 'celular': { const d = celular(t); if (!d) return { msg: 'Escriba el celular.' }; if (d.length < 10) return { msg: `Faltan ${10 - d.length} números.`.replace('Faltan 1 números', 'Falta 1 número') }; if (d.length > 10) return { msg: 'Sobran números. Deben ser 10.' }; return d[0] === '3' ? null : { msg: 'El celular debe empezar por 3.' }; }
    case 'correo': { if (!t) return { msg: 'Escriba su correo.' }; const s = sugerirCorreo(t); if (s && todo.correoAceptado !== t) return { msg: `¿Quiso decir ${s}?`, sugerencia: s, destino: 'correo' }; return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? null : { msg: 'Escríbalo completo, por ejemplo: nombre@correo.com' }; }
    case 'correo2': return !t ? { msg: 'Escriba otra vez su correo.' } : t.toLowerCase() === (todo.correo || '').trim().toLowerCase() ? null : { msg: 'Los dos correos no son iguales. Revíselos.' };
    case 'direccion': return todo.via && /\d/.test(todo.via1 || '') && /\d/.test(todo.via2 || '') && /\d/.test(todo.placa || '') ? null : { msg: 'Complete la dirección: tipo de vía y los tres números.' };
    case 'pasaporte': return t ? null : { msg: 'Elija el pasaporte.' };
    case 'autoriza': return t ? null : { msg: 'Marque la autorización para continuar.' };
    case 'metodo': if (todo.leyendo) return { msg: 'Espere un momento: aún leemos el documento.' }; return t ? null : { msg: 'Escanee el documento, adjúntelo o escriba los datos.' };
  }
  return null;
}

// Compara lo enviado con la tarjeta. Devuelve solo los nombres de los campos distintos, nunca los valores.
export function datosDistintos(todo, p) {
  const igual = (a, b) => (a || '').trim().replace(/\s+/g, ' ').toLowerCase() === b.toLowerCase();
  const sinCero = v => String(+v);
  const r = {
    numero: cifras(todo.numero || '') === p.numero, nombres: igual(todo.nombres, p.nombres), apellidos: igual(todo.apellidos, p.apellidos),
    fecha: ['dia', 'mes', 'anio'].every(k => sinCero(todo[k]) === p[k]), lugar: municipio(todo.lugar || '') === p.lugar,
    celular: celular(todo.celular || '') === p.celular, correo: igual(todo.correo, p.correo),
    direccion: ['via', 'via1', 'via2', 'placa'].every(k => igual(todo[k], p[k])), pasaporte: todo.pasaporte === p.pasaporte, medio: todo.medio === 'PSE',
  };
  return Object.keys(r).filter(k => !r[k]);
}

export const CAMPOS = ['numero', 'nombres', 'apellidos', 'fecha', 'lugar', 'celular', 'correo', 'correo2', 'direccion'];
export const COLUMNAS = ['sesion', 'participante', 'inicio', 'propuesta', 'posicion', 'persona', 'tarea', 'metodo', 'dispositivo', 'completo', 's_total', 's_escaneo', 's_tarjeta', 's_neto', 's_tecleo', 'teclas', 'borrados', 'avisos', 'intentos_fallidos', 'sugerencias', 'sugerencias_usadas', 'correo2_pegado', 'datos_malos', 'cuales_malos', 'correo_bien', 'error_lectura_corregido', 'facilidad', ...CAMPOS.map(c => 's_' + c), ...CAMPOS.map(c => 'avisos_' + c)];
export const aCSV = filas => '﻿' + [COLUMNAS, ...filas.map(f => COLUMNAS.map(c => f[c] ?? ''))].map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
export function deCSV(texto) {
  const [cab, ...filas] = texto.replace(/^﻿/, '').trim().split(/\r?\n/).map(l => l.split(';').map(x => x.replace(/^"|"$/g, '').replace(/""/g, '"')));
  if (COLUMNAS.slice(0, 4).some((c, i) => cab[i] !== c)) throw new Error('El archivo no es de esta prueba.');
  return filas.map(f => Object.fromEntries(cab.map((c, i) => [c, f[i]]).filter(([c]) => COLUMNAS.includes(c))));
}
const mediana = a => { if (!a.length) return null; const s = a.map(Number).sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function resumen(filas) {
  return Object.keys(PROPUESTAS).map(p => {
    const t = filas.filter(f => f.propuesta === p), ok = t.filter(f => f.completo === 'sí'), pct = fn => ok.length ? Math.round(100 * ok.filter(fn).length / ok.length) : null, prom = k => ok.length ? +(ok.reduce((s, f) => s + +f[k], 0) / ok.length).toFixed(1) : null;
    const leidos = ok.filter(f => f.error_lectura_corregido !== '');
    return { propuesta: p, n: t.length, completas: t.length ? Math.round(100 * ok.length / t.length) : null, tiempo: mediana(ok.map(f => f.s_neto)), menos2: pct(f => +f.s_neto < 120), tecleo: mediana(ok.map(f => f.s_tecleo)), avisos: prom('avisos'), borrados: prom('borrados'), correo: pct(f => f.correo_bien === 'sí'), perfectos: pct(f => +f.datos_malos === 0), lectura: leidos.length ? Math.round(100 * leidos.filter(f => f.error_lectura_corregido === 'sí').length / leidos.length) : null, facilidad: mediana(ok.filter(f => f.facilidad !== '').map(f => f.facilidad)) };
  });
}
