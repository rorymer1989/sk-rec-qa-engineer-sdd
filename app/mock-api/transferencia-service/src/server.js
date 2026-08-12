'use strict';

const http = require('node:http');
const { randomUUID } = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);

const initialAccounts = () => new Map([
  ['USR-001', { id: 'USR-001', name: 'Alicia', balance: 1500.00, currency: 'PEN' }],
  ['USR-002', { id: 'USR-002', name: 'Bruno', balance: 200.00, currency: 'PEN' }],
  ['USR-003', { id: 'USR-003', name: 'Carla', balance: 0.00, currency: 'PEN' }]
]);

let accounts = initialAccounts();
let transfers = new Map();

function sendJson(res, statusCode, payload, headers = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...headers
  });
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isAuthenticated(req) {
  return req.headers.authorization === 'Bearer valid-token';
}

function requireAuthentication(req, res) {
  if (isAuthenticated(req)) return true;

  sendJson(res, 401, {
    code: req.headers.authorization === 'Bearer expired-token' ? 'SESSION_EXPIRED' : 'UNAUTHORIZED',
    message: 'La sesión no es válida'
  });
  return false;
}

function publicTransfer(transfer) {
  const recipient = accounts.get(transfer.recipientId);
  return {
    id: transfer.id,
    senderId: transfer.senderId,
    recipientId: transfer.recipientId,
    recipientName: recipient?.name,
    amount: transfer.amount,
    currency: transfer.currency,
    status: transfer.status,
    createdAt: transfer.createdAt,
    notificationStatus: transfer.notificationStatus
  };
}

async function createTransfer(req, res) {
  if (!requireAuthentication(req, res)) return;

  let payload;
  try {
    payload = await readJson(req);
  } catch (error) {
    sendJson(res, 400, { code: error.message, message: 'El cuerpo no contiene JSON válido' });
    return;
  }

  const { senderId, recipientId, amount, currency = 'PEN' } = payload;
  const sender = accounts.get(senderId);
  const recipient = accounts.get(recipientId);

  if (!sender || !recipient) {
    sendJson(res, 404, { code: 'ACCOUNT_NOT_FOUND', message: 'No se encontró una de las cuentas' });
    return;
  }

  if (senderId === recipientId) {
    sendJson(res, 400, { code: 'SAME_ACCOUNT', message: 'Las cuentas deben ser diferentes' });
    return;
  }

  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
    sendJson(res, 400, { code: 'INVALID_AMOUNT', message: 'El monto no es válido' });
    return;
  }

  if (currency !== 'PEN') {
    sendJson(res, 400, { code: 'UNSUPPORTED_CURRENCY', message: 'La moneda no está soportada' });
    return;
  }

  if (amount > 10_000) {
    sendJson(res, 422, { code: 'TRANSFER_LIMIT_EXCEEDED', message: 'El monto excede el límite permitido' });
    return;
  }

  const balanceObserved = sender.balance;
  if (balanceObserved < amount) {
    sendJson(res, 500, { code: 'INTERNAL_ERROR', message: 'No fue posible procesar la operación' });
    return;
  }

  // Simula latencia de procesamiento del servicio remoto.
  await new Promise(resolve => setTimeout(resolve, 35));

  sender.balance = Number((sender.balance - amount).toFixed(2));
  recipient.balance = Number((recipient.balance + amount).toFixed(2));

  const transfer = {
    id: `TRF-${randomUUID()}`,
    senderId,
    recipientId,
    amount,
    currency,
    status: 'SUCCESS',
    createdAt: new Date().toISOString(),
    notificationStatus: 'SENT'
  };

  transfers.set(transfer.id, transfer);
  sendJson(res, 201, publicTransfer(transfer), {
    Location: `/api/v1/transfers/${transfer.id}`
  });
}

function getTransfer(req, res, transferId) {
  if (!requireAuthentication(req, res)) return;

  const transfer = transfers.get(transferId);
  if (!transfer) {
    sendJson(res, 404, { code: 'TRANSFER_NOT_FOUND', message: 'La transferencia no existe' });
    return;
  }

  sendJson(res, 200, publicTransfer(transfer));
}

function getBalance(req, res, accountId) {
  if (!requireAuthentication(req, res)) return;

  const account = accounts.get(accountId);
  if (!account) {
    sendJson(res, 404, { code: 'ACCOUNT_NOT_FOUND', message: 'La cuenta no existe' });
    return;
  }

  sendJson(res, 200, {
    accountId: account.id,
    balance: account.balance,
    currency: account.currency
  });
}

function resetFixture(res) {
  accounts = initialAccounts();
  transfers = new Map();
  sendJson(res, 200, { status: 'RESET', timestamp: new Date().toISOString() });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, { status: 'UP' });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/__admin/reset') {
    resetFixture(res);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/v1/transfers') {
    await createTransfer(req, res);
    return;
  }

  const transferMatch = url.pathname.match(/^\/api\/v1\/transfers\/([^/]+)$/);
  if (req.method === 'GET' && transferMatch) {
    getTransfer(req, res, decodeURIComponent(transferMatch[1]));
    return;
  }

  const balanceMatch = url.pathname.match(/^\/api\/v1\/accounts\/([^/]+)\/balance$/);
  if (req.method === 'GET' && balanceMatch) {
    getBalance(req, res, decodeURIComponent(balanceMatch[1]));
    return;
  }

  sendJson(res, 404, { code: 'ROUTE_NOT_FOUND', message: 'Endpoint no encontrado' });
});

server.listen(PORT, () => {
  process.stdout.write(`Transferencia Service Mock listening on http://localhost:${PORT}\n`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
