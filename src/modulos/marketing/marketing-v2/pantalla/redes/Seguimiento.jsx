// Canales de marketing · Redes sociales · piezas del mockup_redes_v7 (reunión con el ingeniero y Eduardo, 08/12/2026):
//   TarjetasPais          → arriba del Resumen: Guatemala y El Salvador con leads calificados (grande), publicaciones,
//                           alcance y clics del mes.
//   TablaSemanal          → Publicaciones: «Publicaciones hechas por semana · meta 3 por marca» (reemplaza el calendario).
//   (MejorPublicacion y DetallePublicaciones se quitaron el 15/12/2026: ahora son «Rendimiento de publicaciones»,
//   redes/RendimientoPublicaciones.jsx.)
// Los cálculos están en datos/ (tarjetasPais.js, publicacionesSemana.js, mejorPublicacion.js), probados con node --test.
import { useMemo } from 'react'
import { numero } from '../../datos/calculos.js'
import { FORMATOS, MARCAS, nombreMes, PAISES, REDES, tituloLimpio } from '../../datos/redes.js'
import { detallePublicacion } from '../../datos/redesDetalle.js'
import { publicacionesDeColumna, tablaSemanal } from '../../datos/publicacionesSemana.js'
import { Tarjeta } from '../mailing/piezas.jsx'
import { useDetalle } from './Detalle.jsx'

const COLOR_PAIS = { GT: MARCAS.gt.color, SV: MARCAS.sv.color }
const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fechaCorta = (f) => `${String(f).slice(8, 10)}/${String(f).slice(5, 7)}`
const Punto = ({ marca }) => <span className="mkv2-redes-punto" style={{ background: MARCAS[marca]?.color }} />

/* ---------------------------------------------------------------- Tarjetas por país (Resumen) */

export function TarjetasPais({ tarjetas, leadsListos, motivoLeads, aviso, alAbrir = null }) {
  // Cada número abre su detalle (16/12/2026).
  const clic = (campo, t, puede = true) => (alAbrir && puede ? { className: 'mkv2-redes-clic', role: 'button', tabIndex: 0, onClick: () => alAbrir(campo, t), onKeyDown: (e) => { if (e.key === 'Enter') alAbrir(campo, t) } } : {})
  return <>
    <div className="mkv2-v7-paises" style={{ gridTemplateColumns: `repeat(${tarjetas.length}, minmax(0, 1fr))` }}>
      {tarjetas.map((t) => <section key={t.pais} className="mkv2-v7-pais" aria-label={t.nombre}>
        <div className="mkv2-v7-pais-cabeza"><span className="mkv2-v7-pais-punto" style={{ background: COLOR_PAIS[t.pais] }} />{t.nombre}
          {t.pais === 'SV' && <small>RED SV + DATA RED</small>}</div>
        <div className="mkv2-v7-pais-cifras">
          <div {...clic('leads', t, leadsListos)} data-tip="Leads calificados de Prospekt con origen «PostIAlo Redes Sociales» (exactos), del país y mes">
            <span>Leads calificados</span>
            <b className="mkv2-v7-pais-leads">{leadsListos ? numero(t.leads) : <span className="mkv2-redes-por-conectar" data-tip={motivoLeads}>por conectar</span>}</b></div>
          <div {...clic('publicaciones', t)} data-tip="Publicaciones hechas en el mes: Facebook e Instagram cuentan por separado (sin historias)"><span>Publicaciones</span><b>{numero(t.publicaciones)}</b></div>
          <div {...clic('alcance', t, t.alcance !== null)} data-tip="Suma del alcance de cada día de las cuentas del país (el mismo cálculo de la tarjeta Alcance): una persona puede contarse más de una vez">
            <span>Alcance</span><b>{t.alcance === null ? '—' : numero(t.alcance)}</b></div>
          <div {...clic('clics', t)} data-tip="Clics de las publicaciones del mes. Instagram no da clics por publicación: solo cuentan los de Facebook"><span>Clics</span><b>{numero(t.clics)}</b></div>
        </div>
      </section>)}
    </div>
    {aviso && <p className="mkv2-v7-aviso" role="note">{aviso}</p>}
  </>
}

/* ---------------------------------------------------------------- Publicaciones hechas por semana */

function Celda({ col, flotante = false, onClick }) {
  if (!col) return <td><div className="mkv2-v7-celda is-futura"><span className="mkv2-v7-celda-num"><strong>—</strong></span><span>No aplica</span><small>Este mes no tiene días flotantes</small></div></td>
  const futura = col.resultado === 'futura'
  const clase = futura ? 'is-futura' : col.resultado === 'cumplio' ? 'is-cumplio' : col.resultado === 'falto' ? 'is-falto' : col.estado === 'en_curso' ? 'is-curso' : 'is-neutra'
  const estado = futura ? 'Todavía no llega'
    : flotante ? (col.resultado === 'cumplio' ? 'Cumplió' : col.estado === 'en_curso' ? 'Opcionales · en curso' : 'Opcionales')
      : col.resultado === 'cumplio' ? 'Cumplió' : col.resultado === 'falto' ? `Faltó ${col.faltan}` : `${col.faltan === 1 ? 'Le falta' : 'Le faltan'} ${col.faltan} esta semana`
  const abajo = flotante ? 'Opcionales' : futura ? `Acumulado debe ser ${col.metaAcumulada}` : `Acumulado ${col.acumulado} de ${col.metaAcumulada}`
  const contenido = <>
    <span className="mkv2-v7-celda-num"><strong>{futura ? '—' : numero(col.hechas)}</strong><span>de {col.meta}</span></span>
    <span className="mkv2-v7-celda-estado">{estado === 'Cumplió' && flotante && col.estado === 'en_curso' ? 'Cumplió · en curso' : estado}</span>
    <small>{abajo}</small>
  </>
  return <td>{futura || !onClick
    ? <div className={`mkv2-v7-celda ${clase}`}>{contenido}</div>
    : <button type="button" className={`mkv2-v7-celda ${clase}`} onClick={onClick} data-tip="Clic para ver sus publicaciones">{contenido}</button>}</td>
}

export function TablaSemanal({ items, mes, hoy, marcas, filtros, detalleDe = detallePublicacion }) {
  const abrir = useDetalle()
  const t = useMemo(() => tablaSemanal(items, mes, hoy, marcas), [items, mes, hoy, marcas])
  const mesCorto = MES_CORTO[Number(String(mes).slice(5, 7)) - 1] ?? ''
  const abrirCelda = (marca, desde, hasta, titulo) => {
    const pubs = publicacionesDeColumna(items, mes, marca, desde, hasta).sort((a, b) => a.fecha.localeCompare(b.fecha))
    abrir({ etiqueta: 'Publicaciones hechas', titulo: `${marca ? MARCAS[marca].corto : 'Todas las marcas'} · ${titulo} · ${numero(pubs.length)}`,
      chips: [`Días ${desde}–${hasta}`, nombreMes(mes)],
      bloques: [{ t: 'Publicaciones', vacio: 'No hubo publicaciones en esos días', filas: pubs.map((p) => ({ l: tituloLimpio(p.titulo), tip: p.titulo, v: fechaCorta(p.fecha),
        c: MARCAS[p.marca]?.color, sub: `${MARCAS[p.marca]?.corto} · ${REDES[p.red]} · ${FORMATOS[p.formato] ?? p.formato}`, ir: detalleDe(p) })) }],
      nota: 'Facebook e Instagram cuentan por separado: una pieza publicada en las dos redes son 2 publicaciones. Las historias no cuentan.' })
  }
  const hayFiltroRed = Boolean(filtros?.red)
  return <Tarjeta titulo={`Publicaciones hechas por semana · meta ${t.semanas[0].meta} por marca`}
    sub={`${t.semanas[0].meta} por semana (acumulado 3 · 6 · 9 · 12) + 2 flotantes = 14 al mes. Rojo = la semana terminó sin sus 3.${hayFiltroRed ? ` Solo ${REDES[filtros.red]}: la meta no cambia.` : ''}`}
    acciones={<div className="mkv2-v7-resumen">
      <div className={`mkv2-v7-caja ${t.atrasadas ? 'is-rojo' : ''}`}><b>{t.atrasadas} de {t.filas.length}</b><span>{t.filas.length === 1 ? 'marca atrasada' : 'marcas atrasadas'}</span></div>
      <div className="mkv2-v7-caja"><b>{numero(t.todas.hechas)} <small>de {numero(t.todas.meta)}</small></b><span>hechas en el mes</span></div>
    </div>}>
    <div className="fv2-tabla-caja mkv2-v7-scroll">
      <table className="fv2-tabla mkv2-tabla mkv2-v7-semanas">
        <thead><tr>
          <th scope="col">Marca</th>
          {t.semanas.map((s) => <th scope="col" key={s.n} className={s.estado === 'en_curso' ? 'is-hoy' : ''}>
            <span>Semana {s.n}{s.estado === 'en_curso' ? ' · hoy' : ''}</span><small>{s.desde} – {s.hasta} {mesCorto} · meta {s.meta}</small></th>)}
          <th scope="col" className={t.flotantes?.estado === 'en_curso' ? 'is-hoy' : ''}><span>Flotantes{t.flotantes?.estado === 'en_curso' ? ' · hoy' : ''}</span>
            <small>{t.flotantes ? `${t.flotantes.desde} – ${t.flotantes.hasta} ${mesCorto} · meta ${t.flotantes.meta}` : 'sin días flotantes'}</small></th>
          <th scope="col" className="num">Mes</th>
        </tr></thead>
        <tbody>
          {t.filas.map((f) => <tr key={f.marca}>
            <th scope="row"><span className="mkv2-v7-marca"><b><Punto marca={f.marca} />{MARCAS[f.marca].corto}</b><small>{PAISES[MARCAS[f.marca].pais]}</small>
              <em className={f.atrasada ? 'is-rojo' : 'is-verde'} data-tip={f.atrasada ? 'El acumulado de las semanas terminadas está por debajo de 3 · 6 · 9 · 12' : 'El acumulado de las semanas terminadas cumple la meta'}>{f.atrasada ? 'Atrasada' : 'Al día'}</em></span></th>
            {f.semanas.map((s) => <Celda key={s.n} col={s} onClick={() => abrirCelda(f.marca, s.desde, s.hasta, `Semana ${s.n}`)} />)}
            <Celda col={f.flotantes} flotante onClick={f.flotantes ? () => abrirCelda(f.marca, f.flotantes.desde, f.flotantes.hasta, 'Flotantes') : undefined} />
            <td className="num"><div className="mkv2-v7-mes">
              <b>{numero(f.hechas)}<small> / {f.meta}</small></b>
              <span className="mkv2-v7-barra"><i className={f.atrasada ? 'is-rojo' : ''} style={{ width: `${Math.min(100, (f.hechas / f.meta) * 100)}%` }} /></span>
              <small>{f.faltan ? `Faltan ${numero(f.faltan)} en el mes` : 'Meta del mes cumplida'}</small>
            </div></td>
          </tr>)}
        </tbody>
        <tfoot><tr>
          <td>Todas</td>
          {t.todas.semanas.map((s, i) => <td key={i} className="mkv2-v7-total">{s ? `${numero(s.hechas)} de ${numero(s.meta)}` : '—'}</td>)}
          <td className="mkv2-v7-total">{t.todas.flotantes ? `${numero(t.todas.flotantes.hechas)} de ${numero(t.todas.flotantes.meta)}` : '—'}</td>
          <td className="num">{numero(t.todas.hechas)} de {numero(t.todas.meta)}</td>
        </tr></tfoot>
      </table>
    </div>
    <p className="mkv2-nota">Verde = cumplió · rojo = faltó · ámbar = semana en curso que aún no llega. Solo publicaciones hechas (Marketing no programa); Facebook e Instagram cuentan por separado, sin historias. Clic en una semana = sus publicaciones.</p>
  </Tarjeta>
}
