import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'pruebas-primer-pago',
    entrypoint: './index.js',
    compatibilityDate: '2026-12-01',
    workersDev: true,
    env: {
      BD: bindings.d1({ name: 'pruebas-primer-pago', id: 'b73088a9-fe5c-47e0-8cb0-41999ff27703' }),
      LIMITE: bindings.rateLimit({ namespace: '1001', simple: { limit: 60, period: 60 } }),
      INTENTOS: bindings.rateLimit({ namespace: '1002', simple: { limit: 10, period: 60 } }),
    },
  },
});
