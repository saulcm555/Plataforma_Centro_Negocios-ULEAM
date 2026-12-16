import {
  candidatosRepo,
  empresasRepo,
  postulacionesRepo,
  usuariosRepo,
  vacantesRepo,
  type Empresa,
} from '@/data'
import { calcularFechaLimite, horasHabiles } from '../empresa-registro/plazo'
import { vacanteDisponible, hoyLocal } from '../vacantes-candidato/catalogo'

export async function cargarTablero() {
  const [usuarios, empresas, vacantes, postulaciones, candidatos] = await Promise.all([
    usuariosRepo.list(),
    empresasRepo.list(),
    vacantesRepo.list(),
    postulacionesRepo.list(),
    candidatosRepo.list(),
  ])
  return { usuarios, empresas, vacantes, postulaciones, candidatos }
}

export function pendientesPorPlazo(empresas: Empresa[]) {
  const limite = (e: Empresa) => calcularFechaLimite(e.fechaEnvio)?.getTime() ?? Infinity
  return empresas.filter((e) => e.estado === 'Pendiente').sort((a, b) => limite(a) - limite(b))
}

export function indicadores(
  datos: Awaited<ReturnType<typeof cargarTablero>>,
  ahora: Date,
  meses: number,
  carrera: string,
) {
  const inicio = new Date(ahora.getFullYear(), ahora.getMonth() - meses + 1, 1)
  const enPeriodo = (iso: string) => new Date(iso) >= inicio && new Date(iso) <= ahora
  const porId = new Map(datos.candidatos.map((c) => [c.id, c.carrera]))
  const carreras = [...new Set(porId.values())].filter(Boolean).sort()
  const solicitudes = datos.postulaciones.filter(
    (p) => enPeriodo(p.fechaPostulacion) && (!carrera || porId.get(p.candidatoId) === carrera),
  )
  const serie = Array.from({ length: meses }, (_, i) => {
    const fecha = new Date(inicio.getFullYear(), inicio.getMonth() + i, 1)
    const mes = fecha.toLocaleDateString('es-EC', { month: 'short', year: 'numeric' })
    return {
      mes,
      total: solicitudes.filter((p) => new Date(p.fechaPostulacion).getMonth() === fecha.getMonth())
        .length,
    }
  })
  const insercion = carreras
    .filter((c) => !carrera || c === carrera)
    .map((nombre) => {
      const grupo = solicitudes.filter((p) => porId.get(p.candidatoId) === nombre)
      const total = new Set(grupo.map((p) => p.candidatoId)).size
      const seleccionados = new Set(
        grupo.filter((p) => p.estado === 'Seleccionada').map((p) => p.candidatoId),
      ).size
      return {
        nombre,
        total,
        seleccionados,
        postulaciones: grupo.length,
        porcentaje: total ? Math.round((100 * seleccionados) / total) : 0,
      }
    })
    .filter((g) => g.total)
    .sort((a, b) => b.porcentaje - a.porcentaje)

  const aprobadas = datos.empresas.filter((e) => e.estado === 'Aprobada')
  const revisiones = aprobadas.flatMap((e) => {
    const limite = calcularFechaLimite(e.fechaEnvio)
    if (!limite || !e.fechaRevision || !enPeriodo(e.fechaRevision)) return []
    const envio = new Date(e.fechaEnvio),
      revision = new Date(e.fechaRevision)
    return revision < envio
      ? []
      : [{ enPlazo: revision <= limite, horas: horasHabiles(envio, revision) }]
  })
  const pendientes = pendientesPorPlazo(datos.empresas)
  const urgentes = pendientes.filter((e) => {
    const limite = calcularFechaLimite(e.fechaEnvio)
    return limite && horasHabiles(ahora, limite) <= 12
  })
  const hoy = hoyLocal(ahora)
  return {
    inicio,
    carreras,
    serie,
    insercion,
    total: solicitudes.length,
    usuarios: datos.usuarios.length,
    altas: datos.usuarios.filter((u) => enPeriodo(u.creadoEn)).length,
    aprobadas: aprobadas.length,
    nuevas: revisiones.length,
    pendientes,
    urgentes: urgentes.length,
    activas: datos.vacantes.filter((v) => vacanteDisponible(v, hoy)).length,
    moderacion: datos.vacantes.filter((v) => v.estado === 'EnModeracion'),
    promedio: revisiones.length
      ? Math.round(revisiones.reduce((sum, r) => sum + r.horas, 0) / revisiones.length)
      : null,
    cumplimiento: revisiones.length
      ? Math.round((100 * revisiones.filter((r) => r.enPlazo).length) / revisiones.length)
      : null,
  }
}

export type Resumen = ReturnType<typeof indicadores>
