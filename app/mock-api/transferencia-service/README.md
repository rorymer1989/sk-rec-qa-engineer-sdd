# Transferencia Service Mock

API en memoria para explorar y automatizar durante el reto. Requiere Node.js 20 o superior y no necesita instalar dependencias.

## Ejecución

```bash
cd app/mock-api/transferencia-service
npm start
```

El servicio queda disponible en `http://localhost:3000`.

## Datos iniciales

| Usuario | Nombre | Saldo inicial |
|---|---|---:|
| `USR-001` | Alicia | S/ 1,500.00 |
| `USR-002` | Bruno | S/ 200.00 |
| `USR-003` | Carla | S/ 0.00 |

## Autenticación de prueba

- Token válido: `valid-token`
- Token expirado: `expired-token`

Ejemplo:

```bash
curl -i -X POST http://localhost:3000/api/v1/transfers \
  -H 'Authorization: Bearer valid-token' \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: sample-operation-001' \
  -d '{"senderId":"USR-001","recipientId":"USR-002","amount":50,"currency":"PEN"}'
```

Consultar saldo:

```bash
curl -i http://localhost:3000/api/v1/accounts/USR-001/balance \
  -H 'Authorization: Bearer valid-token'
```

## Reinicio de datos

El fixture puede restablecerse entre pruebas:

```bash
curl -i -X POST http://localhost:3000/__admin/reset
```

## Endpoints auxiliares

- `GET /health`
- `POST /__admin/reset`

Los endpoints funcionales esperados se describen en `specs/001-mobile-transfer/contracts/openapi.yaml`.

> Nota: este servicio forma parte del objeto de evaluación. Su implementación y sus respuestas deben contrastarse con todos los artefactos disponibles.
