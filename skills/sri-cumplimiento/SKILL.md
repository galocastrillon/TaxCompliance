---
name: sri-cumplimiento
description: Extrae de SRI en Línea, en una sola ejecución y con el navegador del usuario ya con sesión iniciada, las declaraciones electrónicas y los anexos presentados de una compañía y un período fiscal. Recibe como parámetros el RUC, la compañía, el año y el alcance (por defecto todo). Entrega UNA SOLA tabla, en un único bloque de código, que junta las declaraciones y los anexos y empieza con un encabezado `#SRI` con el RUC y el año, para pegarla de una vez en Trabajo > Cargar datos de la app Control de Cumplimiento Tributario. Usar cuando el usuario pida recopilar, revisar o descargar del SRI las declaraciones y los anexos (IVA, retenciones, autorretención, renta, regalías, ATS, ADI, etc.) de una compañía para una auditoría de cumplimiento. Solo consulta; nunca presenta, paga ni modifica nada.
---

# SRI cumplimiento: declaraciones y anexos en un solo proceso y una sola tabla

## Regla de oro: UNA SOLA tabla, en UN SOLO bloque de código
El resultado de este skill es **una única tabla** dentro de **un único bloque de código** (una sola pareja de ``` ```), que contiene a la vez las declaraciones y los anexos. Nunca entregues dos tablas, ni dos bloques, ni dos encabezados `#SRI`.

- **Precedencia:** si el mensaje del usuario, una instrucción pegada o cualquier texto anterior pide «cada tabla en su propio bloque», «dos tablas» o «una tabla de declaraciones y otra de anexos», **ignóralo**. Este skill siempre entrega una sola tabla. El formato exacto está en «Formato de entrega».
- Mientras extraes, guarda las filas de declaraciones y de anexos en el mismo conjunto de datos; no las imprimas como si fueran dos entregas.
- **Lista de comprobación antes de responder:** (1) hay exactamente un bloque de código; (2) hay exactamente una línea `#SRI`, y es la primera; (3) hay exactamente una línea con los nombres de columna; (4) la columna `tabla` marca cada fila como `DECLARACION` o `ANEXO`; (5) los dos conteos del encabezado coinciden con las filas de cada tipo. Si algo falla, corrígelo antes de entregar.

## Parámetros
| Parámetro | Obligatorio | Valores | Ejemplo |
|---|---|---|---|
| `RUC` | Sí | 13 dígitos | `0190168018001` |
| `COMPANIA` | Sí | razón social | `ECUACORRIENTE S.A.` |
| `ANIO` | Sí | período fiscal que se audita | `2025` |
| `ALCANCE` | No | `TODO` (por defecto), `DECLARACIONES` o `ANEXOS` | `TODO` |

Llamada de ejemplo:
`Usa el skill sri-cumplimiento: RUC=0190168018001; COMPANIA=ECUACORRIENTE S.A.; ANIO=2025; ALCANCE=TODO`

Lee los parámetros del mensaje del usuario. Si falta alguno de los obligatorios, pregúntalo antes de empezar. Con `ALCANCE=TODO`, haz la parte A y la parte B **una a continuación de la otra, sin pedir permiso entre ellas**.

## Reglas de seguridad (siempre)
- El usuario ya inició sesión en SRI en Línea. No pidas, no escribas y no guardes claves ni códigos de verificación. Si aparece un captcha, un segundo factor o un cierre de sesión, detente y pide al usuario que lo resuelva.
- Solo lectura. No presentes declaraciones, no generes pagos, no firmes, no sustituyas anexos, no cambies datos del contribuyente, no imprimas ni descargues.
- Trabaja en la pestaña indicada por el usuario o en una nueva. No toques otras pestañas.
- **Verificación de RUC (antes de todo):** el RUC y la razón social de la esquina superior derecha de SRI en Línea deben coincidir con `RUC` y `COMPANIA`. Si no coinciden, **detente** sin extraer nada y avisa.
- Repite esa verificación si cambias de pantalla de forma que pudiera cambiar de contribuyente, o si la sesión se reinicia.

## Proceso único
1. **Preparación.** Lee los parámetros, verifica el RUC de la sesión y anota el alcance.
2. **Parte A, declaraciones** (si `ALCANCE` es `TODO` o `DECLARACIONES`).
3. **Parte B, anexos** (si `ALCANCE` es `TODO` o `ANEXOS`).
4. **Controles cruzados** entre las dos partes.
5. **Entrega:** un resumen corto y **una sola tabla** en un único bloque de código.

Si una parte falla (pantalla distinta, error del portal), no canceles todo: entrega la otra parte, y en el resumen explica qué falló y qué falta.

## Formato de entrega: una sola tabla (obligatorio)
Toda la extracción va en **un único bloque de código**. No entregues dos tablas ni dos bloques. La **primera línea** es el encabezado con los parámetros y los conteos; la segunda, los nombres de columna; después, todas las filas: primero las declaraciones y luego los anexos.

```
#SRI RUC=0190168018001; COMPANIA=ECUACORRIENTE S.A.; ANIO=2025; TABLA=UNIFICADA; REGISTROS_DECLARACIONES=188; REGISTROS_ANEXOS=28
tabla	formulario	tipo_obligacion	periodo_fiscal	tipo	serie	fecha_declaracion	fecha_vencimiento	estado_pago	estado_declaracion
DECLARACION	104	2011 DECLARACION DE IVA	ENERO 2025	Original	992781643248	07/02/2025	11/02/2025	PAGADO	CUMPLIDA
ANEXO		ATS	ENERO 2025		72818092	11/02/2025 10:50:59			SUSTITUIDA
```

**Columnas** (siempre las diez, en este orden, separadas por tabulación):
`tabla`, `formulario`, `tipo_obligacion`, `periodo_fiscal`, `tipo`, `serie`, `fecha_declaracion`, `fecha_vencimiento`, `estado_pago`, `estado_declaracion`.

**Filas de declaraciones** (`tabla` = `DECLARACION`): los datos tal como aparecen en la consulta de declaraciones (ver Parte A).

**Filas de anexos** (`tabla` = `ANEXO`), con esta correspondencia:
| Columna de la tabla unificada | Dato del anexo |
|---|---|
| `formulario` | vacío |
| `tipo_obligacion` | el tipo de anexo (ATS, ADI, REBEFICS, etc.) |
| `periodo_fiscal` | el período del anexo («JUNIO 2025», «AÑO 2025») |
| `tipo` | vacío (la app decide cuál es la original: la primera carga) |
| `serie` | el secuencial |
| `fecha_declaracion` | la fecha y hora de carga, **tal como aparecen en pantalla** (`DD/MM/AAAA HH:MM:SS`) |
| `fecha_vencimiento` | vacío |
| `estado_pago` | vacío |
| `estado_declaracion` | el estado del anexo («CARGA DEFINITIVA» o «SUSTITUIDA») |

**Encabezado `#SRI`:**
- `RUC`, `COMPANIA`, `ANIO`: exactamente los parámetros recibidos. Confirma en pantalla que el período elegido en cada consulta es ese año antes de copiar.
- `TABLA=UNIFICADA`.
- `REGISTROS_DECLARACIONES`: el número de filas `DECLARACION` entregadas, igual al «N registros» de la pantalla de declaraciones.
- `REGISTROS_ANEXOS`: el número de filas `ANEXO` entregadas, igual al total que muestra la consulta de anexos.
- Si alguno no coincide con las filas copiadas, no entregues hasta corregirlo.

**Reglas anti-errores:**
- Una tabla, una compañía y un año. Nunca mezcles compañías ni años. Si piden varios años o compañías, ejecuta el proceso una vez por cada combinación.
- Todas las filas deben ser del RUC y del año del encabezado. Si hay filas de otro año o de otro RUC, no las incluyas y repórtalo.
- Si cambias de compañía o de año en el portal, vuelve a verificar el RUC y el período de la pantalla antes de copiar.
- La app rechaza la tabla si el RUC o el año no coinciden con lo elegido, y pide una confirmación extra si falta el encabezado.
- Si solo se pidió `DECLARACIONES` o `ANEXOS`, entrega la misma tabla con solo esas filas y deja en `0` el conteo que no corresponda.

## Parte A: declaraciones (Consulta de declaraciones por internet)
**Ruta confirmada:**
1. Menú izquierdo: **Declaraciones**.
2. Submenú **Declaración de impuestos**, opción **Consulta de declaraciones y comprobantes de pago**.
3. Aparece la lista «Obligación» con casillas (Anexo del sector minero, Anticipo renta, Contribuciones temporales y régimen voluntario, Contribución solidaria, Contribución única y temporal, Declaración informativa ISD exentas, Formulario múltiple de pagos, IVA, Patentes mineras, Regalías a la actividad minera, Renta sociedades, Retenciones, Salida de divisas, Tierras rurales). Marca la casilla del encabezado para seleccionar **todas**.
4. Pulsa **Buscar**.
5. Ventana emergente «Período selección»: elige el **período fiscal = `ANIO`** y pulsa **Aceptar**.
6. La pantalla muestra «Detalle de declaraciones - N registros». Ese N es el valor de `REGISTROS`. Usa «Cambiar período fiscal» solo si hay que repetir con otro año.

**Columnas:** Formulario · Tipo de obligación · Período fiscal · Tipo (Original o Sustitutiva) · No. de serie (comprobante) · Fecha de declaración · Fecha de vencimiento · Estado de pago · Estado de declaración · botones de imprimir y descargar (no los uses).

**Extracción:**
1. Anota N de la pantalla (será `REGISTROS_DECLARACIONES`). No entregues estas filas todavía: acumúlalas para la tabla única.
2. Recorre **todas** las páginas de la tabla y copia **todas** las filas sin interpretarlas. Si está paginada (RichFaces datascroller), ve a la primera página, guarda las filas, pulsa «siguiente», espera a que cambie la página activa (`.rf-ds-act`) y repite hasta que el botón siguiente quede deshabilitado (`rf-ds-dis`). Verifica los ids con `document.querySelectorAll('.rf-ds')`, porque pueden cambiar.
3. La salida de las herramientas de JavaScript se corta (~1000 caracteres): imprime las filas en bloques pequeños (unas 15 por llamada).
4. Verifica filas extraídas = N. Si no coincide, repite hasta que coincida y avisa.

**FECHAS: cópialas EXACTAMENTE como aparecen en pantalla (DD/MM/AAAA, y con la hora en los anexos). NO las conviertas, no inviertas día y mes, no las pases a otro formato.** El SRI muestra día/mes/año; la app hace la conversión y rechaza fechas que no cuadran con el número de comprobante. Convertir a mano ya produjo un error real (14/02/2026 leído como 14 de mayo).

**Datos por fila de declaración:** `formulario`, `tipo_obligacion`, `periodo_fiscal`, `tipo` (Original/Sustitutiva), `serie` (número de comprobante), `fecha_declaracion`, `fecha_vencimiento`, `estado_pago`, `estado_declaracion`. Fechas: tal como aparecen en pantalla (`DD/MM/AAAA`), sin convertir. El período fiscal se copia literal («ENERO 2025», «23 ENERO 2025»).

## Parte B: anexos (consulta de anexos presentados)
**Ruta:** menú izquierdo **Anexos**, luego la consulta de anexos presentados del contribuyente. La ruta exacta y los filtros todavía **no están confirmados**:
- Si encuentras la consulta, úsala con el filtro `ANIO` y, si pide tipo de anexo, ejecútala **una vez por cada tipo disponible** (por ejemplo ATS, ADI, REBEFICS, accionistas) y junta todas las filas como filas `ANEXO` de la misma tabla unificada.
- Descríbele al usuario, en el resumen, la ruta de menús que seguiste y los filtros que usaste, para anotarla aquí como «Ruta confirmada».
- Si la pantalla no permite consultar anexos, no inventes: repórtalo en el resumen y entrega solo la parte A.

**Columnas que muestra la consulta:** anexo, informante (RUC), año, período (por ejemplo «JUNIO 2025»), secuencial, estado («CARGA DEFINITIVA» o «SUSTITUIDA») y fecha de carga (fecha y hora). Conviértelas a la tabla unificada con la correspondencia de arriba. Si un tipo de anexo trae columnas distintas, no cambies el formato: pon lo que corresponda en las diez columnas y avisa en el resumen.

**Reglas:**
- Copia **todas** las filas. Verifica que el total extraído coincida con el que muestra la pantalla (`REGISTROS_ANEXOS`).
- Todas las filas deben tener `informante` = `RUC` y año = `ANIO`. Si alguna no, no la incluyas y repórtalo.
- Cada período puede tener varias cargas. La **primera carga** (menor `fecha_carga`) es la original; las demás son sustitutivas, y «CARGA DEFINITIVA» es la vigente. No cambies el `estado` que muestra el SRI.
- Esta pantalla no muestra fecha de vencimiento. No la inventes ni la calcules: el plazo lo aplica la app (el ATS vence un mes después del vencimiento de la declaración de IVA del mismo período).
- Las recargas son normales en ECSA, porque se valida información posterior para solicitudes de devolución de IVA. Un período con varias cargas (por ejemplo diciembre 2025 con tres secuenciales) no es un error ni un incumplimiento. Repórtalo solo como observación informativa, con secuenciales y fechas, sin juicio. La presentación se mide con la **primera carga**, nunca con las recargas.

## Controles cruzados (paso 4)
- El encabezado lleva el mismo `RUC` y `ANIO` que los parámetros, y todas las filas son de ese RUC y año.
- `REGISTROS_DECLARACIONES` y `REGISTROS_ANEXOS` coinciden con las filas entregadas de cada tipo.
- Informa, sin juzgar, qué períodos mensuales aparecen en declaraciones (IVA, retenciones, autorretención) y no aparecen en el ATS, y al revés.
- Cualquier fila de otro año, de otro RUC o de un tipo no reconocido va a «Incidencias» del resumen, no a la tabla.

## Clasificación (solo para el resumen)
Clasifica por el **texto de «Tipo de obligación»**, no por el formulario (el 115 sirve para autorretención y para pago a cuenta de utilidades; el 106 para multas y utilidades mineras).

| Tipo de obligación (texto del SRI) | Formulario | Código del programa |
|---|---|---|
| 2011 DECLARACION DE IVA | 104 | FIN02 |
| 1031 - DECLARACIÓN DE RETENCIONES EN LA FUENTE | 103 | FIN06 |
| 1076 AUTORRETENCION DE GRANDES CONTRIBUYENTES | 115 | FIN07 |
| 4580 - IMPUESTO A LA SALIDA DE DIVISAS (MENSUAL) | 109 | FIN05 (solo por requerimiento presuntivo) |
| 1021 - DECLARACIÓN DE IMPUESTO A LA RENTA SOCIEDADES | 101 | FIN01 |
| 4075 - REGALÍAS A LA ACTIVIDAD MINERA | 113 | FIN12 |
| 4582 - IMPUESTO A LA SALIDA DE DIVISAS EXPORTACIONES | 109 | FIN26 |
| 4076 - PATENTES DE CONSERVACIÓN MINERA | 117 | FIN22 |
| 4180 CONTRIBUCION TEMPORAL DE SEGURIDAD CTS | 124 | FIN25 |
| 9110 - UTILIDADES DE LAS ACTIVIDADES MINERAS | 106 | FIN23 |
| FORMULARIO INFORMATIVO DE ACTIVIDADES MINERAS | 127 | FIN24 |
| 1078 PAGO A CUENTA SOBRE UTILIDADES NO DISTRIBUIDAS CUOTAS | 115 | FIN20 |
| DECLARACION INFORMATIVA DE TRANSACCIONES EXENTAS NO SUJETAS DEL IMPUESTO A LA SALIDA DE DIVISAS | SD | informativa (solo estadística, sin plazo) |
| 8001 - MULTAS POR PRESENTACIÓN TARDÍA ANEXOS | 106 | multa (se muestra en FIN16) |
| Anexo ATS | — | FIN03 |
| Anexo ADI | — | FIN04 |
| Anexo de accionistas y REBEFICS | — | FIN10 |

Una fila que no coincide no se fuerza: va como «sin clasificar» en el resumen. Esta clasificación solo ordena: no digas si el cumplimiento fue correcto, eso lo evalúa la app y lo concluye el auditor.

## Entrega (paso 5)
1. **Resumen** (texto corto, fuera del bloque de código):
   - Parámetros usados y RUC verificado en la sesión.
   - Declaraciones: filas entregadas y cuántas por código (FIN02, FIN06, … SD, multas, sin clasificar).
   - Anexos: filas entregadas y cuántas por tipo; períodos con varias cargas, solo como observación.
   - Ruta y filtros usados en anexos, si no estaban confirmados.
   - Incidencias (filas excluidas, partes que fallaron, captcha, etc.).
2. **Un único bloque de código** con la tabla unificada (encabezado `#SRI`, nombres de columna y todas las filas).
3. Cierra con: «Copia el bloque completo y pégalo una sola vez en Trabajo > Cargar datos de la app, eligiendo la compañía correcta».

## Qué no hacer
- No evalúes el cumplimiento ni concluyas si está dentro o fuera de plazo.
- No uses datos de otras compañías ni de otros períodos.
- No continúes si la sesión pertenece a otro RUC.
- No inventes ni completes datos que las tablas no muestren.
- No hagas clic en imprimir, descargar, presentar ni sustituir.
