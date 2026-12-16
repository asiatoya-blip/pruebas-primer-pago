// Lee la cédula en el mismo equipo, con librerías servidas desde este sitio.
// Ni la foto ni los datos salen de aquí: la política de seguridad de index.html impide enviarlos a otro lugar.
import { leerImpreso, unirLectura } from './logica.js?v=20261216d';

const DE = r => new URL(r, import.meta.url).href;
let texto = null, barras = null;
// Se carga antes de empezar la tarea, para que la descarga no cuente en el tiempo de la persona.
export function prepararLector() {
  texto ??= import('./lib/tesseract/tesseract.esm.min.js')
    .then(m => (m.createWorker || m.default.createWorker)('spa', 1, { workerPath: DE('lib/tesseract/worker.min.js'), corePath: DE('lib/tesseract'), langPath: DE('lib/tesseract'), workerBlobURL: false }))
    .catch(e => { texto = null; throw e; });
  barras ??= new Promise((bien, mal) => {
    const w = new Worker(DE('barras.js?v=20261216d'), { type: 'module' }), espera = new Map(); let n = 0;
    w.onerror = mal;
    w.onmessage = ({ data: d }) => { if ('listo' in d) { if (d.listo) bien(imagen => new Promise(x => { espera.set(++n, x); w.postMessage({ id: n, imagen }, [imagen.data.buffer]); })); else mal(); } else { espera.get(d.id)?.(d.datos); espera.delete(d.id); } };
  }).catch(e => { barras = null; throw e; });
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
  const decodificar = (await prepararLector())[1], e = Math.min(2, 2000 / imagen.width), c = lienzo(imagen.width * e, imagen.height * e), x = c.getContext('2d', { willReadFrequently: true });
  for (const g of giros) {
    x.setTransform(1, 0, 0, 1, c.width / 2, c.height / 2); x.rotate(g * Math.PI / 180); x.drawImage(imagen, -c.width / 2, -c.height / 2, c.width, c.height);
    const d = await decodificar(x.getImageData(0, 0, c.width, c.height)); if (d) return d;
  }
  return null;
}
const MRZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<';
// `zona` recorta [x, y, ancho, alto] de 0 a 1 y lee ese bloque más grande. `letras` limita los caracteres posibles.
export async function leerTexto(imagen, zona, letras = '') {
  const [zx, zy, zw, zh] = zona || [0, 0, 1, 1], w = imagen.width * zw, h = imagen.height * zh, e = Math.min(zona ? 2 : 1, 1700 / w), c = lienzo(w * e, h * e), x = c.getContext('2d');
  x.filter = 'grayscale(1) contrast(1.25)'; x.drawImage(imagen, imagen.width * zx, imagen.height * zy, w, h, 0, 0, c.width, c.height);
  const t = (await prepararLector())[0];
  if (!zona) return (await t.recognize(c)).data.text;
  await t.setParameters({ tessedit_char_whitelist: letras, tessedit_pageseg_mode: '6' });
  try { return (await t.recognize(c)).data.text; } finally { await t.setParameters({ tessedit_char_whitelist: '', tessedit_pageseg_mode: '3' }); }
}
// `previo` conserva lo leído de la cara que sí sirvió, para no pedirla otra vez. El frente puede venir leyéndose desde que se tomó la foto.
export async function leerCedula(fotos, codigoVivo, previo) {
  previo.codigo ??= codigoVivo || (fotos[1] && await buscarCodigo(fotos[1]).catch(() => null)) || undefined;
  for (const i of [0, 1]) previo[i] = await (previo[i] ?? (fotos[i] ? leerTexto(fotos[i]).catch(() => '') : ''));
  if (!previo.codigo && fotos[1]) previo[1] += '\n' + await leerTexto(fotos[1], [0, .55, 1, .45], MRZ).catch(() => '');
  // Si el lugar de expedición no salió, se lee otra vez y más grande la franja donde va impreso en la cédula amarilla.
  if (previo.codigo && fotos[1] && !leerImpreso(previo[1]).lugar) for (const zona of [[.25, .25, .75, .45], [0, .3, 1, .3]]) { previo[1] += '\n' + await leerTexto(fotos[1], zona).catch(() => ''); if (leerImpreso(previo[1]).lugar) break; }
  const r = unirLectura(previo.codigo || null, previo[0], previo[1]);
  r.repetir.forEach(i => { previo[i] = undefined; });
  return r;
}
