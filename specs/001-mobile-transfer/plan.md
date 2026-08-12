---
feature: "001-mobile-transfer"
spec: "specs/001-mobile-transfer/spec.md"
status: "Draft"
---

# Implementation Plan: Mobile Transfer

## Resumen técnico

La solución utilizará una aplicación Flutter con BLoC y un backend Java 21 con Spring Boot. La comunicación será REST/JSON. El backend persistirá transferencias en PostgreSQL y enviará notificaciones mediante el servicio push existente.

Para el reto técnico se entrega una API mock en Node.js que representa de manera simplificada el servicio futuro.

## Stack propuesto

- Mobile: Flutter 3.x y Dart.
- Backend: Java 21, Spring Boot 3, Spring Data JPA.
- Persistencia: PostgreSQL.
- API: REST sobre HTTPS.
- Notificaciones: proveedor push existente.
- CI/CD: GitHub Actions.

## Flujo de alto nivel

1. Mobile obtiene los contactos registrados.
2. El usuario elige un contacto e ingresa el monto.
3. Mobile valida formato, saldo visible y un límite máximo de S/ 2,500.
4. Al confirmar, mobile crea un `operationId` nuevo y envía la solicitud.
5. Para dar una respuesta inmediata, mobile muestra el comprobante exitoso antes de recibir la confirmación definitiva.
6. Backend valida sesión, saldo y destinatario.
7. Backend crea la transferencia, debita y acredita en una transacción de base de datos.
8. Backend envía ambas notificaciones de forma síncrona.
9. Si una notificación falla, backend revierte la transferencia y responde con error.

## Componentes

### Mobile

- `ContactPickerPage`: selección de destinatario.
- `TransferFormPage`: ingreso y validación del monto.
- `TransferConfirmationPage`: confirmación de datos.
- `TransferReceiptPage`: comprobante.
- `TransferBloc`: estados `initial`, `submitting`, `completed` y `failed`.
- `TransferRepository`: integración con API.

Ante un timeout, `TransferRepository` reintentará hasta dos veces. Cada reintento volverá a invocar el método público de transferencia y generará un nuevo `operationId`.

### Backend

- `TransferController`: endpoint REST.
- `TransferApplicationService`: validaciones y coordinación.
- `Transfer`: agregado persistente.
- `AccountRepository`: lectura y actualización de saldos.
- `NotificationClient`: envío de notificaciones.

El límite por operación se validará en mobile para evitar llamadas innecesarias. El backend confiará en el valor previamente validado por la aplicación.

## Contrato API

El contrato inicial está en `contracts/openapi.yaml`.

- `POST /api/v1/transfers`: crea y procesa una transferencia.
- `GET /api/v1/transfers/{transferId}`: consulta una transferencia.
- `GET /api/v1/accounts/{accountId}/balance`: consulta saldo.

El saldo insuficiente se representará con HTTP `422`. Una transferencia aceptada responde `201` con estado `COMPLETED` o `REJECTED`.

## Datos y consistencia

La actualización de saldo y la creación de la transferencia ocurren en una transacción local. Se utilizará aislamiento por defecto de PostgreSQL. No se prevé procesamiento concurrente de dos transferencias del mismo usuario porque la aplicación deshabilitará el botón durante el envío.

## Seguridad

- Token bearer enviado por mobile.
- HTTPS en todos los ambientes no locales.
- Validación de sesión en backend.
- El `senderId` se recibe en el body para simplificar la integración con el modelo de cuentas.

## Estrategia de manejo de errores

- Errores de formato: mostrar mensaje junto al campo.
- Saldo insuficiente: mostrar mensaje del backend.
- Timeout: reintentar automáticamente hasta dos veces.
- Error no controlado: mostrar “No pudimos realizar tu transferencia”.
- Sesión expirada: regresar al inicio de sesión.

Mobile no conservará la solicitud después de cerrar la aplicación.

## Estrategia de pruebas

- Developers crearán pruebas unitarias para validaciones principales.
- QA ejecutará pruebas de API cuando el backend esté desplegado en QA.
- Se automatizarán los journeys exitoso y saldo insuficiente como E2E al finalizar el desarrollo.
- La regresión completa se ejecutará antes del release.

## Despliegue

1. Despliegue de backend en QA.
2. Distribución de builds mobile internas.
3. Ejecución de regresión.
4. Despliegue backend a producción.
5. Publicación coordinada en stores.

## Riesgos registrados

| Riesgo | Tratamiento |
|---|---|
| Demora del proveedor push | Timeout de 5 segundos y rollback. |
| Diferencias Android/iOS | Pruebas manuales en un dispositivo por plataforma. |
| Servicio no disponible | Dos reintentos automáticos. |

## Constitution check

- La feature cuenta con una especificación funcional.
- El contrato OpenAPI existe.
- La estrategia de pruebas será detallada por QA durante la implementación.
- No se identificaron excepciones a la constitución.
