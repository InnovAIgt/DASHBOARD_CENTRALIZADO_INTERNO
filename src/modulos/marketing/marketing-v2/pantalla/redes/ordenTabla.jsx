// Canales de marketing · Redes sociales: ordenar una tabla con un clic en el encabezado (08/12/2026, tarea «ordenar de
// mayor a menor con un clic»). Mismo estilo que las tablas que ya ordenan (botón mkv2-orden con flecha): el primer clic
// ordena de mayor a menor y el segundo al revés. Sin columna elegida, la tabla queda en su orden de siempre.
import { useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { ordenarPor } from '../../datos/calculos.js'

/** Estado del orden: { orden, cambiar(id), ordenar(filas, valores) } — valores = { id: (fila) => número o texto }. */
export function useOrden() {
  const [orden, setOrden] = useState({ col: '', dir: 'desc' })
  const cambiar = (id) => setOrden((o) => ({ col: id, dir: o.col === id && o.dir === 'desc' ? 'asc' : 'desc' }))
  const ordenar = (filas, valores) => (orden.col && valores[orden.col] ? ordenarPor(filas, valores[orden.col], orden.dir) : filas)
  return { orden, cambiar, ordenar }
}

/** Encabezado que ordena (botón con flecha). El clic no llega a la fila. */
export function ThOrden({ id, o, children, className = '', tip }) {
  const activa = o.orden.col === id
  const Flecha = !activa ? ArrowUpDown : o.orden.dir === 'asc' ? ArrowUp : ArrowDown
  return <th scope="col" className={className} data-tip={tip} aria-sort={activa ? (o.orden.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
    <button type="button" className={`mkv2-orden ${activa ? 'is-activa' : ''}`} onClick={(e) => { e.stopPropagation(); o.cambiar(id) }}>{children}<Flecha size={12} aria-hidden="true" /></button>
  </th>
}
