import { candidatosRepo, empresasRepo, vacantesRepo, type Vacante } from '@/data'
import { normalizarTexto } from '@/data/afinidad'
import { parseMonto } from '@/validation'

export const REPOS_CATALOGO = ['vacantes', 'empresas', 'candidatos']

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
  const porEmpresa = new Map(empresas.map((empresa) => [empresa.id, empresa]))
  return {
    candidato,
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
export const OPCIONES_MULTIPLES: Record<'tipo' | 'modalidad', Record<string, string>> = {
  tipo: { Empleo: 'Empleo', Pasantía: 'Pasantía / prácticas' },
  modalidad: { Presencial: 'Presencial', Híbrida: 'Híbrido', Remota: 'Remoto' },
}
export const OPCIONES_FECHA = [
  { label: 'Cualquier fecha', value: '' },
  { label: 'Últimos 7 días', value: 'semana' },
  { label: 'Últimas 24 horas', value: 'hoy' },
]
const CONECTORES_BUSQUEDA = new Set(['de', 'del', 'en', 'y'])

export function buscarVacantes(
  resultados: readonly ResultadoVacante[],
  consulta: string,
  filtros: Filtros,
  orden: string,
  hoy = new Date(),
): ResultadoVacante[] {
  const terminos = normalizarTexto(consulta.replace(/\bing\./gi, 'ingeniería'))
    .split(/\s+/)
    .filter(Boolean)
  const significativos = terminos.filter((palabra) => !CONECTORES_BUSQUEDA.has(palabra))
  const palabras = significativos.length ? significativos : terminos
  const minimo = filtros.minimo ? parseMonto(filtros.minimo) : null
  const maximo = filtros.maximo ? parseMonto(filtros.maximo) : null
  const desde = new Date(hoy)
  desde.setDate(desde.getDate() - (filtros.fecha === 'hoy' ? 0 : 6))
  const limite = hoyLocal(desde)
  const tipos = filtros.tipo.split(',').filter(Boolean)
  const modalidades = filtros.modalidad.split(',').filter(Boolean)

  return resultados
    .filter(({ vacante, empresa }) => {
      const texto = normalizarTexto(
        [
          vacante.titulo,
          empresa.nombreComercial,
          empresa.razonSocial,
          vacante.area,
          vacante.ubicacion,
          vacante.modalidad === 'Remota' ? 'remota remoto' : vacante.modalidad,
          vacante.tipo === 'Pasantía' ? 'pasantía pasantías' : vacante.tipo,
          vacante.descripcion,
          ...vacante.requisitos,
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
        (!modalidades.length || modalidades.includes(vacante.modalidad)) &&
        coincideUbicacion &&
        (!tipos.length || tipos.includes(vacante.tipo)) &&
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
