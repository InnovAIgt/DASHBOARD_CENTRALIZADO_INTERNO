/**
 * Lógica pura de conciliación y clasificación de Notas de Crédito SAP (`consultarnc`)
 * contra Facturas Emitidas (`facturasemitidas`) y detección de posibles vencidos falsos.
 * Compatible con navegador (window.FacturacionNC) y pruebas en Node (globalThis.FacturacionNC).
 */
(function initFacturacionNC(global) {
  'use strict';

  const NC_CLASSES = {
    CON_REFACT_IGUAL: 'CON_REFACT_IGUAL',
    CON_REFACT_DIF: 'CON_REFACT_DIF',
    SIN_REFACT: 'SIN_REFACT'
  };

  const NC_CLASS_META = {
    CON_REFACT_IGUAL: {
      code: 'CON_REFACT_IGUAL',
      label: 'Con refacturación · Igual valor',
      shortLabel: 'Igual valor',
      authNote: 'Automática (sin autorización)',
      requiresAuth: false,
      priority: 3
    },
    CON_REFACT_DIF: {
      code: 'CON_REFACT_DIF',
      label: 'Con refacturación · Valor diferente',
      shortLabel: 'Valor diferente',
      authNote: 'Requiere autorización',
      requiresAuth: true,
      priority: 1
    },
    SIN_REFACT: {
      code: 'SIN_REFACT',
      label: 'Sin refacturación',
      shortLabel: 'Sin refacturación',
      authNote: 'Crítica · Ingreso sin reemplazo',
      requiresAuth: false,
      priority: 2
    }
  };

  function parseDateIsoAny(raw) {
    if (!raw) return '';
    const str = String(raw).trim();
    const dm = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dm) {
      return `${dm[3]}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}`;
    }
    const iso = str.match(/^(\d{4}-\d{2}-\d{2})/);
    if (iso) return iso[1];
    return '';
  }

  function dayDiffIso(fromIso, toIso) {
    if (!fromIso || !toIso) return 9999;
    const a = new Date(`${fromIso}T00:00:00Z`).getTime();
    const b = new Date(`${toIso}T00:00:00Z`).getTime();
    if (Number.isNaN(a) || Number.isNaN(b)) return 9999;
    return Math.round((b - a) / 86400000);
  }

  function normalizeLine(line) {
    const u = String(line || '').trim().toUpperCase();
    return (u === 'RADIO' || u === 'RED' || u === 'RED PTT') ? 'Red PTT' : String(line || '').trim();
  }

  function extractBaseDocNum(comments) {
    const text = String(comments || '');
    const m = text.match(/Basado\s+en\s+Facturas?(?:\s+de)?\s+clientes?\s+(\d+)/i);
    if (m) return m[1];
    const m2 = text.match(/Fact(?:ura|\.?)\s+(?:de\s+clientes?\s+)?#?\s*(\d{5,})/i);
    return m2 ? m2[1] : '';
  }

  function extractCommentDateIso(comments) {
    const text = String(comments || '');
    const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (iso) return iso[1];
    const dm = text.match(/\b(\d{2}\/\d{2}\/20\d{2})\b/);
    return dm ? parseDateIsoAny(dm[1]) : '';
  }

  function extractExplicitReplacementDoc(comments, baseNum) {
    const text = String(comments || '');
    const patterns = [
      /refacturaci[oó]n\s+con\s+documento\s+(?:CCF|FAC|DTE)?\s*(\d+)/i,
      /se\s+emiti[oó]\s+(?:la\s+)?factura\s+#?\s*(\d+)/i,
      /nueva\s+factura\s+#?\s*(\d+)/i,
      /refactur(?:a|ado|ada)\s+(?:con|en|a\s+la)\s+(?:factura\s+)?#?\s*(\d+)/i
    ];
    for (const re of patterns) {
      const m = text.match(re);
      if (m && m[1] && m[1] !== String(baseNum || '')) return m[1];
    }
    return '';
  }

  function normalizeNcRecord(raw, paisFallback = '') {
    if (!raw || typeof raw !== 'object') return null;
    const docnum = String(raw.docnum ?? raw.DOCNUM ?? raw.DocNum ?? '').trim();
    const cardcode = String(raw.cardcode ?? raw.CARDCODE ?? raw.CardCode ?? '').trim().toUpperCase();
    const cardname = String(raw.cardname ?? raw.CARDNAME ?? raw.CardName ?? '').trim();
    if (!docnum && !cardcode) return null;
    const paisRaw = String(raw.pais ?? raw.Pais ?? raw.var_pais ?? paisFallback).trim().toUpperCase();
    const pais = (paisRaw === 'GT' || paisRaw === 'GUATEMALA')
      ? 'GT'
      : ((paisRaw === 'SV' || paisRaw === 'EL SALVADOR') ? 'SV' : paisFallback);
    const docdate = String(raw.docdate ?? raw.DOCDATE ?? raw.DocDate ?? '').trim();
    const fechaIso = String(raw.fechaIso || '').trim() || parseDateIsoAny(docdate);
    const motivo = String(raw.motivo ?? raw.Motivo ?? '').trim() || 'SIN MOTIVO';
    const comments = String(raw.comments ?? raw.Comments ?? raw.comentario ?? '').trim();
    const doctotal = Number(raw.doctotal ?? raw.DocTotal ?? raw.total ?? 0) || 0;
    const usuario = String(raw.usuario ?? raw.Usuario ?? '').trim() || '—';

    return {
      docnum,
      docdate,
      fechaIso,
      monthKey: fechaIso ? fechaIso.slice(0, 7) : '',
      pais,
      cardcode,
      cardname: cardname || cardcode || 'Sin nombre',
      motivo,
      comments,
      doctotal,
      usuario,
      baseCurrency: pais === 'GT' ? 'GTQ' : 'USD'
    };
  }

  function isLikelyCancelWithoutRebill(text) {
    return /\b(ANULACION DE VENTA|BAJA ADMINISTRATIVA|BAJA TARDIA|FINALIZACION DE CONTRATO|NUNCA USO SERVICIO|NO OBTUVO SERVICIO|CANCELACION DE CONTRATO)\b/i.test(String(text || ''));
  }

  function hasRebillHint(text) {
    return /\b(REFACT|MODIFICACION DETALLE|MODIFICACION DATOS|CAMBIO DE|ERROR DE EMISION|ERROR EN EMISION|PRORRATEO|CENTRO DE COSTO|PLANES|CORREGIR|CORRECCION|REEMISION)\b/i.test(String(text || ''));
  }

  function getInvoiceCategory(inv) {
    const isRef = String(inv?.es_refacturacion || '').trim().toUpperCase().startsWith('S');
    if (isRef) return 'REFACTURACION';
    const te = String(inv?.tipo_emision || 'CICLICA').trim().toUpperCase();
    return te === 'CICLICA MANUAL' ? 'CICLICA MANUAL' : 'CICLICA';
  }

  /**
   * Concilia todas las Notas de Crédito contra todas las Facturas Emitidas SAP (maestro completo),
   * clasificando en:
   * - CON_REFACT_IGUAL (sin autorización)
   * - CON_REFACT_DIF (requiere autorización)
   * - SIN_REFACT (crítica)
   * y enlazando qué facturas de tipo Refacturación / Manuales tienen o no respaldo de NC.
   */
  function reconcileCreditNotes(ncList, invoiceList, options = {}) {
    const tolerance = Number(options.amountTolerance ?? 0.05);
    const resolveClientLine = typeof options.resolveClientLine === 'function' ? options.resolveClientLine : null;

    const invByCountrySap = new Map();
    const invByCountryClient = new Map();
    const invMetaByRef = new WeakMap();

    (invoiceList || []).forEach((inv) => {
      if (!inv || typeof inv !== 'object') return;
      const pais = String(inv.pais || '').trim().toUpperCase();
      const sap = String(inv.numerosap || '').trim();
      const cod = String(inv.codigo || '').trim().toUpperCase();
      const fechaIso = parseDateIsoAny(inv.fecha);
      const vencIso = parseDateIsoAny(inv.fechavence);
      const cat = getInvoiceCategory(inv);
      const meta = {
        pais,
        sap,
        cod,
        fechaIso,
        vencIso,
        cat,
        line: normalizeLine(inv.linea_negocio),
        total: Number(inv.total) || 0,
        saldo: Number(inv.saldo) || 0
      };
      invMetaByRef.set(inv, meta);
      if (sap) {
        if (pais) invByCountrySap.set(`${pais}:${sap}`, inv);
        if (!invByCountrySap.has(`SAP:${sap}`)) invByCountrySap.set(`SAP:${sap}`, inv);
      }
      if (cod) {
        const ck = pais ? `${pais}:${cod}` : cod;
        if (!invByCountryClient.has(ck)) invByCountryClient.set(ck, []);
        invByCountryClient.get(ck).push(inv);
      }
    });

    const normalizedNcs = (ncList || [])
      .map((raw) => normalizeNcRecord(raw, raw?.pais || ''))
      .filter(Boolean)
      .sort((a, b) => (a.fechaIso || '').localeCompare(b.fechaIso || '') || a.docnum.localeCompare(b.docnum));

    // Recurrencia histórica por cliente (total NCs y meses distintos)
    const clientHistory = new Map();
    normalizedNcs.forEach((nc) => {
      const ck = `${nc.pais}:${nc.cardcode}`;
      let h = clientHistory.get(ck);
      if (!h) {
        h = { totalNcs: 0, months: new Set(), total2026: 0, months2026: new Set() };
        clientHistory.set(ck, h);
      }
      h.totalNcs += 1;
      if (nc.monthKey) h.months.add(nc.monthKey);
      if (nc.fechaIso && nc.fechaIso >= '2026-01-01') {
        h.total2026 += 1;
        if (nc.monthKey) h.months2026.add(nc.monthKey);
      }
    });

    const usedReplacementKey = new Set();
    const ncByBaseInvoice = new Map();
    const ncByReplacementInvoice = new Map();
    const enrichedNcs = [];

    normalizedNcs.forEach((nc) => {
      const baseNum = extractBaseDocNum(nc.comments);
      const baseInv = baseNum
        ? (invByCountrySap.get(`${nc.pais}:${baseNum}`) || invByCountrySap.get(`SAP:${baseNum}`) || null)
        : null;
      const baseMeta = baseInv ? invMetaByRef.get(baseInv) : null;

      const ck = `${nc.pais}:${nc.cardcode}`;
      const cliInvs = (invByCountryClient.get(ck) || []).filter((inv) => {
        const m = invMetaByRef.get(inv);
        return m && m.sap !== baseNum;
      });

      const repKey = (inv) => `${String(inv.pais || '').toUpperCase()}:${String(inv.numerosap || '').trim()}`;
      let repInv = null;
      let matchMethod = '';

      // 1. Documento explícito mencionado en Comments (ej. "refacturacion con documento CCF 21733")
      const explicitDoc = extractExplicitReplacementDoc(nc.comments, baseNum);
      if (explicitDoc) {
        const hit = cliInvs.find((inv) => {
          const m = invMetaByRef.get(inv);
          return m && m.sap === explicitDoc && !usedReplacementKey.has(repKey(inv));
        });
        if (hit) {
          repInv = hit;
          matchMethod = 'comentario_explicito';
        }
      }

      // 2. Factura marcada es_refacturacion = 'S' cercana a la fecha de la NC (-5 a +30 días)
      if (!repInv && nc.fechaIso) {
        const refCandidates = cliInvs
          .map((inv) => ({ inv, m: invMetaByRef.get(inv) }))
          .filter(({ inv, m }) => m && m.cat === 'REFACTURACION' && !usedReplacementKey.has(repKey(inv)))
          .map(({ inv, m }) => ({ inv, m, dd: dayDiffIso(nc.fechaIso, m.fechaIso) }))
          .filter((x) => x.dd >= -5 && x.dd <= 30)
          .sort((a, b) =>
            Math.abs(a.dd) - Math.abs(b.dd) ||
            Math.abs(a.m.total - nc.doctotal) - Math.abs(b.m.total - nc.doctotal)
          );
        if (refCandidates.length > 0) {
          repInv = refCandidates[0].inv;
          matchMethod = 'es_refacturacion';
        }
      }

      // 3. Factura Manual (CICLICA MANUAL) cercana a la NC (-3 a +14 días) cuando es corrección/refacturación o coincidencia exacta mismo día
      if (!repInv && nc.fechaIso) {
        const hintText = `${nc.motivo} ${nc.comments}`;
        const allowRebill = hasRebillHint(hintText) || !isLikelyCancelWithoutRebill(hintText);
        const manCandidates = cliInvs
          .map((inv) => ({ inv, m: invMetaByRef.get(inv) }))
          .filter(({ inv, m }) => m && m.cat === 'CICLICA MANUAL' && !usedReplacementKey.has(repKey(inv)))
          .map(({ inv, m }) => ({ inv, m, dd: dayDiffIso(nc.fechaIso, m.fechaIso) }))
          .filter((x) => {
            if (x.dd < -3 || x.dd > 14) return false;
            const sameAmt = Math.abs(x.m.total - nc.doctotal) <= tolerance;
            if (sameAmt && Math.abs(x.dd) <= 5) return true;
            if (x.dd >= 0 && x.dd <= 2 && Math.abs(x.m.total - nc.doctotal) > 0 && allowRebill) return true;
            return hasRebillHint(hintText) && x.dd >= -3 && x.dd <= 14;
          })
          .sort((a, b) =>
            Math.abs(a.dd) - Math.abs(b.dd) ||
            Math.abs(a.m.total - nc.doctotal) - Math.abs(b.m.total - nc.doctotal)
          );
        if (manCandidates.length > 0) {
          repInv = manCandidates[0].inv;
          matchMethod = 'manual_cercana';
        }
      }

      if (repInv) usedReplacementKey.add(repKey(repInv));

      const repMeta = repInv ? invMetaByRef.get(repInv) : null;
      const repTotalBase = repMeta ? repMeta.total : 0;
      const diffBase = repInv ? (repTotalBase - nc.doctotal) : -nc.doctotal;

      let classification = NC_CLASSES.SIN_REFACT;
      if (repInv) {
        classification = Math.abs(repTotalBase - nc.doctotal) <= tolerance
          ? NC_CLASSES.CON_REFACT_IGUAL
          : NC_CLASSES.CON_REFACT_DIF;
      }

      const commentDateIso = extractCommentDateIso(nc.comments);
      const baseMonthKey = baseMeta?.fechaIso
        ? baseMeta.fechaIso.slice(0, 7)
        : (commentDateIso ? commentDateIso.slice(0, 7) : '');
      const isCrossMonth = Boolean(baseMonthKey && nc.monthKey && baseMonthKey !== nc.monthKey);

      const resolvedLine =
        (repMeta && repMeta.line) ||
        (baseMeta && baseMeta.line) ||
        (resolveClientLine ? resolveClientLine(nc.pais, nc.cardcode, nc.cardname) : '') ||
        (nc.pais === 'GT' ? 'Red PTT' : '');

      const hist = clientHistory.get(ck) || { totalNcs: 1, months: new Set([nc.monthKey]), total2026: 1, months2026: new Set([nc.monthKey]) };

      const enriched = {
        ...nc,
        classification,
        classMeta: NC_CLASS_META[classification],
        requiresAuth: classification === NC_CLASSES.CON_REFACT_DIF,
        isCritical: classification === NC_CLASSES.SIN_REFACT,
        baseNum,
        baseInv,
        baseFechaIso: baseMeta?.fechaIso || commentDateIso || '',
        baseMonthKey,
        baseType: baseMeta ? baseMeta.cat : '',
        baseTotalBase: baseMeta ? baseMeta.total : 0,
        baseSaldoBase: baseMeta ? baseMeta.saldo : 0,
        isCrossMonth,
        repInv,
        repSap: repMeta?.sap || '',
        repFechaIso: repMeta?.fechaIso || '',
        repType: repMeta ? repMeta.cat : '',
        repTotalBase,
        diffBase,
        matchMethod,
        linea: resolvedLine,
        clientRecurrenceTotal: hist.totalNcs,
        clientRecurrenceMonths: hist.months.size,
        clientRecurrence2026: hist.total2026,
        clientRecurrenceMonths2026: hist.months2026.size
      };

      enrichedNcs.push(enriched);

      if (baseInv) {
        const bk = repKey(baseInv);
        if (!ncByBaseInvoice.has(bk)) ncByBaseInvoice.set(bk, []);
        ncByBaseInvoice.get(bk).push(enriched);
      }
      if (repInv) {
        ncByReplacementInvoice.set(repKey(repInv), enriched);
      }
    });

    // Índice rápido de refacturaciones por cliente para detectar posibles "vencidos falsos"
    const rebillInvoicesByClient = new Map();
    (invoiceList || []).forEach((inv) => {
      const m = invMetaByRef.get(inv);
      if (!m || !m.cod) return;
      if (m.cat === 'REFACTURACION' || m.cat === 'CICLICA MANUAL') {
        const ck = m.pais ? `${m.pais}:${m.cod}` : m.cod;
        if (!rebillInvoicesByClient.has(ck)) rebillInvoicesByClient.set(ck, []);
        rebillInvoicesByClient.get(ck).push(inv);
      }
    });

    return {
      ncs: enrichedNcs,
      ncByBaseInvoice,
      ncByReplacementInvoice,
      rebillInvoicesByClient,
      invMetaByRef,
      clientHistory
    };
  }

  /**
   * Detecta facturas vencidas cuyo saldo pendiente podría ser "vencido falso":
   * 1) Tiene una Nota de Crédito apuntando a la factura base y aún conserva saldo > 0.
   * 2) O al mismo cliente se le emitió una factura marcada como REFACTURACION posterior (sin NC ligada a esta factura vencida).
   */
  function analyzeFalseOverdues(overdueInvoices, reconciliation) {
    const flagged = [];
    if (!reconciliation || !Array.isArray(overdueInvoices)) return flagged;

    const { ncByBaseInvoice, rebillInvoicesByClient, invMetaByRef } = reconciliation;
    overdueInvoices.forEach((inv) => {
      const m = invMetaByRef.get(inv);
      if (!m || m.saldo <= 0.0001) return;
      const ik = `${m.pais}:${m.sap}`;
      const baseNcs = ncByBaseInvoice.get(ik) || [];
      if (baseNcs.length > 0) {
        flagged.push({
          invoice: inv,
          reasonCode: 'NC_CON_SALDO',
          reason: `Tiene NC #${baseNcs.map(x => x.docnum).join(', ')} ligada y aún conserva saldo`,
          ncs: baseNcs,
          laterRebills: []
        });
        return;
      }

      const ck = m.pais ? `${m.pais}:${m.cod}` : m.cod;
      const clientRebills = (rebillInvoicesByClient.get(ck) || []).filter((other) => {
        const om = invMetaByRef.get(other);
        if (!om || om.sap === m.sap) return false;
        if (om.cat !== 'REFACTURACION') return false;
        const dd = dayDiffIso(m.fechaIso, om.fechaIso);
        return dd >= 0 && dd <= 65;
      });
      if (clientRebills.length > 0) {
        flagged.push({
          invoice: inv,
          reasonCode: 'REFACT_SIN_NC',
          reason: `Cliente tiene refacturación posterior (${clientRebills.map(r => r.numerosap).join(', ')}) sin NC sobre esta factura`,
          ncs: [],
          laterRebills: clientRebills
        });
      }
    });
    return flagged;
  }

  global.FacturacionNC = {
    NC_CLASSES,
    NC_CLASS_META,
    parseDateIsoAny,
    dayDiffIso,
    extractBaseDocNum,
    extractCommentDateIso,
    extractExplicitReplacementDoc,
    normalizeNcRecord,
    getInvoiceCategory,
    reconcileCreditNotes,
    analyzeFalseOverdues
  };
})(typeof window !== 'undefined' ? window : globalThis);
