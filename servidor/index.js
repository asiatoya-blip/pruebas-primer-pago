// Recibe cada tarea de la prueba y alimenta el tablero en tiempo real.
import { COLUMNAS, CODIGO } from '../logica.js';

const ORIGENES = ['https://asiatoya-blip.github.io', 'http://127.0.0.1:8787'];
const TAREAS = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'I', 'P'], MAXIMO = 12000;

// Devuelve la fila limpia o null. El envío es público: solo pasan columnas conocidas, cortas y bien formadas.
export function limpiar(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return null;
  if (!/^[a-z0-9]{6,20}$/.test(f.sesion) || typeof f.participante !== 'string' || !CODIGO.test(f.participante) || !TAREAS.includes(f.propuesta)) return null;
  if (!Number.isInteger(f.posicion) || f.posicion < 1 || f.posicion > 10 || !['sí', 'no', 'en curso'].includes(f.completo)) return null;
  const r = {};
  for (const [c, v] of Object.entries(f)) {
    if (!COLUMNAS.includes(c)) return null;
    if (typeof v === 'number' ? !Number.isFinite(v) : typeof v !== 'string' || v.length > 3000) return null;
    r[c] = v;
  }
  return r;
}
const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const HORAS = 12;
// shortcut: SHA-256 con sal basta porque las claves las genera el equipo al azar (100 bits); si cada quien elige la suya, cambiar a PBKDF2.
async function entrar(pedido, env) {
  const { usuario, clave } = await pedido.json().catch(() => ({})) || {};
  if (typeof usuario !== 'string' || typeof clave !== 'string' || usuario.length > 60 || clave.length > 200) return null;
  const u = await env.BD.prepare('SELECT usuario, sal, huella FROM usuarios WHERE usuario = ?1').bind(usuario.trim().toLowerCase()).first();
  const h = new TextEncoder().encode(await huella((u?.sal || 'sin-usuario') + clave.trim())), bien = new TextEncoder().encode(u?.huella || '0'.repeat(64));
  if (!crypto.subtle.timingSafeEqual(h, bien) || !u) return null;
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''), ahora = Date.now();
  await env.BD.batch([env.BD.prepare('DELETE FROM accesos WHERE vence < ?1').bind(ahora), env.BD.prepare('INSERT INTO accesos (token, usuario, vence) VALUES (?1, ?2, ?3)').bind(await huella(token), u.usuario, ahora + HORAS * 36e5)]);
  return { token, usuario: u.usuario };
}
// En la base solo queda la huella del acceso: quien la lea no puede entrar con ella.
const acceso = async (pedido, env) => { const t = (pedido.headers.get('Authorization') || '').replace(/^Bearer /, ''); return /^[0-9a-f]{64}$/.test(t) ? env.BD.prepare('SELECT a.token, a.usuario FROM accesos a JOIN usuarios u ON u.usuario = a.usuario WHERE a.token = ?1 AND a.vence > ?2').bind(await huella(t), Date.now()).first() : null; };
export default {
  async fetch(pedido, env) {
    const origen = pedido.headers.get('Origin'), cabeceras = { Vary: 'Origin', 'Cache-Control': 'no-store', ...(ORIGENES.includes(origen) && { 'Access-Control-Allow-Origin': origen, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400' }) };
    const responder = (cuerpo, status = 200) => Response.json(cuerpo, { status, headers: cabeceras });
    if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabeceras });
    const url = new URL(pedido.url), ruta = url.pathname;
    if (ruta === '/turno' && pedido.method === 'GET') { // orden de tareas menos usado en ese tipo de equipo, de 1 a 8; no revela nada más
      const { success } = await env.LIMITE.limit({ key: pedido.headers.get('CF-Connecting-IP') || 'local' }); if (!success) return responder({ error: 'Demasiados envíos' }, 429);
      const { results } = await env.BD.prepare("SELECT json_extract(datos, '$.orden') AS orden, COUNT(DISTINCT sesion) AS n FROM tareas WHERE json_extract(datos, '$.modalidad') <> 'ensayo' AND json_extract(datos, '$.dispositivo') = ?1 GROUP BY 1").bind(url.searchParams.get('equipo') || '').all();
      const usos = o => results.find(x => x.orden === o)?.n || 0;
      return responder({ orden: [1, 2, 3, 4, 5, 6, 7, 8].reduce((a, b) => usos(b) < usos(a) ? b : a) });
    }
    if (ruta === '/entrar' && pedido.method === 'POST') {
      if (!ORIGENES.includes(origen)) return responder({ error: 'Origen no permitido' }, 403);
      const { success } = await env.INTENTOS.limit({ key: pedido.headers.get('CF-Connecting-IP') || 'local' }); if (!success) return responder({ error: 'Demasiados intentos' }, 429);
      const x = await entrar(pedido, env); return x ? responder(x) : responder({ error: 'Usuario o contraseña no válidos' }, 401);
    }
    if (ruta === '/salir' && pedido.method === 'POST') { const a = await acceso(pedido, env); if (a) await env.BD.prepare('DELETE FROM accesos WHERE token = ?1').bind(a.token).run(); return responder({ ok: true }); }
    if (ruta !== '/tareas') return responder({ error: 'No existe' }, 404);
    if (pedido.method === 'GET') {
      if (!await acceso(pedido, env)) return responder({ error: 'Inicie sesión' }, 401);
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
