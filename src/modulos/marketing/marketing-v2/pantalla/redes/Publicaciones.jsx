// Canales de marketing · Redes sociales · PUBLICACIONES (mockup_redes_v7, 08/12/2026):
//   1. «Publicaciones hechas por semana» pasó al Resumen el 17/12/2026 (con leads calificados); aquí queda
//      «¿Cómo lanzar la próxima publicación?» (redes/ComoLanzar.jsx), debajo del rendimiento.
//   2. «Rendimiento de publicaciones · <mes>» (15/12/2026, mockup v8): junta «¿Qué publicación funcionó mejor?»,
//      «Leads calificados por publicación» y «Detalle de cada publicación» (redes/RendimientoPublicaciones.jsx).
// Clic en una publicación o en una semana = ventana de detalle (la de una publicación: redes/DetallePublicacion.jsx).
// 17/12/2026: las publicaciones de Facebook que se promocionaron con pauta llevan «💰 Promocionada» y su inversión
// (datos/pautaPublicacion.js); el dinero va en la moneda de su país (GT en Q, SV en US$).
// 17/12/2026: con varios meses marcados en el filtro «Mes», el rendimiento compara esos meses.
import { useMemo } from 'react'
import { filtrarRedes } from '../../datos/redes.js'
import { leadsDelMes } from '../../datos/redesLeads.js'
import { filaEnQuetzales, tipoCambioGtq } from '../../datos/monedaPais.js'
import { conPauta, pautaPorPublicacion } from '../../datos/pautaPublicacion.js'
import { useDetallePublicacion } from './DetallePublicacion.jsx'
import { RendimientoPublicaciones } from './RendimientoPublicaciones.jsx'
import { ComoLanzar } from './ComoLanzar.jsx'

export function PublicacionesRedes({ datos, items, filtros, leadsRedes = null }) {
  const listos = leadsRedes?.fuente === 'prospekt'
  const motivo = leadsRedes?.cargando ? 'Cargando leads de Prospekt…' : leadsRedes?.error || 'Leads de Prospekt por conectar'
  // 17/12/2026 (Keily): «Rendimiento de publicaciones» usa TODOS los meses marcados en el filtro «Mes» (y compara cuál fue
  // mejor); «¿Cómo lanzar…?» sigue con el mes del detalle.
  const meses = useMemo(() => [...new Set(filtros.meses?.length ? filtros.meses : [filtros.mes])].sort(), [filtros.meses, filtros.mes])
  const enMeses = (x) => meses.includes(String(x.fecha ?? x.mes ?? '').slice(0, 7))
  const leadsMes = useMemo(() => (listos ? meses.flatMap((m) => leadsDelMes(leadsRedes.leads, m, { pais: filtros.pais })) : []), [listos, leadsRedes, meses, filtros.pais])
  // Pauta de cada publicación (de los meses, con país y marca; sin reclutamiento). Guatemala en Q, El Salvador en US$.
  const tcGtq = tipoCambioGtq(datos.tiposCambio, datos.anuncios ?? [])
  const pautas = useMemo(() => pautaPorPublicacion(filtrarRedes(datos.anuncios ?? [], { pais: filtros.pais, marca: filtros.marca }).filter(enMeses)
    .map((a) => (a.pais === 'GT' && a.moneda !== 'GTQ' && tcGtq ? filaEnQuetzales(a, tcGtq) : a))), [datos.anuncios, meses, filtros.pais, filtros.marca, tcGtq]) // eslint-disable-line react-hooks/exhaustive-deps
  const conP = useMemo(() => conPauta(items, pautas), [items, pautas])
  // Para el «#1» y el detalle sí cuenta el filtro de formato (clic en «Por red y formato» del Resumen).
  const conFormato = useMemo(() => filtrarRedes(conP, { ...filtros, mes: '', estado: '' }).filter(enMeses), [conP, filtros, meses]) // eslint-disable-line react-hooks/exhaustive-deps
  const delMes = useMemo(() => conFormato.filter((p) => String(p.fecha).startsWith(filtros.mes)), [conFormato, filtros.mes])
  // Ventana de detalle: promedio y puestos con las de la sección (con formato).
  const detalleDe = useDetallePublicacion({ items: conFormato, leadsMes, leadsListos: listos, actualizado: datos.actualizado })

  return <>
    <RendimientoPublicaciones items={conFormato} mes={filtros.mes} meses={meses} hoy={datos.hoy} leadsMes={leadsMes} leadsListos={listos} motivoLeads={motivo}
      redGlobal={filtros.red} detalleDe={detalleDe} />
    <ComoLanzar items={delMes} mes={filtros.mes} detalleDe={detalleDe} />
  </>
}
