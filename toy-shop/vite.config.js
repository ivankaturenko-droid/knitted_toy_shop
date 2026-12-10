import react from '@vitejs/plugin-react';
import istanbul from 'vite-plugin-istanbul';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const coverageEnabled =
    command === 'serve' && process.env.VITE_COVERAGE === 'true';

  return {
    plugins: [
      react(),
      ...(coverageEnabled
        ? [
            istanbul({
              include: ['src/**/*.js', 'src/**/*.jsx'],
              exclude: ['node_modules', 'cypress', '**/*.cy.js', '**/*.cy.jsx'],
              extension: ['.js', '.jsx'],
              requireEnv: true,
              forceBuildInstrument: false,
            }),
          ]
        : []),
    ],
    server: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
      proxy: {
        '/api/users': {
          target: 'http://localhost:3000',
        },
        '/api': {
          target: 'http://localhost:3000',
          rewrite: (path) =>
            path.startsWith('/api/auth/') || path === '/api/auth'
              ? path
              : path.replace(/^\/api/, ''),
        },
      },
    },
  };
});
