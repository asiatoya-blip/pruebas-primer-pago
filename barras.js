// Busca el código de barras en un hilo aparte, para que la cámara no se trabe. Solo devuelve los datos, nunca la imagen.
import { prepareZXingModule, readBarcodes } from './lib/zxing/reader/index.js';
import { leerCodigo } from './logica.js?v=20261216c';

const listo = prepareZXingModule({ overrides: { locateFile: () => new URL('lib/zxing/zxing_reader.wasm', import.meta.url).href }, fireImmediately: true });
listo.then(() => postMessage({ listo: true }), () => postMessage({ listo: false }));
onmessage = async ({ data: { id, imagen } }) => {
  let datos = null;
  try {
    for (const r of await readBarcodes(imagen, { formats: ['PDF417'], tryHarder: true, maxNumberOfSymbols: 1 })) { datos ||= leerCodigo(r.bytes); r.bytes.fill(0); }
  } catch { /* sin código en esta imagen */ }
  postMessage({ id, datos });
};
