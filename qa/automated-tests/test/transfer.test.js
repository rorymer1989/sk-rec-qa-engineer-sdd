import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';

import {
  createTransfer,
  getBalance,
  resetFixture,
  startMockServer,
  stopMockServer
} from './support/mock-server.js';

before(startMockServer);
after(stopMockServer);
beforeEach(resetFixture);

test('una transferencia válida mueve el monto entre ambas cuentas', async () => {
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
});

test('un monto negativo es rechazado sin modificar los saldos', async () => {
  // Esta prueba cubre una sola partición del monto. Evalúa si es suficiente.
  const response = await createTransfer({
    senderId: 'USR-001',
    recipientId: 'USR-002',
    amount: -1,
    currency: 'PEN'
  });

  const sender = await getBalance('USR-001');
  const recipient = await getBalance('USR-002');

  assert.equal(response.status, 400);
  assert.equal(response.body.code, 'INVALID_AMOUNT');
  assert.equal(sender.body.balance, 1500);
  assert.equal(recipient.body.balance, 200);
});

test('el saldo insuficiente se comunica como un error de negocio', async () => {
  // Esta expectativa debe contrastarse con spec.md, plan.md y openapi.yaml.
  const response = await createTransfer({
    senderId: 'USR-001',
    recipientId: 'USR-002',
    amount: 2000,
    currency: 'PEN'
  });

  const sender = await getBalance('USR-001');
  const recipient = await getBalance('USR-002');

  assert.equal(response.status, 422);
  assert.equal(response.body.code, 'INSUFFICIENT_BALANCE');
  assert.equal(sender.body.balance, 1500);
  assert.equal(recipient.body.balance, 200);
});
