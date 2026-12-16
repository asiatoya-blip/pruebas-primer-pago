# Prueba del formulario de primer pago

Prototipo para comparar opciones con personas. Mide tiempo, escritura y tipos de error. No recibe pagos y no es un sitio oficial.

## Parte 1. Documento: ¿escanear ahorra tiempo?

| Tarea | Qué pasa |
|---|---|
| **E** | Escanea |
| **F** | Escanea, la primera lectura falla siempre y la persona decide: repetir la foto o escribir |
| **M** | Escribe los datos a mano |

Cada persona usa **su propia cédula**, amarilla o digital:

- **Amarilla:** lee el código de barras del reverso (número, nombres, apellidos y nacimiento) y el texto impreso (lugar de expedición).
- **Digital:** lee la zona MRZ del reverso y el texto del frente.

Se miden solos el tiempo de las fotos, el de la lectura y las lecturas que fallan. El lector es de uso libre (ZXing y Tesseract). **No es el de la entidad**, así que sus tiempos y fallas pueden ser distintos.

**Cómo se sabe qué dato está mal.** La referencia es el código de barras. Si no se pudo leer, se usa lo que coincide en dos de las tres tareas. Si nada coincide, la calidad de esa persona queda sin dato. Las tildes no cuentan como error; la eñe sí, cuando la referencia la trae.

### Privacidad

- La foto y los datos se leen en el equipo. No se envían ni se guardan, y se borran de la memoria al terminar.
- La política de seguridad de la página solo permite comunicarse con este sitio, las fuentes de Google y el receptor de resultados. El receptor rechaza cualquier columna desconocida.
- Del código de barras solo se usa el texto. Las plantillas de huella que contiene se descartan sin leerlas.
- La persona autoriza antes de usar su cédula, y puede seguir sin ella.
- Jurídica debe revisar el texto de autorización antes de una prueba amplia (Ley 1581 de 2012).

El tablero calcula cuántas lecturas de cada 100 pueden fallar antes de que escanear deje de ahorrar tiempo, y lo compara con las que fallaron en la prueba.

## Parte 2. Formulario: tres decisiones en cuatro versiones

| | Páginas | Correo | Dirección |
|---|---|---|---|
| **A** | Una | Una vez | Campo abierto |
| **B** | Una | Dos veces | Casillas |
| **C** | Tres pasos | Una vez | Casillas |
| **D** | Tres pasos | Dos veces | Campo abierto |

Cada persona ve las cuatro y, con ellas, cada opción dos veces. Por eso bastan cuatro versiones para tomar tres decisiones.

## Resultados en vivo

`panel.html` se actualiza cada 4 segundos y pide una clave. Muestra el flujo recomendado, los gráficos, los errores más frecuentes y en qué campo se va el tiempo. Se puede guardar en PDF.

Recomienda una opción con esta regla:

1. **Calidad.** Gana la que tenga menos envíos con datos malos, si la diferencia es de 10 puntos o más.
2. **Tiempo.** Si no, gana la más rápida para más personas.
3. **Facilidad.** Si empatan, gana la mejor calificada.

Pide 12 personas por decisión. «Diferencia clara» significa que sería raro verla por casualidad (menos de 5 %).

## Cómo hacer la prueba

**Ensayo.** Pruebe primero con el tipo de sesión «Ensayo». Esos datos no cuentan.

**Presencial.** Asigne un número a cada persona. Use 12 personas o múltiplos de 12, para equilibrar el orden de las dos partes. Incluya celulares de gama baja y personas mayores.

**A distancia.** Envíe el enlace con `?p=` y un número distinto para cada persona. Hace las dos partes con su propia cédula y su celular.

Si se va la conexión, los datos esperan en el equipo y se envían al volver. No cierre la página hasta leer «Resultados guardados».

No mezcle conclusiones: use los filtros de modalidad y equipo del tablero.

## Qué se guarda

Nunca se guarda lo que la persona escribe, ni fotos. Solo, si el tipo de vía venía abreviado, cuál abreviatura usó.

| Columna | Significado |
|---|---|
| `s_neto` | Segundos de la tarea. Descuenta «Ver mis datos» y, en la parte 2, la cámara simulada |
| `s_<campo>`, `borrados_<campo>`, `avisos_<campo>` | Segundos, borrados y avisos de error en cada campo |
| `saltos`, `regresos` | Saltos automáticos y veces que la persona se devolvió |
| `via_abreviada` | Abreviatura escrita: cll, kra… Sirve para ampliar la lista |
| `s_escaneo`, `s_lectura` | Segundos tomando las fotos y segundos de lectura |
| `via_lectura` | Cómo se leyó: código de barras, MRZ o texto |
| `fallos_lectura`, `tras_falla` | Lecturas que fallaron solas y qué hizo la persona |
| `camara_fallo` | Si la cámara no abrió |
| `datos_malos`, `cuales_malos` | Datos enviados que no coinciden con la referencia |
| `error_lectura_corregido` | Si la persona corrigió los datos mal leídos. En la parte 2 la lectura es simulada y trae a propósito un apellido mal leído |
| `errores` | Cada error: campo, tipo, si fue aviso o se envió así, y segundos para corregir |

«Descargar errores» entrega la misma lista con un error por fila.

## Límites

- El lector se probó con muestras sintéticas. Falta confirmar con cédulas reales; haga primero varios ensayos.
- En la parte 2 la captura es simulada. La lectura dura lo que tardó la real de esa persona. Los datos de contacto son inventados, para saber si el correo y la dirección quedaron bien.
- Solo cédula de ciudadanía. No lee cédula de extranjería ni PDF.

## Desarrollo

`node --test logica.test.js` prueba la lógica. Para verlo: `python -m http.server 8787 --bind 127.0.0.1`. Con `?ver=A` (B, C o D) se abre una propuesta sin medir.

La carpeta `servidor` recibe los datos: un Worker de Cloudflare con base de datos D1 (`esquema.sql`). Solo acepta columnas conocidas y envíos desde esta página. La clave del tablero está en `servidor/.clave.json`, que no se publica. Para publicarlo: `npx cf deploy --secrets-file .clave.json`.

La carpeta `lib` contiene ZXing (MIT) y Tesseract (Apache 2.0). Los municipios vienen de la DIVIPOLA del DANE.
