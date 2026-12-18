// Pruebas de Flash de renovaciones (public/dashboards/ventas/flash-renovaciones.html), copia de Flash de altas.
// Usan el CÓDIGO REAL de la página con DATOS INVENTADOS. Revisan solo lo que cambia frente a Flash de altas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { RUTAS_FLASH } from '../ventasFlash.js'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const leer = (r) => fs.readFileSync(path.join(raiz, r), 'utf8').replace(/\r\n/g, '\n')
const html = leer('public/dashboards/ventas/flash-renovaciones.html')
const original = leer('public/dashboards/ventas/flash-altas.html')

function extraer(nombre) {
  const inicio = html.search(new RegExp(`^(?:async )?(?:function ${nombre}\\(|const ${nombre} = )`, 'm'))
  if (inicio < 0) throw new Error(`No se encontró ${nombre}`)
  const primera = html.indexOf('\n', inicio), abre = html.indexOf('{', inicio)
  if (html.startsWith('const', inicio) && (abre < 0 || abre > primera)) return html.slice(inicio, primera)
  let nivel = 0
  for (let i = abre; i < html.length; i++) {
    if (html[i] === '{') nivel++
    else if (html[i] === '}' && --nivel === 0) return html.slice(inicio, html.indexOf('\n', i))
  }
  throw new Error(`Llaves sin cerrar en ${nombre}`)
}
const piezas = ['PAIS_POR_EJECUTIVO', 'num', 'leerFecha', 'normalizarPais', 'normalizar', 'CAMPOS_API', 'normalizarApi', 'esRenovacion', 'esPreofertaRenovacion']
const ctx = vm.createContext({})
vm.runInContext(`${piezas.map(extraer).join('\n')}\nthis.api = { ${piezas.join(', ')} };`, ctx)
const F = ctx.api

test('lee la ruta nueva y no la de Flash de altas', () => {
  assert.match(html, /API_URL: '\/api\/ventas\/flash-renovaciones'/)
  assert.match(original, /API_URL: '\/api\/ventas\/flash-altas'/, 'Flash de altas sigue igual')
  assert.equal(typeof RUTAS_FLASH['flash-renovaciones'], 'function')
  assert.equal(typeof RUTAS_FLASH['flash-altas'], 'function')
})

test('opción A: toda renovación es una sola serie (tipo NUEVA por dentro)', () => {
  const r = F.normalizarApi({ folpai: 'SV', fecalt: '2026-11-03', vndcod: 'vend_uno', tipalt: 'CUALQUIERA', valnet: '10' })
  assert.equal(r.tipoAlta, 'NUEVA')
  assert.equal(r.valor, 10)
})

test('en proceso: solo RENOVACION exacta, en negocio o en tipoContratacion', () => {
  assert.equal(F.esPreofertaRenovacion({ negocio: 'RENOVACION' }), true)
  assert.equal(F.esPreofertaRenovacion({ negocio: 'VENTA NUEVA', tipoContratacion: ' Renovación ' }), true)
  assert.equal(F.esPreofertaRenovacion({ negocio: 'RENOVACION Y ADICION' }), false)
  assert.equal(F.esPreofertaRenovacion({ negocio: 'ADICION' }), false)
  assert.equal(F.esPreofertaRenovacion(null), false)
  assert.match(html, /if \(!esPreofertaRenovacion\(r\)\) \{ descartes\.noRenovacion\+\+; return false; \}/)
})
