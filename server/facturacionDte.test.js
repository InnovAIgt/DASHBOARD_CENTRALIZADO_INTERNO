import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_DTE_WEBHOOK_URL, obtenerDteNoEntregados, resolverUrlDteWebhook } from './facturacionDte.js';

test('resolverUrlDteWebhook usa URL por defecto y valida https', () => {
  assert.equal(resolverUrlDteWebhook({}), DEFAULT_DTE_WEBHOOK_URL);
  assert.equal(resolverUrlDteWebhook({ FACTURACION_DTE_WEBHOOK_URL: 'http://inseguro.local/hook' }), DEFAULT_DTE_WEBHOOK_URL);
  assert.equal(resolverUrlDteWebhook({ FACTURACION_DTE_WEBHOOK_URL: 'https://n8n.red.com.sv/webhook/otro' }), 'https://n8n.red.com.sv/webhook/otro');
});

test('obtenerDteNoEntregados normaliza lista desde POST al webhook', async () => {
  let calledMethod = null;
  const resultado = await obtenerDteNoEntregados({
    method: 'GET',
    fetchFn: async (_url, opts) => {
      calledMethod = opts.method;
      return new Response(JSON.stringify([
        {
          NUMERO_SAP: 9081038,
          FECHA_EMISION: '2026-11-03T00:00:00.000Z',
          CLIENTE: 'CL002021',
          NOMBRE: 'LOPEZ COREAS WILLIAN ERNESTO',
          Doctotal: 261.71,
          CODIGO_GENERACION: 'B738FD2D-C648-4075-9409-6DF4F6D90ED7',
        },
      ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    },
  });

  assert.equal(calledMethod, 'POST');
  assert.equal(resultado.status, 200);
  const parsed = JSON.parse(resultado.body);
  assert.equal(parsed.data.length, 1);
  assert.equal(parsed.data[0].NUMERO_SAP, 9081038);
  assert.equal(parsed.data[0].Doctotal, 261.71);
});

test('obtenerDteNoEntregados rechaza métodos distintos de GET y POST', async () => {
  const resultado = await obtenerDteNoEntregados({ method: 'DELETE' });
  assert.equal(resultado.status, 405);
  assert.equal(resultado.headers.Allow, 'GET, POST');
});
