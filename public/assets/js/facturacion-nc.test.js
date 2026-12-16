// Pruebas unitarias de conciliación de Notas de Crédito y detección de vencidos falsos (datos sintéticos).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import './facturacion-nc.js'

const { NC_CLASSES, reconcileCreditNotes, analyzeFalseOverdues } = globalThis.FacturacionNC

test('reconcileCreditNotes clasifica las 3 categorías (igual valor, valor diferente y sin refacturación) con cruce tras cierre y recurrencia', () => {
  const invoices = [
    // Caso 1: Base + reemplazo explícito igual valor (no requiere autorización)
    {
      pais: 'SV',
      numerosap: '500100',
      codigo: 'CL990001',
      cliente: 'EMPRESA DEMO ALFA S.A.',
      fecha: '2026-11-10',
      fechavence: '2026-12-10',
      total: 250.0,
      saldo: 0,
      linea_negocio: 'Red PTT',
      tipo_emision: 'CICLICA',
      es_refacturacion: 'N',
    },
    {
      pais: 'SV',
      numerosap: '500210',
      codigo: 'CL990001',
      cliente: 'EMPRESA DEMO ALFA S.A.',
      fecha: '2026-11-12',
      fechavence: '2026-12-12',
      total: 250.02,
      saldo: 250.02,
      linea_negocio: 'Red PTT',
      tipo_emision: 'CICLICA MANUAL',
      es_refacturacion: 'S',
    },
    // Caso 2: Base en GT + reemplazo valor diferente (requiere autorización)
    {
      pais: 'GT',
      numerosap: '700100',
      codigo: 'CL990002',
      cliente: 'DISTRIBUIDORA DEMO BETA S.A.',
      fecha: '2026-12-01',
      fechavence: '2026-12-31',
      total: 1200.0,
      saldo: 0,
      linea_negocio: 'Red PTT',
      tipo_emision: 'CICLICA',
      es_refacturacion: 'N',
    },
    {
      pais: 'GT',
      numerosap: '700155',
      codigo: 'CL990002',
      cliente: 'DISTRIBUIDORA DEMO BETA S.A.',
      fecha: '2026-12-03',
      fechavence: '2027-01-03',
      total: 950.0,
      saldo: 950.0,
      linea_negocio: 'Red PTT',
      tipo_emision: 'CICLICA MANUAL',
      es_refacturacion: 'N',
    },
    // Caso 3: Factura base de septiembre anulada en octubre (tras cierre) sin refacturación
    {
      pais: 'SV',
      numerosap: '500010',
      codigo: 'CL990001',
      cliente: 'EMPRESA DEMO ALFA S.A.',
      fecha: '2026-09-25',
      fechavence: '2026-10-25',
      total: 400.0,
      saldo: 400.0,
      linea_negocio: 'DATARED',
      tipo_emision: 'CICLICA',
      es_refacturacion: 'N',
    },
  ]

  const ncs = [
    {
      DOCNUM: '8001',
      DOCDATE: '11/11/2026 12:00:00 a.m.',
      CARDCODE: 'CL990001',
      CARDNAME: 'EMPRESA DEMO ALFA S.A.',
      motivo: 'MODIFICACION DETALLE FACTURA',
      Comments: 'Basado en Facturas de clientes 500100. Se procedió con la refacturacion con documento CCF 500210',
      DocTotal: '250.00',
      usuario: 'ANALISTA UNO',
      pais: 'SV',
    },
    {
      DOCNUM: '8002',
      DOCDATE: '02/12/2026 12:00:00 a.m.',
      CARDCODE: 'CL990002',
      CARDNAME: 'DISTRIBUIDORA DEMO BETA S.A.',
      motivo: 'CAMBIO DE PLAN',
      Comments: '2026-12-01 Basado en Facturas de clientes 700100.',
      DocTotal: '1200.00',
      usuario: 'ANALISTA DOS',
      pais: 'GT',
    },
    {
      DOCNUM: '8003',
      DOCDATE: '03/10/2026 12:00:00 a.m.',
      CARDCODE: 'CL990001',
      CARDNAME: 'EMPRESA DEMO ALFA S.A.',
      motivo: 'ANULACION DE VENTA',
      Comments: '2026-09-25 Basado en Facturas de clientes 500010.',
      DocTotal: '400.00',
      usuario: 'ANALISTA UNO',
      pais: 'SV',
    },
  ]

  const rec = reconcileCreditNotes(ncs, invoices)
  assert.equal(rec.ncs.length, 3)

  const nc8001 = rec.ncs.find((x) => x.docnum === '8001')
  const nc8002 = rec.ncs.find((x) => x.docnum === '8002')
  const nc8003 = rec.ncs.find((x) => x.docnum === '8003')

  assert.equal(nc8001.classification, NC_CLASSES.CON_REFACT_IGUAL)
  assert.equal(nc8001.requiresAuth, false)
  assert.equal(nc8001.repSap, '500210')

  assert.equal(nc8002.classification, NC_CLASSES.CON_REFACT_DIF)
  assert.equal(nc8002.requiresAuth, true)
  assert.equal(nc8002.repSap, '700155')
  assert.equal(nc8002.diffBase, -250)

  assert.equal(nc8003.classification, NC_CLASSES.SIN_REFACT)
  assert.equal(nc8003.isCritical, true)
  assert.equal(nc8003.isCrossMonth, true)
  assert.equal(nc8003.baseMonthKey, '2026-09')
  assert.equal(nc8003.monthKey, '2026-10')
  assert.equal(nc8003.clientRecurrence2026, 2)
  assert.equal(nc8003.clientRecurrenceMonths2026, 2)
})

test('analyzeFalseOverdues detecta facturas vencidas con NC ligada o refacturación posterior sin NC', () => {
  const overdue1 = {
    pais: 'SV',
    numerosap: '610001',
    codigo: 'CL990010',
    cliente: 'CLIENTE VENCIDO UNO',
    fecha: '2026-10-05',
    fechavence: '2026-11-05',
    total: 300,
    saldo: 300,
    linea_negocio: 'INFRA',
    tipo_emision: 'CICLICA',
    es_refacturacion: 'N',
  }
  const overdue2 = {
    pais: 'SV',
    numerosap: '610002',
    codigo: 'CL990011',
    cliente: 'CLIENTE VENCIDO DOS',
    fecha: '2026-10-08',
    fechavence: '2026-11-08',
    total: 450,
    saldo: 450,
    linea_negocio: 'DATARED',
    tipo_emision: 'CICLICA',
    es_refacturacion: 'N',
  }
  const laterRebill = {
    pais: 'SV',
    numerosap: '610250',
    codigo: 'CL990011',
    cliente: 'CLIENTE VENCIDO DOS',
    fecha: '2026-10-20',
    fechavence: '2026-11-20',
    total: 450,
    saldo: 0,
    linea_negocio: 'DATARED',
    tipo_emision: 'CICLICA MANUAL',
    es_refacturacion: 'S',
  }
  const normalOverdue = {
    pais: 'GT',
    numerosap: '710099',
    codigo: 'CL990099',
    cliente: 'CLIENTE MORA REAL',
    fecha: '2026-10-01',
    fechavence: '2026-11-01',
    total: 100,
    saldo: 100,
    linea_negocio: 'Red PTT',
    tipo_emision: 'CICLICA',
    es_refacturacion: 'N',
  }

  const ncs = [
    {
      DOCNUM: '9001',
      DOCDATE: '07/10/2026',
      CARDCODE: 'CL990010',
      CARDNAME: 'CLIENTE VENCIDO UNO',
      motivo: 'ANULACION DE DOC',
      Comments: 'Basado en Facturas de clientes 610001.',
      DocTotal: '300',
      usuario: 'ANALISTA TEST',
      pais: 'SV',
    },
  ]

  const rec = reconcileCreditNotes(ncs, [overdue1, overdue2, laterRebill, normalOverdue])
  const flagged = analyzeFalseOverdues([overdue1, overdue2, normalOverdue], rec)

  assert.equal(flagged.length, 2)
  assert.equal(flagged[0].reasonCode, 'NC_CON_SALDO')
  assert.equal(flagged[0].invoice.numerosap, '610001')
  assert.equal(flagged[1].reasonCode, 'REFACT_SIN_NC')
  assert.equal(flagged[1].invoice.numerosap, '610002')
})
