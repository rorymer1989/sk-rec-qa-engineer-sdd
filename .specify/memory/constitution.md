# Constitución del proyecto Mobile Transfer

## Principios fundamentales

### I. La especificación es la fuente de verdad

La intención funcional, las reglas de negocio y los criterios observables deben estar definidos antes de derivar decisiones de diseño, tareas o código. Los artefactos derivados no pueden introducir silenciosamente comportamiento de negocio. Cuando un descubrimiento cambia la intención, debe actualizarse primero el artefacto fuente y luego realinearse el resto.

### II. La calidad se diseña desde el inicio

QA participa desde la especificación y clarificación. Cada requisito debe poder verificarse y debe considerar caminos felices, alternativos, fallos, límites y transiciones de estado. Una especificación ambigua o no testeable no está lista para planificación ni implementación.

### III. Contract-First y compatibilidad explícita

Toda interacción entre mobile y backend debe expresarse en un contrato versionado. El contrato debe definir entradas, salidas, errores, estados, obligatoriedad, restricciones y ejemplos. Los consumidores y proveedores deben validar compatibilidad mediante pruebas automatizadas antes de integrar.

### IV. Trazabilidad de punta a punta

Los requisitos usan identificadores estables. Debe ser posible rastrear cada requisito hasta sus criterios, escenarios, decisiones técnicas, tareas y pruebas. No se aceptan tareas sin propósito verificable ni pruebas que validen comportamiento inexistente en la especificación.

### V. Seguridad e integridad financiera por defecto

Las operaciones monetarias deben preservar autenticación, autorización, confidencialidad, exactitud, atomicidad, idempotencia y auditabilidad. El diseño debe considerar reintentos, concurrencia, pérdida de respuestas y fallos parciales. Ningún resultado generado por IA sustituye la revisión humana de estas propiedades.

### VI. Automatización basada en riesgo y evidencia

Las pruebas se distribuyen en el nivel más bajo que pueda dar confianza suficiente. Los E2E se reservan para journeys críticos. Todo quality gate debe ser objetivo, reproducible y respaldado por evidencia. Marcar un checklist no demuestra cumplimiento si no existe evidencia verificable.

### VII. Operabilidad observable

Los flujos críticos deben permitir diagnóstico mediante logs estructurados, métricas, trazas y correlation IDs sin exponer datos sensibles. Las condiciones de éxito, degradación y alerta deben definirse antes del despliegue.

### VIII. IA asistida, responsabilidad humana

Los agentes pueden apoyar clarificación, generación, análisis y automatización. La persona que acepta el resultado conserva el ownership: debe revisar supuestos, contrastar artefactos, ejecutar validaciones y registrar qué aceptó, corrigió o descartó. Está prohibido aprobar resultados únicamente porque compilan o fueron generados por una herramienta.

## Quality gates

Una feature puede avanzar de especificación a planificación cuando:

- Los requisitos críticos son observables y no contienen ambigüedades bloqueantes.
- Los estados, errores, límites y principales NFR están definidos.
- Los riesgos críticos tienen estrategia de tratamiento y criterios verificables.

Una feature puede avanzar de planificación a tareas cuando:

- El plan satisface la especificación sin introducir reglas no aprobadas.
- Los contratos representan todos los comportamientos requeridos.
- La estrategia de pruebas y observabilidad está definida.

Una feature puede avanzar a implementación cuando:

- `spec.md`, `plan.md`, `tasks.md`, contratos y escenarios son consistentes.
- Las dependencias y los responsables están claros.
- No existen gates críticos pendientes sin una excepción explícita y aprobada.

## Gobierno

La constitución prevalece sobre decisiones locales de conveniencia. Las excepciones deben documentar motivo, riesgo, responsable, fecha de expiración y plan de remediación. Toda modificación a esta constitución requiere revisión conjunta de Product, Engineering y Quality.

**Versión**: 1.0.0  
**Ratificada**: 2026-08-12  
**Última modificación**: 2026-08-12
