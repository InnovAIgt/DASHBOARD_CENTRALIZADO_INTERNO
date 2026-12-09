// Canales de marketing · Redes sociales · PUBLICACIONES (mockup_redes_v7, 08/12/2026):
//   1. «Publicaciones hechas por semana · meta 3 por marca» (reemplaza el «Calendario del mes»: Marketing no programa).
//   2. «¿Qué publicación funcionó mejor este mes?» (ganadora, la mejor en cada cosa y barras de leads).
//   3. «Detalle de cada publicación»: la tabla de siempre, ordenada por impacto (leads → clics), con «Ver todas».
//   4. «Mejor día para publicar» (sin cambios).
// Clic en una publicación (barras o tabla) o en una semana = ventana de detalle. Piezas en redes/Seguimiento.jsx.
import { useMemo } from 'react'
import { numero } from '../../datos/calculos.js'
import { filtrarRedes, MARCAS } from '../../datos/redes.js'
import { mejorDia } from '../../datos/redesVista.js'
import { detallePublicacion } from '../../datos/redesDetalle.js'
import { leadsDelMes, leadsDePublicacion } from '../../datos/redesLeads.js'
import { mejorDelMes } from '../../datos/mejorPublicacion.js'
import { Tarjeta } from '../mailing/piezas.jsx'
import { useDetalle } from './Detalle.jsx'
import { DetallePublicaciones, MejorPublicacion, TablaSemanal } from './Seguimiento.jsx'

function MejorDia({ items }) {
  const { dias, mejor } = mejorDia(items)
  const max = Math.max(1, ...dias.map((d) => d.promedio))
  return <div className="mkv2-redes-dias">
    {dias.map((d) => <div key={d.dia} className={`mkv2-redes-dia-col ${d.dia === mejor ? 'is-mejor' : ''}`}
      data-tip={`${d.nombre}\n${numero(d.publicaciones)} publicaciones · ${numero(Math.round(d.promedio))} interacciones promedio`}>
      <span className="mkv2-redes-dia-barra"><i style={{ '--alto': `${(d.promedio / max) * 100}%` }}>{d.dia === mejor && <b>★</b>}</i></span>
      <small>{d.nombre}</small>
    </div>)}
  </div>
}

export function PublicacionesRedes({ datos, items, filtros, leadsRedes = null }) {
  const abrir = useDetalle()
  const listos = leadsRedes?.fuente === 'prospekt'
  const motivo = leadsRedes?.cargando ? 'Cargando leads de Prospekt…' : leadsRedes?.error || 'Leads de Prospekt por conectar'
  const leadsMes = useMemo(() => (listos ? leadsDelMes(leadsRedes.leads, filtros.mes, { pais: filtros.pais }) : []), [listos, leadsRedes, filtros.mes, filtros.pais])
  const detalleDe = (p) => detallePublicacion(p, leadsDePublicacion(leadsMes, p.id))
  const abrirPub = (p) => abrir(detalleDe(p))
  // Del mes con país, marca y red (sin formato ni estado), como el Resumen.
  const base = useMemo(() => filtrarRedes(items, { ...filtros, formato: '', estado: '' }), [items, filtros])
  const marcas = useMemo(() => Object.keys(MARCAS).filter((m) => (!filtros.pais || MARCAS[m].pais === filtros.pais) && (!filtros.marca || m === filtros.marca)), [filtros.pais, filtros.marca])
  // Para el «#1» y el detalle sí cuenta el filtro de formato (clic en «Por red y formato» del Resumen).
  const conFormato = useMemo(() => filtrarRedes(items, { ...filtros, estado: '' }), [items, filtros])
  const m = useMemo(() => mejorDelMes(conFormato, (id) => leadsDePublicacion(leadsMes, id).length, { hoy: datos.hoy, totalLeads: leadsMes.length }), [conFormato, leadsMes, datos.hoy])

  return <>
    <TablaSemanal items={base} mes={filtros.mes} hoy={datos.hoy} marcas={marcas} filtros={filtros} detalleDe={detalleDe} />
    <MejorPublicacion m={m} leadsListos={listos} abrirPub={abrirPub} detalleDe={detalleDe} />
    <DetallePublicaciones m={m} hoy={datos.hoy} leadsListos={listos} motivoLeads={motivo} abrirPub={abrirPub} />
    <Tarjeta titulo="Mejor día para publicar" sub="Interacciones promedio de las publicadas, por día en hora de Guatemala/El Salvador · ★ el mejor">
      <MejorDia items={base} />
    </Tarjeta>
  </>
}
