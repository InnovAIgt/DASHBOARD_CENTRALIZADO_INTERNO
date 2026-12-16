// Canales de marketing · Mailing · Resultados generales (MAILING.md, secciones 6 y 7).
// Dinámico como la referencia: los filtros cambian todo al momento (números y barras se animan hacia el valor nuevo),
// cada tarjeta, etapa, sector y cifra abre la sub-pestaña que corresponde ya enfocada (abrir), y el globo muestra el
// valor exacto. Totales reales de Brevo; lo que necesita detalle por persona viene del webhook. Nunca correos.
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, Download, Eye, MousePointerClick, Send, X } from 'lucide-react'
import { columnasCampana, textosCampana } from '../../datos/campana.js'
import { aCsv, descargarCsv } from '../../datos/csv.js'
import { detalleWebhook, diaGuatemala, fechaCorta, fechaHora, NOMBRE_CARGO, numero, ordenarPor, pct, porCargo, porCorregirCampana, porcentaje, sumarTotales } from '../../datos/calculos.js'

/**
 * Orden por columna (08/12/2026, tarea «ordenar de mayor a menor con un clic»): igual que Cargos, Comparar y Leads; el
 * primer clic ordena de mayor a menor, el segundo al revés. Sin columna elegida, las filas quedan en su orden de siempre.
 */
function useOrdenTabla(columnas, filas) {
  const [orden, setOrden] = useState({ col: '', dir: 'desc' })
  const col = columnas.find((c) => c.id === orden.col)
  return { orden, filas: col?.valor ? ordenarPor(filas, col.valor, orden.dir) : filas,
    onOrden: (id) => setOrden((o) => ({ col: id, dir: o.col === id && o.dir === 'desc' ? 'asc' : 'desc' })) }
}
import {
  Aviso, Bloque, Cifra, COLOR_MAILING, COLOR_SEMAFORO, DonaPartes, FilaBarra, Gris, InsigniaCargo, Kpi, LeyendaSemaforo, MiniBarra,
  Numero, Pct, PildoraEntrega, Tarjeta, TablaOrdenable, TarjetaBajita, TEXTO_WEBHOOK, TituloCampana,
} from './piezas.jsx'
import { TarjetaLeads } from './Leads.jsx'
import { porCargoPersona } from '../../datos/campanasAgrupadas.js'
import { ResultadosCampana } from './ResultadosCampana.jsx'
import { GRUPOS, notaPersonas, notaPruebas, partesIncidencias, resumenRebotes, tarjetasRebote } from '../../datos/rebotes.js'
import { TablaPersonas } from './PorCorregir.jsx'

/** Abre «Detalle por correo» enfocado en un estado. */
const verDetalle = (abrir, estado, titulo) => () => abrir({ vista: 'detalle', estado, titulo })

/**
 * Las 6 tarjetas compactas (maqueta de tarjetas), con color por significado. Totales de Brevo.
 * El título va corto en una línea; el nombre completo y la explicación, en el globo del «?».
 */
function Indicadores({ t, tr, abrir, verPersonas }) {
  const kpi = (titulo, completo, icono, valor, tasa, base, ayuda, color, estado) => <Kpi key={titulo} titulo={titulo} icono={icono}
    valor={<Numero n={valor} />} porcentaje={<Pct n={tasa} />} base={base} medidor={tasa ?? null} color={color}
    tip={`${completo}: ${numero(valor)} · ${pct(tasa)} ${base}\n${ayuda}\nClic para ver los destinatarios`} onClick={verDetalle(abrir, estado, completo)} />
  // Rebotes (15/12/2026): con detalle por correo, el número es de PERSONAS y el % de envíos con nuestra clasificación.
  // Sin detalle, quedan los totales de Brevo como antes. Sin aclaraciones en la tarjeta (pedido de Keily).
  const rebote = (titulo, icono, tipo, color, estado, valorBrevo, tasaBrevo, ayudaBrevo) => (tr
    ? <Kpi key={titulo} titulo={titulo} icono={icono} valor={<Numero n={tr[tipo].personas} />} porcentaje={<Pct n={tr[tipo].pct} />} base="de los envíos"
      medidor={tr[tipo].pct ?? null} color={color} tip={`${titulo}: ${numero(tr[tipo].personas)} personas · ${pct(tr[tipo].pct)} de los envíos\nClic para ver la lista`}
      onClick={() => verPersonas(tipo)} />
    : kpi(titulo, titulo, icono, valorBrevo, tasaBrevo, 'de los envíos', ayudaBrevo, color, estado))
  return <div className="mkv2-kpis6">
    {kpi('Enviados', 'Correos enviados', Send, t.enviados, t.enviados ? 100 : null, 'de la selección', `Todos los destinatarios · ${numero(t.campanas)} campañas.`, COLOR_MAILING.enviados, 'todos')}
    {kpi('Entregados', 'Entregados', Check, t.entregados, t.tasas.entrega, 'de los envíos', 'Sin rebote posterior.', COLOR_MAILING.entregados, 'entregado')}
    {kpi('Apertura', 'Apertura registrada', Eye, t.aperturas, t.tasas.apertura, 'de entregados', `Incluye aperturas automáticas (Apple MPP ${numero(t.aperturasApple)}). No confirma lectura humana.`, COLOR_MAILING.apertura, 'apertura')}
    {kpi('Clic', 'Clic registrado', MousePointerClick, t.clics, t.tasas.clic, 'de entregados', 'Origen humano no confirmado.', COLOR_MAILING.clic, 'clic')}
    {rebote('Rebote temporal', AlertTriangle, 'temporal', COLOR_MAILING.temporal, 'rebote_temporal', t.reboteTemporal, t.tasas.reboteTemporal, 'Problema temporal de entrega (buzón lleno, servidor caído…).')}
    {rebote('Rebote duro', X, 'duro', COLOR_MAILING.duro, 'rebote_permanente', t.rebotePermanente, t.tasas.rebotePermanente, 'Rechazo permanente de la dirección.')}
  </div>
}

/**
 * Indicador PRINCIPAL «Personas con rebote» (15/12/2026): cada persona una vez, aunque rebote en varias campañas.
 * Debajo, más chico, los rebotes de Brevo (que cuentan por envío). Las tarjetas de Brevo de arriba no cambian.
 * r = resumenRebotes de las filas por correo (null si no hay detalle: no se inventa un número).
 */
function PersonasRebote({ t, r, abrir }) {
  const rebotes = t.reboteTemporal + t.rebotePermanente
  const ir = () => abrir({ vista: 'corregir', titulo: 'Correos por corregir' })
  const partes = r ? [
    ['Por corregir', r.porCorregir.length, 'is-rojo', 'Correo o dominio que no existe: van al aviso de los ejecutivos.'],
    ['Temporales', r.otros.temporal.length, 'is-azul', GRUPOS.temporal.que],
    ['Bloqueados por filtro', r.otros.bloqueo.length, 'is-morado', GRUPOS.bloqueo.que],
    ['Brevo no dio motivo', r.otros.sin_motivo.length, 'is-gris', GRUPOS.sin_motivo.que],
  ] : []
  return <button type="button" className="mkv2-personas-rebote is-clic" onClick={ir}
    data-tip={r ? `Personas con rebote: ${numero(r.personas)} (cada correo una vez).\nBrevo cuenta ${numero(rebotes)} rebotes porque una misma persona puede rebotar en varias campañas.\nClic para ver Correos por corregir.` : TEXTO_WEBHOOK}>
    <span className="mkv2-personas-num">{r ? <Numero n={r.personas} /> : '—'}</span>
    <span className="mkv2-personas-texto">
      <strong>Personas con rebote</strong>
      <small>{numero(rebotes)} rebotes en total · una misma persona puede rebotar en varias campañas</small>
    </span>
    {r && <span className="mkv2-personas-partes">{partes.map(([nombre, n, clase, tip]) => <span key={nombre} className={clase} data-tip={`${nombre}: ${numero(n)} personas\n${tip}`}><b>{numero(n)}</b>{nombre}</span>)}</span>}
  </button>
}

/** Detalle de una tarjeta de rebote: lista de personas y, al pie, la nota gris con los envíos. */
function VentanaPersonas({ tipo, datos, campanaDe, onCerrar, pruebas = 0 }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') onCerrar() }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [onCerrar])
  const titulo = tipo === 'duro' ? 'Rebote duro' : 'Rebote temporal'
  return <div className="mkv2-modal-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
    <div className="mkv2-modal mkv2-pc-personas" role="dialog" aria-modal="true" aria-labelledby="mkv2-personas-titulo">
      <div className="mkv2-modal-cabeza">
        <div><h3 id="mkv2-personas-titulo">{titulo} · {numero(datos.personas)} {datos.personas === 1 ? 'persona' : 'personas'}</h3>
          <p>{pct(datos.pct)} de los envíos · de más campañas con rebote a menos</p></div>
        <button type="button" className="mkv2-x" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
      </div>
      <TablaPersonas lista={datos.lista} campanaDe={campanaDe} vacio="Ninguna persona con los filtros actuales." />
      <p className="mkv2-nota mkv2-pc-nota-pie">{notaPersonas(datos.envios)}</p>
      {pruebas > 0 && <p className="mkv2-nota mkv2-nota-mini">{notaPruebas(pruebas)}</p>}
    </div>
  </div>
}

/** Fila de calidad en tarjetas bajitas: número + título; la explicación va en el «?». */
// «Por corregir» ya no va aquí: está en la franja «Personas con rebote» (15/12/2026).
function Calidad({ t, abrir }) {
  const sinConf = t.sinConfirmacionAjustado
    ? 'Con los totales de Brevo no se puede calcular exacto (la resta dio negativo y se muestra 0).'
    : 'Enviados sin entrega ni rebote informados.'
  return <>
    <Bloque titulo="Lectura, entregas, rebotes y calidad de contactos" />
    <div className="mkv2-bajitas mkv2-bajitas5">
      <TarjetaBajita valor={<Pct n={t.tasaLectura} />} titulo="Lectura estimada" sub={`${numero(t.lecturaEstimada)} personas`} color={COLOR_MAILING.apertura}
        tip={`Lectura estimada: ${numero(t.lecturaEstimada)} de ${numero(t.entregados)} entregados (${pct(t.tasaLectura)})
Aperturas sin las automáticas de Apple: personas que abrieron según Brevo (${numero(t.aperturas)}) menos aperturas Apple MPP (${numero(t.aperturasApple)}), campaña por campaña.
Es estimada: Brevo da Apple MPP como total, no por persona. No confirma lectura humana.`} />
      <TarjetaBajita valor={<Pct n={t.tasas.entrega} />} titulo="Tasa de entrega" sub={t.semaforo ? `semáforo: ${t.semaforo}` : undefined}
        color={COLOR_SEMAFORO[t.semaforo] ?? COLOR_MAILING.gris}
        tip={`Tasa de entrega: ${numero(t.entregados)} de ${numero(t.enviados)} enviados (${pct(t.tasas.entrega)})\nSemáforo: 100 % verde · 90 a 99,9 % amarillo · menos de 90 % rojo.\nClic para comparar campañas.`}
        onClick={() => abrir({ vista: 'comparar', metrica: 'entrega', titulo: 'Tasa de entrega por campaña' })} />
      <TarjetaBajita valor={<Numero n={t.sinConfirmacion} />} titulo="Sin confirmación" color={COLOR_MAILING.gris}
        tip={`Sin confirmación: ${numero(t.sinConfirmacion)}\n${sinConf}`} onClick={verDetalle(abrir, 'sin_confirmacion', 'Sin confirmación')} />
      <TarjetaBajita valor={<Numero n={t.bajas} />} titulo="Bajas" color={COLOR_MAILING.temporal}
        tip={`Bajas: ${numero(t.bajas)}\nSe dieron de baja de la lista.`} onClick={verDetalle(abrir, 'baja', 'Bajas')} />
      <TarjetaBajita valor={<Numero n={t.quejas} />} titulo="Spam" color={COLOR_MAILING.duro}
        tip={`Marcados como spam: ${numero(t.quejas)}\nQuejas de los destinatarios.`} onClick={verDetalle(abrir, 'spam', 'Marcados como spam')} />
    </div>
  </>
}


/** Recorrido: barras gruesas de color que crecen, y entre etapas el % que pasa de una a la siguiente. */
function Recorrido({ t, abrir }) {
  const etapas = [
    { nombre: 'Enviados', valor: t.enviados, color: COLOR_MAILING.enviados, estado: 'todos' },
    { nombre: 'Entregados', valor: t.entregados, color: COLOR_MAILING.entregados, estado: 'entregado', paso: porcentaje(t.entregados, t.enviados), de: 'de los enviados' },
    { nombre: 'Apertura registrada', valor: t.aperturas, color: COLOR_MAILING.apertura, estado: 'apertura', paso: porcentaje(t.aperturas, t.entregados), de: 'de los entregados' },
    { nombre: 'Clic registrado', valor: t.clics, color: COLOR_MAILING.clic, estado: 'clic', paso: porcentaje(t.clics, t.aperturas), de: 'de las aperturas' },
  ]
  return <Tarjeta titulo="Recorrido del mailing" sub="Cada etapa es clicable · entre etapas, el % que pasa a la siguiente"
    acciones={<PildoraEntrega tasa={t.tasas.entrega} semaforo={t.semaforo} />} className="mkv2-compacta">
    <div className="mkv2-embudo mkv2-embudo-grueso">
      {etapas.map((e, i) => <Fragment key={e.nombre}>
        {i > 0 && <div className="mkv2-paso" data-tip={`${pct(e.paso)} ${e.de} llega a «${e.nombre}» (${numero(e.valor)} de ${numero(etapas[i - 1].valor)})`}>
          <span>↓ <Pct n={e.paso} /></span> {e.de}
        </div>}
        <FilaBarra nombre={e.nombre} valor={e.valor} max={t.enviados} color={e.color}
          detalle={`${pct(porcentaje(e.valor, t.enviados))} de enviados`}
          tip={`${e.nombre}: ${numero(e.valor)} · ${pct(porcentaje(e.valor, t.enviados))} de ${numero(t.enviados)} enviados`}
          onClick={verDetalle(abrir, e.estado, e.nombre)} />
      </Fragment>)}
    </div>
    <p className="mkv2-nota">Un correo puede entregarse, abrirse y registrar clic: estos porcentajes no se suman. Apertura registrada
      incluye las automáticas (Apple MPP {numero(t.aperturasApple)}). Ni una apertura ni un clic prueban actividad humana.</p>
  </Tarjeta>
}

function Incidencias({ t, tr, abrir }) {
  const n = partesIncidencias(t, tr)
  const parte = (nombre, valor, color, estado) => ({ nombre, valor, color, detalle: pct(porcentaje(valor, t.enviados)), onClick: verDetalle(abrir, estado, nombre) })
  const partes = [
    parte('Entregado', n.entregados, COLOR_MAILING.entregados, 'entregado'),
    parte('Rebote temporal', n.temporal, COLOR_MAILING.temporal, 'rebote_temporal'),
    parte('Rebote duro', n.duro, COLOR_MAILING.duro, 'rebote_permanente'),
    parte('Sin confirmación', n.sinConfirmacion, COLOR_MAILING.gris, 'sin_confirmacion'),
  ]
  return <Tarjeta titulo="Incidencias de entrega" sub="Resultado final del envío · cada sector y cada cajita es clicable" className="mkv2-compacta"
    acciones={<button type="button" className="fv2-pildora" onClick={verDetalle(abrir, 'rebotes', 'Con rebote')}>Ver rebotes ↗</button>}>
    <DonaPartes partes={partes} total={t.enviados} centro={t.enviados} etiqueta="enviados"
      onCentro={verDetalle(abrir, 'todos', 'Enviados')} tipCentro={`${numero(t.enviados)} enviados · clic para ver los destinatarios`} />
    <p className="mkv2-nota">Los 4 estados suman los enviados. «Sin confirmación» = enviados − entregados − rebotes.</p>
    {tr && <p className="mkv2-nota mkv2-nota-mini">Clasificación del dashboard: un dominio que no existe cuenta como duro aunque Brevo lo marque temporal.</p>}
  </Tarjeta>
}

/** Columnas de cifras que abren «Detalle por correo» (después de filtrar por el cargo o la campaña de la fila). */
const CIFRAS = [
  { id: 'enviados', label: 'Enviados', estado: 'todos' },
  { id: 'entregados', label: 'Entregados', estado: 'entregado' },
  { id: 'aperturas', label: 'Aperturas', estado: 'apertura' },
  { id: 'clics', label: 'Clics', estado: 'clic' },
  { id: 'reboteTemporal', label: 'Rebote temporal', estado: 'rebote_temporal' },
  { id: 'rebotePermanente', label: 'Rebote duro', estado: 'rebote_permanente' },
]

/**
 * Análisis por cargo como la referencia (renderRolesInGeneral): leyenda arriba, una barra por cargo con solo el % a
 * la derecha (la barra siempre tiene espacio) y la tabla de 8 columnas al lado; cifras que abren sus destinatarios.
 */
function PorCargo({ campanas, filasDetalle, abrir, filtrar }) {
  // Por el cargo REAL de cada persona en la cartera (16/12/2026): cada correo cuenta una sola vez. Sin detalle por correo,
  // queda el cargo del envío, como antes.
  const filas = useMemo(() => (filasDetalle ? porCargoPersona(filasDetalle, campanas) : porCargo(campanas)), [filasDetalle, campanas])
  const nombre = (f) => f.nombre ?? NOMBRE_CARGO[f.cargo] ?? f.cargo
  const elegir = (f) => filtrar(filasDetalle ? { cargoPersona: f.cargo } : { cargo: f.cargo })
  const verTodos = (f) => { elegir(f); if (filasDetalle) abrir({ vista: 'detalle', estado: 'todos', titulo: `Enviados · ${nombre(f)}` }) }
  const abrirCifra = (f, estado, label) => () => { elegir(f); abrir({ vista: 'detalle', estado, titulo: `${label} · ${nombre(f)}` }) }
  const cifra = (f, n, estado, label) => <Cifra n={n} onClick={abrirCifra(f, estado, label)} tip={`${label} · ${nombre(f)}: ${numero(n)} — clic para ver los destinatarios`} />
  const columnas = [
    { id: 'cargo', label: 'Cargo', valor: (f) => nombre(f), celda: (f) => <strong className="mkv2-texto-fuerte">{nombre(f)}</strong> },
    { id: 'campanas', label: 'Envíos', num: true, valor: (f) => f.campanas, celda: (f) => numero(f.campanas) },
    { id: 'enviados', label: 'Enviados', num: true, valor: (f) => f.enviados, celda: (f) => cifra(f, f.enviados, 'todos', 'Enviados') },
    { id: 'entregados', label: 'Entregados', num: true, valor: (f) => f.entregados, celda: (f) => cifra(f, f.entregados, 'entregado', 'Entregados') },
    { id: 'aperturas', label: 'Aperturas', num: true, valor: (f) => f.aperturas, celda: (f) => cifra(f, f.aperturas, 'apertura', 'Aperturas') },
    { id: 'clics', label: 'Clics', num: true, valor: (f) => f.clics, celda: (f) => cifra(f, f.clics, 'clic', 'Clics') },
    { id: 'rebotes', label: 'Rebotes', num: true, valor: (f) => f.reboteTemporal + f.rebotePermanente, celda: (f) => cifra(f, f.reboteTemporal + f.rebotePermanente, 'rebotes', 'Rebotes') },
    { id: 'entrega', label: '% Entrega', num: true, valor: (f) => f.tasas.entrega, celda: (f) => <PildoraEntrega tasa={f.tasas.entrega} semaforo={f.semaforo} /> },
  ]
  const tabla = useOrdenTabla(columnas, filas.filter((f) => f.campanas))
  return <Tarjeta titulo="Análisis por cargo destinatario" sub={filasDetalle ? 'Según el cargo de cada persona en la cartera de clientes · cada correo cuenta una sola vez' : 'Comparación lista para Gerencia General, Financiera y Operaciones'}>
    <div className="mkv2-cargos-rejilla">
      <div>
        <LeyendaSemaforo />
        <div className="mkv2-embudo mkv2-embudo-rol">
          {filas.map((f) => <FilaBarra key={f.cargo} nombre={nombre(f)} valor={f.campanas ? f.tasas.entrega ?? 0 : 0} max={100} meta={90}
            color={COLOR_SEMAFORO[f.semaforo] ?? COLOR_MAILING.gris} cifra={f.campanas ? <Pct n={f.tasas.entrega} /> : <span className="fv2-tenue">Sin datos</span>}
            tip={f.campanas ? `${nombre(f)}: ${pct(f.tasas.entrega)} de entrega (${numero(f.entregados)} de ${numero(f.enviados)}) · ${numero(f.campanas)} envíos · meta 90 % — clic para ver sus correos` : `${nombre(f)}: sin campañas en la selección`}
            onClick={() => verTodos(f)} />)}
        </div>
      </div>
      <TablaOrdenable columnas={columnas} filas={tabla.filas} orden={tabla.orden} onOrden={tabla.onOrden} clave={(f) => f.cargo} vacio="Sin campañas enviadas con los filtros actuales."
        onFila={verTodos} tituloFila={(f) => `Ver los correos de ${nombre(f)}`} />
    </div>
    <p className="mkv2-nota">{filasDetalle
      ? <>«Más de un cargo» = la misma persona tiene dos o tres cargos en la cartera. Se cuenta por correo: la suma da {numero(filas.reduce((n, f) => n + f.enviados, 0))} y Brevo cuenta {numero(sumarTotales(campanas).enviados)}{filas.reduce((n, f) => n + f.enviados, 0) === sumarTotales(campanas).enviados ? '' : ' (la diferencia son envíos que no están en el detalle)'}.{filas.reduce((n, f) => n + f.clics, 0) < sumarTotales(campanas).clics && <> Las aperturas y los clics por persona son menos que los de Brevo ({numero(filas.reduce((n, f) => n + f.aperturas, 0))} de {numero(sumarTotales(campanas).aperturas)} y {numero(filas.reduce((n, f) => n + f.clics, 0))} de {numero(sumarTotales(campanas).clics)}): el detalle por correo no los trae todos.</>}</>
      : '«Sin campañas cargadas» no equivale a un resultado de cero. Puedes hacer clic en las cifras disponibles para ver los correos.'}</p>
  </Tarjeta>
}

function PorCampana({ campanas, resumen, abrir, filtrar }) {
  const filas = [...campanas].sort((a, b) => (Date.parse(b.fecha) || 0) - (Date.parse(a.fecha) || 0))
  const enviada = (c) => c.estado === 'enviada'
  const abrirCifra = (c, x) => () => { filtrar({ campanas: [String(c.id)] }); abrir({ vista: 'detalle', estado: x.estado, titulo: `${x.label} · ${textosCampana(c).corto}` }) }
  const cifra = (c, x) => (enviada(c)
    ? <Cifra n={c.totales[x.id]} onClick={abrirCifra(c, x)} tip={`${x.label} · ${textosCampana(c).unaLinea}: ${numero(c.totales[x.id])} — clic para ver los destinatarios`} />
    : <Gris texto="—" />)
  const columnas = [
    { id: 'campana', label: 'Campaña', clase: 'mkv2-celda-campana', valor: (c) => textosCampana(c).corto, celda: (c) => <span className="mkv2-campana-con-marcas">
      <TituloCampana campana={c} fecha={false} />
      {(c.esPrueba || !enviada(c)) && <small className="mkv2-marca-campana">{c.esPrueba ? 'prueba' : ''}{c.esPrueba && !enviada(c) ? ' · ' : ''}{!enviada(c) ? 'programada' : ''}</small>}
    </span> },
    // Fecha de envío en su propia columna (15/12/2026): en la línea de abajo del nombre se cortaba con «…».
    { id: 'fecha', label: 'Enviada', valor: (c) => (c.fecha ? Date.parse(c.fecha) : null), celda: (c) => (c.fecha
      ? <span className="fv2-sin-salto" data-tip="Hora de Guatemala">{enviada(c) ? fechaHora(c.fecha) : `Programada · ${fechaCorta(c.fecha)}`}</span>
      : <Gris texto="—" />) },
    { id: 'cargo', label: 'Cargo', valor: (c) => NOMBRE_CARGO[c.cargo] ?? c.cargo, celda: (c) => <InsigniaCargo cargo={c.cargo} title={c.cargoManual ? 'Elegido a mano' : c.cargoSugerido ? 'Sugerido por el nombre' : 'Sin clasificar'} /> },
    ...CIFRAS.filter((x) => x.id !== 'aperturas').slice(0, 2).map((x) => ({ id: x.id, label: x.label, num: true, valor: (c) => (enviada(c) ? c.totales[x.id] : null), celda: (c) => cifra(c, x) })),
    { id: 'aperturas', label: 'Aperturas', num: true, valor: (c) => (enviada(c) ? c.totales.aperturas : null), celda: (c) => (enviada(c)
      ? <span className="mkv2-celda-apertura">{cifra(c, CIFRAS[2])}<MiniBarra tasa={c.tasas.apertura} color={COLOR_MAILING.apertura} tip={`Apertura: ${pct(c.tasas.apertura)} de los entregados`} /></span>
      : <Gris texto="—" />) },
    ...CIFRAS.slice(3).map((x) => ({ id: x.id, label: x.label, num: true, valor: (c) => (enviada(c) ? c.totales[x.id] : null), celda: (c) => cifra(c, x) })),
    { id: 'corregir', label: 'Por corregir', num: true, valor: (c) => porCorregirCampana(c, resumen), celda: (c) => <Gris texto={pct(porCorregirCampana(c, resumen))} /> },
    { id: 'entrega', label: '% Entrega', num: true, valor: (c) => (enviada(c) ? c.tasas.entrega : null), celda: (c) => (enviada(c) ? <PildoraEntrega tasa={c.tasas.entrega} semaforo={c.semaforo} /> : <Gris texto="—" />) },
  ]
  const tabla = useOrdenTabla(columnas, filas)
  const csv = () => descargarCsv(`resumen-mailing_${diaGuatemala(new Date().toISOString())}`, aCsv([
    ...columnasCampana((c) => [c]),
    { label: 'Fecha de envío', valor: (c) => fechaCorta(c.fecha) },
    { label: 'Cargo', valor: (c) => c.cargo },
    { label: 'Estado', valor: (c) => (enviada(c) ? 'enviada' : 'programada') },
    ...CIFRAS.map((x) => ({ label: x.label, valor: (c) => (enviada(c) ? c.totales[x.id] : null) })),
    { label: '% Apertura (de entregados)', valor: (c) => (enviada(c) ? c.tasas.apertura : null) },
    { label: '% Clic (de entregados)', valor: (c) => (enviada(c) ? c.tasas.clic : null) },
    { label: '% Por corregir', valor: (c) => porCorregirCampana(c, resumen) },
    { label: '% Entrega', valor: (c) => (enviada(c) ? c.tasas.entrega : null) },
    { label: 'Semáforo', valor: (c) => (enviada(c) ? c.semaforo : null) },
  ], filas))
  return <Tarjeta titulo="Resultado por envío" sub="Cada correo masivo de Brevo, uno por uno · clic en uno para ver solo ese en todo el dashboard · clic en una cifra para ver sus destinatarios · «Por corregir» solo con detalle del webhook"
    acciones={<button type="button" className="fv2-pildora" onClick={csv} disabled={!filas.length}><Download size={13} aria-hidden="true" />Descargar resumen CSV</button>}>
    <TablaOrdenable columnas={columnas} filas={tabla.filas} orden={tabla.orden} onOrden={tabla.onOrden} clave={(c) => c.id} vacio="Sin campañas con los filtros actuales."
      onFila={(c) => filtrar({ campanas: [String(c.id)] })} tituloFila={(c) => `Ver solo «${textosCampana(c).corto}»`} />
  </Tarjeta>
}

/**
 * Campañas programadas en Brevo (estado «en cola», solo lectura): asunto, nombre, cargo y cuándo salen.
 * Todavía no tienen cifras. Clic en una para filtrar todo el dashboard por esa campaña.
 */
function Programadas({ campanas, filtrar }) {
  const lista = useMemo(() => campanas.filter((c) => c.estado === 'programada')
    .sort((a, b) => String(a.fecha ?? '').localeCompare(String(b.fecha ?? ''))), [campanas])
  const columnas = [
    { id: 'campana', label: 'Campaña', clase: 'mkv2-celda-campana', valor: (c) => textosCampana(c).corto, celda: (c) => <TituloCampana campana={c} fecha={false} /> },
    { id: 'cargo', label: 'Cargo', valor: (c) => NOMBRE_CARGO[c.cargo] ?? c.cargo, celda: (c) => <InsigniaCargo cargo={c.cargo} /> },
    { id: 'fecha', label: 'Programada para', valor: (c) => (c.fecha ? Date.parse(c.fecha) : null), celda: (c) => <span className="fv2-sin-salto">{c.fecha ? fechaHora(c.fecha) : 'Sin fecha'}</span> },
  ]
  const tabla = useOrdenTabla(columnas, lista)
  return <Tarjeta titulo={`Programadas en Brevo · ${numero(lista.length)}`} sub="Campañas en cola de envío · se leen de Brevo (solo lectura) cada 10 minutos · clic para ver solo esa campaña">
    {lista.length
      ? <TablaOrdenable columnas={columnas} filas={tabla.filas} orden={tabla.orden} onOrden={tabla.onOrden} clave={(c) => c.id} onFila={(c) => filtrar({ campanas: [String(c.id)] })} tituloFila={() => 'Ver solo esta campaña en todo el dashboard'} vacio="" />
      : <Aviso icono="info" titulo="No hay campañas programadas" texto="Con los filtros actuales no hay campañas en cola en Brevo. Cuando Marketing programe una, aparece aquí con su fecha de envío." />}
  </Tarjeta>
}

export function ResultadosGenerales({ campanas, resumen, errorResumen, detalleTodo, leads, abrir, filtrar, reintentar }) {
  const t = useMemo(() => sumarTotales(campanas), [campanas])
  const det = useMemo(() => detalleWebhook(campanas, resumen), [campanas, resumen])
  // Personas con rebote de las campañas filtradas (sin el filtro de país: aquí no aplica, igual que los totales de Brevo).
  const r = useMemo(() => {
    if (!detalleTodo?.mostrarCorreos || !detalleTodo.filas?.length) return null
    const ids = new Set(campanas.map((c) => c.id))
    return resumenRebotes(detalleTodo.filas.filter((f) => ids.has(f.campana_id)))
  }, [detalleTodo, campanas])
  // Tarjetas «Rebote duro» y «Rebote temporal» por persona (null sin detalle: quedan los totales de Brevo).
  const tr = useMemo(() => {
    if (!detalleTodo?.mostrarCorreos || !detalleTodo.filas?.length) return null
    const ids = new Set(campanas.map((c) => c.id))
    return tarjetasRebote(detalleTodo.filas.filter((f) => ids.has(f.campana_id)), campanas)
  }, [detalleTodo, campanas])
  // Filas por correo de las campañas filtradas (null sin detalle): resultados por campaña, país y cargo de la persona.
  const filasDetalle = useMemo(() => {
    if (!detalleTodo?.mostrarCorreos || !detalleTodo.filas?.length || detalleTodo.cruce !== 'ok') return null
    const ids = new Set(campanas.map((c) => c.id))
    return detalleTodo.filas.filter((f) => ids.has(f.campana_id))
  }, [detalleTodo, campanas])
  const [verTipo, setVerTipo] = useState('')
  const cerrarPersonas = useCallback(() => setVerTipo(''), [])
  const campanaDe = useCallback((id) => campanas.find((c) => c.id === id) ?? null, [campanas])
  return <>
    {errorResumen
      ? <Aviso titulo="No se pudo leer el detalle del webhook" texto={`${errorResumen} Se muestran solo los totales de Brevo.`} onReintentar={reintentar} />
      : !det.hayDatos && <Aviso icono="info" titulo="Detalle por correo"
        texto={`Motivo del rebote, CORREGIR / MANTENER y apertura sin automáticas: ${TEXTO_WEBHOOK.toLowerCase()} Las campañas anteriores se muestran solo con los totales de Brevo.`} />}
    <Bloque titulo="Resultados" />
    <PersonasRebote t={t} r={r} abrir={abrir} />
    <Indicadores t={t} tr={tr} abrir={abrir} verPersonas={setVerTipo} />
    {verTipo && tr && <VentanaPersonas tipo={verTipo} datos={tr[verTipo]} campanaDe={campanaDe} onCerrar={cerrarPersonas} pruebas={t.pruebasExcluidas} />}
    <Calidad t={t} abrir={abrir} />
    <Bloque titulo="Recorrido e incidencias" />
    <div className="mkv2-duo">
      <Recorrido t={t} abrir={abrir} />
      <Incidencias t={t} tr={tr} abrir={abrir} />
    </div>
    <Bloque titulo="Campañas y cargos" />
    <ResultadosCampana campanas={campanas} filas={filasDetalle} filtrar={filtrar} />
    <PorCargo campanas={campanas} filasDetalle={filasDetalle} abrir={abrir} filtrar={filtrar} />
    <PorCampana campanas={campanas} resumen={resumen} abrir={abrir} filtrar={filtrar} />
    <Bloque titulo="Campañas programadas" />
    <Programadas campanas={campanas} filtrar={filtrar} />
    {leads && <TarjetaLeads leads={leads} filas={leads.filas ?? []} total={leads.total ?? 0} abrir={abrir} reintentar={reintentar} />}
  </>
}
