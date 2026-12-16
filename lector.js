// Lee la cédula en el mismo equipo, con librerías servidas desde este sitio.
// Ni la foto ni los datos salen de aquí: la política de seguridad de index.html impide enviarlos a otro lugar.
import { leerCodigo, unirLectura } from './logica.js?v=20261216b';

const DE = r => new URL(r, import.meta.url).href;
let texto = null, barras = null;
// Se carga antes de empezar la tarea, para que la descarga no cuente en el tiempo de la persona.
export function prepararLector() {
  texto ??= import('./lib/tesseract/tesseract.esm.min.js')
    .then(m => (m.createWorker || m.default.createWorker)('spa', 1, { workerPath: DE('lib/tesseract/worker.min.js'), corePath: DE('lib/tesseract'), langPath: DE('lib/tesseract'), workerBlobURL: false }))
    .catch(e => { texto = null; throw e; });
  barras ??= import('./lib/zxing/reader/index.js')
    .then(async m => { await m.prepareZXingModule({ overrides: { locateFile: () => DE('lib/zxing/zxing_reader.wasm') }, fireImmediately: true }); return m; })
    .catch(e => { barras = null; throw e; });
  return Promise.all([texto, barras]);
}
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
export async function desdeArchivo(archivo) {
  const b = await createImageBitmap(archivo), e = Math.min(1, 3200 / Math.max(b.width, b.height)), c = lienzo(b.width * e, b.height * e);
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
}
// El código tiene renglones muy delgados: con más de un grado de inclinación no se lee. Se prueba enderezando de a dos grados.
export const GIROS = [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10];
export async function buscarCodigo(imagen, giros = GIROS) {
  const m = await (await prepararLector())[1], e = Math.min(2, 2000 / imagen.width), c = lienzo(imagen.width * e, imagen.height * e), x = c.getContext('2d', { willReadFrequently: true });
  for (const g of giros) {
    x.setTransform(1, 0, 0, 1, c.width / 2, c.height / 2); x.rotate(g * Math.PI / 180); x.drawImage(imagen, -c.width / 2, -c.height / 2, c.width, c.height);
    for (const r of await m.readBarcodes(x.getImageData(0, 0, c.width, c.height), { formats: ['PDF417'], tryHarder: true, maxNumberOfSymbols: 1 })) { const d = leerCodigo(r.bytes); r.bytes.fill(0); if (d) return d; }
  }
  return null;
}
async function leerTexto(imagen, desde = 0) {
  const alto = imagen.height * (1 - desde), e = Math.min(1, 1700 / imagen.width), c = lienzo(imagen.width * e, alto * e), x = c.getContext('2d');
  x.filter = 'grayscale(1) contrast(1.25)'; x.drawImage(imagen, 0, imagen.height * desde, imagen.width, alto, 0, 0, c.width, c.height);
  const t = (await prepararLector())[0];
  if (!desde) return (await t.recognize(c)).data.text;
  // Franja de abajo del reverso: en la cédula digital solo tiene mayúsculas, números y «<».
  await t.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<', tessedit_pageseg_mode: '6' });
  try { return (await t.recognize(c)).data.text; } finally { await t.setParameters({ tessedit_char_whitelist: '', tessedit_pageseg_mode: '3' }); }
}
// `previo` conserva lo leído de la cara que sí sirvió, para no pedirla otra vez.
export async function leerCedula(fotos, codigoVivo, previo) {
  previo.codigo ??= codigoVivo || (fotos[1] && await buscarCodigo(fotos[1]).catch(() => null)) || undefined;
  for (const i of [0, 1]) previo[i] ??= fotos[i] ? await leerTexto(fotos[i]).catch(() => '') : '';
  if (!previo.codigo && fotos[1]) previo[1] += '\n' + await leerTexto(fotos[1], .55).catch(() => '');
  const r = unirLectura(previo.codigo || null, previo[0], previo[1]);
  r.repetir.forEach(i => { previo[i] = undefined; });
  return r;
}
