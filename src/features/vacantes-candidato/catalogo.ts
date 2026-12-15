import {
  candidatosRepo,
  empresasRepo,
  vacantesRepo,
  vacantesGuardadasRepo,
  type Vacante,
} from '@/data'
import { normalizarTexto } from '@/data/afinidad'
import { parseMonto } from '@/validation'

export const REPOS_CATALOGO = ['vacantes', 'empresas', 'candidatos', 'vacantesGuardadas']

export function hoyLocal(fecha = new Date()): string {
  const partes = [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()]
  return partes.map((parte) => String(parte).padStart(2, '0')).join('-')
}

export function vacanteDisponible(vacante: Vacante, hoy = hoyLocal()): boolean {
  return (
    vacante.estado === 'Publicada' &&
    !vacante.marcadaInapropiada &&
    vacante.fechaPublicacion <= hoy &&
    vacante.fechaCierre >= hoy
  )
}

export async function cargarCatalogo(usuarioId: string) {
  const [vacantes, empresas, candidato] = await Promise.all([
    vacantesRepo.list((vacante) => vacanteDisponible(vacante)),
    empresasRepo.list(),
    candidatosRepo.find((perfil) => perfil.usuarioId === usuarioId),
  ])
  const guardadas = candidato
    ? await vacantesGuardadasRepo.list((guardada) => guardada.candidatoId === candidato.id)
    : []
  const porEmpresa = new Map(empresas.map((empresa) => [empresa.id, empresa]))
  return {
    candidato,
    guardadas: new Map(guardadas.map((guardada) => [guardada.vacanteId, guardada])),
    resultados: vacantes.flatMap((vacante) => {
      const empresa = porEmpresa.get(vacante.empresaId)
      return empresa ? [{ vacante, empresa }] : []
    }),
  }
}

export type ResultadoVacante = Awaited<ReturnType<typeof cargarCatalogo>>['resultados'][number]

export const FILTROS_VACIOS = {
  area: '',
  modalidad: '',
  ubicacion: '',
  tipo: '',
  minimo: '',
  maximo: '',
  fecha: '',
  verificadas: '',
}

export type Filtros = typeof FILTROS_VACIOS

export function buscarVacantes(
  resultados: readonly ResultadoVacante[],
  consulta: string,
  filtros: Filtros,
  orden: string,
  hoy = new Date(),
): ResultadoVacante[] {
  const palabras = normalizarTexto(consulta).split(/\s+/).filter(Boolean)
  const minimo = filtros.minimo ? parseMonto(filtros.minimo) : null
  const maximo = filtros.maximo ? parseMonto(filtros.maximo) : null
  const desde = new Date(hoy)
  desde.setDate(desde.getDate() - (filtros.fecha === 'hoy' ? 0 : 7))
  const limite = hoyLocal(desde)

  return resultados
    .filter(({ vacante, empresa }) => {
      const texto = normalizarTexto(
        [
          vacante.titulo,
          empresa.nombreComercial,
          vacante.area,
          vacante.descripcion,
          ...vacante.competenciasRequeridas.map(({ nombre }) => nombre),
        ].join(' '),
      )
      const ubicacion = normalizarTexto(vacante.ubicacion)
      const lugar = normalizarTexto(filtros.ubicacion)
      const coincideUbicacion =
        !lugar || (lugar === 'remoto' ? vacante.modalidad === 'Remota' : ubicacion.includes(lugar))
      const tope = vacante.salarioMaximo ?? vacante.salario

      return (
        palabras.every((palabra) => texto.includes(palabra)) &&
        (!filtros.area || vacante.area === filtros.area) &&
        (!filtros.modalidad || vacante.modalidad === filtros.modalidad) &&
        coincideUbicacion &&
        (!filtros.tipo || vacante.tipo === filtros.tipo) &&
        (!filtros.fecha || vacante.fechaPublicacion >= limite) &&
        (!filtros.verificadas || empresa.estado === 'Aprobada') &&
        (minimo === null || (tope !== null && tope >= minimo)) &&
        (maximo === null || (vacante.salario !== null && vacante.salario <= maximo))
      )
    })
    .toSorted((a, b) => {
      if (orden === 'salario') {
        const diferencia = (b.vacante.salario ?? -1) - (a.vacante.salario ?? -1)
        if (diferencia) return diferencia
      }
      if (orden === 'cierre') return a.vacante.fechaCierre.localeCompare(b.vacante.fechaCierre)
      return b.vacante.fechaPublicacion.localeCompare(a.vacante.fechaPublicacion)
    })
}
