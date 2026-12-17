// Pruebas unitarias de cálculo sin IVA (subtotal), IVA y con IVA (total) con datos sintéticos.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import './facturacion-iva.js'

const {
  rawRowSubtotal,
  rawRowIva,
  rawRowTotal,
  convertCurrency,
  rowAmounts
} = globalThis.FacturacionIVA

test('rowAmounts usa subtotal, iva y total exactos entregados por SAP en SV (USD)', () => {
  const row = {
    pais: 'SV',
    numerosap: '9000001',
    subtotal: '165.000000',
    iva: '21.450000',
    retencion: '0.000000',
    total: '186.450000',
    saldo: '0.000000'
  }

  assert.equal(rawRowSubtotal(row), 165)
  assert.equal(rawRowIva(row), 21.45)
  assert.equal(rawRowTotal(row), 186.45)

  const amountsUsd = rowAmounts(row, 'USD', 7.65)
  assert.equal(amountsUsd.subtotal, 165)
  assert.equal(amountsUsd.iva, 21.45)
  assert.equal(amountsUsd.total, 186.45)
  assert.equal(amountsUsd.saldo, 0)
})

test('rowAmounts convierte correctamente facturas de GT (GTQ -> USD) manteniendo subtotal e IVA', () => {
  const row = {
    pais: 'GT',
    numerosap: '8000002',
    subtotal: '1000.000000',
    iva: '120.000000',
    retencion: '0.000000',
    total: '1120.000000',
    saldo: '560.000000'
  }

  const amountsGtq = rowAmounts(row, 'GTQ', 8)
  assert.equal(amountsGtq.subtotal, 1000)
  assert.equal(amountsGtq.iva, 120)
  assert.equal(amountsGtq.total, 1120)
  assert.equal(amountsGtq.saldo, 560)

  const amountsUsd = rowAmounts(row, 'USD', 8)
  assert.equal(amountsUsd.subtotal, 125)
  assert.equal(amountsUsd.iva, 15)
  assert.equal(amountsUsd.total, 140)
  assert.equal(amountsUsd.saldo, 70)
})

test('respaldos calculan subtotal sin inventar montos cuando faltan campos o la factura es cero', () => {
  const onlyIva = { pais: 'SV', total: '113.00', iva: '13.00' }
  assert.equal(rawRowSubtotal(onlyIva), 100)
  assert.equal(rawRowIva(onlyIva), 13)

  const noSubNoIvaSv = { pais: 'SV', total: '113.00' }
  assert.ok(Math.abs(rawRowSubtotal(noSubNoIvaSv) - 100) < 0.0001)

  const noSubNoIvaGt = { pais: 'GT', total: '112.00' }
  assert.ok(Math.abs(rawRowSubtotal(noSubNoIvaGt) - 100) < 0.0001)

  const zeroRow = { pais: 'SV', subtotal: '0.000000', iva: '0.000000', total: '0.000000' }
  assert.equal(rawRowSubtotal(zeroRow), 0)
  assert.equal(rawRowIva(zeroRow), 0)
  assert.equal(rawRowTotal(zeroRow), 0)

  assert.equal(convertCurrency(100, 'USD', 'GTQ', 7.5), 750)
})
