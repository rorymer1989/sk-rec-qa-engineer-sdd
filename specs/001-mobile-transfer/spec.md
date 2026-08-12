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

## Requisitos funcionales

- **REQ-001**: El sistema debe permitir seleccionar un destinatario entre los contactos registrados del usuario.
- **REQ-002**: El sistema debe aceptar un monto monetario expresado en soles con hasta dos decimales.
- **REQ-003**: El sistema debe solicitar confirmación antes de enviar la transferencia.
- **REQ-004**: El sistema debe validar que el remitente tenga saldo suficiente para realizar la operación.
- **REQ-005**: El sistema debe debitar al remitente y acreditar al destinatario cuando la transferencia sea exitosa.
- **REQ-006**: El sistema debe mostrar un comprobante con identificador, fecha, monto y destinatario.
- **REQ-007**: El sistema debe notificar al remitente y al destinatario después de procesar la transferencia.
- **REQ-008**: El sistema debe permitir consultar posteriormente una transferencia pendiente.
- **REQ-009**: El sistema debe impedir transferencias cuando la sesión no sea válida.
- **REQ-010**: El sistema debe funcionar en Android e iOS actuales.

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
