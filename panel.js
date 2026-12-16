import { PROPUESTAS, TAREAS, CAMPOS, META, mediana, resumen, frecuencias, eventos, equilibrio, decidir, aCSV } from './logica.js';
import { ENVIO } from './config.js';

const $ = s => document.querySelector(s), GUARDA = 'pruebas-primer-pago-clave';
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); // todo texto que llega del servidor pasa por aquí
const NOMBRE = { autoriza: 'Autorización', metodo: 'Escaneo', numero: 'Número', nombres: 'Nombres', apellidos: 'Apellidos', fecha: 'Nacimiento', lugar: 'Expedición', celular: 'Celular', correo: 'Correo', correo2: 'Segundo correo', direccion: 'Dirección', pasaporte: 'Pasaporte', medio: 'Medio de pago' };
const num = x => String(Math.round(x * 10) / 10).replace('.', ','), seg = x => x === null ? '–' : x < 60 ? num(x) + ' s' : `${Math.floor(Math.round(x) / 60)}:${String(Math.round(x) % 60).padStart(2, '0')} min`, pct = x => x === null ? '–' : num(x) + ' %';
const personas = l => new Set(l.map(f => f.sesion)).size;
let clave = '', todas = [], firma = '', reloj = 0;

// La clave puede llegar en el enlace (#clave). Se guarda en este equipo y se borra de la dirección.
function tomarClave() {
  if (location.hash.length > 1) { localStorage.setItem(GUARDA, decodeURIComponent(location.hash.slice(1))); history.replaceState(null, '', location.pathname); }
  clave = localStorage.getItem(GUARDA) || ''; traer();
}

async function traer() {
  clearTimeout(reloj);
  if (!clave) { pedirClave(''); return; }
  try {
    const x = await fetch(ENVIO + '/tareas', { headers: { Authorization: `Bearer ${clave}` } });
    if (x.status === 401) { localStorage.removeItem(GUARDA); clave = ''; pedirClave('La clave no es correcta.'); return; }
    if (!x.ok) throw 0;
    const hace20 = Date.now() - 20 * 60e3;
    todas = (await x.json()).map(f => f.completo === 'en curso' && Date.parse(f.recibido) < hace20 ? { ...f, completo: 'no' } : f);
    $('#entrar').hidden = true; $('#tablero').hidden = false; $('#vivo').className = 'bien';
    pintar();
  } catch { $('#vivo').className = 'mal'; $('#vivo').textContent = 'Sin conexión. Reintentando…'; }
  reloj = setTimeout(traer, 4000);
}
function pedirClave(error) { $('#tablero').hidden = true; $('#entrar').hidden = false; $('#e-clave').textContent = error; $('#vivo').className = ''; $('#vivo').textContent = 'Escriba la clave para ver los datos.'; $('#clave').focus(); }
const visibles = () => { const m = $('#f-mod').value, q = $('#f-eq').value; return todas.filter(f => (m ? f.modalidad === m : f.modalidad !== 'ensayo') && (!q || f.dispositivo === q)); };

// Barras horizontales: [nombre, valor, texto, detalle, segunda serie]
function barras(titulo, filas, largo = false) {
  const max = Math.max(...filas.map(f => f[1] || 0), 0) || 1;
  return `<figure class="grafica${largo ? ' largo' : ''}"><figcaption>${titulo}</figcaption>${filas.map(([n, v, t, d, b]) => `<div class="fila"><div class="nombre">${esc(n)}</div><div class="pista" tabindex="0" data-nota="${esc(d || `${n}: ${t}`)}" aria-label="${esc(d || `${n}: ${t}`)}">${v ? `<i class="${b ? 'b' : ''}" style="--v:${(v / max).toFixed(4)}"></i>` : ''}<span>${t}</span></div></div>`).join('')}</figure>`;
}
const tabla = (cab, cuerpo) => `<div class="tabla" tabindex="0" role="region" aria-label="Tabla de datos"><table><thead><tr>${cab.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${cuerpo.map(([a, ...l]) => `<tr><th scope="row">${a}</th>${l.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const detalle = h => `<details><summary>Ver en tabla</summary>${h}</details>`;

const RAZON = { calidad: r => `Menos envíos con datos malos: ${pct(Math.min(r.a.malos, r.b.malos))} frente a ${pct(Math.max(r.a.malos, r.b.malos))}.`, tiempo: r => `Más rápida para ${Math.max(...r.cuenta)} de ${r.personas} personas.`, facilidad: () => 'Mismo tiempo y calidad, pero más fácil.', '': () => 'No hay diferencia entre las dos.' };
const ESTADO = { 'sin datos': () => 'Sin datos todavía', 'faltan personas': r => `Van ${r.personas} de ${META} personas`, clara: () => '✓ Diferencia clara', dudosa: () => 'Puede ser casualidad: sume personas', empate: () => 'Empate: cualquiera sirve' };

function pintar() {
  const filas = visibles(), curso = filas.filter(f => f.completo === 'en curso'), f = filas.filter(x => x.completo !== 'en curso'), ok = f.filter(x => x.completo === 'sí');
  $('#vivo').textContent = `En vivo. ${personas(f)} personas, ${f.length} tareas. Ahora mismo: ${personas(curso)} en prueba.`;
  const nueva = JSON.stringify(filas.map(x => [x.sesion, x.posicion, x.recibido, x.completo])); if (nueva === firma) return; firma = nueva;
  const abierto = [...document.querySelectorAll('#salida details')].map(d => d.open);
  const D = decidir(f), listas = D.filter(r => r.personas >= META), q = equilibrio(f), E = ok.filter(x => x.propuesta === 'E' && x.lector === 'real'), fallo = E.length ? 100 * E.filter(x => +x.fallos_lectura > 0).length / E.length : null;
  const doc = k => ok.filter(x => x.propuesta === k), med = (l, k) => mediana(l.filter(x => x[k] !== '').map(x => x[k]));
  const F = frecuencias(f), saltos = ok.reduce((a, x) => a + +x.saltos, 0), regresos = ok.reduce((a, x) => a + +x.regresos, 0);
  const R = resumen(f), P = Object.keys(PROPUESTAS);
  const menor = Math.min(...D.filter(r => r.personas).map(r => r.personas), Infinity);
  $('#salida').innerHTML = `
  <section class="tarjeta bloque"><h2>Flujo recomendado</h2><p class="grande">${listas.length === D.length ? `${D.map(r => r.gana || 'cualquiera').map((g, i) => `${D[i].titulo}: ${g.toLowerCase()}`).join(' · ')}` : menor === Infinity ? 'Aún no hay datos. Aparecerán aquí cuando alguien termine una tarea.' : `Todavía no decida: faltan personas. Meta: ${META} por decisión.`}</p>
  <div class="decisiones">${D.map(r => `<div><span class="ayuda">${r.titulo}</span><b>${r.personas ? r.gana || 'Empate' : '–'}</b>${r.personas ? `<span>${RAZON[r.razon](r)}</span>` : ''}<span class="estado ${r.estado}">${ESTADO[r.estado](r)}</span></div>`).join('')}</div></section>
  <section class="tarjeta bloque"><h2>¿Escanear ahorra tiempo?</h2>${barras('Segundos para llenar los datos del documento (mediana)', Object.entries(TAREAS).map(([k, t]) => { const l = doc(k), m = med(l, 's_neto'); return [t.nombre, m, seg(m), `${t.nombre}: ${seg(m)}. ${l.length} tareas.`, k === 'M']; }), true)}
  <p>${q && q.n < META ? `Por ahora, con ${q.n} ${q.n === 1 ? 'persona' : 'personas'}: ` : ''}${!q ? 'Falta completar las tres tareas para comparar.' : q.tasa === 0 ? '<b>Escanear no ahorra tiempo,</b> ni cuando la lectura sale bien.' : q.tasa === 100 ? '<b>Escanear ahorra tiempo</b> incluso cuando la lectura falla una vez.' : `<b>Escanear ahorra tiempo si fallan menos de ${q.tasa} de cada 100 lecturas.</b>`}${fallo === null ? '' : ` En la prueba fallaron <b>${num(fallo)} de cada 100</b>.`}</p>
  ${E.length ? `<p class="ayuda">Tomar las fotos: ${seg(med(E, 's_escaneo'))}. Leerlas: ${seg(med(E, 's_lectura'))}. Se leyó por código de barras en ${num(100 * E.filter(x => x.via_lectura === 'código de barras').length / E.length)} de cada 100. El lector de la prueba no es el de la entidad.</p>` : ''}</section>
  <section class="tarjeta bloque"><h2>Comparación por decisión</h2><div class="pares">${D.map(r => `<h3>${r.titulo}</h3>${barras('Tiempo (mediana)', [r.a, r.b].map((x, i) => [x.nombre, x.tiempo, seg(x.tiempo), `${x.nombre}: ${seg(x.tiempo)}. ${x.n} tareas.`, i]))}${barras('Envíos con datos malos', [r.a, r.b].map((x, i) => [x.nombre, x.malos, pct(x.malos), `${x.nombre}: ${pct(x.malos)} de ${x.n} tareas. Facilidad: ${x.facilidad === null ? '–' : num(x.facilidad)} de 7.`, i]))}`).join('')}</div>
  <p>Saltos automáticos: ${saltos}. La persona se devolvió en <b>${saltos ? pct(100 * regresos / saltos) : '–'}</b>${saltos && regresos / saltos > .1 ? ': estorban, conviene quitarlos' : ''}.</p></section>
  <section class="tarjeta bloque"><h2>Errores más frecuentes</h2>${F.length ? barras('Veces que ocurrió', F.slice(0, 10).map(x => [`${NOMBRE[x.campo] || x.campo}: ${x.tipo}${x.etapa === 'quedó' ? ' (se envió así)' : ''}`, x.veces, String(x.veces), `${x.veces} veces. ${x.s === null ? '' : `Corregirlo toma ${seg(x.s)}.`}`]), true) + detalle(tabla(['Campo', 'Tipo de error', 'Veces', 'Tiempo para corregir'], F.map(x => [esc(NOMBRE[x.campo] || x.campo), esc(x.tipo) + (x.etapa === 'quedó' ? ' (se envió así)' : ''), x.veces, seg(x.s)]))) : '<p>Aún no hay errores.</p>'}</section>
  <section class="tarjeta bloque"><h2>Dónde se va el tiempo</h2>${barras('Segundos en cada campo (mediana de quienes lo escribieron)', CAMPOS.map(c => { const l = ok.filter(x => +x['s_' + c] > 0.5), m = med(l, 's_' + c); return [NOMBRE[c], m, seg(m), `${NOMBRE[c]}: ${seg(m)}. ${l.length} tareas.`]; }).filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]), true)}</section>
  <section class="tarjeta bloque"><h2>Las cuatro propuestas</h2>${barras('Tiempo total (mediana)', R.map(r => [`${r.propuesta}. ${PROPUESTAS[r.propuesta].nombre}`, r.tiempo, seg(r.tiempo)]), true)}${detalle(tabla(['Medida', ...P], [['Tareas', ...R.map(r => r.n)], ['Completadas', ...R.map(r => pct(r.completas))], ['En menos de 2 minutos', ...R.map(r => pct(r.menos2))], ['Avisos por tarea', ...R.map(r => r.avisos === null ? '–' : num(r.avisos))], ['Todos los datos correctos', ...R.map(r => pct(r.perfectos))], ['Facilidad, de 1 a 7', ...R.map(r => r.facilidad === null ? '–' : num(r.facilidad))]]))}</section>`;
  document.querySelectorAll('#salida details').forEach((d, i) => { d.open = !!abierto[i]; });
}

const nota = Object.assign(document.createElement('div'), { className: 'nota', hidden: true }); document.body.append(nota);
const ver = e => { const p = e.target.closest?.('[data-nota]'); nota.hidden = !p; if (p) { const r = p.getBoundingClientRect(); nota.textContent = p.dataset.nota; nota.style.left = Math.min(innerWidth - 270, Math.max(8, e.clientX || r.left)) + 'px'; nota.style.top = Math.max(8, r.top - nota.offsetHeight - 6) + 'px'; } };
document.addEventListener('pointerover', ver); document.addEventListener('focusin', ver); document.addEventListener('focusout', () => { nota.hidden = true; });
function descargar(nombre, texto) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nombre}-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('#csv').onclick = () => descargar('tareas-primer-pago', aCSV(visibles()));
$('#csv-err').onclick = () => { const K = ['sesion', 'participante', 'propuesta', 'campo', 'tipo', 'etapa', 's']; descargar('errores-primer-pago', '﻿' + [K.join(';'), ...eventos(visibles()).map(e => K.map(k => `"${String(e[k]).replace(/"/g, '""')}"`).join(';'))].join('\r\n')); };
$('#pdf').onclick = () => print();
$('#f-mod').onchange = $('#f-eq').onchange = () => { firma = ''; pintar(); };
$('#entrar').onsubmit = e => { e.preventDefault(); clave = $('#clave').value.trim(); localStorage.setItem(GUARDA, clave); traer(); };
addEventListener('hashchange', tomarClave);
tomarClave();
