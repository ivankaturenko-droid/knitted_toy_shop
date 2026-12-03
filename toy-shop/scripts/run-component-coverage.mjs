import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = path.dirname(
  path.dirname(fileURLToPath(import.meta.url))
);
const cypressPath = path.join(
  projectDirectory,
  'node_modules',
  'cypress',
  'bin',
  'cypress'
);

const cypress = spawn(
  process.execPath,
  [
    cypressPath,
    'run',
    '--component',
    '--config-file',
    'cypress.component.config.js',
  ],
  {
    cwd: projectDirectory,
    env: { ...process.env, VITE_COVERAGE: 'true' },
    stdio: 'inherit',
    windowsHide: true,
  }
);

cypress.on('error', (error) => {
  console.error(`Could not start Cypress: ${error.message}`);
  process.exitCode = 1;
});

cypress.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
