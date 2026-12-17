// Canales de marketing · Redes sociales · VENTANA DE DETALLE DE UNA PUBLICACIÓN (15/12/2026, mockup v8).
//   Izquierda: la publicación como se ve en la red (marca, texto, imagen), «Abrir en Facebook/Instagram» y sus datos
//              (formato, fecha y hora, marca y país, la misma pieza en la otra red y cuándo se actualizó de Meta).
//   Derecha:   leads, vistas, alcance y clics con ▲/▼ frente al promedio del mes; recorrido; interacciones; comparación
//              con el mes y la tabla de leads atribuidos (estimado).
// Lo que Meta no da se oculta o dice «sin dato»: nunca se inventa un número. Sin «vistas por día» (Meta no lo da por
// publicación) ni comentarios de Facebook (falta el permiso; dice «sin dato»).
// Se abre igual desde Publicaciones y desde el Resumen: useDetallePublicacion() da la función detalleDe(p).
import { useCallback, useMemo } from 'react'
import { ExternalLink } from 'lucide-react'
import { numero, pct } from '../../datos/calculos.js'
import { dinero, FORMATOS, MARCAS, nombreCampana, PAISES, REDES, tituloLimpio, TIPOS_PAUTA } from '../../datos/redes.js'
import { publicacionesPorImpacto, pctClic } from '../../datos/mejorPublicacion.js'
import { DIAS_ESTIMADO, etiquetaEtapa, leadsDePublicacion } from '../../datos/redesLeads.js'
import { detalleCampana, detalleLead } from '../../datos/redesDetalle.js'
import { textoReunion } from '../../datos/leadsReunion.js'
import { comparar, interaccionesDe, mismaPieza, ordenarPor, promedioMes, recorrido } from '../../datos/rendimientoPublicaciones.js'

const fechaLarga = (f) => (f ? `${String(f).slice(8, 10)}/${String(f).slice(5, 7)}/${String(f).slice(0, 4)}` : '—')
const horaDe = (p) => p.horaMinuto ?? (p.hora != null ? `${String(p.hora).padStart(2, '0')}:00` : null)
const horaActualizado = (iso) => {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return null
  return new Date(t).toLocaleString('es-GT', { timeZone: 'America/Guatemala', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}
export const NOTA_ESTIMADO = `Leads estimados: cada lead se asigna a la publicación más reciente de su país en los ${DIAS_ESTIMADO} días anteriores a su llegada; las publicaciones del mismo día los comparten. No es un dato exacto de Meta ni de Prospekt.`

/** Imagen de la publicación (o un cuadro gris si Meta no la da o no carga). */
export function ImagenPub({ p, className = '' }) {
  return <span className={`mkv2-rp-img ${className}`}>
    {p?.imagen
      ? <img src={p.imagen} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      : <small>Sin imagen</small>}
  </span>
}

/** Ícono de la red (FB azul, IG rosa). */
export const IconoRed = ({ red }) => <span className={`mkv2-v7-red is-${red}`} aria-label={REDES[red] ?? red}>{red === 'fb' ? 'FB' : 'IG'}</span>

const Comparado = ({ c }) => (c ? <em className={`mkv2-rp-comp is-${c.dir}`}>{c.texto}</em> : null)

function Kpi({ t, v, c, color, sub }) {
  return <div className="mkv2-redes-det-kpi" style={{ '--c': color }}>
    <small>{t}</small><b>{v}</b>{sub && <em>{sub}</em>}<Comparado c={c} />
  </div>
}

/** «💰 Pauta de esta publicación» (17/12/2026): cuánto se invirtió para promocionarla y con qué campañas. */
function PautaDePublicacion({ x, ir }) {
  const max = Math.max(...x.campanas.map((a) => Number(a.gastado) || 0), 1)
  return <section className="mkv2-redes-det-bloque mkv2-rp-pauta">
    <h4>💰 Pauta de esta publicación · {x.tipos.map((t) => TIPOS_PAUTA[t] ?? t).join(' + ') || 'pauta'}</h4>
    <div className="mkv2-rp-pauta-nums">
      <span><small>Invertido</small><b>{dinero(x.gastado, x.moneda)}</b></span>
      <span><small>Mensajes</small><b>{numero(x.mensajes)}</b></span>
      <span><small>Costo por mensaje</small><b>{x.costo != null ? dinero(x.costo, x.moneda) : '—'}</b></span>
      <span><small>Alcance pagado</small><b>{x.alcance ? numero(x.alcance) : '—'}</b></span>
    </div>
    <div className="mkv2-rp-pauta-camps">
      {x.campanas.map((a) => <button key={a.id} type="button" className="mkv2-rp-pauta-camp" onClick={() => ir(detalleCampana(a, { moneda: a.moneda }))}>
        <span className="mkv2-rp-pauta-nombre"><b data-tip={a.campana}>{nombreCampana(a.campana)}</b>
          {a.tipo && <em className={`mkv2-rp-pauta-tipo is-${a.tipo}`}>{TIPOS_PAUTA[a.tipo] ?? a.tipo}</em>}</span>
        <span className="mkv2-rp-pauta-barra"><i style={{ width: `${((Number(a.gastado) || 0) / max) * 100}%` }} /></span>
        <span className="mkv2-rp-pauta-v">{dinero(a.gastado, a.moneda)} · {numero(a.mensajes)} msj ›</span>
      </button>)}
    </div>
    <p className="mkv2-redes-det-nota">Se liga por el anuncio de mayor gasto de cada campaña. Clic en una campaña para ver su detalle completo; también está en Redes → Anuncios.</p>
  </section>
}

function Cuerpo({ p, ctx, ir, detalleDe }) {
  const { lista, items, leadsMes, leadsListos, actualizado } = ctx
  const leads = leadsListos ? leadsDePublicacion(leadsMes, p.id) : []
  const conLeads = { ...p, leads: leads.length }
  const prom = promedioMes(lista)
  const otra = mismaPieza(p, items)
  const inter = interaccionesDe(p)
  const pasos = recorrido(leadsListos ? conLeads : { ...p, leads: null })
  const enRed = REDES[p.red] ?? p.red
  const esIg = p.red === 'ig'
  const pos = (criterio) => { const i = ordenarPor(lista, criterio).findIndex((x) => x.id === p.id); return i < 0 ? null : i + 1 }
  const actual = horaActualizado(actualizado)
  const datos = [
    ['Formato', FORMATOS[p.formato] ?? p.formato ?? '—'],
    ['Fecha y hora', `${fechaLarga(p.fecha)}${horaDe(p) ? ` · ${horaDe(p)}` : ''} (Guatemala/El Salvador)`],
    ['Marca y país', `${MARCAS[p.marca]?.nombre ?? MARCAS[p.marca]?.corto ?? 'Sin marca'} · ${PAISES[p.pais] ?? p.pais ?? '—'}`],
  ]
  return <div className="mkv2-rp-det">
    <div className="mkv2-rp-det-izq">
      <article className="mkv2-rp-post" aria-label={`Publicación en ${enRed}`}>
        <header><span className="mkv2-rp-avatar" style={{ background: MARCAS[p.marca]?.color }} aria-hidden="true" />
          <span><b>{MARCAS[p.marca]?.nombre ?? MARCAS[p.marca]?.corto ?? 'Sin marca'}</b><small>{fechaLarga(p.fecha)}{horaDe(p) ? ` · ${horaDe(p)}` : ''}</small></span>
          <IconoRed red={p.red} /></header>
        {(p.texto || p.titulo) && <p className="mkv2-rp-post-texto">{p.texto || p.titulo}</p>}
        <ImagenPub p={p} className="is-post" />
        <footer>
          {p.reacciones != null && <span>{esIg ? '♥' : '👍'} {numero(p.reacciones)}</span>}
          {p.comentarios != null && <span>💬 {numero(p.comentarios)}</span>}
          {p.compartidos != null && <span>↗ {numero(p.compartidos)}</span>}
        </footer>
      </article>
      {p.enlace && <a className="fv2-pildora mkv2-rp-abrir" href={p.enlace} target="_blank" rel="noopener noreferrer">Abrir en {enRed}<ExternalLink size={13} aria-hidden="true" /></a>}
      <dl className="mkv2-rp-datos">
        {datos.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}
        <div><dt>Misma pieza en {p.red === 'fb' ? 'Instagram' : 'Facebook'}</dt>
          <dd>{otra ? <button type="button" className="mkv2-rp-enlace" onClick={() => ir(detalleDe(otra))}>{tituloLimpio(otra.titulo)} · {fechaLarga(otra.fecha)} ›</button> : 'No se encontró'}</dd></div>
        {actual && <div><dt>Actualizado de Meta</dt><dd>{actual}</dd></div>}
      </dl>
    </div>

    <div className="mkv2-rp-det-der">
      <div className="mkv2-redes-det-kpis mkv2-rp-kpis">
        <Kpi t="Leads (estimado)" color="#d95f6e" v={leadsListos ? numero(leads.length) : '—'} sub={leadsListos ? '' : 'Leads de Prospekt por conectar'} c={leadsListos ? comparar(leads.length, prom?.leads) : null} />
        <Kpi t="Vistas" color="#3987e5" v={p.vistas != null ? numero(p.vistas) : 'sin dato'} c={comparar(p.vistas, prom?.vistas)} />
        <Kpi t="Alcance" color="#2fb8c4" v={p.alcance != null ? numero(p.alcance) : 'sin dato'} c={comparar(p.alcance, prom?.alcance)} />
        <Kpi t="Clics · % clic" color="#d98b1f" v={esIg || p.clics == null ? '—' : `${numero(p.clics)} · ${pct(pctClic(p))}`}
          sub={esIg ? 'Instagram no da clics por publicación' : ''} c={esIg ? null : comparar(p.clics, prom?.clics)} />
      </div>

      {p.pauta && <PautaDePublicacion x={p.pauta} ir={ir} />}

      {pasos.length > 1 && <section className="mkv2-redes-det-bloque">
        <h4>Recorrido</h4>
        <div className="mkv2-rp-recorrido">
          {pasos.map((s) => <div key={s.id} className="mkv2-rp-paso">
            <span>{s.etiqueta}</span>
            <span className="mkv2-rp-paso-barra"><i className={`is-${s.id}`} style={{ width: `${Math.max(s.ancho, s.valor ? 1.5 : 0)}%` }} /></span>
            <b>{numero(s.valor)}</b>
            <small>{s.deAnterior == null ? '' : `${pct(s.deAnterior)} del paso anterior`}</small>
          </div>)}
        </div>
      </section>}

      <section className="mkv2-redes-det-bloque">
        <h4>Interacciones · {numero(inter.total)}{inter.tasa != null ? ` · tasa ${pct(inter.tasa)} del alcance` : ''}</h4>
        <div className="mkv2-rp-inter">
          {inter.partes.map((x) => <div key={x.id}><small>{x.etiqueta}</small>
            <b className={x.valor == null ? 'is-sin' : ''} data-tip={x.noAplica ? 'Facebook no tiene «guardados»' : x.valor == null ? 'Meta no lo da con los permisos actuales' : undefined}>
              {x.noAplica ? 'no aplica' : x.valor == null ? 'sin dato' : numero(x.valor)}</b></div>)}
        </div>
      </section>

      {prom && <section className="mkv2-redes-det-bloque">
        <h4>Comparación con el mes · {numero(prom.n)} publicaciones</h4>
        <div className="mkv2-rp-mes">
          {leadsListos && <span>Puesto <b>#{pos('leads')}</b> por leads</span>}
          <span>Puesto <b>#{pos('vistas')}</b> por vistas</span>
          {!esIg && p.clics != null && <span>Puesto <b>#{pos('clics')}</b> por clics</span>}
          <span>Promedio del mes: <b>{numero(Math.round(prom.vistas))}</b> vistas · <b>{numero(Math.round(prom.alcance))}</b> de alcance
            {prom.clics != null ? <> · <b>{numero(Math.round(prom.clics))}</b> clics (FB)</> : null}{prom.pctClic != null ? <> · <b>{pct(prom.pctClic)}</b> de clic</> : null}</span>
        </div>
      </section>}

      <section className="mkv2-redes-det-bloque">
        <h4>Leads atribuidos (estimado){leadsListos ? ` · ${numero(leads.length)}` : ''}</h4>
        {!leadsListos ? <p className="mkv2-redes-vacio is-gris">Leads de Prospekt por conectar</p>
          : <div className="fv2-tabla-caja mkv2-redes-det-tabla"><table className="fv2-tabla mkv2-tabla">
            <thead><tr><th>Lead</th><th>Ejecutivo</th><th>Llegó</th><th>Reunión</th><th>Estado</th></tr></thead>
            <tbody>{leads.length ? leads.map((l, i) => <tr key={l.codigo ?? i} className="mkv2-redes-clic" tabIndex={0}
              onClick={() => ir(detalleLead(l, items))} onKeyDown={(e) => { if (e.key === 'Enter') ir(detalleLead(l, items)) }}>
              <td>{l.nombre || 'Sin nombre'}</td><td>{l.asesor || '—'}</td>
              <td>{l.fecha ? `${l.fecha.slice(8, 10)}/${l.fecha.slice(5, 7)}${l.hora ? ` ${l.hora}` : ''}` : '—'}</td>
              <td>{textoReunion(l)}</td><td>{etiquetaEtapa(l.etapa)}</td>
            </tr>) : <tr><td colSpan={5} className="fv2-tabla-vacia">Ningún lead estimado para esta publicación</td></tr>}</tbody>
          </table></div>}
        <p className="mkv2-redes-det-nota">{NOTA_ESTIMADO}</p>
      </section>
    </div>
  </div>
}

/** Arma el detalle para la ventana (VentanaDetalle con «cuerpo» propio y ancha). */
export function armarDetallePublicacion(p, ctx, detalleDe) {
  return {
    etiqueta: `Publicación · ${REDES[p.red] ?? p.red}`,
    titulo: tituloLimpio(p.titulo),
    ancho: true,
    cuerpo: ({ ir }) => <Cuerpo p={p} ctx={ctx} ir={ir} detalleDe={detalleDe} />,
  }
}

/**
 * detalleDe(p) para abrir la ventana nueva. items = las publicaciones del mes con los filtros de la pantalla;
 * el promedio y los puestos se calculan con las publicadas de esa lista.
 */
export function useDetallePublicacion({ items = [], leadsMes = [], leadsListos = false, actualizado = null }) {
  const lista = useMemo(() => publicacionesPorImpacto(items, (id) => (leadsListos ? leadsDePublicacion(leadsMes, id).length : 0)), [items, leadsMes, leadsListos])
  const ctx = useMemo(() => ({ lista, items, leadsMes, leadsListos, actualizado }), [lista, items, leadsMes, leadsListos, actualizado])
  const detalleDe = useCallback((p) => armarDetallePublicacion(p, ctx, detalleDe), [ctx]) // eslint-disable-line react-hooks/exhaustive-deps
  return detalleDe
}
