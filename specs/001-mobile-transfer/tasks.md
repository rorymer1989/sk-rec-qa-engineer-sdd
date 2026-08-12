---
feature: "001-mobile-transfer"
plan: "specs/001-mobile-transfer/plan.md"
status: "Draft"
---

# Tasks: Mobile Transfer

## Fase 1 — Preparación

- [ ] **T001** Configurar módulo Spring Boot y conexión PostgreSQL.
- [ ] **T002** Configurar módulo Flutter y ambientes de integración.
- [ ] **T003** Crear modelos `Transfer`, `Account` y migraciones de base de datos.

## Fase 2 — Backend

- [ ] **T004** Implementar `POST /api/v1/transfers` según `openapi.yaml`.
- [ ] **T005** Implementar validación de saldo antes del débito.
- [ ] **T006** Rechazar montos mayores a S/ 2,500 con código `TRANSFER_LIMIT_EXCEEDED`.
- [ ] **T007** Persistir la transferencia y actualizar ambos saldos.
- [ ] **T008** Integrar envío síncrono de notificaciones y rollback cuando falle.
- [ ] **T009** Implementar `GET /api/v1/transfers/{transferId}`.
- [ ] **T010** Implementar `GET /api/v1/accounts/{accountId}/balance`.

## Fase 3 — Mobile

- [ ] **T011** Implementar selector de contactos.
- [ ] **T012** Implementar formulario y validaciones de monto.
- [ ] **T013** Implementar validación local del límite de S/ 2,500.
- [ ] **T014** Implementar pantalla de confirmación.
- [ ] **T015** Implementar `TransferRepository` y mapeo del contrato.
- [ ] **T016** Mostrar comprobante exitoso de forma optimista al confirmar.
- [ ] **T017** Implementar estados `submitting`, `completed` y `failed` en BLoC.
- [ ] **T018** Implementar dos reintentos automáticos ante timeout.
- [ ] **T019** Implementar cierre de sesión ante respuesta `401`.

## Fase 4 — Integración

- [ ] **T020** Desplegar backend en ambiente QA.
- [ ] **T021** Generar builds internos Android e iOS.
- [ ] **T022** Integrar mobile, backend y proveedor de notificaciones.

## Fase 5 — Calidad y release

- [ ] **T023** Crear pruebas unitarias backend para transferencia exitosa y saldo insuficiente.
- [ ] **T024** Crear pruebas unitarias mobile para validación de monto.
- [ ] **T025** Automatizar E2E de transferencia exitosa.
- [ ] **T026** Automatizar E2E de saldo insuficiente.
- [ ] **T027** Ejecutar pruebas manuales Android e iOS.
- [ ] **T028** Ejecutar regresión completa.
- [ ] **T029** Publicar backend y aplicaciones mobile.

## Dependencias declaradas

- T004 depende de T001 y T003.
- T015 depende de T002 y T004.
- T020 depende de T004 a T010.
- T023 depende de T020.
- T025 y T026 dependen de T021 y T022.
- T029 depende de T028.

## Criterio de cierre

La feature se considera completa cuando todas las tareas estén marcadas, los dos E2E pasen y Product apruebe el flujo visual.
