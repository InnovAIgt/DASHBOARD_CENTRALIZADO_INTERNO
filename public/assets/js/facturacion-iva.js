/**
 * Utilidades puras para calcular montos con IVA (total), sin IVA (subtotal) e IVA
 * de las facturas SAP (`facturasemitidas`) con conversión de moneda GTQ <-> USD.
 * Compatible con navegador (window.FacturacionIVA) y pruebas en Node (globalThis.FacturacionIVA).
 */
(function initFacturacionIVA(global) {
  'use strict';

  function parseNumField(value) {
    if (value === undefined || value === null || value === '') return NaN;
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    const str = String(value).trim().replace(/,/g, '');
    if (!str) return NaN;
    const num = Number(str);
    return Number.isFinite(num) ? num : NaN;
  }

  function rowCountryCode(row) {
    const p = String(row?.pais ?? row?.Pais ?? '').trim().toUpperCase();
    if (p === 'GT' || p === 'GUATEMALA') return 'GT';
    if (p === 'SV' || p === 'EL SALVADOR') return 'SV';
    return p;
  }

  function rowBaseCurrency(row) {
    return rowCountryCode(row) === 'GT' ? 'GTQ' : 'USD';
  }

  function convertCurrency(amount, fromCurrency, toCurrency, rate = 7.63856) {
    const num = Number(amount) || 0;
    const fx = Number(rate) > 0 ? Number(rate) : 7.63856;
    if (fromCurrency === toCurrency) return num;
    if (fromCurrency === 'GTQ' && toCurrency === 'USD') return num / fx;
    if (fromCurrency === 'USD' && toCurrency === 'GTQ') return num * fx;
    return num;
  }

  function rawRowTotal(row) {
    const total = parseNumField(row?.total ?? row?.Total ?? row?.DocTotal ?? row?.doctotal);
    if (!Number.isNaN(total)) return total;
    const sub = parseNumField(row?.subtotal ?? row?.Subtotal ?? row?.SubTotal ?? row?.subTotal);
    const iva = parseNumField(row?.iva ?? row?.IVA ?? row?.Iva);
    if (!Number.isNaN(sub) && !Number.isNaN(iva)) return sub + iva;
    return !Number.isNaN(sub) ? sub : 0;
  }

  function rawRowSubtotal(row) {
    const sub = parseNumField(row?.subtotal ?? row?.Subtotal ?? row?.SubTotal ?? row?.subTotal);
    if (!Number.isNaN(sub)) return sub;

    const total = rawRowTotal(row);
    if (Math.abs(total) < 0.0001) return 0;

    const iva = parseNumField(row?.iva ?? row?.IVA ?? row?.Iva);
    if (!Number.isNaN(iva)) {
      return Math.max(total - iva, 0);
    }

    // Respaldo solo si un registro histórico no trae subtotal ni iva explícitos
    const factor = rowCountryCode(row) === 'GT' ? 1.12 : 1.13;
    return total / factor;
  }

  function rawRowIva(row) {
    const iva = parseNumField(row?.iva ?? row?.IVA ?? row?.Iva);
    if (!Number.isNaN(iva)) return iva;
    const total = rawRowTotal(row);
    const sub = rawRowSubtotal(row);
    return Math.max(total - sub, 0);
  }

  function rawRowRetencion(row) {
    const ret = parseNumField(row?.retencion ?? row?.Retencion ?? row?.RETENCION);
    return Number.isNaN(ret) ? 0 : ret;
  }

  function rawRowSaldo(row) {
    const saldo = parseNumField(row?.saldo ?? row?.Saldo ?? row?.SALDO);
    return Number.isNaN(saldo) ? 0 : saldo;
  }

  function rowAmounts(row, toCurrency = 'USD', rate = 7.63856) {
    const baseCur = rowBaseCurrency(row);
    return {
      subtotal: convertCurrency(rawRowSubtotal(row), baseCur, toCurrency, rate),
      iva: convertCurrency(rawRowIva(row), baseCur, toCurrency, rate),
      total: convertCurrency(rawRowTotal(row), baseCur, toCurrency, rate),
      retencion: convertCurrency(rawRowRetencion(row), baseCur, toCurrency, rate),
      saldo: Math.max(convertCurrency(rawRowSaldo(row), baseCur, toCurrency, rate), 0)
    };
  }

  global.FacturacionIVA = {
    parseNumField,
    rowCountryCode,
    rowBaseCurrency,
    convertCurrency,
    rawRowTotal,
    rawRowSubtotal,
    rawRowIva,
    rawRowRetencion,
    rawRowSaldo,
    rowAmounts
  };
})(typeof window !== 'undefined' ? window : globalThis);
