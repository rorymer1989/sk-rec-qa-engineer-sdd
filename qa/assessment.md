# Evaluación de la Delivery Unit

## 1. Resumen

| Campo | Respuesta |
|---|---|
| Tiempo real utilizado | 1 h 15 min (timebox máximo: 2 h 30 min) |
| Recomendación | `No puede avanzar` |
| Hallazgo trabajado de punta a punta | H-01 — El saldo insuficiente se comunica como error del servidor |
| Comando de ejecución | `cd qa/automated-tests && npm test` |
| Resultado general | 5 pruebas · 2 pasan · 3 fallan (fallos intencionales que señalan brechas reales) |

La cadena de Spec-Driven Development está completa (`spec.md` → `plan.md` → `tasks.md` →
contrato OpenAPI → pruebas), pero los artefactos no dicen lo mismo entre sí. La misma regla de negocio
aparece con valores distintos en cada documento y el servicio hace una tercera cosa.
Dos consecuencias son de dinero, no de redacción: **dos transferencias simultáneas de
S/ 1 000 desde una cuenta con S/ 1 500 se completan las dos y dejan el saldo en −500**,
y un rechazo por saldo insuficiente se devuelve como *error del servidor*, así que el
usuario recibe un mensaje genérico de avería en vez del de saldo, y la operación queda
expuesta a reintentos automáticos que nunca podrán completarse. La constitución del
proyecto ya exige lo contrario (principio V: atomicidad e idempotencia en operaciones
monetarias), y aun así `plan.md` declara que no hay excepciones a la constitución.
Recomiendo no iniciar la implementación del backend hasta cerrar las cuatro decisiones
de la sección 8.

## 2. Hallazgos priorizados

| ID | Hallazgo | Evidencia | Riesgo | Pregunta de clarificación | Artefacto fuente | ¿Bloquea? |
|---|---|---|---|---|---|---|
| H-01 | El saldo insuficiente tiene cuatro versiones distintas y el servicio lo trata como avería técnica | `openapi.yaml` dice `409`; `plan.md:67` dice `422`; `server.js:117` devuelve `500 INTERNAL_ERROR`; la prueba original esperaba `422`. Comprobado: saldo 1 500, monto 2 000 → `500` | El rechazo cae en la rama "error no controlado" del móvil y el usuario ve "No pudimos realizar tu transferencia" (`plan.md:85`) en vez del mensaje de saldo que prescribe `plan.md:83`. Además, un `5xx` es el candidato natural a los reintentos automáticos que define `plan.md:84`, sobre una operación que ningún reintento puede completar; y ensucia las métricas de disponibilidad | ¿`409` o `422`, y con qué código de error estable? ¿La transferencia rechazada se guarda para poder consultarla después? | `contracts/openapi.yaml` | Sí |
| H-02 | Faltan las dos garantías que la constitución exige para el dinero: **atomicidad** (validar el saldo y debitarlo como un solo paso indivisible) e **idempotencia** (que reenviar la misma confirmación no cree un segundo movimiento). Sin ellas nada impide el sobregiro ni el doble cargo | Comprobado: dos envíos simultáneos de 1 000 con saldo 1 500 → ambos `201`, saldo final `−500` (`server.js:115-125`). `plan.md:71` da por resuelta la simultaneidad ("la app deshabilitará el botón"); `plan.md:47` define reintentos con identificador nuevo; el `README` del mock envía `Idempotency-Key`, el contrato no la declara y el servicio la ignora | Pérdida de dinero directa e irreversible: saldo negativo y cobro duplicado | ¿Se adopta `Idempotency-Key` en el contrato? ¿El saldo no negativo se garantiza con bloqueo en base de datos, con una restricción `balance >= 0`, o ambos? | `contracts/openapi.yaml` (y `plan.md`) | Sí |
| H-03 | Los estados de una transferencia no coinciden entre documentos | `spec.md`: `PENDING` / `COMPLETED` / `REJECTED`. `openapi.yaml`: `PENDING` / `SUCCESS` / `REJECTED` / `ERROR`. El servicio siempre responde `SUCCESS`. `COMPLETED` no existe en el contrato y los rechazos no se guardan | US-003 (consultar una operación pendiente) hoy es irrealizable; el mapeo de datos de T015 fallará al integrar | ¿Cuál es la lista oficial de estados y quién la decide? ¿El proceso es inmediato —y entonces `PENDING` sobra— o diferido? | `specs/001-mobile-transfer/spec.md` | Sí |
| H-04 | El contrato acepta montos que no son dinero transferible, y el servicio los procesa | `openapi.yaml` declaraba `minimum: -999999`, sin exigir dos decimales, y `recipientId` no era obligatorio. Comprobado: `amount: 0` → `201` con comprobante y notificación; `amount: 50.555` → `201`, contra lo que pide REQ-002 | Comprobantes y avisos por transferencias sin valor; pérdida de precisión en importes | ¿Existe un monto mínimo distinto de cero? ¿Qué se hace con más de dos decimales: se redondea o se rechaza? | `contracts/openapi.yaml` | Sí |
| H-05 | El límite por operación tiene dos valores y se valida en el lugar equivocado | `plan.md:28` y T013 → S/ 2 500 en el móvil; T006 → el backend rechaza por encima de S/ 2 500; `server.js:110` → el límite real es 10 000; `spec.md` no menciona ningún límite. Y `plan.md:57` contradice a T006: "el backend confiará en el valor previamente validado por la aplicación" | Se salta el límite llamando a la API directamente. Además, con los datos de prueba actuales el límite de 10 000 es inalcanzable: la regla está muerta | ¿Cuál es el límite aprobado y su unidad (por operación, diario, mensual)? ¿Se confirma que el backend debe validarlo siempre? | `specs/001-mobile-transfer/spec.md` (la regla no existe ahí) | Sí |

Los cinco incumplen principios ya ratificados en `.specify/memory/constitution.md`
(v1.0.0): I (la especificación manda sobre los documentos derivados), III (el contrato
define errores y estados), V (integridad del dinero) y VI (un checklist marcado no
demuestra cumplimiento).

## 3. Hallazgo trabajado de punta a punta

### Comportamiento o riesgo seleccionado

**H-01 — El saldo insuficiente se comunica como error del servidor.**

Lo elegí por tres motivos: era el único desalineamiento que la suite original ya
señalaba en rojo; atraviesa las cuatro capas de la cadena, así que permite demostrarla
entera; y su efecto se propaga, porque un rechazo previsible presentado como avería
técnica hace que el móvil muestre el mensaje genérico de error no controlado en vez del
de saldo, es candidato a los reintentos automáticos que nunca podrán completarse y
degrada las métricas de disponibilidad (NFR-002).

### Clarificación o supuesto temporal

**Pregunta a producto y al arquitecto de API:** ¿el saldo insuficiente se comunica como
`409` (conflicto con el estado de la cuenta) o como `422` (regla de negocio incumplida),
y con qué código estable? ¿Debe guardarse la transferencia como `REJECTED` para
consultarla después, según REQ-008?

**Supuesto temporal ST-001 — no es una regla aprobada.** Declarado como tal en `spec.md`.
Adopté `409` + `INSUFFICIENT_BALANCE` porque la constitución resuelve el conflicto de
autoridad: `plan.md` es un documento derivado y no puede fijar el código de error
(principio I); el contrato ya decía `409` y prevalece. Además, `422` ya se usa para
`TRANSFER_LIMIT_EXCEEDED` en el servicio. Si negocio decide `422`, el cambio es una
línea en el contrato y una en la prueba: la trazabilidad no se rompe.

### Cambios realizados

| Capa | ID o archivo | Cambio y justificación |
|---|---|---|
| Especificación o contrato | `spec.md` (REQ-004, REQ-002, REQ-011, ST-001) y `contracts/openapi.yaml` | REQ-004 pasa a decir de forma observable que el saldo insuficiente se rechaza **como error de negocio, no como fallo del servidor**, que ningún saldo se modifica y que el saldo nunca queda negativo ni con confirmaciones simultáneas. REQ-002 exige monto mayor que cero y máximo dos decimales (antes, `0` y `50.555` no tenían regla que los rechazara). REQ-011 añade la idempotencia, decidida en la sesión de `clarify`. En el contrato: el `409` documenta el cuerpo del error y avisa de que no debe reintentarse, el `500` queda reservado a fallos técnicos, `recipientId` pasa a obligatorio, `amount` deja de admitir negativos y exige dos decimales, y se declara la cabecera `Idempotency-Key` |
| Escenario BDD | `qa/transfer.feature` — `Scenario` E2 | Nuevo: "El saldo insuficiente se rechaza como error de negocio", escrito como regla y resultado observable, no como pasos de pantalla |
| Prueba automatizada | `qa/automated-tests/test/transfer.test.js` — T2 | Modificada: antes esperaba `422` (según `plan.md`), ahora espera `409` (según el contrato). Primero comprueba que no haya efectos sobre los saldos —que sí se cumple— y después la representación del error —que no— |

`plan.md` y `tasks.md` no se modificaron: el enunciado los declara material de contexto.
REQ-011 queda por tanto sin tarea asociada, y crear esas tareas es la primera acción
registrada en la sección 8.

### Trazabilidad

```text
[REQ-004 · spec.md — se rechaza como error de negocio, ningún saldo se modifica,
                     el saldo nunca queda negativo]
  → [openapi.yaml — 409 INSUFFICIENT_BALANCE, no reintentable; 500 solo fallos técnicos]
    → [transfer.feature — E2 "El saldo insuficiente se rechaza como error de negocio"]
      → [transfer.test.js — T2]
        → [EVIDENCIA: falla. El servicio responde 500 INTERNAL_ERROR (server.js:117).
                      Los saldos sí quedan intactos]
```

Corrección necesaria en la API mock, **no aplicada en la entrega** conforme al enunciado:
en `server.js:117`, devolver `409 INSUFFICIENT_BALANCE` en lugar de `500 INTERNAL_ERROR`.
Con ese único cambio T2 pasa a verde sin tocar la prueba, como se comprueba en el
experimento revertido de la sección 5.

## 4. Escenarios y pruebas

| Escenario BDD | Prueba relacionada | Nueva o modificada | Resultado | Qué demuestra |
|---|---|---|---|---|
| E1 — Una transferencia con saldo suficiente mueve el monto exacto y deja comprobante | T1 | Existente, ampliada | Pasa | REQ-005 y REQ-006: el descuento y el abono son exactos y los datos del comprobante identifican operación, fecha, monto y destinatario. No comprueba el estado a propósito: `spec.md` dice `COMPLETED` y el contrato `SUCCESS` (H-03, sin decisión) |
| E2 — El saldo insuficiente se rechaza como error de negocio | T2 | Modificada | Falla (intencional) | H-01: se esperaba `409 INSUFFICIENT_BALANCE` y se obtuvo `500`. Lo transaccional es correcto; lo desalineado es cómo se comunica el error |
| E3 — Un monto que no representa dinero transferible se rechaza | T3 | Modificada | Falla (intencional) | H-04: pasa con `-1` y con texto, pero falla con `0`, que la API acepta con `201` y genera comprobante y aviso. La suite original solo cubría una partición |
| E4 — Una confirmación reenviada no duplica el movimiento de dinero | T4 | Nueva | Falla (intencional) | H-02: la misma operación reenviada con la misma `Idempotency-Key` crea dos transferencias y deja el saldo en −500. Cubre dos carencias a la vez (la cabecera se ignora y el descuento no es atómico) porque el tope de cinco pruebas impide separarlas |
| E5 — Una sesión expirada impide transferir | T5 | Nueva | Pasa | REQ-009 y NFR-003, que la suite original no verificaba |

Cinco pruebas en total: tres existentes intervenidas (T1 ampliada, T2 y T3 modificadas)
y dos nuevas (T4 y T5). Los escenarios llevan etiquetas `@escenario:`, `@requisito:`,
`@hallazgo:` y `@prueba:` para poder navegar la relación desde el propio `.feature`: los
identificadores E1 a E5 de esta tabla son los mismos que figuran allí.

## 5. Evidencia de ejecución

Extracto de la ejecución del 2026-08-15 (se omiten las trazas de pila; los mensajes son
literales):

```text
$ cd qa/automated-tests && npm test

ok 1 - T1 · una transferencia válida mueve el monto exacto y devuelve un comprobante completo
not ok 2 - T2 · el saldo insuficiente se comunica como error de negocio, no como fallo del servidor
  error: 'el saldo insuficiente no debe representarse como fallo del servidor;
          se obtuvo HTTP 500 (INTERNAL_ERROR)'
not ok 3 - T3 · un monto que no representa dinero transferible se rechaza sin mover saldos
  error: 'partición «cero, sin valor económico» (amount: 0): REQ-002 exige un monto
          mayor que cero con hasta dos decimales, pero la API respondió HTTP 201'
  expected: 400   actual: 201
not ok 4 - T4 · una confirmación reenviada no duplica el movimiento ni deja el saldo negativo
  error: 'REQ-011: dos confirmaciones con la misma Idempotency-Key generaron 2
          transferencias distintas. Saldo del remitente tras ambas: -500
          (partía de 1500.00 con dos débitos de 1000.00)'
  expected: 1   actual: 2
ok 5 - T5 · una sesión expirada impide transferir y no altera los saldos

# tests 5   # pass 2   # fail 3   # duration_ms 381.2
```

Ejecutada varias veces consecutivas con el mismo resultado (2 / 3): ninguna falla es
intermitente, incluida la de simultaneidad.

**Pasan T1 y T5:** el camino feliz mueve el dinero de forma exacta y la sesión expirada
bloquea la operación.

**Fallan T2, T3 y T4 de forma intencional.** Cada una expresa el comportamiento
especificado, no el que hoy ofrece la API mock. Ninguna se ajustó a la implementación
actual para dejar la suite en verde.

| Prueba | Artefactos desalineados | Decisión que se necesita |
|---|---|---|
| T2 | `spec.md` ↔ `openapi.yaml` ↔ `plan.md` ↔ `server.js` | Confirmar `409` o `422` y el código de error estable (ST-001) |
| T3 | `openapi.yaml` ↔ `server.js` | ¿Hay monto mínimo? ¿Qué se hace con más de dos decimales? |
| T4 | `spec.md` ↔ `plan.md` ↔ `server.js` | Cómo se garantizan la idempotencia y la atomicidad, y en qué capa reside cada una |

**Validación de las tres pruebas en rojo.** Una prueba que falla haga lo que haga el
servicio no demuestra nada. Para descartarlo apliqué **temporalmente** al servicio las
tres correcciones propuestas, ejecuté la suite y restauré el original.

| Corrección aplicada | Prueba que desbloquea |
|---|---|
| `500 INTERNAL_ERROR` → `409 INSUFFICIENT_BALANCE` | T2 |
| `amount < 0` → `amount <= 0`, para rechazar el cero como exige REQ-002 | T3 |
| Idempotencia (registro de `Idempotency-Key`) y atomicidad (traslado de la pausa de 35 ms antes de leer el saldo, de modo que comprobar la clave, validar el saldo y debitar ocurran sin ceder el control) | T4 |

La tercera cierra las dos carencias con la misma reestructuración: al mover la latencia
por delante de la lectura del saldo, el tramo que va de la comprobación de la clave a la
escritura queda sin interrupciones y el segundo envío ya no puede colarse.

```text
# Verificación del 2026-08-15, con las tres correcciones aplicadas temporalmente:
ok 1 · ok 2 · ok 3 · ok 4 · ok 5
# tests 5   # pass 5   # fail 0   # duration_ms 375.6
```

Las cinco pasan **sin modificar una sola línea de las pruebas**, lo que demuestra que
expresan el contrato y no expectativas inalcanzables, y que las tres correcciones
propuestas son suficientes y correctas.

**La API mock entregada está intacta.** La restauración se verificó por tres vías el
mismo 2026-08-15: `md5sum` idéntico al capturado antes de empezar
(`ac35163785eed49d1038367fab81d143`), cero coincidencias de las marcas de parche en el
archivo, y `diff -rq` de todo el árbol `app/` contra una copia base sin diferencias. Tras
restaurar, la suite vuelve a dar 2 pasan / 3 fallan con los mismos tres rojos. El parche
fue un experimento revertido; no forma parte de la entrega.

## 6. Uso de GitHub Spec Kit

Spec Kit instalado desde el repositorio oficial. Dos diferencias con el enunciado: el
flag es `--integration claude` (ya no `--ai`) y los comandos se llaman `/speckit-clarify`
y `/speckit-analyze`, distribuidos como *skills*. `clarify` planteó cuatro preguntas, de
las que respondí una y dejé tres abiertas por corresponder a negocio. `analyze` se
ejecutó dos veces: sobre los artefactos originales reportó 15 incidencias con 6 críticas,
todas por incumplimiento de la constitución; repetido sobre los artefactos ya corregidos
reporta 18, con 7 críticas y una cobertura de requisitos del 69 %.

| Aspecto | Respuesta |
|---|---|
| Resultado útil de `clarify` | La pregunta sobre idempotencia convirtió un riesgo difuso ("puede haber doble cargo") en una decisión concreta y verificable. Era la única de las cuatro que podía cerrarse sin esperar a negocio, porque `plan.md` ya describía el reintento. Produjo REQ-011 y la cabecera `Idempotency-Key` en el contrato |
| Resultado útil de `analyze` | Detectó que **no hay observabilidad en ningún artefacto**: ni registros, ni métricas, ni trazas, ni una sola tarea, cuando el principio VII las exige antes de desplegar. Es un hallazgo que yo no había hecho: revisé la coherencia entre documentos, pero no los contrasté contra los principios ya aprobados. También señaló que ninguna de las 29 tareas referencia un identificador de requisito: la trazabilidad requisito → tarea hay que inferirla por palabras clave.<br>**Al repetirlo sobre los artefactos ya corregidos aportó dos hallazgos más.** Marca **REQ-011 con cobertura cero**, porque la idempotencia está decidida y declarada en el contrato pero `tasks.md` no la recoge; eso confirma que dejarlo como pendiente —en vez de tocar un artefacto que el enunciado aparta— era la decisión correcta, y ahora está registrado en la sección 8. Y detecta que el **comprobante optimista** de `plan.md:30` y T016 contradice el criterio de aceptación 5 de US-001, que exige mostrar el resultado *al finalizar* la operación |
| Resultado corregido o descartado | **Descartado:** la herramienta marca ST-001 como defecto por ser una decisión sin resolver. Un supuesto declarado explícitamente como temporal, con sus fuentes en conflicto y su pregunta abierta, es el comportamiento correcto según el principio I; tratarlo como defecto empujaría a cerrarlo inventando una regla. **Corregido:** bajé a prioridad baja la duplicación del requisito Android/iOS (redacción repetida, no bloquea) y no dejé que los hallazgos de gobierno desplazaran a los de dinero en la priorización de la sección 2 |
| Hallazgo relevante no detectado por la herramienta | Todo lo que solo se ve ejecutando. `analyze` carga únicamente `spec.md`, `plan.md`, `tasks.md` y la constitución: **no abre el contrato, ni la API mock, ni las pruebas**. Quedan invisibles el `500` del saldo insuficiente, el desajuste `SUCCESS` ↔ `COMPLETED`, el `minimum: -999999`, el `amount: 0` aceptado y, sobre todo, el sobregiro de −500. Matiz honesto: `analyze` sí señaló el riesgo de simultaneidad leyendo `plan.md`; lo que no podía saber es que el defecto ya está materializado en el servicio |

## 7. Uso de IA y validación humana

| Actividad | Herramienta, agente o modelo | Comando o prompt resumido | Qué acepté | Qué corregí o descarté | Cómo lo validé |
|---|---|---|---|---|---|
| 1. Lectura cruzada de los artefactos para localizar desalineaciones | Claude Code (Opus 5) | "Contrasta `spec.md`, `openapi.yaml`, `plan.md` y la API mock sobre el saldo insuficiente" | El mapa de las cuatro versiones del mismo error (409 / 422 / 500 / lo que esperaba la prueba) | Descarté una lista larga de inconsistencias menores y de redacción; me quedé con las cinco que bloquean la implementación | Ejecuté `npm test` para el punto de partida y consulté el servicio con `curl` caso por caso antes de registrar cada respuesta |
| 2. Verificar si el servicio protege el saldo ante peticiones simultáneas | Claude Code (Opus 5) | "¿La validación de saldo y el descuento ocurren juntos en `server.js`?" | La hipótesis de que la pausa de 35 ms entre leer el saldo y modificarlo abre una ventana de riesgo | No acepté el diagnóstico sin reproducirlo: una lectura de código plausible no es evidencia | Lancé dos envíos simultáneos contra el mock y obtuve saldo −500. Repetí la prueba automatizada 5 veces para descartar que fuera intermitente |
| 3. Redacción de los escenarios BDD | Claude Code (Opus 5) | "Escenarios por riesgo, expresados como reglas y resultados observables" | La estructura del `.feature`, el `Scenario Outline` con su tabla de `Examples` para las particiones de monto y las etiquetas de trazabilidad | Reescribí los que describían pasos de pantalla y eliminé uno sobre el límite por operación, porque habría dado por aprobada una regla que nadie ha decidido | Comprobé que cada escenario tuviera un requisito de origen y una prueba asociada, y que ninguno afirmara una regla no aprobada |

Las decisiones sobre qué priorizar, qué supuesto adoptar y qué pruebas dejar en rojo son
mías. La herramienta propuso; la evidencia ejecutada decidió.

## 8. Pendientes y limitaciones

**No alcanzado dentro del timebox**

- **Separar las dos garantías de H-02.** T4 verifica a la vez la idempotencia (REQ-011) y
  la atomicidad (REQ-004) porque el tope de cinco pruebas ya estaba consumido. Son
  independientes: resolver solo una deja la otra abierta.
- **Automatizar H-03 y H-05.** Prioricé los riesgos de dinero. Ambos quedan documentados
  con evidencia reproducible.
- **Validación del contrato en la suite.** Ninguna prueba comprueba que las respuestas se
  ajusten a `openapi.yaml`. Es la ausencia más significativa: por eso las desviaciones de
  la sección 2 pudieron acumularse sin que nada las detectara.
- **Observabilidad.** Sin tratar: excede el alcance de QA sobre esta Delivery Unit, pero
  es una incidencia crítica contra el principio VII.
- **REQ-011 sin tarea asociada.** La idempotencia está decidida y declarada en el
  contrato, pero `tasks.md` no la recoge. No lo corregí porque el enunciado declara ese
  artefacto material de contexto; queda como la primera tarea a crear, junto con la de
  atomicidad de REQ-004 y el ajuste de T018 para que los reintentos reutilicen la misma
  clave en vez de generar un identificador nuevo.

**Riesgos que permanecen antes de implementar** (verificados, sin espacio en los cinco
hallazgos)

- **Suplantación del remitente:** el identificador del que envía viaja en el cuerpo de la
  petición (`plan.md:78`) en vez de deducirse del token. Comprobado: `201` transfiriendo
  desde una cuenta ajena con el mismo token.
- **REQ-001 sin soporte:** es prioridad 1 y el primer paso del flujo, pero no existe
  ningún endpoint de contactos ni en el contrato ni en el servicio.
- **Reversión de dinero por fallo de aviso:** `plan.md:34` deshace la transferencia si
  falla la notificación, contra REQ-007 y contra la existencia del propio estado
  `notificationStatus: FAILED`.
- **Comprobante mostrado antes de la confirmación:** `plan.md:30` y T016 lo muestran de
  forma optimista, cuando el criterio de aceptación 5 de US-001 exige mostrar el resultado
  *al finalizar* la operación. El usuario puede ver un comprobante de una transferencia que
  después se rechaza.
- **Pruebas unitarias condicionadas al despliegue:** T023 depende de T020, así que las
  pruebas de backend no se pueden ejecutar hasta tener ambiente de QA. Contradice el
  principio VI, que sitúa las pruebas en el nivel más bajo que dé confianza suficiente.
- **Validaciones del contrato no aplicadas:** sin `currency` → `201`; una descripción de
  200 caracteres con máximo de 140 → `201`; el `POST` devuelve `404` y `422`, ausentes del
  contrato.
- **Importes en coma flotante** (`format: double`), con redondeos puntuales como parche.
- **`POST /__admin/reset` sin autenticación**, y el `Dockerfile` publica el servicio.

**Siguiente acción si continuara**

Cerrar en este orden las cuatro decisiones que desbloquean el resto:

1. **Hacer exigible la constitución.** No hay que redactarla: existe y es clara. Falta que
   la revisión de cumplimiento deje de ser una casilla marcada y pase a ser un control
   verificable, con la excepción documentada que la propia constitución exige para cada
   principio que hoy se incumple.
2. **Modelo de errores de negocio:** un código HTTP por familia y un código estable por
   caso. Desbloquea H-01 y H-05.
3. **Frontera de confianza:** el remitente se deduce del token, todos los límites se
   validan en el backend y el móvil valida solo para mejorar la experiencia.
4. **Garantías transaccionales:** la idempotencia ya está decidida (REQ-011) y declarada
   en el contrato; falta implementarla. Queda abierta la atomicidad, es decir, cómo se
   garantiza que el saldo nunca quede negativo
   (bloqueo en base de datos o restricción `balance >= 0`) y que los reintentos reutilicen
   la misma clave en vez de generar una nueva. Cierra H-02.

Después añadiría a `tasks.md` el endpoint de contactos (REQ-001), el guardado de las
transferencias rechazadas (REQ-008), la notificación por cada parte (REQ-007) y pruebas
de contrato contra `openapi.yaml` en el pipeline.
