# Prueba del formulario de primer pago

Prototipo para comparar opciones con personas. Mide tiempo, escritura y tipos de error. No recibe pagos y no es un sitio oficial.

## Qué hace cada persona

Siete tareas, siempre con **su propia cédula y sus propios datos**. No hay datos inventados ni cámara simulada.

| Tarea | Qué hace |
|---|---|
| **M** | Escribe a mano los datos de su cédula |
| **I** | Sube una foto de cada lado de su cédula |
| **P** | Sube un PDF de su cédula, a color o en blanco y negro |
| **A, B, C, D** | Escanea su cédula y llena el formulario completo |

En I y P se pregunta primero si tiene el archivo. Quien no lo tiene se salta la tarea y queda registrado: también es un resultado. M va en un extremo de la prueba; I y P, en el otro. Así la mitad de las personas las hace al comienzo.

Los cuatro formularios comparten el mismo diseño, basado en el Kit UI 9.2 de GOV.CO: lo leído de la cédula aparece como ficha para comparar, y solo se abre lo que falte o se quiera corregir. Solo cambian las tres cosas de la tabla siguiente.

En celular el escaneo es obligatorio en A, B, C y D: solo se puede adjuntar imágenes o PDF, o escribir, después de intentarlo, como pasaría si falla. En computador, desde el 17 de diciembre de 2026, la persona elige libremente cómo dar los datos, porque escanear con la cámara del computador casi nunca funcionó; queda registrado con qué terminó.

| | Páginas | Correo | Dirección |
|---|---|---|---|
| **A** | Una | Una vez | Campo abierto |
| **B** | Una | Dos veces | Casillas |
| **C** | Tres pasos | Una vez | Casillas |
| **D** | Tres pasos | Dos veces | Campo abierto |

Cada persona ve cada opción dos veces. Por eso bastan cuatro versiones para tomar las tres decisiones. La cuarta decisión, escanear o escribir, compara M con las otras.

## El escáner

Ocupa toda la pantalla y **toma las fotos solo**. Dibuja una silueta de la cédula para saber cómo ubicarla: la foto en el frente; la huella y el código de barras, o las líneas de letras, en el reverso. Avisa si hay poca luz, reflejo, movimiento o desenfoque. El botón «Tomar foto» solo aparece si pasan 12 segundos sin lograrlo.

- **Cédula amarilla:** lee el código de barras del reverso (número, nombres, apellidos y nacimiento) y el lugar de expedición impreso.
- **Cédula digital:** lee la zona MRZ del reverso y el texto del frente.

**Lugar de expedición.** Nunca se copia como se leyó. Se busca un municipio del país dentro del texto: «me paso SOPO exp» queda como «Sopó, Cundinamarca». Si hay varios con el mismo nombre, la persona elige. Si no se reconoce ninguno, el campo queda vacío.

**Fotos y PDF.** El PDF se abre en el mismo equipo (PDF.js) y se dibujan sus primeras cuatro hojas a 300 puntos por pulgada. El lector busca la cédula dentro de la hoja, reconoce cada lado, endereza las acostadas o al revés y lee igual en color, grises o blanco y negro. Si no logra leer, prueba otra vez con un ajuste para copias desparejas. No abre PDF con clave.

El lector es de uso libre (ZXing y Tesseract). **No es el de la entidad.**

**Cómo se sabe qué dato está mal.** La referencia es el código de barras. Para lo demás, se comparan las tareas entre sí. Si no coinciden, al final la persona dice cuál es el dato correcto. Las tildes no cuentan como error; la eñe sí.

### Privacidad

- La foto y los datos se leen en el equipo. No se envían ni se guardan, y se borran de la memoria al terminar.
- La política de seguridad de la página solo permite comunicarse con este sitio, las fuentes de Google y el receptor de resultados. El receptor rechaza cualquier columna desconocida.
- Del código de barras solo se usa el texto. Las plantillas de huella que contiene se descartan sin leerlas.
- La persona autoriza antes de usar su cédula, y puede seguir sin ella.
- En el formulario, la autorización se pide al tocar una opción y sigue con ella. Hasta el 17 de diciembre de 2026 era una casilla encima de las opciones: hizo tropezar a 4 de las 7 sesiones en computador. Si alguien no autoriza, queda en `errores` como `autoriza~no autorizó`.
- Jurídica debe revisar el texto de autorización antes de una prueba amplia (Ley 1581 de 2012).

El tablero calcula cuántas lecturas de cada 100 pueden fallar antes de que escanear deje de ahorrar tiempo, y lo compara con las que fallaron en la prueba.

## Resultados en vivo

`panel.html` pide usuario y contraseña. Hay 3 usuarios; sus claves están en `ACCESOS-TABLERO.txt`, que no se publica. La sesión vence a las 12 horas o al cerrar la pestaña.

Compara **cámara, fotos, PDF y escribir a mano**, por separado en computador y en celular: quién lo logra al primer intento, tiempo, datos malos, preferencia, quién ya tenía el archivo y qué falló. El tiempo no incluye preparar el archivo.

Compara **celular y computador**: éxito al primer intento, tiempo, datos mal leídos, facilidad, qué falló y qué detuvo a la persona frente a la cámara. El equipo se detecta solo. Meta: 12 personas en cada uno. Gana donde más se logra a la primera; si empatan, donde toma menos tiempo, y luego donde es más fácil.

«¿Le sirve a todo el mundo?» compara por edad, costumbre de hacer trámites, tipo de cédula, tamaño de letra y navegador. Busque al menos 5 personas de 60 años o más. Con grupos pequeños sirve para descubrir problemas, no para comparar.

Mide los formularios de dos formas:

- **Por bloque** (documento, correo, dirección y páginas): qué opción gana en cada parte.
- **Por propuesta completa**: cuánto tarda todo, en qué bloque se va el tiempo y qué tan fácil fue.

Con los ganadores de cada bloque dice si la mejor combinación ya es una de las cuatro propuestas o es una mezcla sin probar. «Generar reporte» abre el reporte completo para guardarlo en PDF.

Recomienda una opción con esta regla:

1. **Calidad.** Gana la que tenga menos envíos con datos malos, si la diferencia es de 10 puntos o más.
2. **Tiempo.** Si no, gana la más rápida para más personas.
3. **Preferencia.** Si empatan, gana la que más personas prefieren.

Pide 12 personas por decisión. «Diferencia clara» significa que sería raro verla por casualidad (menos de 5 %).

## Cómo hacer la prueba

**Ensayo.** Pruebe primero con «Hacer un ensayo». Esos datos no cuentan.

**Presencial.** Abra la página y toque «Iniciar prueba». Nadie escribe nombre ni número: cada sesión recibe un código al azar y el servidor asigna el orden de tareas menos usado. Use 16 personas, u otro múltiplo de 8. El tablero pide 12 como mínimo. Incluya celulares de gama baja y personas mayores.

**Archivos.** Pida antes a cada persona una foto de cada lado y un PDF de su cédula, como los enviaría en un trámite. Si la prueba se hace en un equipo prestado, borre esos archivos y vacíe la papelera al terminar.

**A distancia.** Envíe a todos el mismo enlace, terminado en `?remoto`. Está en el tablero, con un botón para copiarlo.

Al final, cada persona dice qué prefirió en cada bloque y puede dejar un comentario.

Si se va la conexión, los datos esperan en el equipo y se envían al volver. No cierre la página hasta leer «Resultados guardados».

No mezcle conclusiones: use los filtros de modalidad y equipo del tablero.

## Qué se guarda

Nunca se guardan las fotos, los datos del formulario, el nombre ni la dirección IP. De lo escrito solo queda la abreviatura del tipo de vía, si la usó, y el comentario final.

| Columna | Significado |
|---|---|
| `participante`, `orden` | Código al azar de la sesión y orden de tareas asignado, de 1 a 8 |
| `s_neto` | Segundos de toda la tarea |
| `s_documento` | Segundos hasta tener los datos de la cédula: abrir la cámara, leer, repetir si falla y corregir. No incluye el tiempo de solo mirar lo leído |
| `s_<campo>`, `borrados_<campo>`, `avisos_<campo>` | Segundos, borrados y avisos de error en cada campo |
| `saltos`, `regresos` | Saltos automáticos y veces que la persona se devolvió |
| `via_abreviada` | Abreviatura escrita: cll, kra… Sirve para ampliar la lista |
| `s_escaneo`, `s_lectura` | Segundos tomando las fotos y segundos de lectura |
| `via_lectura` | Cómo se leyó: código de barras, MRZ o texto |
| `fallos_lectura`, `tras_falla` | Lecturas que fallaron solas y qué hizo la persona |
| `camara_fallo` | Si la cámara no abrió |
| `captura` | Si las fotos se tomaron solas o con el botón |
| `dispositivo`, `sistema`, `resolucion` | Celular, computador o tableta; sistema; y tamaño de la imagen de la cámara |
| `fallas_escaneo` | Cada falla: lado que no se leyó y causa más probable, cámara que no abrió y por qué, o escaneo cancelado |
| `esc_<causa>` | Segundos que cada aviso del escáner tuvo detenida a la persona |
| `edad`, `ayuda` | Grupo de edad y cómo hace sus trámites por internet. Se preguntan después de la autorización y antes de las tareas, fuera del tiempo medido |
| `cedula` | Amarilla o digital, según lo que leyó el escáner o lo que tocó la persona. Vacío si no se supo |
| `navegador` | Navegador, o si la página se abrió dentro de otra aplicación, que puede bloquear la cámara |
| `letra` | Tamaño de letra del equipo, en por ciento. Desde 115 se cuenta como ampliada. Si el navegador no lo informa, queda en 100 |
| `archivo` | Si ya tenía la foto o el PDF, lo preparó para la prueba o no lo tiene |
| `archivo_color` | Color o blanco y negro. Los grises cuentan como blanco y negro |
| `fallas_archivo` | Cada falla con fotos o PDF: clave, formato no compatible o lado que no se leyó |
| `facil_escaneo` | Qué tan fácil fue escanear en ese equipo, de 1 a 7. Solo se pregunta si usó la cámara |
| `orden_documento` | Las cuatro formas de dar la cédula, ordenadas por la persona de la mejor a la peor. `prefiere_documento` es la primera |
| `eleccion_libre` | «sí» si en ese formulario pudo elegir cómo dar la cédula (computador) |
| `prefiere_<bloque>`, `comentario` | Respuestas de la última pantalla |
| `datos_malos`, `cuales_malos` | Datos enviados que no coinciden con la referencia |
| `error_lectura_corregido` | Si la persona corrigió los datos que el lector leyó mal |
| `errores` | Cada error: campo, tipo, si fue aviso o se envió así, y segundos para corregir |

«Descargar errores» entrega la misma lista con un error por fila.

## Límites

- El código de barras ya leyó una cédula amarilla real. Falta confirmar la captura automática en varios celulares y la cédula digital.
- Hasta el 18 de diciembre de 2026 la página no entendía direcciones como «av kr 24 # 72 10 sur» ni avenidas con nombre. Los errores de dirección de las sesiones anteriores pueden ser de la página, no de la persona.
- Si alguien escribe mal un dato igual en todas las tareas, la prueba no puede detectarlo.
- Solo cédula de ciudadanía. No lee cédula de extranjería.
- Fotos y PDF se probaron solo con muestras ficticias de diseño simple (295 de 300 con todos los datos bien). Una fotocopia real tiene trama de fondo y puede fallar más.
- Las fotos HEIC del iPhone no abren en la mayoría de los navegadores de computador. Queda registrado como «formato no compatible».

## Desarrollo

`node --test logica.test.js` prueba la lógica. Para verlo: `python -m http.server 8787 --bind 127.0.0.1`. Con `?ver=A` (B, C o D) se abre una propuesta sin medir.

La carpeta `servidor` recibe los datos: un Worker de Cloudflare con base de datos D1 (`esquema.sql`). Solo acepta columnas conocidas y envíos desde esta página. Para publicarlo: `npx cf deploy`. `node usuarios.mjs` crea claves nuevas para los 3 usuarios y deja en `usuarios.sql` lo que se carga en la base.

La carpeta `lib` contiene ZXing (MIT), Tesseract (Apache 2.0) y PDF.js (Apache 2.0). Los municipios vienen de la DIVIPOLA del DANE.
