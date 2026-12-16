// Lee el documento de prueba en el mismo equipo. La imagen no sale de aquí ni se guarda.
import { leerFrente, leerReverso } from './logica.js';

const BASE = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/';
let lector = null;
// Se carga antes de empezar la tarea, para que la descarga no cuente en el tiempo de la persona.
export function prepararLector() {
  lector ??= import(BASE + 'tesseract.esm.min.js')
    .then(m => (m.createWorker || m.default.createWorker)('spa', 1, { workerPath: BASE + 'worker.min.js', langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/spa@1.0.0/4.0.0_best_int' }))
    .catch(e => { lector = null; throw e; });
  return lector;
}
// Recorta lo mismo que la persona ve en el recuadro (proporción de una cédula).
export function capturar(video) {
  const w = video.videoWidth, h = video.videoHeight, r = 1.6, cw = Math.min(w, h * r), ch = cw / r, c = document.createElement('canvas');
  c.width = Math.min(1600, Math.max(1000, cw)); c.height = c.width / r;
  const x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.2)';
  x.drawImage(video, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, c.width, c.height);
  return c;
}
// Devuelve los datos de esa cara, o null si no pudo leerla.
export async function leerCara(i, imagen) {
  const { data } = await (await prepararLector()).recognize(imagen);
  return (i ? leerReverso : leerFrente)(data.text);
}
