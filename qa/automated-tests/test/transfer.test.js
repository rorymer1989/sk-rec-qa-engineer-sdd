import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';

import {
  createTransfer,
  getBalance,
  resetFixture,
  startMockServer,
  stopMockServer
} from './support/mock-server.js';

// Trazabilidad: cada prueba está referida a un escenario de qa/transfer.feature,
// a un requisito de specs/001-mobile-transfer/spec.md y, cuando aplica, al
// hallazgo de qa/assessment.md que la motiva.
//
// Tres pruebas fallan de forma intencional (T2, T3, T4). Cada una expresa el
// comportamiento especificado, no el que hoy ofrece la API mock. No se ajustaron
// a la implementación actual: la brecha es el resultado.

before(startMockServer);
after(stopMockServer);
beforeEach(resetFixture);

// T1 · Escenario "Una transferencia con saldo suficiente mueve el monto exacto"
// REQ-005 (debitar y acreditar) · REQ-006 (comprobante)
test('T1 · una transferencia válida mueve el monto exacto y devuelve un comprobante completo', async () => {
  const response = await createTransfer({
    senderId: 'USR-001',
    recipientId: 'USR-002',
    amount: 50,
    currency: 'PEN'
  });

  const sender = await getBalance('USR-001');
  const recipient = await getBalance('USR-002');

  assert.equal(response.status, 201);
  assert.equal(response.body.amount, 50);
  assert.equal(sender.body.balance, 1450);
  assert.equal(recipient.body.balance, 250);

  // REQ-006: el comprobante debe identificar la operación, su fecha, el monto y
  // al destinatario. No se asevera `status` a propósito: spec.md declara
  // COMPLETED y el contrato declara SUCCESS (hallazgo H-03, sin decisión aún).
  assert.match(response.body.id, /^TRF-/);
  assert.ok(!Number.isNaN(Date.parse(response.body.createdAt)), 'createdAt debe ser una fecha válida');
  assert.equal(response.body.recipientName, 'Bruno');
  assert.equal(response.body.currency, 'PEN');
});

// T2 · Escenario "El saldo insuficiente se rechaza como error de negocio"
// REQ-004 · hallazgo H-01 · supuesto temporal ST-001 (409, no aprobado aún)
//
// PRUEBA MODIFICADA. Antes esperaba 422 según plan.md. Ahora espera 409 según
// contracts/openapi.yaml, que es el artefacto normativo del contrato.
//
// FALLA INTENCIONALMENTE: la API mock responde 500 INTERNAL_ERROR.
test('T2 · el saldo insuficiente se comunica como error de negocio, no como fallo del servidor', async () => {
  const response = await createTransfer({
    senderId: 'USR-001',
    recipientId: 'USR-002',
    amount: 2000,
    currency: 'PEN'
  });

  const sender = await getBalance('USR-001');
  const recipient = await getBalance('USR-002');

  // Estas dos aserciones SÍ pasan: la parte transaccional del mock es correcta,
  // no hay efectos colaterales. Lo único desalineado es cómo se comunica el error.
  assert.equal(sender.body.balance, 1500, 'el saldo del remitente no debe cambiar');
  assert.equal(recipient.body.balance, 200, 'el saldo del destinatario no debe cambiar');

  // Estas dos fallan. Un 5xx hace que el móvil muestre el mensaje genérico de error
  // no controlado (plan.md:85) en vez del de saldo (plan.md:83), y es el candidato
  // natural a los reintentos de plan.md:84, que nunca podrán completar la operación.
  assert.ok(
    response.status < 500,
    `el saldo insuficiente no debe representarse como fallo del servidor; se obtuvo HTTP ${response.status} (${response.body.code})`
  );
  assert.equal(response.status, 409);
  assert.equal(response.body.code, 'INSUFFICIENT_BALANCE');
});

// T3 · Escenario "Un monto que no representa dinero transferible se rechaza"
// REQ-002 · hallazgo H-04
//
// PRUEBA MODIFICADA. Antes cubría una sola partición (negativo). Ahora recorre
// tres particiones del monto. Las particiones válidas se evalúan primero para
// que quede demostrado cuáles sí se rechazan correctamente.
//
// FALLA INTENCIONALMENTE en la partición `0`: la API mock la acepta con 201 y
// genera comprobante y notificación para una transferencia sin valor económico.
test('T3 · un monto que no representa dinero transferible se rechaza sin mover saldos', async () => {
  const particiones = [
    { amount: -1, descripcion: 'negativo' },
    { amount: '100', descripcion: 'tipo no numérico' },
    { amount: 0, descripcion: 'cero, sin valor económico' }
  ];

  for (const { amount, descripcion } of particiones) {
    await resetFixture();

    const response = await createTransfer({
      senderId: 'USR-001',
      recipientId: 'USR-002',
      amount,
      currency: 'PEN'
    });

    const sender = await getBalance('USR-001');
    const recipient = await getBalance('USR-002');

    assert.equal(
      response.status,
      400,
      `partición «${descripcion}» (amount: ${JSON.stringify(amount)}): REQ-002 exige un monto mayor que cero con hasta dos decimales, pero la API respondió HTTP ${response.status}`
    );
    assert.equal(response.body.code, 'INVALID_AMOUNT');
    assert.equal(sender.body.balance, 1500);
    assert.equal(recipient.body.balance, 200);
  }
});

// T4 · Escenario "Una confirmación reenviada no duplica el movimiento de dinero"
// REQ-011 (idempotencia) · REQ-004 (invariante de saldo) · hallazgo H-02
//
// PRUEBA NUEVA. Reproduce el escenario que el propio plan describe: `plan.md:47`
// define dos reintentos automáticos ante timeout. Aquí se reenvía LA MISMA
// operación —misma `Idempotency-Key`— tal como exige REQ-011, derivado de la
// clarificación P-03.
//
// `plan.md:71` descarta la concurrencia porque "la aplicación deshabilitará el
// botón durante el envío", pero el botón no interviene en un reintento automático.
//
// FALLA INTENCIONALMENTE, y revela dos carencias independientes a la vez:
//   1. El servicio ignora `Idempotency-Key` (REQ-011 no implementado), por lo que
//      el reenvío crea una segunda transferencia.
//   2. La validación de saldo y el débito no son atómicos (server.js:115-125 lee
//      el saldo, cede el event loop 35 ms y luego muta), por lo que ambas superan
//      la validación y el saldo termina en -500.
//
// Se verifican juntas por el tope de cinco pruebas del reto. Son independientes:
// implementar solo idempotencia dejaría el sobregiro abierto para dos operaciones
// distintas, e implementar solo atomicidad dejaría abierta la duplicación.
test('T4 · una confirmación reenviada no duplica el movimiento ni deja el saldo negativo', async () => {
  const solicitud = {
    senderId: 'USR-001',
    recipientId: 'USR-002',
    amount: 1000,
    currency: 'PEN'
  };
  const mismaOperacion = {
    headers: { 'Idempotency-Key': '7f3a1c9e-2b64-4f10-9a2d-51c0d8e4b7aa' }
  };

  const [primera, segunda] = await Promise.all([
    createTransfer(solicitud, mismaOperacion),
    createTransfer(solicitud, mismaOperacion)
  ]);

  const sender = await getBalance('USR-001');
  const recipient = await getBalance('USR-002');

  const transferenciasCreadas = new Set(
    [primera, segunda].filter(r => r.status === 201).map(r => r.body.id)
  );

  // REQ-011: el reenvío debe devolver la transferencia ya creada, no otra nueva.
  assert.equal(
    transferenciasCreadas.size,
    1,
    `REQ-011: dos confirmaciones con la misma Idempotency-Key generaron ${transferenciasCreadas.size} transferencias distintas. Saldo del remitente tras ambas: ${sender.body.balance} (partía de 1500.00 con dos débitos de 1000.00)`
  );

  // REQ-004: invariante de saldo no negativo.
  assert.ok(
    sender.body.balance >= 0,
    `REQ-004: el saldo del remitente quedó en ${sender.body.balance}`
  );
  assert.equal(
    sender.body.balance + recipient.body.balance,
    1700,
    'la suma de saldos debe conservarse'
  );
});

// T5 · Escenario "Una sesión expirada impide transferir"
// REQ-009 · NFR-003
//
// PRUEBA NUEVA. Cubre un requisito que la suite inicial no verificaba.
test('T5 · una sesión expirada impide transferir y no altera los saldos', async () => {
  const response = await createTransfer(
    {
      senderId: 'USR-001',
      recipientId: 'USR-002',
      amount: 50,
      currency: 'PEN'
    },
    { headers: { Authorization: 'Bearer expired-token' } }
  );

  const sender = await getBalance('USR-001');
  const recipient = await getBalance('USR-002');

  assert.equal(response.status, 401);
  assert.equal(response.body.code, 'SESSION_EXPIRED');
  assert.equal(sender.body.balance, 1500);
  assert.equal(recipient.body.balance, 200);
});
