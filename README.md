# Reto técnico: Quality Engineering en un flujo SDD

## Contexto

Una billetera digital necesita incorporar transferencias entre usuarios desde su aplicación móvil. El usuario podrá seleccionar un contacto, ingresar un monto y confirmar la operación. Si tiene saldo suficiente, la transferencia se procesa y ambos usuarios reciben una notificación.

La funcionalidad deberá estar disponible en Android e iOS y consumirá un servicio backend. El equipo decidió trabajar con GitHub Spec Kit y generó una primera versión de los artefactos. Antes de iniciar la implementación, debes determinar si la Delivery Unit está realmente lista.

## Tu objetivo

Tu objetivo **no es probar una funcionalidad terminada**. Debes evaluar si la Delivery Unit está suficientemente especificada, es consistente y puede avanzar de manera segura hacia la implementación.

Puedes utilizar GitHub Spec Kit y herramientas de IA. Eres responsable de validar, corregir y justificar sus resultados. Registra qué decisiones tomaste tú, qué apoyo obtuviste de la IA y qué resultados descartaste o modificaste.

## Tiempo sugerido

Trabajo individual de 3 a 4 horas y una defensa posterior en vivo.

## Actividades esperadas

1. Revisar `spec.md`, `plan.md`, `tasks.md`, `openapi.yaml` y la API mock.
2. Identificar ambigüedades, contradicciones, supuestos, riesgos y requisitos no verificables.
3. Priorizar preguntas de clarificación e indicar destinatario, riesgo, bloqueo y supuesto temporal.
4. Proponer mejoras concretas sin inventar silenciosamente reglas de negocio.
5. Diseñar entre 6 y 10 escenarios BDD relevantes.
6. Definir una estrategia de pruebas basada en riesgos.
7. Construir trazabilidad entre requisitos, criterios, escenarios, contrato, tareas y pruebas.
8. Automatizar entre 3 y 5 pruebas de API significativas.
9. Ejecutar un análisis de consistencia con Spec Kit o un mecanismo equivalente.
10. Explicar qué fue producido con IA y cómo se validó humanamente.

## Entregables esperados

Puedes agregar una carpeta con esta estructura:

```text
qa/
  quality-review.md
  clarification-log.md
  test-strategy.md
  traceability.md
  ai-usage-log.md
  features/
    transfer.feature
  automated-tests/
    ...
```

Puedes modificar los artefactos existentes. Deja los cambios en commits claros para que sea posible revisar tus decisiones.

## Uso opcional de GitHub Spec Kit

El repositorio contiene los artefactos centrales, pero no incluye una integración específica para un agente. Si deseas ejecutar los comandos de Spec Kit, instala la CLI y configura la integración que utilices:

```bash
uv tool install specify-cli
specify init . --integration copilot
```

Si tu agente expone los comandos con otra sintaxis, usa la forma correspondiente. No se evalúa la ejecución mecánica de un comando, sino tu interpretación y validación de sus resultados.

## API mock

Las instrucciones de ejecución y los datos disponibles están en [`app/mock-api/transferencia-service/README.md`](app/mock-api/transferencia-service/README.md).

La API es un fixture de evaluación. No asumas que su comportamiento es correcto por el hecho de responder exitosamente.
