// Escáner de cédula a pantalla completa. Guía a la persona, toma la foto sola cuando sirve y busca el código mientras encuadra.
import { buscarCodigo, GIROS } from './lector.js?v=20261217d';

const CARA = [['Parte frontal', 'Lado con su fotografía'], ['Parte trasera', 'Lado con el código o las líneas de texto']];
const MARGEN = 1.1; // se guarda un 10 % más que el marco, por si la cédula quedó un poco salida
const W = 176, H = 111; // muestra pequeña para luz, movimiento y bordes
const espera = ms => new Promise(x => setTimeout(x, ms));
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const grises = (x, w, h) => { const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = .3 * d[4 * i] + .59 * d[4 * i + 1] + .11 * d[4 * i + 2]; return g; };
const diferencia = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
// Promedios de bloques de 8 px: distingue una cara de la otra sin confundirse con el pulso.
const grueso = g => { const o = []; for (let y = 0; y + 8 <= H; y += 8) for (let x = 0; x + 8 <= W; x += 8) { let t = 0; for (let j = 0; j < 8; j++) for (let k = 0; k < 8; k++) t += g[(y + j) * W + x + k]; o.push(t / 64); } return o; };
// Compara solo el interior de la cédula y tolera que se haya corrido un poco.
const otraCara = (a, b) => { let min = 99; for (const j of [-1, 0, 1]) for (const i of [-1, 0, 1]) { let t = 0; for (let y = 3; y < 10; y++) for (let x = 4; x < 18; x++) t += Math.abs(a[(y + j) * 22 + x + i] - b[y * 22 + x]); min = Math.min(min, t / 98); } return min > UMBRAL_GIRO; };
const UMBRAL_GIRO = 6;
// Varianza del laplaciano: baja cuando la imagen está borrosa.
function nitidez(g, w, h) { let s = 0, q = 0, n = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += v; q += v * v; n++; } return q / n - (s / n) ** 2; }
// Cuenta los lados del marco donde hay un borde cerca: la cédula no tiene que calzar exacta.
function lados(g) {
  const bx = W * (1 - 1 / 1.24) / 2, by = H * (1 - 1 / 1.24) / 2;
  const linea = (k, vertical) => { let t = 0, n = 0; const L = vertical ? H : W, b = vertical ? by : bx; for (let j = Math.round(b * 1.8); j < L - b * 1.8; j++) { t += vertical ? g[j * W + k] : g[k * W + j]; n++; } return t / n; };
  const borde = (c, r, vertical) => { const L = vertical ? W : H, p = []; for (let k = Math.max(0, Math.round(c - r)); k <= Math.min(L - 1, Math.round(c + r)); k++) p.push(linea(k, vertical)); let m = 0; for (let k = 0; k + 5 < p.length; k++) m = Math.max(m, Math.abs((p[k] + p[k + 1]) - (p[k + 4] + p[k + 5])) / 2); return m; };
  return [borde(bx, 13, true), borde(W - bx, 13, true), borde(by, 9, false), borde(H - by, 9, false)].filter(x => x > 12).length;
}
// Pista visual de qué va en cada lugar. Es un esquema, no una copia de la cédula.
const r = (x, y, w, h, t = 7) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${t}"/>`, letrero = (x, y, t) => `<text x="${x}" y="${y}">${t}</text>`;
const foto = x => `<g>${r(x, 120, 230, 300, 16)}<circle class="hueco" cx="${x + 115}" cy="225" r="52"/><path class="hueco" d="M${x + 25} 420c0-75 40-115 90-115s90 40 90 115z"/></g>${letrero(x + 115, 462, 'Su foto')}`;
const renglones = (x, ys) => ys.map(([y, w]) => r(x, y, w, 22)).join('');
const codigo = () => { let s = ''; for (let x = 50, i = 0; x < 800; i++) { const w = [5, 11, 4, 8, 15, 6][i * 7 % 6]; s += `<rect x="${x}" y="345" width="${w}" height="130"/>`; x += w + [6, 4, 9, 5][i * 5 % 4]; } return s + letrero(428, 325, 'Código de barras'); };
const SILUETA = {
  amarilla: [foto(575) + renglones(50, [[60, 330], [100, 250], [165, 380], [235, 300], [275, 170], [335, 340], [375, 150]]), r(50, 45, 190, 235, 16) + letrero(145, 172, 'Huella') + renglones(285, [[60, 400], [105, 250], [150, 320], [235, 470]]) + codigo()],
  digital: [foto(50) + renglones(335, [[60, 400], [135, 330], [205, 300], [245, 180], [305, 340], [345, 210], [405, 290]]), renglones(50, [[60, 340], [105, 260], [165, 400], [210, 220]]) + letrero(428, 325, 'Letras y números') + [355, 400, 445].map(y => Array.from({ length: 30 }, (_, i) => r(50 + i * 25.4, y, 15, 24, 3)).join('')).join('')],
};
let tipo = 'amarilla'; // se recuerda entre tareas

// Por qué no abrió la cámara, en palabras.
const MOTIVO = { NotAllowedError: 'permiso negado', NotFoundError: 'equipo sin cámara', OverconstrainedError: 'equipo sin cámara', NotReadableError: 'cámara ocupada por otro programa' };
// Devuelve { fotos: { 0, 1 }, codigo, manual }, { cancelado } o { sinCamara: motivo }. Siempre con `ms` (tiempo en cada aviso), `resolucion` y `elegida` (tipo de cédula que tocó la persona).
// `alTomar(cara, imagen)` puede empezar a leer el frente mientras la persona gira la cédula. Entrega su texto.
export async function escanear(caras, alTomar) {
  const d = document.createElement('dialog'); d.className = 'escaner'; d.setAttribute('aria-labelledby', 'esc-titulo');
  d.innerHTML = `<video autoplay playsinline muted></video><div class="esc-marco" aria-hidden="true"><svg viewBox="0 0 856 540"></svg></div>
  <div class="esc-arriba"><div><h2 id="esc-titulo"></h2><p id="esc-sub"></p></div><button type="button" class="esc-boton" id="esc-cerrar">Cancelar</button>
  <div class="esc-tipo" role="group" aria-label="Tipo de cédula"><button type="button" data-tipo="amarilla">Cédula amarilla</button><button type="button" data-tipo="digital">Cédula digital</button></div></div>
  <p class="esc-aviso" id="esc-aviso" role="status">Abriendo la cámara…</p>
  <div class="esc-abajo"><button type="button" class="esc-boton" id="esc-luz" aria-pressed="false" hidden>Linterna</button><button type="button" class="esc-boton" id="esc-foto" hidden>Tomar foto</button><span id="esc-cuenta"></span></div>`;
  document.body.append(d); d.showModal();
  const $ = s => d.querySelector(s), v = $('video'), marco = $('.esc-marco'), fotos = {};
  let flujo = null, codigo = null, manual = false, resolucion = '', abierto = true, tomar = null, cuadro = '', desdeAviso = 0, ms = {}, lado = caras[0], elegida = '';
  const dibujar = () => { $('svg').innerHTML = SILUETA[tipo][lado]; d.querySelectorAll('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === tipo)); };
  d.querySelectorAll('[data-tipo]').forEach(b => { b.onclick = () => { tipo = elegida = b.dataset.tipo; dibujar(); }; });
  const subtitulo = () => { $('#esc-titulo').textContent = CARA[lado][0]; $('#esc-sub').textContent = CARA[lado][1]; $('#esc-cuenta').textContent = caras.length > 1 ? `${caras.indexOf(lado) + 1} de ${caras.length}` : ''; };
  subtitulo(); dibujar(); $('#esc-cerrar').focus();
  const fin = new Promise(resolver => { d.addEventListener('close', () => { abierto = false; flujo?.getTracks().forEach(t => t.stop()); tomar?.(null); d.remove(); resolver(); }); });
  $('#esc-cerrar').onclick = () => d.close();
  const decir = (t, bien = false) => { const n = performance.now(); if (t === cuadro || n - desdeAviso < 500) return; cuadro = t; desdeAviso = n; $('#esc-aviso').textContent = t; d.classList.toggle('bien', bien); };
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 }, resizeMode: { ideal: 'none' } } }); // sin recorte: se necesita toda la resolución
  } catch (e) { if (abierto) d.close(); return { sinCamara: MOTIVO[e.name] || 'no abrió', ms, resolucion, elegida }; }
  if (!abierto) { flujo.getTracks().forEach(t => t.stop()); return { cancelado: true, ms, resolucion, elegida }; }
  v.srcObject = flujo; await v.play().catch(() => {}); resolucion = v.videoWidth ? `${v.videoWidth}x${v.videoHeight}` : '';
  const pista = flujo.getVideoTracks()[0], puede = pista.getCapabilities?.() || {};
  if (puede.focusMode?.includes('continuous')) pista.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
  if (puede.torch) { const b = $('#esc-luz'); b.hidden = false; b.onclick = async () => { const on = b.getAttribute('aria-pressed') !== 'true'; try { await pista.applyConstraints({ advanced: [{ torch: on }] }); b.setAttribute('aria-pressed', on); } catch { b.hidden = true; } }; }

  // Lleva el marco que se ve en pantalla a las coordenadas reales del video (object-fit: cover).
  const recorte = (c, f) => {
    const a = v.getBoundingClientRect(), m = marco.getBoundingClientRect(), e = Math.max(a.width / v.videoWidth, a.height / v.videoHeight), ox = (v.videoWidth - a.width / e) / 2, oy = (v.videoHeight - a.height / e) / 2;
    const w = m.width / e * f, h = m.height / e * f, x = ox + (m.left - a.left + m.width / 2) / e - w / 2, y = oy + (m.top - a.top + m.height / 2) / e - h / 2;
    c ||= lienzo(w, h); const t = c.getContext('2d', { willReadFrequently: true }); t.drawImage(v, x, y, w, h, 0, 0, c.width, c.height); return c;
  };
  const chico = lienzo(W, H), medio = lienzo(640, 404);
  let frente = null;

  for (const i of caras) {
    lado = i; subtitulo(); dibujar();
    const toma = await new Promise(resolver => {
      let listo = false, quieta = 0, antes = null, giro = 0, volteada = i === 0 || !frente; const desde = performance.now(); let previa = desde;
      tomar = x => { if (!listo) { listo = true; resolver(x); } };
      $('#esc-foto').onclick = () => { if (v.videoWidth) tomar({ mano: true }); };
      (async () => { // avisos y captura automática
        while (!listo && abierto) {
          if (v.videoWidth) {
            recorte(chico, 1.24); recorte(medio, 1);
            const t = performance.now(), va = t - desde, paso = Math.min(400, t - previa); previa = t;
            const g = grises(chico.getContext('2d'), W, H), m = grises(medio.getContext('2d'), 640, 404), luz = m.reduce((a, b) => a + b, 0) / m.length, brillo = m.reduce((a, b) => a + (b > 252), 0) / m.length;
            const mov = antes ? diferencia(g, antes) : 99, n = nitidez(m, 640, 404), bordes = lados(g); antes = g;
            // Cada celular y cada pulso son distintos: entre los 2 y los 8 segundos se va pidiendo menos, para que siempre termine tomándola sola.
            const cede = Math.min(1, Math.max(0, (va - 2000) / 6000));
            // Al girarla, la cédula sale del marco o se ve distinta. Pasados 6 s no se insiste.
            if (!volteada) volteada = bordes < 2 || otraCara(grueso(g), frente) || va > 6000;
            const buscando = i === 1 && tipo === 'amarilla' && quieta > 900;
            let ok = false, estorbo = '';
            if (luz < 45 - 20 * cede) { estorbo = 'luz'; decir('Está oscuro. Busque más luz.'); }
            else if (!volteada) { estorbo = 'giro'; decir('Ahora gire la cédula.'); }
            else if (bordes < (cede < .5 ? 3 : 2)) { estorbo = 'encuadre'; decir('Ubique la cédula dentro del marco.'); }
            else if (brillo > .1 && brillo < .45 && va < 3000) { estorbo = 'reflejo'; decir('Hay un reflejo. Inclínela un poco.'); } // una cédula clara puede saturar casi todo
            else if (mov > 9 + 9 * cede) { estorbo = 'movimiento'; decir('No la mueva.'); }
            else if (n < 40 - 28 * cede) { estorbo = 'enfoque'; decir('Espere a que se vea nítida.'); }
            else { ok = true; if (buscando) estorbo = 'codigo'; decir(buscando ? (quieta > 3500 ? 'Acérquela hasta llenar el marco.' : 'Leyendo el código. No la mueva.') : 'Perfecto. No la mueva.', true); }
            if (estorbo) ms[estorbo] = (ms[estorbo] || 0) + paso;
            // Un cuadro malo no borra lo avanzado: el pulso nunca es perfecto.
            quieta = ok ? quieta + paso : Math.max(0, quieta - 2 * paso);
            // En la amarilla el código de barras da el dato exacto: se le dan unos segundos antes de conformarse con la foto.
            if (quieta >= (i === 0 ? 450 : tipo === 'amarilla' ? 7000 : 900)) tomar({});
            if (va > 12000) $('#esc-foto').hidden = false; // salida si algo impide la captura automática
          }
          await espera(90);
        }
      })();
      if (i === 1) (async () => { // código de barras de la cédula amarilla
        while (!listo && abierto) { if (v.videoWidth) { const imagen = recorte(null, MARGEN), c = await buscarCodigo(imagen, [GIROS[giro++ % 7]]).catch(() => null); if (c && !listo) { codigo = c; tomar({ imagen }); } } await espera(30); }
      })();
    });
    if (!toma) { await fin; return { cancelado: true, ms, resolucion, elegida }; }
    fotos[i] = toma.imagen || recorte(null, MARGEN); manual ||= !!toma.mano; // el cuadro donde se leyó el código es nítido: sirve también para el texto
    alTomar?.(i, fotos[i])?.then(t => { if (i === 0 && /nuip/i.test(t)) { tipo = 'digital'; if (abierto) dibujar(); } });
    if (i === 0) frente = grueso(grises(recorte(chico, 1.24).getContext('2d'), W, H));
    navigator.vibrate?.(60); $('#esc-foto').hidden = true; d.classList.add('tomada'); decir(i === 0 && caras.length > 1 ? 'Listo. Ahora gire la cédula.' : 'Listo.', true);
    // Si el video no alcanzó, se intenta con la foto de máxima resolución que dan los Android.
    if (i === 1 && !codigo && 'ImageCapture' in window) {
      try { const b = await Promise.race([new ImageCapture(pista).takePhoto(), espera(2500).then(() => { throw 0; })]), m = await createImageBitmap(b), e = Math.min(1, 2600 / m.width), c = lienzo(m.width * e, m.height * e); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.close(); codigo = await buscarCodigo(c, GIROS.slice(0, 5)); } catch { /* se sigue con el cuadro del video */ }
    }
    await espera(i === 0 && caras.length > 1 ? 900 : 250); d.classList.remove('tomada');
    if (!abierto) return { cancelado: true, ms, resolucion, elegida };
  }
  tomar = null; d.close(); await fin;
  return { fotos, codigo, manual, ms, resolucion, elegida };
}
