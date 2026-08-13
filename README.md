# Reto técnico simplificado: QA Engineer con enfoque SDD

## Contexto

Una billetera digital necesita incorporar transferencias entre usuarios desde su aplicación móvil. El equipo está trabajando con GitHub Spec Kit y ya generó una primera versión de los artefactos de la Delivery Unit.

Tu objetivo es demostrar que puedes comprender un flujo de Spec-Driven Development, identificar brechas relevantes y mantener alineados el comportamiento esperado, los escenarios BDD y las pruebas automatizadas.

No esperamos una auditoría completa ni que corrijas todos los problemas del repositorio.

## Tiempo y modalidad

- Trabajo individual.
- Timebox máximo: **2 horas y 30 minutos**.
- Registra el tiempo real utilizado.
- Puedes utilizar IA y GitHub Spec Kit, manteniendo responsabilidad sobre las decisiones.

## Material disponible

Revisa principalmente:

- `.specify/memory/constitution.md`
- `specs/001-mobile-transfer/spec.md`
- `specs/001-mobile-transfer/contracts/openapi.yaml`
- `qa/automated-tests/`
- La API mock ubicada en `app/mock-api/transferencia-service/`

`plan.md` y `tasks.md` son material de contexto. Puedes consultarlos para detectar inconsistencias, pero no debes revisarlos ni corregirlos exhaustivamente.

## Actividades solicitadas

### 1. Identificar un máximo de cinco hallazgos

Selecciona hasta cinco hallazgos relevantes. Para cada uno registra en `qa/assessment.md`:

- Inconsistencia, ambigüedad o riesgo identificado.
- Evidencia en el repositorio o en la ejecución.
- Pregunta de clarificación que formularías.
- Artefacto que debería actualizarse primero.
- Si bloquea o no la implementación.

Priorizamos la relevancia de los hallazgos, no la cantidad.

### 2. Trabajar un hallazgo de punta a punta

Elige uno de tus hallazgos y demuestra esta relación:

```text
Especificación o contrato
  → escenario BDD
    → prueba automatizada
      → resultado y evidencia
```

Realiza al menos un cambio justificado en `spec.md` o `openapi.yaml` y realinea el escenario y la prueba relacionados.

Si necesitas una decisión de negocio que no está disponible, declara explícitamente el supuesto temporal utilizado. No presentes el supuesto como una regla aprobada.

### 3. Crear como máximo cinco escenarios BDD

Completa `qa/transfer.feature` con entre **tres y cinco escenarios** seleccionados por riesgo.

Los escenarios deben expresar reglas y comportamiento observable. Evita convertirlos en una secuencia de clics de interfaz.

### 4. Modificar y crear pruebas

La carpeta `qa/automated-tests/` contiene una suite inicial con:

- Una prueba de transferencia exitosa.
- Una prueba de monto inválido que cubre una sola partición.
- Una prueba que expresa una expectativa aún no alineada entre los artefactos y el mock.

Debes:

- Modificar al menos una prueba existente.
- Crear al menos una prueba nueva.
- Puedes crear una segunda prueba nueva si aporta valor.
- Mantener un máximo de **cinco pruebas automatizadas** en total.
- Relacionar las pruebas trabajadas con tus escenarios BDD.
- Explicar los resultados, incluso si una prueba falla porque revela una brecha real.

No modifiques la API mock para conseguir que las pruebas queden en verde.

### 5. Utilizar GitHub Spec Kit e IA de manera crítica

Utiliza las capacidades equivalentes a:

- `speckit.clarify`
- `speckit.analyze`

La sintaxis puede variar según tu integración.

En `qa/assessment.md`, registra brevemente:

- Un resultado útil obtenido con Spec Kit.
- Un resultado que corregiste o descartaste.
- Un hallazgo relevante que la herramienta no detectó, si aplica.
- Entre dos y tres usos representativos de IA o Spec Kit, indicando cómo validaste el resultado.

No evaluaremos la complejidad de tus prompts. Evaluaremos tu criterio para aceptar, modificar o rechazar lo generado.

## Ejecución de la suite inicial

Requisitos: Node.js 20 o superior.

Desde la raíz del repositorio:

```bash
cd qa/automated-tests
npm test
```

La suite levanta y detiene la API mock automáticamente. No necesita instalar dependencias externas.

El resultado inicial no tiene que ser completamente verde. Primero interpreta la brecha; luego decide qué artefacto, escenario o prueba debe modificarse.

## Entregables

Mantén esta estructura:

```text
qa/
  assessment.md
  transfer.feature
  automated-tests/
    package.json
    test/
      support/
        mock-server.js
      transfer.test.js
```

Además, puedes modificar únicamente los artefactos SDD necesarios para demostrar el hallazgo trabajado de punta a punta.

## Contenido de `assessment.md`

La plantilla incluida solicita:

- Resumen y tiempo utilizado.
- Máximo cinco hallazgos.
- Preguntas de clarificación.
- Explicación del hallazgo trabajado de punta a punta.
- Relación entre escenario y prueba.
- Resultado de la ejecución.
- Uso de IA y Spec Kit.
- Pendientes o limitaciones.

No agregues documentos adicionales salvo que sean estrictamente necesarios.

## Forma de entrega

1. Trabaja en una rama propia.
2. Conserva commits claros que permitan entender la evolución del trabajo.
3. Abre un pull request y no hagas merge.
4. Incluye en la descripción del PR:
   - Tiempo real utilizado.
   - Resumen de los cambios.
   - Comando para ejecutar las pruebas.
   - Resultado general de la ejecución.
5. Comparte el enlace del pull request con el evaluador.

## Qué evaluaremos

- Comprensión de la relación entre especificación, escenarios y pruebas.
- Capacidad para clarificar sin inventar reglas silenciosamente.
- Priorización de hallazgos relevantes.
- Calidad de los escenarios BDD.
- Capacidad para modificar o crear pruebas mantenibles.
- Interpretación de una prueba fallida como evidencia.
- Uso crítico de IA y GitHub Spec Kit.
- Claridad para explicar decisiones y resultados.

No evaluaremos por cantidad de documentos, número de casos, líneas de código ni sofisticación de la herramienta elegida.
