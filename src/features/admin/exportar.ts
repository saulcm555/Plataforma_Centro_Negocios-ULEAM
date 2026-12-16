import type { Resumen } from './indicadores'

type Filas = (string | number)[][]
export function crearCsv(filas: Filas) {
  return filas
    .map((fila) =>
      fila
        .map((valor) => {
          const texto = String(valor)
          const seguro = /^\s*[=+@-]/.test(texto) ? "'" + texto : texto
          return '"' + seguro.replaceAll('"', '""') + '"'
        })
        .join(';'),
    )
    .join('\r\n')
}
export function descargarCsv(nombre: string, filas: Filas) {
  const enlace = document.createElement('a')
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', crearCsv(filas)], { type: 'text/csv;charset=utf-8' }),
  )
  enlace.href = url
  enlace.download = nombre + '.csv'
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportarReporte(r: Resumen, periodo: string, carrera: string) {
  descargarCsv('indicadores', [
    ['Indicador', 'Valor'],
    ['Período', periodo],
    ['Carrera', carrera || 'Todas'],
    ['Usuarios registrados', r.usuarios],
    ['Empresas aprobadas', r.aprobadas],
    ['Verificaciones pendientes', r.pendientes.length],
    ['Vacantes activas', r.activas],
    ['Promedio de horas laborables', r.promedio ?? 'Sin datos'],
    ['Verificadas en plazo (%)', r.cumplimiento ?? 'Sin datos'],
    ['Postulaciones', r.total],
    ...r.serie.map((m) => [m.mes, m.total]),
    ['Carrera', 'Postulaciones', 'Postulantes', 'Seleccionados', 'Inserción (%)'],
    ...r.insercion.map((g) => [g.nombre, g.postulaciones, g.total, g.seleccionados, g.porcentaje]),
  ])
}
