// Escáner de cédula a pantalla completa. Guía a la persona, toma la foto sola cuando sirve y busca el código mientras encuadra.
import { buscarCodigo, GIROS } from './lector.js?v=20261216b';

const CARA = [['Parte frontal', 'Lado con su fotografía'], ['Parte trasera', 'Lado con el código o las líneas de texto']];
const MARGEN = 1.1; // se guarda un 10 % más que el marco, por si la cédula quedó un poco salida
const W = 176, H = 111; // muestra pequeña para luz, movimiento y bordes
const espera = ms => new Promise(x => setTimeout(x, ms));
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const grises = (x, w, h) => { const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = .3 * d[4 * i] + .59 * d[4 * i + 1] + .11 * d[4 * i + 2]; return g; };
const diferencia = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
// Varianza del laplaciano: baja cuando la imagen está borrosa.
function nitidez(g, w, h) { let s = 0, q = 0, n = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += v; q += v * v; n++; } return q / n - (s / n) ** 2; }
// Cuenta cuántos lados del marco muestran un borde: la tarjeta adentro y otra cosa afuera.
function lados(g) {
  const bx = W * (1 - 1 / 1.24) / 2, by = H * (1 - 1 / 1.24) / 2, media = (x0, y0, x1, y1) => { let s = 0, n = 0; for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(W, x1); x++) { s += g[y * W + x]; n++; } return n ? s / n : 0; };
  const p = 9, pares = [[media(0, by + 12, bx - p / 2, H - by - 12), media(bx + p, by + 12, bx + p + 10, H - by - 12)], [media(W - bx + p / 2, by + 12, W, H - by - 12), media(W - bx - p - 10, by + 12, W - bx - p, H - by - 12)], [media(bx + 12, 0, W - bx - 12, by - p / 2), media(bx + 12, by + p, W - bx - 12, by + p + 8)], [media(bx + 12, H - by + p / 2, W - bx - 12, H), media(bx + 12, H - by - p - 8, W - bx - 12, H - by - p)]];
  return pares.filter(([a, b]) => Math.abs(a - b) > 14).length;
}

// Devuelve { fotos: { 0, 1 }, codigo }, { cancelado } o { sinCamara }.
export async function escanear(caras) {
  const d = document.createElement('dialog'); d.className = 'escaner'; d.setAttribute('aria-labelledby', 'esc-titulo');
  d.innerHTML = `<video autoplay playsinline muted></video><div class="esc-marco" aria-hidden="true"><i></i></div>
  <div class="esc-arriba"><div><h2 id="esc-titulo"></h2><p id="esc-sub"></p></div><button type="button" class="esc-boton" id="esc-cerrar">Cancelar</button></div>
  <p class="esc-aviso" id="esc-aviso" role="status">Abriendo la cámara…</p>
  <div class="esc-abajo"><button type="button" class="esc-boton" id="esc-luz" aria-pressed="false" hidden>Linterna</button><button type="button" class="esc-foto" id="esc-foto" aria-label="Tomar foto" disabled></button><span id="esc-cuenta"></span></div>`;
  document.body.append(d); d.showModal();
  const $ = s => d.querySelector(s), v = $('video'), marco = $('.esc-marco'), fotos = {};
  let flujo = null, codigo = null, abierto = true, tomar = null, cuadro = '', desdeAviso = 0;
  const fin = new Promise(resolver => { d.addEventListener('close', () => { abierto = false; flujo?.getTracks().forEach(t => t.stop()); tomar?.(null); d.remove(); resolver(); }); });
  $('#esc-cerrar').onclick = () => d.close();
  const decir = (t, bien = false) => { const n = performance.now(); if (t === cuadro || n - desdeAviso < 500) return; cuadro = t; desdeAviso = n; $('#esc-aviso').textContent = t; d.classList.toggle('bien', bien); };
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 }, resizeMode: { ideal: 'none' } } }); // sin recorte: se necesita toda la resolución
  } catch { if (abierto) d.close(); return { sinCamara: true }; }
  if (!abierto) { flujo.getTracks().forEach(t => t.stop()); return { cancelado: true }; }
  v.srcObject = flujo; await v.play().catch(() => {});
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
    $('#esc-titulo').textContent = CARA[i][0]; $('#esc-sub').textContent = CARA[i][1]; $('#esc-cuenta').textContent = caras.length > 1 ? `${caras.indexOf(i) + 1} de ${caras.length}` : '';
    $('#esc-foto').disabled = false; $('#esc-foto').focus();
    const toma = await new Promise(resolver => {
      let listo = false, quieta = 0, antes = null, giro = 0, volteada = i === 0 || !frente; const desde = performance.now();
      tomar = x => { if (!listo) { listo = true; resolver(x); } };
      $('#esc-foto').onclick = () => { if (v.videoWidth) tomar('mano'); };
      (async () => { // avisos y captura automática
        while (!listo && abierto) {
          if (v.videoWidth) {
            recorte(chico, 1.24); recorte(medio, 1);
            const g = grises(chico.getContext('2d'), W, H), m = grises(medio.getContext('2d'), 640, 404), luz = m.reduce((a, b) => a + b, 0) / m.length, brillo = m.reduce((a, b) => a + (b > 252), 0) / m.length;
            const mov = antes ? diferencia(g, antes) : 99, n = nitidez(m, 640, 404); antes = g;
            // Al girarla, la cédula se mueve mucho o sale del marco. Pasados 6 s no se insiste.
            volteada ||= (mov > 9 && mov < 99) || lados(g) < 3 || diferencia(g, frente) > 12 || performance.now() - desde > 6000;
            let ok = false;
            if (luz < 45) decir('Está oscuro. Busque más luz.');
            else if (!volteada) decir('Ahora gire la cédula.');
            else if (lados(g) < 3) decir('Ubique la cédula dentro del marco.');
            else if (brillo > .1 && brillo < .45 && performance.now() - desde < 4000) decir('Hay un reflejo. Inclínela un poco.'); // una cédula clara puede saturar casi todo; pasados 4 s no se insiste
            else if (mov > 7) decir('No la mueva.');
            else if (n < 45) decir('Espere a que se vea nítida.');
            else { ok = true; decir('Perfecto. No la mueva.', true); }
            quieta = ok ? quieta + 1 : 0;
            // En el reverso se da más tiempo, para alcanzar a leer el código de barras en video.
            if (quieta >= (i ? 14 : 6) && performance.now() - desde > 900) tomar('sola');
          }
          await espera(110);
        }
      })();
      if (i === 1) (async () => { // código de barras de la cédula amarilla
        while (!listo && abierto) { if (v.videoWidth) { const c = await buscarCodigo(recorte(null, MARGEN), [GIROS[giro++ % 7]]).catch(() => null); if (c && !listo) { codigo = c; tomar('código'); } } await espera(60); }
      })();
    });
    if (!toma) { await fin; return { cancelado: true }; }
    fotos[i] = recorte(null, MARGEN);
    if (i === 0) frente = grises(recorte(chico, 1.24).getContext('2d'), W, H);
    navigator.vibrate?.(60); $('#esc-foto').disabled = true; d.classList.add('tomada'); decir(i === 0 && caras.length > 1 ? 'Listo. Ahora gire la cédula.' : 'Listo.', true);
    // Si el video no alcanzó, se intenta con la foto de máxima resolución que dan los Android.
    if (i === 1 && !codigo && 'ImageCapture' in window) {
      try { const b = await Promise.race([new ImageCapture(pista).takePhoto(), espera(2500).then(() => { throw 0; })]), m = await createImageBitmap(b), e = Math.min(1, 2600 / m.width), c = lienzo(m.width * e, m.height * e); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.close(); codigo = await buscarCodigo(c, GIROS.slice(0, 5)); } catch { /* se sigue con el cuadro del video */ }
    }
    await espera(i === 0 && caras.length > 1 ? 900 : 250); d.classList.remove('tomada');
    if (!abierto) return { cancelado: true };
  }
  tomar = null; d.close(); await fin;
  return { fotos, codigo };
}
