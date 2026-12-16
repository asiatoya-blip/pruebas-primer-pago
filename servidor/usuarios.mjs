// Crea los 3 usuarios del tablero con claves al azar. Deja las claves en ACCESOS-TABLERO.txt y solo sus huellas en usuarios.sql (ninguno se publica).
import { randomInt, randomBytes, createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const L = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789', clave = () => Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => L[randomInt(L.length)]).join('')).join('-');
const u = ['admin1', 'admin2', 'admin3'].map(usuario => { const c = clave(), sal = randomBytes(16).toString('hex'); return { usuario, c, sal, h: createHash('sha256').update(sal + c).digest('hex') }; });
writeFileSync(new URL('usuarios.sql', import.meta.url), `DELETE FROM accesos; DELETE FROM usuarios; INSERT INTO usuarios (usuario, sal, huella) VALUES ${u.map(x => `('${x.usuario}', '${x.sal}', '${x.h}')`).join(', ')};\n`);
writeFileSync(new URL('../ACCESOS-TABLERO.txt', import.meta.url), `Tablero: https://asiatoya-blip.github.io/pruebas-primer-pago/panel.html\r\n\r\n${u.map(x => `Usuario: ${x.usuario}\r\nContraseña: ${x.c}`).join('\r\n\r\n')}\r\n\r\nEntregue un usuario a cada administrador. No publique este archivo.\r\nPara cambiar las claves: pídalo, o ejecute servidor/usuarios.mjs y cargue usuarios.sql.\r\n`);
