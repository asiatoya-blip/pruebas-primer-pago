import test from 'node:test';
import assert from 'node:assert/strict';
import { orden, tareas, PROPUESTAS, COLUMNAS, RURAL, validar, sugerirCorreo, celular, municipio, tipoVia, interpretarDireccion, clasificar, aCSV, resumen, frecuencias, escaneo, decidir, azar, leerCodigo, leerMRZ, leerFrente, leerImpreso, unirLectura, referencias, error, valor, MUNICIPIOS, DECISIONES, buscarMunicipio, bloques, practica, mezcla, CODIGO, codigoNuevo, equipos, mejorEquipo, causa, grupos, navegador, metodos, mejorMetodo, SIN_ARCHIVO } from './logica.js';
import { limpiar } from './servidor/index.js';

const HOY = new Date(2026, 11, 16);
const fila = x => ({ ...Object.fromEntries(COLUMNAS.map(c => [c, ''])), completo: 'sí', ...x });

test('orden: cada tarea pasa por cada posición', () => {
  for (let i = 0; i < 4; i++) assert.equal(new Set([1, 2, 3, 4].map(n => orden(n)[i])).size, 4);
  assert.equal([1, 2, 3, 4, 5, 6, 7, 8].filter(n => tareas(n)[0] === 'M').length, 4); for (const t of ['I', 'P', 'M']) assert.equal([1, 2, 3, 4, 5, 6, 7, 8].filter(n => tareas(n).indexOf(t) < 3).length, 4, t);
  for (let n = 1; n <= 8; n++) { assert.equal([...tareas(n)].sort().join(''), 'ABCDIMP'); assert.equal(Math.abs(tareas(n).indexOf('I') - tareas(n).indexOf('P')), 1); }
  assert.equal([1, 2, 3, 4, 5, 6, 7, 8].filter(n => tareas(n).join('').includes('IP')).length, 4);
});
test('las cuatro propuestas equilibran las tres decisiones', () => {
  const P = Object.values(PROPUESTAS), r = ['pasos', 'doble', 'abierta'];
  for (const a of r) for (const b of r) if (a !== b) for (const x of [true, false]) for (const y of [true, false]) assert.equal(P.filter(q => q[a] === x && q[b] === y).length, 1);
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
  assert.equal(validar('direccion', 'Conjunto El Bosque casa 4', { abierta: true, direccionAceptada: 'Conjunto El Bosque casa 4' }), null);
  assert.equal(validar('direccion', '', { via: RURAL, otra: 'Vereda La Esperanza' }), null); assert.ok(validar('direccion', '', { via: RURAL, otra: '' }));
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
});
test('resumen, frecuencias y CSV', () => {
  const a = fila({ propuesta: 'A', s_neto: 90, avisos: 2, datos_malos: 0, errores: 'correo~dominio mal escrito~aviso~4|correo~dominio mal escrito~aviso~8' });
  const r = resumen([a, { ...a, s_neto: 130, errores: '' }])[0];
  assert.equal(r.tiempo, 110); assert.equal(r.menos2, 50); assert.deepEqual(frecuencias([a]), [{ campo: 'correo', tipo: 'dominio mal escrito', etapa: 'aviso', veces: 2, s: 6 }]);
  assert.equal(aCSV([a]).split('\r\n').length, 2);
});
test('escanear frente a escribir, con las fallas que de verdad ocurran', () => {
  const s = (fallos_lectura, s_documento) => fila({ sesion: 'a', propuesta: 'A', via_lectura: 'MRZ', fallos_lectura, s_documento }), m = x => fila({ sesion: 'a', propuesta: 'M', s_documento: x });
  const e = escaneo([s(0, 20), s(0, 20), s(0, 20), s(1, 60), m(40)]); assert.deepEqual([e.bien, e.con, e.mano, e.tasa, e.fallaron], [20, 60, 40, 50, 25]);
  assert.equal(escaneo([s(0, 50), s(1, 60), m(40)]).tasa, 0); assert.equal(escaneo([s(0, 20), m(40)]).tasa, null); assert.equal(escaneo([]).n, 0);
  assert.equal(escaneo([s(0, 20), fila({ sesion: 'a', propuesta: 'B', fallos_lectura: 1, s_documento: 70 }), m(40)]).con, 70);
});
test('decide: primero calidad, luego tiempo, y pide 12 personas', () => {
  const s = (n, e, m, maloE = 0) => Array.from({ length: n }, (_, i) => [fila({ sesion: 's' + i, propuesta: 'A', via_lectura: 'MRZ', fallos_lectura: 0, s_documento: e, datos_malos: maloE, doc_malos: maloE, facilidad: 6 }), fila({ sesion: 's' + i, propuesta: 'M', s_documento: m, datos_malos: 0, doc_malos: 0, facilidad: 5 })]).flat();
  const doc = f => decidir(f)[0];
  assert.deepEqual([doc(s(12, 20, 40)).gana, doc(s(12, 20, 40)).razon, doc(s(12, 20, 40)).estado], ['Escanear', 'tiempo', 'clara']);
  assert.deepEqual([doc(s(12, 20, 40, 1)).gana, doc(s(12, 20, 40, 1)).razon], ['Escribir a mano', 'calidad']);
  assert.equal(doc(s(5, 20, 40)).estado, 'faltan personas'); assert.equal(decidir([])[0].estado, 'sin datos'); assert.equal(decidir([]).length, DECISIONES.length);
  const mixta = [...s(7, 20, 40), ...s(6, 40, 20).map(f => ({ ...f, sesion: 'x' + f.sesion }))]; assert.equal(doc(mixta).estado, 'dudosa');
  assert.ok(Math.abs(azar(0, 6) - 0.03125) < 1e-9); assert.equal(azar(3, 3), 1);
});
// Datos inventados con la estructura de una cédula. Ningún caso viene de un documento real.
const trama = (n, ap1, ap2, no1, no2, sexoFecha, corre = 0) => { const b = new Uint8Array(531), pon = (i, x) => [...x].forEach((c, k) => { b[i + corre + k] = c.charCodeAt(0); }); b.set([48, 51], 0); if (!corre) pon(24, 'PubDSK_1'); pon(40, '12345678'); pon(48, n); pon(58, ap1); pon(81, ap2); pon(104, no1); pon(127, no2); pon(150, sexoFecha); for (let k = 175; k < 531; k++) b[k] = k % 256; return b; };
test('código de barras de la cédula amarilla', () => {
  assert.deepEqual(leerCodigo(trama('9871234560', 'ARGUELLO', 'DIAZ', 'LAURA', 'MARCELA', '0F1990032744001 0O+')), { numero: '9871234560', apellidos: 'ARGUELLO DIAZ', nombres: 'LAURA MARCELA', dia: '27', mes: '3', anio: '1990' });
  const u = leerCodigo(trama('0012345678', 'DE LA OSSA', 'MU\u00d1OZ', 'JOSE', '', '0M1962020144001 0AB-')); assert.deepEqual([u.numero, u.apellidos, u.nombres], ['12345678', 'DE LA OSSA MU\u00d1OZ', 'JOSE']);
  assert.equal(leerCodigo(trama('9871234560', 'ARGUELLO', 'DIAZ', 'LAURA', '', '0F1990032744001', 1)).numero, '9871234560');
  assert.equal(leerCodigo(new Uint8Array(531)), null); assert.equal(leerCodigo(trama('9871234560', 'ARGUELLO', 'DIAZ', 'LAURA', '', '0F1990993344001')), null);
});
test('MRZ de la cédula digital', () => {
  const m = 'ICCOL0000000010<<<<<<<<<<<<<<<\n9003277F3001011COL9871234560<8\nARGUELLO<DIAZ<<LAURA<MARCELA<<';
  assert.deepEqual(leerMRZ(m), { numero: '9871234560', apellidos: 'ARGUELLO DIAZ', nombres: 'LAURA MARCELA', dia: '27', mes: '3', anio: '1990' });
  assert.equal(leerMRZ(m.replace('9003277', '90O3277')).numero, '9871234560'); assert.equal(leerMRZ(m.replace('9003277', '9003272')), null);
});
test('texto impreso: las dos cédulas', () => {
  const am = leerFrente('REPUBLICA DE COLOMBIA\nCEDULA DE CIUDADANIA\nNUMERO 9.871.234.560\nARGÜELLO DIAZ\nAPELLIDOS\nLAURA MARCELA\nNOMBRES'); assert.deepEqual(am, { numero: '9871234560', apellidos: 'ARGÜELLO DIAZ', nombres: 'LAURA MARCELA' });
  assert.equal(leerFrente('NUIP 9.871.234.560\nApellidos\nARGÜELLO DÍAZ\nNombres\nLAURA MARCELA').apellidos, 'ARGÜELLO DÍAZ');
  assert.equal(leerImpreso('FECHA DE NACIMIENTO 27-MAR-1990\nFLORENCIA\n(CAQUETA)\nLUGAR DE NACIMIENTO\n12-ABR-2008 POPAYAN\nFECHA Y LUGAR DE EXPEDICION').lugar, 'Popayán, Cauca');
  assert.equal(leerImpreso('27-MAR-1990\n12-ABR-2008 FLORENCIA').lugar, 'Florencia'); // hay dos: la persona elige
  assert.equal(leerImpreso('Fecha de nacimiento 27 MAR 1990\nFecha y lugar de expedición\n12 ABR 2021, BOGOTA D.C.').lugar, 'Bogotá, D. C.');
});
test('une las lecturas y pide solo la cara que falta', () => {
  const c = leerCodigo(trama('9871234560', 'ARGUELLO', 'DIAZ', 'LAURA', 'MARCELA', '0F1990032744001'));
  const u = unirLectura(c, '', '27-MAR-1990\n12-ABR-2008 POPAYAN'); assert.equal(u.fuente, 'código de barras'); assert.equal(u.datos.lugar, 'Popayán, Cauca'); assert.equal(u.datos.nombres, 'Laura Marcela');
  assert.deepEqual(unirLectura(null, '', '').repetir, [0, 1]); assert.deepEqual(unirLectura(null, 'NUIP 9.871.234.560\nApellidos\nDIAZ\nNombres\nLAURA', '').repetir, [1]);
});
test('la referencia sale de la cédula, de la coincidencia o de lo que confirma la persona', () => {
  const d = { numero: '9871234560', nombres: 'Laura Marcela', apellidos: 'Muñoz Díaz', dia: '27', mes: '3', anio: '1990', lugar: 'Popayán, Cauca', celular: '300 010 0247', correo: 'Ana@gmail.com', abierta: true, direccion: 'cll 15 13 20' };
  const v = (x, o) => ({ final: { ...d, ...x }, ...o }), casillas = { abierta: false, via: 'Calle', via1: '15', via2: '13', placa: '20' };
  const { ref, dudas } = referencias([v({}), v({ correo: 'ana@gmail.com', apellidos: 'MUÑOZ DIAZ' }), v({ ...casillas, celular: '+57 3000100247' })]); assert.deepEqual(dudas, []);
  assert.equal(error('direccion', { ...d, ...casillas }, ref), null); assert.equal(error('direccion', { ...d, ...casillas, placa: '21' }, ref), 'un carácter cambiado');
  assert.equal(error('correo', { correo: 'ANA@gmail.com' }, ref), null); assert.equal(error('correo', { correo: 'ana@gmial.com' }, ref), 'dos caracteres invertidos');
  assert.equal(error('apellidos', { apellidos: 'Munoz Diaz' }, ref), 'tilde, diéresis o eñe'); assert.equal(error('fecha', { dia: '27', mes: '03', anio: '1990' }, ref), null);
  // El lector se equivoca igual en cuatro escaneos: no gana por mayoría.
  const mal = [v({}), ...Array(4).fill(v({ apellidos: 'Muñozz Díaz' }))], r = referencias(mal); assert.equal(r.ref.apellidos, undefined); assert.deepEqual(r.dudas, [{ c: 'apellidos', opciones: ['Muñoz Díaz', 'Muñozz Díaz'] }]);
  assert.equal(error('apellidos', { apellidos: 'Muñozz Díaz' }, r.ref), undefined); assert.equal(error('apellidos', { apellidos: 'Muñozz Díaz' }, referencias(mal, { apellidos: 'Muñoz Díaz' }).ref), 'sobra un carácter');
  assert.equal(referencias([v({ numero: '1' }, { fuente: 'código de barras', leidos: d }), v({ numero: '2' })]).ref.numero, '9871234560');
  assert.equal(valor({ abierta: false, via: RURAL, otra: 'Vereda La Unión ' }, 'direccion'), valor({ abierta: true, direccion: 'vereda la union' }, 'direccion'));
});
test('cédula digital: la MRZ corrige un nombre mal leído en el frente', () => {
  const m = 'ICCOL0000000010<<<<<<<<<<<<<<<\n9003277F3001011COL9871234560<8\nARGUELLO<DIAZ<<LAURA<MARCELA<<', f = a => `NUIP 9.871.234.560\nApellidos\n${a}\nNombres\nLAURA MARCELA`;
  assert.equal(unirLectura(null, f('ARGÜELLO DÍAZ'), m).datos.apellidos, 'Argüello Díaz'); assert.equal(unirLectura(null, f('ARGÚUELLO DÍAZ'), m).datos.apellidos, 'Arguello Diaz');
  assert.equal(unirLectura(null, f('ARGÚUELLO DÍAZ') + '\n27 MAR 1990', m.replace('9003277', '92003277')).datos.apellidos, 'Arguello Diaz');
});
test('municipios oficiales y nombres cortos', () => {
  assert.equal(MUNICIPIOS.length, 1122); assert.equal(municipio('cucuta'), 'San José de Cúcuta, Norte de Santander'); assert.equal(municipio('Bogotá D.C'), 'Bogotá, D. C.'); assert.equal(municipio('tumaco'), 'San Andrés de Tumaco, Nariño');
});
test('el servidor solo acepta filas bien formadas', () => {
  const f = fila({ sesion: 'abc123def', participante: 'K7M2QX', propuesta: 'A', posicion: 1 });
  assert.ok(limpiar(f)); assert.match(codigoNuevo(), CODIGO); for (const participante of ['', '=1+1', '<b>A</b>', 'Ana Díaz', 5]) assert.equal(limpiar({ ...f, participante }), null); assert.equal(limpiar({ ...f, otra: 1 }), null); assert.equal(limpiar({ ...f, propuesta: 'Z' }), null); assert.ok(limpiar({ ...f, propuesta: 'P', archivo: 'Ya lo tenía' })); assert.equal(limpiar({ ...f, sesion: '<b>' }), null); assert.equal(limpiar({ ...f, metodo: {} }), null); assert.equal(limpiar({ ...f, errores: 'x'.repeat(4000) }), null); assert.equal(limpiar([]), null);
});
test('lugar de expedición: saca el municipio de un texto con ruido y nunca lo inventa', () => {
  const b = t => buscarMunicipio(t);
  for (const t of ['me paso SOPO exp', 'S0PÓ', 'SOPO.', '. SOPO EXPEDICION']) assert.deepEqual(b(t), ['Sopó, Cundinamarca']);
  assert.deepEqual(b('BOGOTA D.C.'), ['Bogotá, D. C.']); assert.deepEqual(b('SAN VICENTE DEL CAGUAN'), ['San Vicente del Caguán, Caquetá']); assert.deepEqual(b('Soacna'), ['Soacha, Cundinamarca']);
  assert.equal(b('FLORENCIA').length, 2); assert.deepEqual(b('xx ee qq'), []); assert.deepEqual(b(''), []);
  // Sin leer bien la fecha, el rótulo dice dónde está. Nunca se toma el lugar de nacimiento.
  assert.equal(leerImpreso('FECHA DE NACIMIENTO 27-MAR-1990\nPOPAYAN\n(CAUCA)\nLUGAR DE NACIMIENTO\nl2-A8R-2008 me paso SOPO\nFECHA Y LUGAR DE EXPEDICI0N').lugar, 'Sopó, Cundinamarca');
  assert.equal(leerImpreso('FECHA DE NACIMIENTO 27-MAR-1990\nPOPAYAN\n(CAUCA)\nLUGAR DE NACIMIENTO').lugar, undefined);
  assert.equal(leerImpreso('27-MAR-1990\nFLORENCIA\n(CAQUETA)\nLUGAR DE NACIMIENTO\n12-ABR-2008 FLORENCIA').lugar, 'Florencia, Caquetá');
  // Un nombre a medias no se completa por su cuenta.
  assert.equal(municipio('San Vicente'), undefined); assert.deepEqual(validar('lugar', 'cartagena').opciones.map(x => x[0]), ['Cartagena de Indias, Bolívar', 'Cartagena del Chairá, Caquetá']); assert.ok(!leerImpreso('27-MAR-1990\n12-ABR-2008 SAN VICENTE').lugar);
  assert.deepEqual(validar('lugar', 'florencia').opciones.map(x => x[0]), ['Florencia, Caquetá', 'Florencia, Cauca']); assert.equal(validar('lugar', 'Popayn').opciones[0][0], 'Popayán, Cauca'); assert.equal(validar('lugar', 'Sopó, Cundinamarca'), null);
});
test('mide por bloque y por propuesta', () => {
  const f = (sesion, participante, propuesta, mas) => fila({ sesion, participante, propuesta, s_neto: 100, s_documento: 40, s_celular: 5, s_correo: 10, s_correo2: 0, s_direccion: 15, datos_malos: 0, doc_malos: 0, ...mas });
  const b = bloques([f('a', 'Ana', 'A')])[0]; assert.deepEqual(b.partes, [40, 5, 10, 15, 30]); assert.equal(bloques([])[0].total, null);
  const l = [f('a', 'Ana Díaz', 'A'), f('a', 'Ana Díaz', 'B', { avisos_direccion: 1, prefiere_direccion: 'Campo abierto' }), f('b', 'x', 'A'), f('b', 'x', 'B')], d = decidir(l).find(x => x.id === 'direccion');
  assert.equal(d.personas, 2); assert.equal(d.b.avisos, 50); assert.equal(d.a.votos, 1); assert.deepEqual([d.gana, d.razon], ['Campo abierto', 'preferencia']);
  const g = (p, c, dd) => mezcla([{ id: 'pasos', gana: p }, { id: 'correo', gana: c }, { id: 'direccion', gana: dd }]);
  assert.equal(g('Una página', 'Una vez', 'Campo abierto'), 'A'); assert.equal(g('Una página', 'Dos veces', 'Campo abierto'), null); assert.equal(g('Una página', null, 'Casillas'), undefined);
  assert.deepEqual(practica([f('a', 'Ana', 'B', { posicion: 3, s_neto: 50 }), f('a', 'Ana', 'A', { posicion: 2, s_neto: 90 })]), [90, 50, null, null]);
});
test('celular o computador: éxito con la cámara, fallas y causa', () => {
  const f = (sesion, dispositivo, mas) => fila({ sesion, dispositivo, propuesta: 'A', metodo: 'escanear', via_lectura: 'código de barras', fallos_lectura: 0, s_documento: 20, s_neto: 60, resolucion: '1280x720', esc_enfoque: 2, ...mas });
  const E = equipos([f('a', 'celular'), f('b', 'celular'), f('c', 'computador', { fallos_lectura: 1, fallas_escaneo: 'Reverso: imagen borrosa', facil_escaneo: 3 }), f('d', 'computador', { metodo: 'imagenes', fallos_lectura: 1, fallas_escaneo: 'Cámara: permiso negado|Reverso: imagen borrosa' })]);
  assert.deepEqual([E[0].primera, E[0].logro, E[1].primera, E[1].logro], [100, 100, 0, 50]); assert.deepEqual(E[1].fallas, [['Reverso: imagen borrosa', 2], ['Cámara: permiso negado', 1]]); assert.equal(E[1].facil, 3);
  assert.deepEqual(mejorEquipo(E), { gana: 'celular', razon: 'primera', faltan: true }); assert.equal(mejorEquipo(equipos([f('a', 'celular')])), null); assert.equal(mejorEquipo(equipos([f('a', 'celular'), f('b', 'computador', { s_documento: 40 })])).razon, 'tiempo');
  assert.equal(causa({ enfoque: 3000, luz: 900 }, '1920x1080'), 'imagen borrosa'); assert.equal(causa({ encuadre: 9000 }, '1280x720'), 'cámara de baja resolución'); assert.equal(causa({}, '2160x3840'), 'sin causa clara');
});
test('cámara, fotos, PDF o a mano: logro, archivo y color', () => {
  const f = (sesion, propuesta, mas) => fila({ sesion, propuesta, fallos_lectura: 0, via_lectura: 'MRZ', doc_malos: 0, s_documento: 30, ...mas });
  const l = [f('a', 'A', { metodo: 'mano', via_lectura: '', fallos_lectura: 1, fallas_escaneo: 'Ambos lados: reflejo', s_documento: 70, facil_escaneo: 1 }), f('a', 'M', { metodo: 'mano', via_lectura: '', fallos_lectura: '', s_documento: 25 }),
    f('a', 'I', { metodo: 'imagenes', archivo: 'Ya lo tenía', archivo_color: 'color', s_documento: 20 }), f('a', 'P', { metodo: 'pdf', archivo: 'Lo preparé para esta prueba', archivo_color: 'blanco y negro', s_documento: 12, prefiere_documento: 'Subir un PDF' }),
    f('b', 'P', { metodo: 'pdf', archivo: 'Ya lo tenía', archivo_color: 'color', fallas_archivo: 'PDF con clave' }), f('b', 'I', { completo: 'no', archivo: SIN_ARCHIVO, fallos_lectura: '', via_lectura: '', metodo: 'ninguno' })];
  const [c, i, p, m] = metodos(l); assert.deepEqual([c, i, p, m].map(x => [x.personas, x.primera, x.logro]), [[1, 0, 0], [1, 100, 100], [2, 50, 100], [1, 100, 100]]);
  assert.deepEqual(i.archivo, [1, 0, 1]); assert.deepEqual(p.color, [[1, 100], [1, 100]]); assert.equal(p.votos, 1); assert.deepEqual(p.fallas, [['PDF con clave', 1]]); assert.equal(c.facil, 1);
  assert.deepEqual([mejorMetodo([c, i, p, m]).nombre, mejorMetodo([c, i, p, m]).faltan], ['Fotos', true]); assert.equal(mejorMetodo(metodos([])), null); assert.equal(equipos([f('b', 'I', { dispositivo: 'computador', completo: 'no', archivo: SIN_ARCHIVO })])[1].sinTerminar, 0);
});
test('grupos de personas: cada sesión entra completa y lo anterior queda sin dato', () => {
  const f = (sesion, mas) => fila({ sesion, propuesta: 'A', metodo: 'escanear', via_lectura: 'MRZ', fallos_lectura: 0, s_documento: 20, s_neto: 60, datos_malos: 0, ...mas });
  const G = Object.fromEntries(grupos([f('a', { edad: '18 a 29', letra: 100, navegador: 'Chrome' }), f('a', { edad: '18 a 29', cedula: 'digital', s_neto: 80 }), f('a', { propuesta: 'M', edad: '18 a 29', fallos_lectura: '' }), f('b', { edad: '60 o más', letra: 130, navegador: 'Dentro de Facebook', fallos_lectura: 1, datos_malos: 2 }), f('c', { edad: 'Prefiero no decir' }), f('d', {})]).map(g => [g.id, g]));
  assert.deepEqual(G.edad.grupos.map(x => [x.personas, x.primera, x.total, x.malos]), [[1, 100, 70, 0], [1, 0, 60, 100]]); assert.equal(G.edad.sinDato, 2);
  assert.deepEqual([G.cedula.grupos[1].personas, G.cedula.grupos[1].escaneos, G.cedula.sinDato], [1, 2, 3]); assert.deepEqual(G.letra.grupos.map(x => x.personas), [1, 1]); assert.deepEqual(G.navegador.grupos.map(x => x.personas), [1, 1]); assert.equal(G.ayuda.sinDato, 4);
});
test('navegador: distingue si la página se abrió dentro de otra aplicación', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', an = 'Mozilla/5.0 (Linux; Android 14; SM-A155M', ch = ' AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36';
  for (const [ua, n] of [[ios + ' Version/18.0 Mobile/15E148 Safari/604.1', 'Safari'], [ios + ' CriOS/140.0 Mobile/15E148 Safari/604.1', 'Chrome'], [ios + ' Mobile/15E148', 'Dentro de otra aplicación'], [ios + ' Mobile/15E148 Instagram 300.0', 'Dentro de Instagram'], [an + '; wv)' + ch + ' [FB_IAB/FB4A;]', 'Dentro de Facebook'], [an + '; wv)' + ch, 'Dentro de otra aplicación'], [an + ')' + ch, 'Chrome'], [an + ') SamsungBrowser/25.0 Chrome/121.0', 'Samsung'], ['Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36 Edg/140.0', 'Edge'], ['', 'Otro']]) assert.equal(navegador(ua), n);
});
test('orden de las formas: puesto promedio por persona', () => {
  const f = (sesion, orden_documento) => fila({ sesion, propuesta: 'M', fallos_lectura: '', orden_documento, prefiere_documento: orden_documento.split(' > ')[0] });
  const M = metodos([f('a', 'Subir un PDF > Subir fotos > Escribir a mano > Escanear'), f('a', 'Subir un PDF > Subir fotos > Escribir a mano > Escanear'), f('b', 'Subir fotos > Subir un PDF > Escanear > Escribir a mano')]);
  assert.deepEqual(M.map(m => m.puesto), [3.5, 1.5, 1.5, 3.5]); assert.equal(M[0].ordenaron, 2); assert.equal(M[2].votos, 1);
  assert.equal(metodos([fila({ sesion: 'c', propuesta: 'M', prefiere_documento: 'Escanear' })])[0].puesto, null);
});
test('direcciones complejas de varias ciudades', async () => {
  const { default: casos } = await import('./direcciones.prueba.js'); const { LISTA_VIAS } = await import('./logica.js');
  for (const [a, b] of casos) {
    const r = interpretarDireccion(a);
    if (b === null) assert.ok(r.falta, `${a}: no se debe adivinar`);
    else if (b === 'igual') assert.deepEqual([r.libre, r.texto], [true, a]);
    else if (r.libre) assert.equal(r.texto, b, a);
    else {
      assert.equal(r.texto, b, a); assert.equal(interpretarDireccion(b).texto, b, 'estable: ' + b);
      assert.doesNotMatch(r.escrita, /\d/, 'solo se guarda la abreviatura');
      // La misma dirección en casillas es válida y cuenta como el mismo dato.
      const casillas = { via: r.via, via1: r.via1.toLowerCase(), via2: r.via2, placa: r.placa };
      assert.ok(LISTA_VIAS.includes(r.via)); assert.equal(validar('direccion', '', casillas), null, b); assert.equal(valor(casillas, 'direccion'), valor({ abierta: true, direccion: a }, 'direccion'), b);
    }
  }
  assert.equal(interpretarDireccion('Av. Kr 24 # 72 10').escrita, 'av kr'); assert.ok(validar('direccion', '', { via: 'Calle', via1: '', via2: '12', placa: '3' })); assert.equal(valor({ via: 'Rural u otra', otra: 'Vereda X' }, 'direccion'), 'vereda x');
});
