// Canales de marketing · Redes sociales · PUBLICACIONES (mockup_redes_v7, 08/12/2026):
//   1. «Publicaciones hechas por semana · meta 3 por marca» (compacta con cuadritos de días y ventana del día, 16/12/2026).
//   2. «Rendimiento de publicaciones · <mes>» (15/12/2026, mockup v8): junta «¿Qué publicación funcionó mejor?»,
//      «Leads calificados por publicación» y «Detalle de cada publicación» (redes/RendimientoPublicaciones.jsx).
// Clic en una publicación o en una semana = ventana de detalle (la de una publicación: redes/DetallePublicacion.jsx).
// 17/12/2026: las publicaciones de Facebook que se promocionaron con pauta llevan «💰 Promocionada» y su inversión
// (datos/pautaPublicacion.js); el dinero va en la moneda de su país (GT en Q, SV en US$).
import { useMemo } from 'react'
import { filtrarRedes, MARCAS } from '../../datos/redes.js'
import { leadsDelMes } from '../../datos/redesLeads.js'
import { filaEnQuetzales, tipoCambioGtq } from '../../datos/monedaPais.js'
import { conPauta, pautaPorPublicacion } from '../../datos/pautaPublicacion.js'
import { useDetallePublicacion } from './DetallePublicacion.jsx'
import { RendimientoPublicaciones } from './RendimientoPublicaciones.jsx'
import { TablaSemanalCompacta } from './SemanasPublicaciones.jsx'

export function PublicacionesRedes({ datos, items, filtros, leadsRedes = null }) {
  const listos = leadsRedes?.fuente === 'prospekt'
  const motivo = leadsRedes?.cargando ? 'Cargando leads de Prospekt…' : leadsRedes?.error || 'Leads de Prospekt por conectar'
  const leadsMes = useMemo(() => (listos ? leadsDelMes(leadsRedes.leads, filtros.mes, { pais: filtros.pais }) : []), [listos, leadsRedes, filtros.mes, filtros.pais])
  // Pauta de cada publicación (del mes, con país y marca; sin reclutamiento). Guatemala en Q, El Salvador en US$.
  const tcGtq = tipoCambioGtq(datos.tiposCambio, datos.anuncios ?? [])
  const pautas = useMemo(() => pautaPorPublicacion(filtrarRedes(datos.anuncios ?? [], { mes: filtros.mes, pais: filtros.pais, marca: filtros.marca })
    .map((a) => (a.pais === 'GT' && a.moneda !== 'GTQ' && tcGtq ? filaEnQuetzales(a, tcGtq) : a))), [datos.anuncios, filtros.mes, filtros.pais, filtros.marca, tcGtq])
  const conP = useMemo(() => conPauta(items, pautas), [items, pautas])
  // Del mes con país, marca y red (sin formato ni estado), como el Resumen.
  const base = useMemo(() => filtrarRedes(conP, { ...filtros, formato: '', estado: '' }), [conP, filtros])
  const marcas = useMemo(() => Object.keys(MARCAS).filter((m) => (!filtros.pais || MARCAS[m].pais === filtros.pais) && (!filtros.marca || m === filtros.marca)), [filtros.pais, filtros.marca])
  // Para el «#1» y el detalle sí cuenta el filtro de formato (clic en «Por red y formato» del Resumen).
  const conFormato = useMemo(() => filtrarRedes(conP, { ...filtros, estado: '' }), [conP, filtros])
  // Ventana de detalle: promedio y puestos con las del mes de la sección (con formato).
  const detalleDe = useDetallePublicacion({ items: conFormato, leadsMes, leadsListos: listos, actualizado: datos.actualizado })

  return <>
    <TablaSemanalCompacta items={base} mes={filtros.mes} hoy={datos.hoy} marcas={marcas} filtros={filtros} detalleDe={detalleDe}
      itemsDetalle={conFormato} leadsMes={leadsMes} leadsListos={listos} />
    <RendimientoPublicaciones items={conFormato} mes={filtros.mes} hoy={datos.hoy} leadsMes={leadsMes} leadsListos={listos} motivoLeads={motivo}
      redGlobal={filtros.red} detalleDe={detalleDe} />
  </>
}
