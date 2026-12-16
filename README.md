# Prueba del formulario de primer pago

Prototipo para comparar opciones con personas. Mide tiempo, escritura y tipos de error. Usa datos ficticios, no recibe pagos y no es un sitio oficial.

## Parte 1. Documento: ¿escanear ahorra tiempo?

| Tarea | Qué pasa |
|---|---|
| **E** | Escanea y la lectura sale bien |
| **F** | Escanea, la lectura falla una vez y la persona decide: repetir la foto o escribir |
| **M** | Escribe los datos a mano |

La cámara es real: la persona fotografía un documento ficticio impreso (`documentos.html`). No se toma ni se guarda ninguna imagen. La lectura es simulada y dura los segundos que usted indique al empezar.

La página calcula el **punto de equilibrio**: cuántas lecturas de cada 100 pueden fallar antes de que escanear deje de ahorrar tiempo. Ese número se compara con las fallas reales de preproducción.

## Parte 2. Formulario: tres decisiones en cuatro versiones

| | Páginas | Correo | Dirección |
|---|---|---|---|
| **A** | Una | Una vez | Campo abierto |
| **B** | Una | Dos veces | Casillas |
| **C** | Tres pasos | Una vez | Casillas |
| **D** | Tres pasos | Dos veces | Campo abierto |

Cada persona ve las cuatro y, con ellas, cada opción dos veces. Por eso bastan cuatro versiones para tomar tres decisiones.

## Regla para decidir

1. **Primero la calidad.** Se descarta la opción que deje más datos malos enviados.
2. **Luego el tiempo.** Entre las que quedan, gana la más rápida en la mayoría de las personas, no solo en la mediana.
3. **Si empatan,** gana la que las personas califican como más fácil.

| Decisión | Se mira | Cambia si |
|---|---|---|
| Escanear o escribir primero | Punto de equilibrio y fallas reales | Las fallas reales superan el equilibrio |
| Correo una o dos veces | Correo mal enviado; segundos; si pegaron el segundo | Dos veces no reduce los correos malos |
| Dirección abierta o casillas | Dirección mal enviada; segundos | El campo abierto entiende mal más direcciones |
| Una página o tres pasos | Tiempo total; abandono; facilidad | — |
| Saltos automáticos | Porcentaje de veces que la persona se devuelve | Se devuelven en más del 10 % |

## Cómo hacer la prueba

**Presencial.** Asigne un número a cada persona. Use 12 personas o múltiplos de 12, para equilibrar el orden de las dos partes. Antes, mida en preproducción cuánto tarda la lectura y cuántas fallan de 20. Pruebe en celulares de gama baja y con personas mayores.

**A distancia.** Envíe el enlace con `?p=` y un número distinto para cada persona. Solo hace la parte 2, porque no tiene el documento impreso. Al final, la persona comparte su archivo de resultados.

Para que los resultados a distancia lleguen solos, siga los pasos de `hoja-google.gs` y pegue la dirección en `ENVIO`, al comienzo de `app.js`.

No mezcle conclusiones: compare la modalidad (`modalidad`) y el equipo (`dispositivo`) por separado.

## Qué se guarda

Nunca se guarda lo que la persona escribe, ni fotos. Solo, si el tipo de vía venía abreviado, cuál abreviatura usó.

| Columna | Significado |
|---|---|
| `s_neto` | Segundos de la tarea. Descuenta «Ver mis datos» y, en la parte 2, la cámara simulada |
| `s_<campo>`, `borrados_<campo>`, `avisos_<campo>` | Segundos, borrados y avisos de error en cada campo |
| `saltos`, `regresos` | Saltos automáticos y veces que la persona se devolvió |
| `via_abreviada` | Abreviatura escrita: cll, kra… Sirve para ampliar la lista |
| `tras_falla` | Qué hizo cuando falló la lectura |
| `camara_fallo` | Si la cámara no abrió |
| `datos_malos`, `cuales_malos` | Datos enviados que no coinciden con los ficticios |
| `error_lectura_corregido` | La lectura trae a propósito un apellido mal leído. Dice si la persona lo corrigió |
| `errores` | Cada error: campo, tipo, si fue aviso o se envió así, y segundos para corregir |

«Descargar errores» entrega la misma lista con un error por fila.

## Límites

- La lectura es simulada: el prototipo no mide fallas reales de lectura.
- Copiar datos ajenos es más lento que escribir los propios. Sirve para comparar opciones, no para prometer un tiempo exacto.
- La lista de municipios es corta.

## Desarrollo

Sin dependencias. `node --test` prueba la lógica. Para verlo: `python -m http.server`. Con `?ver=A` (B, C o D) se abre una propuesta sin medir.
