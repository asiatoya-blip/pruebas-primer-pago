import test from 'node:test';
import assert from 'node:assert/strict';
import { orden, ordenDoc, PROPUESTAS, PERSONAS, COLUMNAS, validar, sugerirCorreo, celular, municipio, tipoVia, interpretarDireccion, clasificar, datosDistintos, aCSV, resumen, frecuencias, equilibrio, decidir, azar, leerFrente, leerReverso, DECISIONES } from './logica.js';
import { limpiar } from './servidor/index.js';

const p = PERSONAS[0], bien = { ...p, medio: 'PSE' }, HOY = new Date(2026, 11, 16);
const fila = x => ({ ...Object.fromEntries(COLUMNAS.map(c => [c, ''])), completo: 'sí', ...x });

test('orden: cada tarea pasa por cada posición', () => {
  for (let i = 0; i < 4; i++) assert.equal(new Set([1, 2, 3, 4].map(n => orden(n)[i])).size, 4);
  for (let i = 0; i < 3; i++) for (const k of 'EFM') assert.equal([1, 2, 3, 4, 5, 6].filter(n => ordenDoc(n)[i] === k).length, 2);
});
test('las cuatro propuestas equilibran las tres decisiones', () => {
  const P = Object.values(PROPUESTAS), r = ['pasos', 'doble', 'abierta'];
  for (const a of r) for (const b of r) if (a !== b) for (const x of [true, false]) for (const y of [true, false]) assert.equal(P.filter(q => q[a] === x && q[b] === y).length, 1);
});
test('todas las personas ficticias son válidas', () => {
  for (const x of PERSONAS) {
    for (const c of ['numero', 'nombres', 'apellidos', 'lugar', 'celular', 'correo', 'fecha', 'direccion']) assert.equal(validar(c, x[c], x, HOY), null, c);
    assert.deepEqual(datosDistintos({ ...x, medio: 'PSE' }, x), {});
  }
});
test('tipo de vía: abreviaturas y errores frecuentes', () => {
  const casos = { Calle: 'calle CLL cl. kll clle Cale kalle callle', Carrera: 'cra KRA cr kr k carr karrera carera Carrrera', Avenida: 'av ave avda Av. abenida avenda', Diagonal: 'dg diag diagnal', Transversal: 'tv transv trasversal tranversal', Circular: 'cir circular', Autopista: 'aut autopsta' };
  for (const [v, l] of Object.entries(casos)) for (const w of l.split(' ')) assert.equal(tipoVia(w), v, w);
  for (const w of ['casa', 'torre', 'x', 'vereda']) assert.equal(tipoVia(w), null, w);
});
test('dirección abierta: se estandariza', () => {
  const casos = {
    'cll 15 13 20': 'Calle 15 # 13 - 20', 'Kll 15 #13-20': 'Calle 15 # 13 - 20', 'cll15#13-20': 'Calle 15 # 13 - 20', 'calle 15 no. 13 - 20': 'Calle 15 # 13 - 20', 'CL 15 N° 13-20': 'Calle 15 # 13 - 20', 'clle 15 numero 13 20': 'Calle 15 # 13 - 20',
    'kra 7a # 12 c - 34': 'Carrera 7A # 12C - 34', 'cra 22 18 45 apto 301': 'Carrera 22 # 18 - 45, apto 301', 'av 6 norte # 23-15': 'Avenida 6 Norte # 23 - 15', 'dg 45 bis # 12-08 sur': 'Diagonal 45 Bis # 12 - 08 Sur', 'carrera 100 con 11 60': 'Carrera 100 # 11 - 60', 'Cra 12 # 26-73, Barrio El Peñón': 'Carrera 12 # 26 - 73, Barrio El Peñón',
  };
  for (const [a, b] of Object.entries(casos)) { assert.equal(interpretarDireccion(a).texto, b, a); assert.equal(interpretarDireccion(b).texto, b, 'estable: ' + b); }
  assert.ok(interpretarDireccion('Vereda La Esperanza km 4').libre);
  assert.equal(interpretarDireccion('15 13 20').falta, 'via');
  assert.equal(interpretarDireccion('calle 15').falta, 'numeros');
  assert.equal(interpretarDireccion('calle 15 1320').falta, 'numeros');
  assert.deepEqual(datosDistintos({ ...bien, abierta: true, direccion: 'kll 15 13 20' }, p), {});
});
test('correo: sugiere dominios mal escritos y respeta los demás', () => {
  assert.equal(sugerirCorreo('laura@gmial.com'), 'laura@gmail.com'); assert.equal(sugerirCorreo('laura@empresa.gov.co'), null);
  assert.equal(validar('correo', 'a@gmial.com', { correoAceptado: 'a@gmial.com' }), null);
});
test('celular: quita +57 y cuenta lo que falta', () => {
  assert.equal(celular('+57 300 010 0247'), '3000100247'); assert.match(validar('celular', '300 123 45').msg, /Faltan 2/); assert.match(validar('celular', '300 123 456').msg, /Falta 1 número/);
});
test('fecha: futura, inexistente e invertida', () => {
  const f = (dia, mes, anio) => validar('fecha', '', { dia, mes, anio }, HOY);
  assert.deepEqual(f('27', '3', '2090').poner, { anio: '1990' }); assert.equal(f('31', '2', '1990').tipo, 'día que no existe');
  assert.deepEqual(f('3', '27', '1990').poner, { dia: '27', mes: '3' }); assert.equal(f('27', '3', '90').tipo, 'año incompleto');
});
test('municipio y apellidos', () => {
  assert.equal(municipio('popayan'), 'Popayán, Cauca'); assert.equal(municipio('Florencia'), undefined);
  for (const a of ['Argüello', 'Muñoz', "D'Costa", 'Ana-María']) assert.equal(validar('apellidos', a), null);
});
test('clasifica el error sin devolver valores', () => {
  assert.equal(clasificar('Arguello Díaz', 'Argüello Díaz'), 'tilde, diéresis o eñe'); assert.equal(clasificar('9871234506', '9871234560'), 'dos caracteres invertidos');
  assert.equal(clasificar('987123456', '9871234560'), 'falta un carácter'); assert.equal(clasificar('98712345600', '9871234560'), 'sobra un carácter'); assert.equal(clasificar('9871234561', '9871234560'), 'un carácter cambiado');
  assert.deepEqual(datosDistintos({ ...bien, apellidos: p.leido, correo: 'x@y.co' }, p), { apellidos: 'tilde, diéresis o eñe', correo: 'dato distinto' });
});
test('resumen, frecuencias y CSV', () => {
  const a = fila({ propuesta: 'A', s_neto: 90, avisos: 2, datos_malos: 0, errores: 'correo~dominio mal escrito~aviso~4|correo~dominio mal escrito~aviso~8' });
  const r = resumen([a, { ...a, s_neto: 130, errores: '' }])[0];
  assert.equal(r.tiempo, 110); assert.equal(r.menos2, 50); assert.deepEqual(frecuencias([a]), [{ campo: 'correo', tipo: 'dominio mal escrito', etapa: 'aviso', veces: 2, s: 6 }]);
  assert.equal(aCSV([a]).split('\r\n').length, 2);
});
test('equilibrio del escaneo', () => {
  const d = (e, f, m) => [['E', e], ['F', f], ['M', m]].map(([propuesta, s_neto]) => fila({ propuesta, s_neto }));
  assert.equal(equilibrio(d(20, 60, 40)).tasa, 50); assert.equal(equilibrio(d(45, 60, 40)).tasa, 0); assert.equal(equilibrio(d(20, 35, 40)).tasa, 100); assert.equal(equilibrio([]), null);
});
test('decide: primero calidad, luego tiempo, y pide 12 personas', () => {
  const s = (n, e, m, maloE = 0) => Array.from({ length: n }, (_, i) => [fila({ sesion: 's' + i, propuesta: 'E', s_neto: e, datos_malos: maloE, facilidad: 6 }), fila({ sesion: 's' + i, propuesta: 'M', s_neto: m, datos_malos: 0, facilidad: 5 })]).flat();
  const doc = f => decidir(f)[0];
  assert.deepEqual([doc(s(12, 20, 40)).gana, doc(s(12, 20, 40)).razon, doc(s(12, 20, 40)).estado], ['Escanear', 'tiempo', 'clara']);
  assert.deepEqual([doc(s(12, 20, 40, 1)).gana, doc(s(12, 20, 40, 1)).razon], ['Escribir a mano', 'calidad']);
  assert.equal(doc(s(5, 20, 40)).estado, 'faltan personas'); assert.equal(decidir([])[0].estado, 'sin datos'); assert.equal(decidir([]).length, DECISIONES.length);
  const mixta = [...s(7, 20, 40), ...s(6, 40, 20).map(f => ({ ...f, sesion: 'x' + f.sesion }))]; assert.equal(doc(mixta).estado, 'dudosa');
  assert.ok(Math.abs(azar(0, 6) - 0.03125) < 1e-9); assert.equal(azar(3, 3), 1);
});
test('interpreta el texto leído, con ruido, y reconoce cuando no pudo', () => {
  assert.deepEqual(leerFrente('DOCUMENTO DE PRUEBA - SIN VALIDEZ\nNúmero\n9.871.234.560 |\nApellidos\nArgüello Díaz _\nNombres\nLaura Marcela'), { numero: '9871234560', apellidos: 'Argüello Díaz', nombres: 'Laura Marcela' });
  assert.equal(leerFrente('Nümero\n9.8Z1\nApelidos\nArg'), null);
  assert.deepEqual(leerReverso('Fecha de nacimiento\n14 de agosfo de 1985\nLugar de expedición\nPitaIito, Huila\n||||'), { dia: '14', mes: '8', anio: '1985', lugar: 'Pitalito, Huila' });
  assert.equal(leerReverso('Fecha\nborroso'), null);
});
test('el servidor solo acepta filas bien formadas', () => {
  const f = fila({ sesion: 'abc123def', participante: 'P001', propuesta: 'A', posicion: 1 });
  assert.ok(limpiar(f)); assert.equal(limpiar({ ...f, otra: 1 }), null); assert.equal(limpiar({ ...f, propuesta: 'Z' }), null); assert.equal(limpiar({ ...f, sesion: '<b>' }), null); assert.equal(limpiar({ ...f, metodo: {} }), null); assert.equal(limpiar({ ...f, errores: 'x'.repeat(4000) }), null); assert.equal(limpiar([]), null);
});
