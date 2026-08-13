import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const serverPath = fileURLToPath(
  new URL('../../../../app/mock-api/transferencia-service/src/server.js', import.meta.url)
);

export const port = 3100;
export const baseUrl = `http://127.0.0.1:${port}`;

let serverProcess;

async function waitUntilHealthy(timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {
      // El proceso todavía está iniciando.
    }

    await new Promise(resolve => setTimeout(resolve, 50));
  }

  throw new Error('La API mock no quedó disponible dentro del tiempo esperado');
}

export async function startMockServer() {
  serverProcess = spawn(process.execPath, [serverPath], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let startupError = '';
  serverProcess.stderr.on('data', chunk => {
    startupError += chunk.toString();
  });

  serverProcess.once('exit', code => {
    if (code && startupError) {
      process.stderr.write(startupError);
    }
  });

  await waitUntilHealthy();
}

export async function stopMockServer() {
  if (!serverProcess || serverProcess.exitCode !== null) return;

  await new Promise(resolve => {
    const timeout = setTimeout(resolve, 1_000);
    serverProcess.once('exit', () => {
      clearTimeout(timeout);
      resolve();
    });
    serverProcess.kill('SIGTERM');
  });
}

export async function resetFixture() {
  const response = await fetch(`${baseUrl}/__admin/reset`, { method: 'POST' });
  if (!response.ok) {
    throw new Error(`No se pudo reiniciar el fixture: HTTP ${response.status}`);
  }
}

export async function createTransfer(payload, options = {}) {
  const headers = {
    Authorization: 'Bearer valid-token',
    'Content-Type': 'application/json',
    ...options.headers
  };

  const response = await fetch(`${baseUrl}/api/v1/transfers`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  return {
    status: response.status,
    body: await response.json()
  };
}

export async function getBalance(accountId) {
  const response = await fetch(`${baseUrl}/api/v1/accounts/${accountId}/balance`, {
    headers: { Authorization: 'Bearer valid-token' }
  });

  return {
    status: response.status,
    body: await response.json()
  };
}
