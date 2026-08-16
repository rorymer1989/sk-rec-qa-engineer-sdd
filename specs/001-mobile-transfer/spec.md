---
feature: "001-mobile-transfer"
created: "2026-08-12"
status: "Draft"
input: "Permitir transferencias entre usuarios desde una aplicación móvil"
---

# Feature Specification: Transferencias entre usuarios

## Objetivo

Permitir que una persona transfiera dinero de su billetera a otro usuario de manera sencilla desde la aplicación móvil, reduciendo la necesidad de usar efectivo.

## Alcance

La primera versión incluye selección de un contacto existente, ingreso de monto, confirmación, procesamiento de la transferencia y notificación a ambos usuarios. Estará disponible para Android e iOS.

No incluye transferencias bancarias, pagos a comercios ni transferencias internacionales.

## Actores

- **Remitente**: usuario autenticado que envía dinero.
- **Destinatario**: usuario registrado que recibe dinero.

## User stories y criterios de aceptación

### US-001 — Realizar una transferencia (Prioridad: P1)

Como usuario de la billetera, quiero enviar dinero a uno de mis contactos para transferirle fondos sin utilizar efectivo.

**Criterios de aceptación**

1. El usuario puede seleccionar un contacto registrado.
2. El usuario puede ingresar un monto con hasta dos decimales.
3. La aplicación solicita confirmación antes de procesar.
4. Si el usuario tiene saldo suficiente, la transferencia se completa rápidamente.
5. Al finalizar, la aplicación muestra el resultado de la operación.

### US-002 — Recibir notificaciones (Prioridad: P1)

Como participante de una transferencia, quiero recibir una notificación para saber que la operación se realizó.

**Criterios de aceptación**

1. El remitente recibe una notificación de confirmación.
2. El destinatario recibe una notificación indicando el monto recibido.
3. Las notificaciones muestran el nombre de la contraparte.

### US-003 — Consultar el estado (Prioridad: P2)

Como remitente, quiero consultar el estado de una transferencia para saber si concluyó.

**Criterios de aceptación**

1. La aplicación puede mostrar los estados `PENDING`, `COMPLETED` o `REJECTED`.
2. Una operación pendiente puede consultarse posteriormente.

## Clarifications

### Session 2026-08-14

Sesión ejecutada con `/speckit-clarify` (GitHub Spec Kit). Se plantearon cuatro
preguntas priorizadas por impacto × incertidumbre. **Una fue resuelta; tres
requieren decisión de negocio y quedan registradas como preguntas abiertas, no
como reglas.**

**Resuelta**

- **P-03 — Idempotencia ante reintentos automáticos.**
  *Pregunta:* ¿Cómo se garantiza que un reintento no genere una segunda transferencia?
  **Decisión: `Idempotency-Key` obligatorio.** El header pasa a ser obligatorio en
  `POST /api/v1/transfers` y debe declararse en el contrato. Un reintento debe
  reutilizar la misma clave y el servicio debe devolver la transferencia ya creada
  en lugar de crear otra. Esto deroga el comportamiento descrito en `plan.md`, donde
  cada reintento genera un `operationId` nuevo.
  → Nuevo requisito **REQ-011**.

**Abiertas — requieren decisión de negocio antes de implementar**

| ID | Pregunta | Estado actual en los artefactos | Impacto de no resolverla |
|---|---|---|---|
| **P-01** | ¿Cuál es el límite máximo por operación? | `spec.md` no define ninguno; `plan.md` y `tasks.md` (T006, T013) introducen S/ 2 500; el servicio aplica S/ 10 000 | Un artefacto derivado está imponiendo una regla de negocio que nadie aprobó, y con dos valores distintos. Contradice el principio I de la constitución |
| **P-02** | ¿El procesamiento es síncrono o asíncrono? | `spec.md` declara `PENDING`, `COMPLETED` y `REJECTED`; el servicio nunca produce `PENDING` ni persiste rechazos | Determina si `PENDING` existe realmente y si US-003 (consultar una operación pendiente) es entregable |
| **P-04** | ¿De dónde se obtiene la identidad del remitente? | `senderId` viaja en el cuerpo de la petición y no se vincula al token de sesión | Contradice NFR-003 y el principio V. Verificado: es posible transferir desde una cuenta ajena |

> Estas tres preguntas **no** se resolvieron con un supuesto propio. Fijar un valor
> aquí equivaldría a inventar una regla de negocio, que es precisamente lo que el
> principio I de la constitución prohíbe a los artefactos derivados.

## Requisitos funcionales

- **REQ-001**: El sistema debe permitir seleccionar un destinatario entre los contactos registrados del usuario.
- **REQ-002**: El sistema debe aceptar un monto monetario expresado en soles, **estrictamente mayor que cero** y con **como máximo dos decimales**. Un monto que no cumpla estas condiciones se rechaza como solicitud inválida, sin modificar ningún saldo.
- **REQ-003**: El sistema debe solicitar confirmación antes de enviar la transferencia.
- **REQ-004**: El sistema debe validar que el remitente tenga saldo suficiente para realizar la operación. Cuando el saldo disponible es menor al monto solicitado:
  1. La operación se rechaza y **se comunica como un error de negocio**, no como un fallo del servidor. La distinción es funcional: un error del servidor activa los reintentos automáticos definidos en el plan, y una operación sin saldo nunca podrá completarse por reintento. La representación concreta de ese error está pendiente de decisión de negocio (ver ST-001).
  2. **Ningún saldo se modifica** y no se crea una transferencia en estado exitoso.
  3. **Invariante:** el saldo de una cuenta nunca puede quedar por debajo de cero, incluso cuando se confirman varias transferencias del mismo remitente de forma concurrente. La validación de saldo y el débito deben ser atómicos respecto de otras operaciones sobre la misma cuenta.
- **REQ-005**: El sistema debe debitar al remitente y acreditar al destinatario cuando la transferencia sea exitosa.
- **REQ-006**: El sistema debe mostrar un comprobante con identificador, fecha, monto y destinatario.
- **REQ-007**: El sistema debe notificar al remitente y al destinatario después de procesar la transferencia.
- **REQ-008**: El sistema debe permitir consultar posteriormente una transferencia pendiente.
- **REQ-009**: El sistema debe impedir transferencias cuando la sesión no sea válida.
- **REQ-010**: El sistema debe funcionar en Android e iOS actuales.
- **REQ-011**: El sistema debe garantizar que una misma confirmación de transferencia no se procese más de una vez. La solicitud debe incluir una clave de idempotencia obligatoria; un reintento con la misma clave debe devolver la transferencia ya creada, sin generar un segundo movimiento de dinero. *(Origen: clarificación P-03, sesión 2026-08-14.)*

## Estados del proceso

| Estado | Descripción |
|---|---|
| `PENDING` | La solicitud fue recibida y todavía se está procesando. |
| `COMPLETED` | El débito y el crédito fueron realizados. |
| `REJECTED` | La solicitud no pudo completarse por una validación. |

## Casos límite conocidos

- El destinatario deja de estar disponible después de ser seleccionado.
- La notificación push no puede entregarse.
- El servicio responde con demora.
- La aplicación pasa a segundo plano mientras se procesa la solicitud.

## Requisitos no funcionales

- **NFR-001 — Performance**: La transferencia debe procesarse rápidamente en condiciones normales.
- **NFR-002 — Disponibilidad**: El servicio debe estar disponible la mayor parte del tiempo.
- **NFR-003 — Seguridad**: La información debe transmitirse de forma segura y solo el titular puede transferir su saldo.
- **NFR-004 — Compatibilidad**: La experiencia debe ser equivalente en Android e iOS actuales.
- **NFR-005 — Accesibilidad**: Las pantallas deben ser accesibles para los usuarios.

## Entidades principales

### Transfer

- `id`: identificador de la transferencia.
- `senderId`: usuario remitente.
- `recipientId`: usuario destinatario.
- `amount`: monto transferido.
- `currency`: moneda de la operación.
- `status`: estado actual.
- `createdAt`: fecha de creación.

## Supuestos

- El usuario ya inició sesión y tiene contactos registrados.
- La aplicación ya cuenta con notificaciones push.
- La moneda de esta versión es PEN.
- El backend conoce el saldo disponible del usuario.

### Supuesto temporal — pendiente de decisión de negocio

> ⚠️ **No es una regla aprobada.** Se adopta para poder especificar y verificar
> REQ-004 dentro del timebox de evaluación. Debe confirmarse antes de implementar.

- **ST-001 — Representación del saldo insuficiente.** Se adopta **HTTP `409`** con
  `code: INSUFFICIENT_BALANCE`, por coherencia con `contracts/openapi.yaml`, que ya
  declaraba `409` para este caso, y porque `409 Conflict` expresa un conflicto con el
  estado actual del recurso —el saldo—. Se reserva `422` para violaciones de reglas
  sobre el monto (p. ej. límite por operación), evitando que un mismo código
  represente dos causas distintas.

  *Fuentes en conflicto al momento de decidir:* `openapi.yaml` declaraba `409`;
  `plan.md` afirmaba `422`; la API mock devuelve `500`.

  **Pregunta abierta al responsable de producto y al arquitecto de API:** ¿el saldo
  insuficiente se comunica como `409` (conflicto de estado) o como `422` (regla de
  negocio), y con qué `code` estable? ¿Debe además persistirse la transferencia con
  estado `REJECTED` para permitir su consulta posterior (REQ-008)?

## Criterios de éxito

- Al menos 95% de las transferencias de usuarios con saldo suficiente se completan sin errores.
- Los usuarios pueden reconocer el resultado de su transferencia.
- La funcionalidad opera en Android e iOS.

## Fuera de alcance

- Reversos y devoluciones.
- Administración de contactos.
- Comisiones y tipos de cambio.
- Revisión manual de operaciones.
- Operación en más de una moneda.
