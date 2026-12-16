import { PROPUESTAS, CAMPOS, META, BLOQUES, mediana, resumen, frecuencias, eventos, escaneo, decidir, bloques, practica, mezcla, aCSV } from './logica.js?v=20261216c';
import { ENVIO } from './config.js?v=20261216c';

const $ = s => document.querySelector(s), GUARDA = 'pruebas-primer-pago-acceso';
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); // todo texto que llega del servidor pasa por aquí
const NOMBRE = { autoriza: 'Autorización', metodo: 'Escaneo', numero: 'Número', nombres: 'Nombres', apellidos: 'Apellidos', fecha: 'Nacimiento', lugar: 'Expedición', celular: 'Celular', correo: 'Correo', correo2: 'Segundo correo', direccion: 'Dirección', pasaporte: 'Pasaporte', medio: 'Medio de pago' };
const num = x => String(Math.round(x * 10) / 10).replace('.', ','), seg = x => x === null ? '–' : x < 60 ? num(x) + ' s' : `${Math.floor(Math.round(x) / 60)}:${String(Math.round(x) % 60).padStart(2, '0')} min`, pct = x => x === null ? '–' : num(x) + ' %';
const personas = l => new Set(l.map(f => f.sesion)).size, plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
let token = sessionStorage.getItem(GUARDA) || '', todas = [], firma = '', reloj = 0;

async function traer() {
  clearTimeout(reloj);
  if (!token) { pedir(''); return; }
  try {
    const x = await fetch(ENVIO + '/tareas', { headers: { Authorization: `Bearer ${token}` } });
    if (x.status === 401) { olvidar(); pedir('La sesión terminó. Entre otra vez.'); return; }
    if (!x.ok) throw 0;
    const hace20 = Date.now() - 20 * 60e3;
    todas = (await x.json()).map(f => f.completo === 'en curso' && Date.parse(f.recibido) < hace20 ? { ...f, completo: 'no' } : f);
    if (!token) return; // cerró sesión mientras llegaban los datos
    $('#entrar').hidden = true; $('#tablero').hidden = $('#salir').hidden = false; $('#vivo').className = 'bien';
    pintar();
  } catch { $('#vivo').className = 'mal'; $('#vivo').textContent = 'Sin conexión. Reintentando…'; }
  reloj = setTimeout(traer, 4000);
}
// El acceso vive en esta pestaña: al cerrarla hay que entrar otra vez. Vence a las 12 horas.
function olvidar() { token = ''; todas = []; firma = ''; sessionStorage.removeItem(GUARDA); $('#salida').textContent = ''; }
function pedir(error) { $('#tablero').hidden = $('#salir').hidden = true; $('#entrar').hidden = false; $('#e-clave').textContent = error; $('#vivo').className = ''; $('#vivo').textContent = ''; $('#usuario').focus(); }
const visibles = () => { const m = $('#f-mod').value, q = $('#f-eq').value; return todas.filter(f => (m ? f.modalidad === m : f.modalidad !== 'ensayo') && (!q || f.dispositivo === q)); };

// Barras horizontales: [nombre, valor, texto, detalle, segunda serie]
function barras(titulo, filas, largo = false) {
  const max = Math.max(...filas.map(f => f[1] || 0), 0) || 1;
  return `<figure class="grafica${largo ? ' largo' : ''}"><figcaption>${titulo}</figcaption>${filas.map(([n, v, t, d, b]) => `<div class="fila"><div class="nombre">${esc(n)}</div><div class="pista" tabindex="0" data-nota="${esc(d || `${n}: ${t}`)}" aria-label="${esc(d || `${n}: ${t}`)}">${v ? `<i class="${b ? 'b' : ''}" style="--v:${(v / max).toFixed(4)}"></i>` : ''}<span>${t}</span></div></div>`).join('')}</figure>`;
}
const tabla = (cab, cuerpo) => `<div class="tabla" tabindex="0" role="region" aria-label="Tabla de datos"><table><thead><tr>${cab.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${cuerpo.map(([a, ...l]) => `<tr><th scope="row">${a}</th>${l.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
// Barras partidas: cuánto del total se va en cada bloque.
const PARTES = [...BLOQUES.map(b => b[1]), 'Revisar y pagar'];
function apiladas(titulo, B) {
  const max = Math.max(...B.map(b => b.partes.reduce((x, y) => x + y, 0)), 0) || 1;
  return `<figure class="grafica largo"><figcaption>${titulo}</figcaption><div class="leyenda">${PARTES.map((p, i) => `<span><i class="p${i}"></i>${p}</span>`).join('')}</div>${B.map(b => `<div class="fila"><div class="nombre">${b.propuesta}. ${PROPUESTAS[b.propuesta].nombre}</div><div class="pista">${b.partes.map((v, i) => v > 0 ? `<i class="p${i}" tabindex="0" style="--v:${(v / max).toFixed(4)}" data-nota="${PARTES[i]}: ${seg(v)}" aria-label="${PARTES[i]}: ${seg(v)}"></i>` : '').join('')}<span>${seg(b.total)}</span></div></div>`).join('')}</figure>`;
}
// Un punto por persona y tarea: deja ver si el promedio esconde a alguien que tardó mucho más.
function puntos(titulo, f) {
  const max = Math.max(...f.map(x => +x.s_neto), 120) * 1.05;
  return `<figure class="grafica largo"><figcaption>${titulo}</figcaption>${Object.keys(PROPUESTAS).map(p => `<div class="fila"><div class="nombre">${p}. ${PROPUESTAS[p].nombre}</div><div class="puntos" style="--meta:${(120 / max).toFixed(4)}">${f.filter(x => x.propuesta === p).map(x => `<b tabindex="0" style="--v:${(x.s_neto / max).toFixed(4)}" data-nota="${esc(x.participante)}: ${seg(+x.s_neto)}" aria-label="${esc(x.participante)}: ${seg(+x.s_neto)}"></b>`).join('')}</div></div>`).join('')}<p class="ayuda eje">La línea vertical marca la meta de 2 minutos.</p></figure>`;
}
const detalle = h => `<details><summary>Ver en tabla</summary>${h}</details>`;

const RAZON = { calidad: r => `Menos envíos con datos malos: ${pct(Math.min(r.a.malos, r.b.malos))} frente a ${pct(Math.max(r.a.malos, r.b.malos))}.`, tiempo: r => `Más rápida para ${Math.max(...r.cuenta)} de ${r.personas} personas.`, preferencia: () => 'Mismo tiempo y calidad, pero la prefieren más.', '': () => 'No hay diferencia entre las dos.' };
const ESTADO = { 'sin datos': () => 'Sin datos todavía', 'faltan personas': r => `Van ${r.personas} de ${META} personas`, clara: () => '✓ Diferencia clara', dudosa: () => 'Puede ser casualidad: sume personas', empate: () => 'Empate: cualquiera sirve' };

function pintar() {
  const filas = visibles(), curso = filas.filter(f => f.completo === 'en curso'), f = filas.filter(x => x.completo !== 'en curso'), ok = f.filter(x => x.completo === 'sí');
  $('#vivo').textContent = `En vivo. ${personas(f)} personas, ${f.length} tareas. Ahora mismo: ${personas(curso)} en prueba.`;
  const nueva = JSON.stringify(filas.map(x => [x.sesion, x.posicion, x.recibido, x.completo])); if (nueva === firma) return; firma = nueva;
  const abierto = [...document.querySelectorAll('#salida details')].map(d => d.open);
  const D = decidir(f), listas = D.filter(r => r.personas >= META), q = escaneo(f);
  const med = (l, k) => mediana(l.filter(x => x[k] !== '').map(x => x[k]));
  const F = frecuencias(f), saltos = ok.reduce((a, x) => a + +x.saltos, 0), regresos = ok.reduce((a, x) => a + +x.regresos, 0);
  const R = resumen(f), P = Object.keys(PROPUESTAS);
  const menor = Math.min(...D.filter(r => r.personas).map(r => r.personas), Infinity), B = bloques(f), K = practica(f), X = mezcla(D), firme = D.every(r => r.estado !== 'dudosa'), full = ok.filter(x => PROPUESTAS[x.propuesta]);
  const ensayos = personas(todas.filter(x => x.modalidad === 'ensayo')), filtro = $('#f-mod').selectedOptions[0].text + ' · ' + $('#f-eq').selectedOptions[0].text;
  const orden = [...new Set(f.map(x => x.sesion))].map(s => f.filter(x => x.sesion === s)).sort((a, b) => a[0].inicio < b[0].inicio ? 1 : -1), de = (l, c) => l.find(x => x[c])?.[c] || '';
  const comentarios = orden.map(l => [l[0].participante, de(l, 'comentario')]).filter(x => x[1]);
  const dos = (r, t, k, txt, nota) => barras(t, [r.a, r.b].map((x, i) => [x.nombre, x[k], txt(x[k]), nota(x), i]));
  $('#salida').innerHTML = `
  <section class="tarjeta bloque solo-imprimir"><h2>Reporte de la prueba</h2>${tabla(['Dato', 'Valor'], [['Fecha del reporte', new Date().toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })], ['Datos incluidos', esc(filtro)], ['Personas', personas(f)], ['Tareas terminadas', `${ok.length} de ${f.length}`], ['Qué hizo cada persona', 'Escribió los datos de su cédula una vez y llenó cuatro formularios con escaneo.']])}</section>
  <section class="tarjeta bloque"><h2>Mejor opción de cada bloque</h2><p class="grande">${listas.length === D.length ? (X === undefined ? 'Hay un empate: elija la opción más simple de construir.' : firme ? (X ? `La mejor combinación ya existe: es la propuesta ${X}.` : 'La mejor combinación mezcla varias propuestas.') : X ? `Por ahora gana la propuesta ${X}. Falta confirmarlo con más personas.` : 'Por ahora gana una mezcla de propuestas. Falta confirmarlo con más personas.') : menor === Infinity ? 'Aún no hay datos. Aparecerán aquí cuando alguien termine una tarea.' : `Todavía no decida: faltan personas. Meta: ${META} por bloque.`}</p>
  ${menor === Infinity && ensayos ? `<p>Hay ${plural(ensayos, 'ensayo', 'ensayos')}. Para verlos, elija «Solo ensayos» en Modalidad.</p>` : ''}
  <div class="decisiones">${D.map(r => `<div><span class="ayuda">${r.titulo}</span><b>${r.personas ? r.gana || 'Empate' : '–'}</b>${r.personas ? `<span>${RAZON[r.razon](r)}</span>` : ''}<span class="estado ${r.estado}">${ESTADO[r.estado](r)}</span></div>`).join('')}</div>
  ${X === null ? `<p>${listas.length === D.length ? 'Esa mezcla no se ha probado completa. Pruébela' : 'Por ahora, lo mejor de cada bloque forma una mezcla que no es ninguna de las cuatro. Si se mantiene, pruébela'} con 5 personas antes de construirla.</p>` : X && listas.length < D.length ? `<p>Por ahora, lo mejor de cada bloque coincide con la propuesta ${X}.</p>` : ''}</section>
  <section class="tarjeta bloque"><h2>Resultado por bloque</h2><div class="pares">${D.map(r => `<h3>${r.titulo}</h3>${dos(r, r.id === 'pasos' ? 'Tiempo de todo el formulario (mediana)' : 'Tiempo (mediana)', 'tiempo', seg, x => `${x.nombre}: ${seg(x.tiempo)}. ${x.n} tareas.`)}${dos(r, r.id === 'documento' ? 'Falló la lectura o hubo avisos' : r.id === 'pasos' ? 'Intentó enviar con datos por corregir' : 'Recibió un aviso de error', 'avisos', pct, x => `${x.nombre}: ${pct(x.avisos)} de ${x.n} tareas.`)}${dos(r, 'Se envió con un dato malo', 'malos', pct, x => `${x.nombre}: ${pct(x.malos)} de ${x.n} tareas.`)}${dos(r, 'Personas que la prefieren', 'votos', String, x => `${x.nombre}: ${plural(x.votos, 'persona', 'personas')}.`)}`).join('')}</div>
  <p>Saltos automáticos: ${saltos}. La persona se devolvió en <b>${saltos ? pct(100 * regresos / saltos) : '–'}</b>${saltos && regresos / saltos > .1 ? ': estorban, conviene quitarlos' : ''}.</p></section>
  <section class="tarjeta bloque"><h2>Resultado por propuesta completa</h2>${apiladas('Tiempo promedio y en qué bloque se va', B)}${puntos('Tiempo de cada persona', full)}${detalle(tabla(['Medida', ...P], [['Tareas', ...R.map(r => r.n)], ['Tiempo total (mediana)', ...R.map(r => seg(r.tiempo))], ...PARTES.map((p, i) => [`${p} (promedio)`, ...B.map(b => seg(b.partes[i] ?? null))]), ['Completadas', ...R.map(r => pct(r.completas))], ['En menos de 2 minutos', ...R.map(r => pct(r.menos2))], ['Avisos por tarea', ...R.map(r => r.avisos === null ? '–' : num(r.avisos))], ['Todos los datos correctos', ...R.map(r => pct(r.perfectos))], ['Facilidad, de 1 a 7', ...R.map(r => r.facilidad === null ? '–' : num(r.facilidad))]]))}
  ${barras('Facilidad (mediana, de 1 a 7)', R.map(r => [`${r.propuesta}. ${PROPUESTAS[r.propuesta].nombre}`, r.facilidad, r.facilidad === null ? '–' : num(r.facilidad)]), true)}</section>
  <section class="tarjeta bloque"><h2>¿Escanear ahorra tiempo?</h2>${barras('Tiempo para tener listos los datos del documento (mediana)', [['Escanear, lectura a la primera', q.bien, seg(q.bien)], ['Escanear, con alguna falla', q.con, seg(q.con)], ['Escribir a mano', q.mano, seg(q.mano), '', true]], true)}
  <p>${!q.n || q.mano === null ? 'Falta completar al menos un escaneo y una escritura a mano.' : `${q.personas < META ? `Por ahora, con ${plural(q.personas, 'persona', 'personas')}. ` : ''}${q.todas < q.mano ? `<b>Escanear ahorra ${seg(q.mano - q.todas)}.</b>` : `<b>Escanear tarda ${seg(q.todas - q.mano)} más que escribir.</b>`}${q.tasa === null || q.tasa === 0 || q.tasa === 100 ? '' : ` Deja de ahorrar si fallan más de ${q.tasa} de cada 100 lecturas.`}`}</p>
  ${q.n ? `<p>Fallaron <b>${num(q.fallaron)} de cada 100</b> escaneos (${q.n} en total). ${num(q.codigo)} de cada 100 se leyeron por código de barras.${q.sola === null ? '' : ` La cámara tomó las fotos sola en ${num(q.sola)} de cada 100.`}</p>` : ''}</section>
  <section class="tarjeta bloque"><h2>Errores más frecuentes</h2>${F.length ? barras('Veces que ocurrió', F.slice(0, 10).map(x => [`${NOMBRE[x.campo] || x.campo}: ${x.tipo}${x.etapa === 'quedó' ? ' (se envió así)' : ''}`, x.veces, String(x.veces), `${plural(x.veces, 'vez', 'veces')}. ${x.s === null ? '' : `Corregirlo toma ${seg(x.s)}.`}`]), true) + detalle(tabla(['Campo', 'Tipo de error', 'Veces', 'Tiempo para corregir'], F.map(x => [esc(NOMBRE[x.campo] || x.campo), esc(x.tipo) + (x.etapa === 'quedó' ? ' (se envió así)' : ''), x.veces, seg(x.s)]))) : '<p>Aún no hay errores.</p>'}</section>
  <section class="tarjeta bloque"><h2>Dónde se va el tiempo</h2>${barras('Segundos en cada campo (mediana de quienes lo escribieron)', CAMPOS.map(c => { const l = ok.filter(x => +x['s_' + c] > 0.5), m = med(l, 's_' + c); return [NOMBRE[c], m, seg(m), `${NOMBRE[c]}: ${seg(m)}. ${l.length} tareas.`]; }).filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]), true)}
  ${barras('Efecto de la práctica: tiempo según el orden en que se llenó (mediana)', ['Primer formulario', 'Segundo', 'Tercero', 'Cuarto'].map((n, i) => [n, K[i], seg(K[i])]), true)}<p class="ayuda">Es normal que baje: la persona ya conoce el formulario. Por eso cada quien recibe las propuestas en distinto orden. El primero es el más parecido a un ciudadano real.</p></section>
  <section class="tarjeta bloque"><h2>Comentarios</h2>${comentarios.length ? comentarios.map(([n, t]) => `<blockquote><p>${esc(t)}</p><footer>${esc(n)}</footer></blockquote>`).join('') : '<p>Aún no hay comentarios.</p>'}</section>
  <section class="tarjeta bloque"><h2>Cada sesión</h2>${orden.length ? '<div class="corta">' + tabla(['Código', 'Fecha', 'Equipo', 'A mano', ...P, 'Datos malos', 'Prefiere'], orden.map(l => { const t = p => { const x = l.find(y => y.propuesta === p); return !x ? '–' : x.completo === 'sí' ? seg(+x.s_neto) : 'No terminó'; }; return [esc(l[0].participante), new Date(l[0].inicio).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }), esc(l[0].dispositivo), t('M'), ...P.map(t), l.reduce((a, x) => a + +(x.datos_malos || 0), 0), D.map(r => esc(de(l, 'prefiere_' + r.id))).filter(Boolean).join(', ') || '–']; })) + '</div>' : '<p>Aún no hay sesiones.</p>'}</section>
  <section class="tarjeta bloque solo-imprimir"><h2>Cómo leer este reporte</h2><ul class="lista"><li>En cada bloque gana la opción con menos datos malos, si la diferencia es de 10 puntos o más. Si no, la más rápida para más personas. Si empatan, la preferida.</li><li>Se necesitan ${META} personas por bloque. «Diferencia clara» significa que sería raro verla por casualidad (menos de 5 %).</li><li>El lector de cédulas de esta prueba no es el de la entidad: sus tiempos y fallas pueden ser distintos.</li><li>Si alguien escribió mal un dato igual en todas las tareas, la prueba no lo detecta.</li></ul></section>`;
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
addEventListener('beforeprint', () => document.querySelectorAll('#salida details').forEach(d => { d.antes = d.open; d.open = true; }));
addEventListener('afterprint', () => document.querySelectorAll('#salida details').forEach(d => { d.open = d.antes; }));
$('#f-mod').onchange = $('#f-eq').onchange = () => { firma = ''; pintar(); };
$('#entrar').onsubmit = async e => {
  e.preventDefault(); const b = $('#entrar .boton'), usuario = $('#usuario').value.trim(), clave = $('#clave').value;
  if (!usuario || !clave) { $('#e-clave').textContent = 'Escriba el usuario y la contraseña.'; return; }
  b.disabled = true; $('#e-clave').textContent = '';
  try {
    const x = await fetch(ENVIO + '/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario, clave }) });
    if (x.ok) { token = (await x.json()).token; sessionStorage.setItem(GUARDA, token); $('#clave').value = ''; traer(); }
    else $('#e-clave').textContent = x.status === 429 ? 'Demasiados intentos. Espere un minuto.' : 'El usuario o la contraseña no son correctos.';
  } catch { $('#e-clave').textContent = 'Sin conexión. Intente otra vez.'; }
  b.disabled = false;
};
$('#salir').onclick = () => { fetch(ENVIO + '/salir', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {}); clearTimeout(reloj); olvidar(); pedir(''); };
$('#enlace').textContent = new URL('./?remoto', location.href).href;
$('#copiar').onclick = async () => { await navigator.clipboard.writeText($('#enlace').textContent); $('#copiar').textContent = 'Copiado'; setTimeout(() => { $('#copiar').textContent = 'Copiar enlace'; }, 2000); };
localStorage.removeItem('pruebas-primer-pago-clave'); // clave de la versión anterior
traer();
