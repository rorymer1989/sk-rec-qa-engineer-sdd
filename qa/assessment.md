# Evaluación de la Delivery Unit

## 1. Resumen

| Campo | Respuesta |
|---|---|
| Tiempo real utilizado |  |
| Recomendación | `Puede avanzar / Puede avanzar con condiciones / No puede avanzar` |
| Hallazgo trabajado de punta a punta |  |
| Comando de ejecución | `cd qa/automated-tests && npm test` |
| Resultado general |  |

Resume en un párrafo tu conclusión principal.

## 2. Hallazgos priorizados

Incluye un máximo de cinco. Elimina las filas que no utilices.

| ID | Hallazgo | Evidencia | Riesgo | Pregunta de clarificación | Artefacto fuente | ¿Bloquea? |
|---|---|---|---|---|---|---|
| H-01 |  |  |  |  |  | Sí / No |
| H-02 |  |  |  |  |  | Sí / No |
| H-03 |  |  |  |  |  | Sí / No |
| H-04 |  |  |  |  |  | Sí / No |
| H-05 |  |  |  |  |  | Sí / No |

## 3. Hallazgo trabajado de punta a punta

### Comportamiento o riesgo seleccionado

Describe brevemente el hallazgo que elegiste y por qué lo priorizaste.

### Clarificación o supuesto temporal

Indica qué preguntarías al responsable adecuado. Si trabajaste con un supuesto temporal, decláralo aquí y explica por qué era necesario.

### Cambios realizados

| Capa | ID o archivo | Cambio y justificación |
|---|---|---|
| Especificación o contrato |  |  |
| Escenario BDD |  |  |
| Prueba automatizada |  |  |

### Trazabilidad

```text
[Requisito o regla]
  → [Escenario]
    → [Prueba]
      → [Evidencia]
```

## 4. Escenarios y pruebas

| Escenario BDD | Prueba relacionada | Nueva o modificada | Resultado | Qué demuestra |
|---|---|---|---|---|
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |

No es necesario automatizar todos los escenarios BDD dentro del timebox.

## 5. Evidencia de ejecución

Incluye un resumen de la ejecución. Puedes pegar una salida breve y relevante o referenciar un reporte liviano versionado.

```text
[Resultado de npm test]
```

Explica las pruebas que pasan y las que fallan. Si una prueba falla por una brecha real, indica qué artefactos están desalineados y qué decisión se necesita.

## 6. Uso de GitHub Spec Kit

| Aspecto | Respuesta |
|---|---|
| Resultado útil de `clarify` |  |
| Resultado útil de `analyze` |  |
| Resultado corregido o descartado |  |
| Hallazgo relevante no detectado por la herramienta |  |

## 7. Uso de IA y validación humana

Incluye entre dos y tres usos representativos. Elimina las filas que no utilices.

| Actividad | Herramienta, agente o modelo | Comando o prompt resumido | Qué acepté | Qué corregí o descarté | Cómo lo validé |
|---|---|---|---|---|---|
| 1 |  |  |  |  |  |
| 2 |  |  |  |  |  |
| 3 |  |  |  |  |  |

## 8. Pendientes y limitaciones

- Indica qué no alcanzaste a realizar dentro del timebox.
- Menciona los riesgos que permanecerían antes de implementar.
- Explica cuál sería tu siguiente acción si continuaras con la Delivery Unit.
