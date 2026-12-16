// Recibe cada tarea de la prueba y alimenta el tablero en tiempo real.
import { COLUMNAS } from '../logica.js';

const ORIGENES = ['https://asiatoya-blip.github.io', 'http://127.0.0.1:8787'];
const TAREAS = ['A', 'B', 'C', 'D', 'E', 'F', 'M'], MAXIMO = 12000;

// Devuelve la fila limpia o null. El envío es público: solo pasan columnas conocidas, cortas y bien formadas.
export function limpiar(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return null;
  if (!/^[a-z0-9]{6,20}$/.test(f.sesion) || !/^P\d{3}$/.test(f.participante) || !TAREAS.includes(f.propuesta)) return null;
  if (!Number.isInteger(f.posicion) || f.posicion < 1 || f.posicion > 10 || !['sí', 'no', 'en curso'].includes(f.completo)) return null;
  const r = {};
  for (const [c, v] of Object.entries(f)) {
    if (!COLUMNAS.includes(c)) return null;
    if (typeof v === 'number' ? !Number.isFinite(v) : typeof v !== 'string' || v.length > 3000) return null;
    r[c] = v;
  }
  return r;
}
async function claveValida(pedido, env) {
  const resumen = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  const [a, b] = await Promise.all([resumen(pedido.headers.get('Authorization') || ''), resumen(`Bearer ${env.CLAVE}`)]);
  return !!env.CLAVE && crypto.subtle.timingSafeEqual(a, b);
}
export default {
  async fetch(pedido, env) {
    const origen = pedido.headers.get('Origin'), cabeceras = { Vary: 'Origin', 'Cache-Control': 'no-store', ...(ORIGENES.includes(origen) && { 'Access-Control-Allow-Origin': origen, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400' }) };
    const responder = (cuerpo, status = 200) => Response.json(cuerpo, { status, headers: cabeceras });
    if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabeceras });
    if (new URL(pedido.url).pathname !== '/tareas') return responder({ error: 'No existe' }, 404);
    if (pedido.method === 'GET') {
      if (!await claveValida(pedido, env)) return responder({ error: 'Clave no válida' }, 401);
      // shortcut: entrega las últimas 5.000 tareas completas; paginar si la prueba supera unas 700 sesiones.
      const { results } = await env.BD.prepare('SELECT datos, recibido FROM tareas ORDER BY recibido DESC LIMIT 5000').all();
      return responder(results.map(x => ({ ...JSON.parse(x.datos), recibido: x.recibido })));
    }
    if (pedido.method !== 'POST') return responder({ error: 'Método no permitido' }, 405);
    if (!ORIGENES.includes(origen)) return responder({ error: 'Origen no permitido' }, 403);
    const { success } = await env.LIMITE.limit({ key: pedido.headers.get('CF-Connecting-IP') || 'local' });
    if (!success) return responder({ error: 'Demasiados envíos' }, 429);
    const texto = await pedido.text();
    let fila = null;
    if (texto.length <= MAXIMO) try { fila = limpiar(JSON.parse(texto)); } catch { /* queda en null */ }
    if (!fila) return responder({ error: 'Datos no válidos' }, 400);
    // «en curso» nunca reemplaza una tarea ya terminada, aunque llegue tarde.
    await env.BD.prepare(`INSERT INTO tareas (sesion, posicion, completo, datos, recibido) VALUES (?1, ?2, ?3, ?4, ?5)
      ON CONFLICT (sesion, posicion) DO UPDATE SET completo = ?3, datos = ?4, recibido = ?5 WHERE ?3 <> 'en curso' OR tareas.completo = 'en curso'`)
      .bind(fila.sesion, fila.posicion, fila.completo, JSON.stringify(fila), new Date().toISOString()).run();
    return responder({ ok: true });
  },
};
