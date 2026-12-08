import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const mode = process.argv[2];

if (mode !== 'run' && mode !== 'open') {
  throw new Error('Вкажіть режим запуску E2E: run або open.');
}

const server = await createServer({
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
  },
});

try {
  await server.listen();
  const cypressCli = fileURLToPath(
    new URL('../node_modules/cypress/bin/cypress', import.meta.url)
  );
  const cypressProcess = spawn(
    process.execPath,
    [cypressCli, mode, '--e2e', '--config-file', 'cypress.e2e.config.js'],
    { stdio: 'inherit' }
  );

  process.exitCode = await new Promise((resolve, reject) => {
    cypressProcess.once('error', reject);
    cypressProcess.once('exit', (code, signal) => {
      resolve(code ?? (signal ? 1 : 0));
    });
  });
} catch (error) {
  console.error('Не вдалося запустити E2E-тестування:', error);
  process.exitCode = 1;
} finally {
  await server.close();
}
