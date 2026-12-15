# Prueba del formulario de primer pago

Prototipo para comparar cuatro formularios con personas. Mide tiempo, escritura y errores. Usa datos ficticios, no recibe pagos y no es un sitio oficial.

## Qué se compara

| | Correo una vez, con aviso | Correo dos veces, con aviso |
|---|---|---|
| **Una página** | A | B |
| **Tres pasos** | C | D |

Todo lo demás es igual. Así, la diferencia entre A y B (o C y D) se debe al correo, y la diferencia entre A y C (o B y D) se debe a los pasos.

Las cuatro ofrecen las mismas opciones de captura: Escanear documento, Adjuntar imágenes, Adjuntar PDF y escribir a mano.

## Cómo hacer la prueba

1. Asigne un número a cada persona: 1, 2, 3… El número define el orden de las propuestas, para que ninguna gane por práctica.
2. Elija la tarea «Con escaneo». Si quiere medir toda la escritura, repita con otro grupo en «Escribir todo a mano».
3. Muestre la ficha ficticia en papel o en otra pantalla. Si usa el botón «Ver mis datos», ese tiempo se descuenta.
4. No ayude ni comente mientras la persona llena el formulario.
5. Al final de la jornada, descargue el CSV en cada equipo. En «Resultados» puede unir los de varios equipos.

Use grupos de 4, 8, 12… personas para que el orden quede balanceado. Con 8 se ven los problemas evidentes; para comparar tiempos con confianza, procure 20 o más. Incluya personas mayores y celulares de gama baja.

## Qué se guarda

Solo en el navegador del equipo, hasta que alguien lo borre. Nunca se guarda lo que la persona escribe: se compara con la ficha y se guarda si coincide.

| Columna | Significado |
|---|---|
| `s_neto` | Segundos totales menos la captura simulada (`s_escaneo`) y la consulta de la ficha (`s_tarjeta`) |
| `s_tecleo` y `s_<campo>` | Segundos con el cursor en los campos |
| `teclas`, `borrados` | Cantidad escrita y borrada |
| `avisos` y `avisos_<campo>` | Mensajes de error que vio la persona |
| `intentos_fallidos` | Veces que tocó Continuar o Pagar con datos por corregir |
| `sugerencias`, `sugerencias_usadas` | Correcciones ofrecidas; correcciones y dominios aceptados |
| `correo2_pegado` | Si copió y pegó el correo en lugar de escribirlo otra vez |
| `datos_malos`, `cuales_malos` | Datos enviados que no coinciden con la ficha |
| `correo_bien` | Si el correo enviado es el de la ficha |
| `error_lectura_corregido` | La lectura trae a propósito un apellido mal leído. Dice si la persona lo corrigió |
| `facilidad` | De 1, muy difícil, a 7, muy fácil |

## Límites

- La cámara y la lectura son simuladas (3 segundos). El tiempo real del escaneo se mide en el sistema de la entidad.
- Copiar datos de una ficha es más lento que escribir los propios. Sirve para comparar propuestas, no para prometer un tiempo exacto.
- La lista de municipios es corta.

## Desarrollo

Sin dependencias. `node --test` prueba la lógica. Para verlo: `python -m http.server`. Con `?ver=A` (B, C o D) se abre una propuesta sin medir.
