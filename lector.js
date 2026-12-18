// Lee la cédula en el mismo equipo, con librerías servidas desde este sitio.
// Ni la foto ni los datos salen de aquí: la política de seguridad de index.html impide enviarlos a otro lugar.
import { leerImpreso, leerMRZ, unirLectura } from './logica.js?v=20261218a';

const DE = r => new URL(r, import.meta.url).href;
let texto = null, barras = null;
// Se carga antes de empezar la tarea, para que la descarga no cuente en el tiempo de la persona.
export function prepararLector() {
  texto ??= import('./lib/tesseract/tesseract.esm.min.js')
    .then(m => (m.createWorker || m.default.createWorker)('spa', 1, { workerPath: DE('lib/tesseract/worker.min.js'), corePath: DE('lib/tesseract'), langPath: DE('lib/tesseract'), workerBlobURL: false }))
    .catch(e => { texto = null; throw e; });
  barras ??= new Promise((bien, mal) => {
    const w = new Worker(DE('barras.js?v=20261218a'), { type: 'module' }), espera = new Map(); let n = 0;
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
// `zona` recorta [x, y, ancho, alto] de 0 a 1 y lee ese bloque más grande. `letras` limita los caracteres posibles. `umbral` 2 separa mejor la letra del fondo cuando la copia quedó despareja.
export async function leerTexto(imagen, zona, letras = '', umbral = '0') {
  const [zx, zy, zw, zh] = zona || [0, 0, 1, 1], w = imagen.width * zw, h = imagen.height * zh, e = Math.min(zona ? 2 : 1, 1700 / w), c = lienzo(w * e, h * e), x = c.getContext('2d');
  x.filter = 'grayscale(1) contrast(1.25)'; x.drawImage(imagen, imagen.width * zx, imagen.height * zy, w, h, 0, 0, c.width, c.height);
  const t = (await prepararLector())[0];
  if (!zona) { if (umbral !== '0') await t.setParameters({ thresholding_method: umbral }); try { return (await t.recognize(c)).data.text; } finally { if (umbral !== '0') await t.setParameters({ thresholding_method: '0' }); } }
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

// ---------- Archivos: fotos y PDF ----------
let pdf = null;
export const prepararPdf = () => pdf ??= import('./lib/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = DE('lib/pdfjs/pdf.worker.min.mjs'); return m; }).catch(e => { pdf = null; throw e; });
// Dibuja las primeras hojas a 300 puntos por pulgada. Lanza «con clave» o «no es un PDF» para poder explicarlo.
export async function abrirPdf(archivos) {
  const m = await prepararPdf(), hojas = [];
  for (const a of archivos) {
    const tarea = m.getDocument({ data: await a.arrayBuffer(), wasmUrl: DE('lib/pdfjs/'), disableFontFace: true });
    try {
      const d = await tarea.promise;
      for (let n = 1; n <= d.numPages && hojas.length < 4; n++) {
        const p = await d.getPage(n), u = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: Math.min(300 / 72, 3600 / Math.max(u.width, u.height)) }), c = lienzo(v.width, v.height);
        await p.render({ canvas: c, viewport: v }).promise; hojas.push(c);
      }
    } catch (e) { throw Error(e?.name === 'PasswordException' ? 'con clave' : 'no es un PDF'); } finally { tarea.destroy(); }
  }
  return hojas;
}
const girar = (o, grados) => { const r = grados % 180 !== 0, c = lienzo(r ? o.height : o.width, r ? o.width : o.height), x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(grados * Math.PI / 180); x.drawImage(o, -o.width / 2, -o.height / 2); return c; };
// Reduce a la mitad varias veces: de un solo golpe, el navegador se salta los bordes finos.
function pequena(o, lado) {
  const e = lado / Math.max(o.width, o.height), w = Math.round(o.width * e), h = Math.round(o.height * e); let pasos = 0; while (w << pasos + 1 < o.width) pasos++;
  for (; ; pasos--) { const c = lienzo(w << pasos, h << pasos), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(o, 0, 0, c.width, c.height); if (!pasos) return x.getImageData(0, 0, w, h); o = c; }
}
export function enGrises(o) { const { data: d } = pequena(o, 200); let n = 0; for (let i = 0; i < d.length; i += 4) n += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 30; return n < d.length / 4 * .01; }
// Busca cédulas dentro de una hoja blanca: junta las manchas cercanas y deja las que tienen forma de tarjeta. Si la imagen ya es la cédula, o no hay hoja blanca, devuelve la imagen completa.
export function recortes(o) {
  const forma = o.width / o.height; if (Math.abs(Math.max(forma, 1 / forma) - 1.586) < .09) return [o];
  const { data: d, width: w, height: h } = pequena(o, 300), R = 4, luz = new Uint8Array(w * h), cuenta = new Uint32Array(256);
  for (let i = 0; i < w * h; i++) cuenta[luz[i] = (d[4 * i] * 3 + d[4 * i + 1] * 6 + d[4 * i + 2]) / 10 | 0]++;
  let papel = 255; for (let n = 0; papel > 0 && n < w * h * .2; papel--) n += cuenta[papel];
  const tinta = new Uint8Array(w * h), borde = 3;
  for (let y = borde; y < h - borde; y++) for (let x = borde; x < w - borde; x++) if (luz[y * w + x] < papel - 14) for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R); j++) tinta.fill(1, j * w + Math.max(0, x - R), j * w + Math.min(w, x + R + 1));
  const l = [];
  for (let i = 0; i < w * h; i++) {
    if (!tinta[i]) continue;
    let x0 = w, x1 = 0, y0 = h, y1 = 0; const pila = [i]; tinta[i] = 0;
    while (pila.length) { const k = pila.pop(), x = k % w, y = (k - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const v of [x > 0 && k - 1, x < w - 1 && k + 1, y > 0 && k - w, y < h - 1 && k + w]) if (v !== false && tinta[v]) { tinta[v] = 0; pila.push(v); } }
    const a = x1 - x0 + 1 - 2 * R, b = y1 - y0 + 1 - 2 * R, f = a / b, caja = (x, y, an, al) => l.push([x, y, an, al]);
    if (a * b < w * h * .04 || a * b > w * h * .9) continue;
    if (f > .66 && f < .95) { caja(x0 + R, y0 + R, a, b / 2); caja(x0 + R, y0 + R + b / 2, a, b / 2); } // las dos caras pegadas, una sobre otra
    else if (f > 2.6 && f < 4) { caja(x0 + R, y0 + R, a / 2, b); caja(x0 + R + a / 2, y0 + R, a / 2, b); }
    else if (Math.max(f, 1 / f) > 1.25 && Math.max(f, 1 / f) < 2) caja(x0 + R, y0 + R, a, b);
  }
  if (!l.length || l.length > 4) return [o];
  const e = o.width / w, m = 3;
  return l.map(([x, y, a, b]) => { const c = lienzo((a + 2 * m) * e, (b + 2 * m) * e); const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); q.drawImage(o, -(x - m) * e, -(y - m) * e); return c; });
}
const FRENTE = [/apell/i, /nombre/i, /nuip/i, /ciudadan/i, /numero/i], REVERSO = /nacimiento|expedici|registrador|estatura|<<|lugar/i;
const puntos = t => FRENTE.filter(r => r.test(t)).length;
// Lee una cédula en fotos o en las hojas de un PDF, sin importar el orden de los lados, si vienen juntos, acostados o al revés.
export async function leerArchivos(hojas) {
  const trozos = hojas.flatMap(recortes), enteras = trozos.every((t, i) => t === hojas[i]), grises = hojas.every(enGrises);
  let r = null;
  for (const l of enteras ? [trozos] : [trozos, hojas]) { // si el recorte no sirvió, se lee la hoja completa
    const caras = [];
    for (let c of l.slice(0, 4)) {
      let mejor = null;
      for (const g of c.height > c.width ? [90, 270, 0] : [0, 180]) {
        const i = g ? girar(c, g) : c, t = await leerTexto(i).catch(() => ''), p = puntos(t) + REVERSO.test(t);
        if (!mejor || p > mejor.p) mejor = { i, t, p }; if (p > 1) break;
      }
      const codigo = puntos(mejor.t) > 1 ? null : await buscarCodigo(mejor.i).catch(() => null);
      caras.push({ ...mejor, codigo, frente: codigo || leerMRZ(mejor.t) || /<</.test(mejor.t) ? -1 : puntos(mejor.t) });
    }
    caras.sort((a, b) => b.frente - a.frente);
    const f = caras[0]?.frente > 0 ? caras[0] : null, a = caras.findLast(c => c !== f) || (caras.length === 1 ? caras[0] : null), codigo = caras.find(c => c.codigo)?.codigo || false, fotos = { 0: f?.i, 1: a?.i };
    r = await leerCedula(fotos, null, { codigo, 0: f?.t || '', 1: a?.t || '' });
    if (r.repetir.length) r = await leerCedula(fotos, null, { codigo, 0: f && await leerTexto(f.i, null, '', '2').catch(() => '') || '', 1: a && await leerTexto(a.i, null, '', '2').catch(() => '') || '' });
    if (!r.repetir.length) break;
  }
  return { ...r, grises };
}
