// Canales de marketing · Mailing · «Correos por corregir» → sección «🟢 Corregidos» (15/12/2026, mockup de Keily
// «correos corregidos»). Correos que el ejecutivo ya cambió en el Store de clientes (se detecta leyendo su historial,
// solo lectura; server/mailing/corregidos.js). «Corregido» = falta actualizarlo en Brevo; «Confirmado» = el correo
// nuevo ya se entregó en una campaña posterior. «Descargar lista para Brevo» baja un CSV; no se escribe nada en Brevo.
import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { numero } from '../../datos/calculos.js'
import { aCsv, descargarCsv } from '../../datos/csv.js'
import { COLUMNAS_BREVO, cuentasCorregidos, diaMes, estadoPersona } from '../../datos/rebotes.js'
import { tomarDesplazarCorregidos } from '../../datos/vistaInicial.js'
import { PillEstado } from './PorCorregir.jsx'
import { Tarjeta } from './piezas.jsx'

const VISIBLES = 5
const hoy = () => new Date().toISOString().slice(0, 10)
const FILTROS = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'porActualizar', etiqueta: 'Por actualizar en Brevo', estado: 'corregido' },
  { id: 'confirmados', etiqueta: 'Confirmados', estado: 'confirmado' },
]

export function descargarListaBrevo(lista) {
  descargarCsv(`correos-corregidos-para-brevo_${hoy()}`, aCsv(COLUMNAS_BREVO, lista))
}

export function Corregidos({ corregidos = [], ocultos = false }) {
  const [filtro, setFiltro] = useState('todos')
  const [todos, setTodos] = useState(false)
  const k = cuentasCorregidos(corregidos)
  const lista = useMemo(() => {
    const f = FILTROS.find((x) => x.id === filtro)
    return f.estado ? corregidos.filter((p) => p.correccion?.estado === f.estado) : corregidos
  }, [corregidos, filtro])
  const filas = todos ? lista : lista.slice(0, VISIBLES)
  const cuenta = (f) => (f.estado ? corregidos.filter((p) => p.correccion?.estado === f.estado).length : corregidos.length)

  // Si se abrió con ?vista=mailing-corregidos, baja hasta aquí.
  useEffect(() => {
    if (!tomarDesplazarCorregidos()) return
    const t = setTimeout(() => document.getElementById('mkv2-corregidos')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300)
    return () => clearTimeout(t)
  }, [])

  return <section id="mkv2-corregidos">
    <Tarjeta titulo={`🟢 Corregidos · ${numero(k.esteMes)} este mes`}
      sub={`Correos que el ejecutivo ya cambió en el Store de clientes (${numero(k.total)} en total). Falta cambiarlos en Brevo; cuando el correo nuevo se entrega en una campaña, pasan a «Confirmado».`}
      acciones={<button type="button" className="fv2-pildora" disabled={ocultos || !k.porActualizar}
        data-tip="CSV con correo viejo, correo nuevo, cliente, cargo, ejecutivo y fecha. Solo los que faltan en Brevo."
        onClick={() => descargarListaBrevo(corregidos.filter((p) => p.correccion?.estado === 'corregido'))}>
        <Download size={13} aria-hidden="true" />Descargar lista para Brevo
      </button>}>
      <div className="mkv2-pc-chips" role="group" aria-label="Filtrar corregidos">
        {FILTROS.map((f) => <button key={f.id} type="button" className={`mkv2-pc-filtro ${filtro === f.id ? 'is-activo' : ''}`} aria-pressed={filtro === f.id}
          onClick={() => { setFiltro(f.id); setTodos(false) }}>{f.etiqueta} <b>{numero(cuenta(f))}</b></button>)}
      </div>
      {ocultos
        ? <p className="mkv2-nota">Los correos están ocultos en este servidor.</p>
        : <div className="fv2-tabla-caja">
          <table className="fv2-tabla mkv2-tabla mkv2-pc-tabla mkv2-cg-tabla">
            <thead><tr><th scope="col">Cliente</th><th scope="col">Ejecutivo</th><th scope="col">Correo viejo → correo nuevo</th><th scope="col">Corregido</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              {filas.map((p) => <tr key={p.correo}>
                <td><span className="mkv2-cliente-celda"><strong>{p.correccion.cliente || '—'}</strong>
                  <small>{[p.correccion.pais && p.correccion.codigo ? `${p.correccion.pais}-${p.correccion.codigo}` : p.correccion.codigo, p.correccion.cargo].filter(Boolean).join(' · ')}</small></span></td>
                <td>{p.correccion.ejecutivo || '—'}</td>
                <td><span className="mkv2-cg-cambio"><s>{p.correo}</s> → <b>{(p.correccion.nuevos ?? [p.correccion.nuevo]).join(' / ')}</b></span></td>
                <td>{diaMes(p.correccion.fecha)}{p.correccion.autor ? <small className="mkv2-cg-autor"> · {p.correccion.autor}</small> : null}</td>
                <td><PillEstado e={estadoPersona(p)} /></td>
              </tr>)}
              {!lista.length && <tr><td colSpan={5} className="mkv2-vacio">Todavía no hay correos corregidos{filtro === 'todos' ? '' : ' en este filtro'}.</td></tr>}
            </tbody>
          </table>
        </div>}
      {lista.length > VISIBLES && <div className="mkv2-pc-ver-todos"><span>Mostrando {numero(filas.length)} de {numero(lista.length)}</span>
        <button type="button" className="fv2-pildora" onClick={() => setTodos((x) => !x)}>{todos ? 'Ver menos' : `Ver los ${numero(lista.length)}`}</button></div>}
      <p className="mkv2-nota">Qué hacer en Brevo: descarga la lista, busca cada correo viejo en Contactos y cámbialo por el nuevo (o agrega el nuevo y bloquea el viejo). El dashboard no escribe nada en Brevo.</p>
    </Tarjeta>
  </section>
}
