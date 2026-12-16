// Recibe los resultados de las pruebas a distancia en una hoja de cálculo de Google.
// 1. Cree una hoja nueva. En Extensiones > Apps Script, pegue este archivo.
// 2. Implementar > Nueva implementación > Aplicación web. Ejecutar como: usted. Acceso: cualquier persona.
// 3. Copie la dirección que termina en /exec y péguela en la constante ENVIO de app.js.
// Acepta solo envíos con la forma de esta prueba. No llegan nombres ni datos escritos por las personas.
function doPost(e) {
  const filas = JSON.parse(e.postData.contents);
  if (!Array.isArray(filas) || !filas.length || filas.length > 10 || !filas.every(f => f && f.sesion && f.propuesta)) throw new Error('Formato no válido');
  const candado = LockService.getScriptLock();
  candado.waitLock(20000);
  try {
    const hoja = SpreadsheetApp.getActive().getSheets()[0];
    if (!hoja.getLastRow()) hoja.appendRow(Object.keys(filas[0]).slice(0, 80));
    const columnas = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
    // Un texto que empieza por = + - @ podría ejecutarse como fórmula: se guarda como texto.
    const celda = x => typeof x === 'number' ? x : String(x === undefined ? '' : x).slice(0, 2000).replace(/^([=+\-@])/, "'$1");
    filas.forEach(f => hoja.appendRow(columnas.map(c => celda(f[c]))));
  } finally { candado.releaseLock(); }
  return ContentService.createTextOutput('ok');
}
