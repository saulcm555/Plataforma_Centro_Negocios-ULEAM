import { describe, expect, it, vi } from 'vitest'
import { candidatosRepo, restablecerDatosDemo, SEMILLAS, vacantesRepo } from './repositories'
import { DATA_KEY_PREFIX, RepositoryError, suscribirseADatos } from './repository'

describe('repositorios sobre localStorage', () => {
  it('la primera lectura carga las semillas y las guarda', async () => {
    const vacantes = await vacantesRepo.list()
    expect(vacantes).toHaveLength(SEMILLAS.vacantes.length)
    expect(localStorage.getItem(`${DATA_KEY_PREFIX}vacantes`)).not.toBeNull()
  })

  it('filtra, obtiene y busca', async () => {
    const publicadas = await vacantesRepo.list((v) => v.estado === 'Publicada')
    expect(publicadas.length).toBeGreaterThan(0)
    expect(publicadas.every((v) => v.estado === 'Publicada')).toBe(true)
    expect((await vacantesRepo.get('vac-001'))?.titulo).toContain('Frontend')
    expect(await vacantesRepo.get('no-existe')).toBeNull()
    expect((await vacantesRepo.find((v) => v.estado === 'Cerrada'))?.id).toBe('vac-012')
  })

  it('crea con id generado, actualiza y elimina', async () => {
    const base = SEMILLAS.vacantes[0]
    if (!base) throw new Error('Faltan semillas')
    const { id: _ignorado, ...sinId } = base
    const creada = await vacantesRepo.create({ ...sinId, titulo: 'Vacante de prueba' })
    expect(creada.id).toMatch(/^vac-/)

    const actualizada = await vacantesRepo.update(creada.id, { estado: 'Cerrada' })
    expect(actualizada.estado).toBe('Cerrada')
    expect(actualizada.titulo).toBe('Vacante de prueba')
    expect((await vacantesRepo.get(creada.id))?.estado).toBe('Cerrada')

    await vacantesRepo.remove(creada.id)
    expect(await vacantesRepo.get(creada.id)).toBeNull()
  })

  it('los cambios persisten entre lecturas', async () => {
    await candidatosRepo.update('cand-03', { resumen: 'Nuevo resumen' })
    expect((await candidatosRepo.get('cand-03'))?.resumen).toBe('Nuevo resumen')
  })

  it('lanza RepositoryError en español si el registro no existe o el id se repite', async () => {
    await expect(vacantesRepo.update('no-existe', { titulo: 'x' })).rejects.toThrow(RepositoryError)
    await expect(vacantesRepo.remove('no-existe')).rejects.toThrow('No encontramos')
    const base = SEMILLAS.vacantes[0]
    if (!base) throw new Error('Faltan semillas')
    await expect(vacantesRepo.create(base)).rejects.toThrow('Ya existe')
  })

  it('avisa los cambios a quien esté escuchando', async () => {
    const listener = vi.fn<(entidad: string) => void>()
    const dejar = suscribirseADatos(listener)
    await vacantesRepo.update('vac-001', { titulo: 'Cambio' })
    expect(listener).toHaveBeenCalledWith('vacantes')
    dejar()
  })

  it('restablecer vuelve a las semillas y borra los bloqueos de acceso', async () => {
    await vacantesRepo.update('vac-001', { titulo: 'Cambio' })
    localStorage.setItem('uleam.auth.intentos.v1', '{}')
    restablecerDatosDemo()
    expect((await vacantesRepo.get('vac-001'))?.titulo).toBe(SEMILLAS.vacantes[0]?.titulo)
    expect(localStorage.getItem('uleam.auth.intentos.v1')).toBeNull()
  })

  it('ignora datos corruptos y vuelve a las semillas', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    localStorage.setItem(`${DATA_KEY_PREFIX}vacantes`, '{"no":"es un arreglo"}')
    expect(await vacantesRepo.list()).toHaveLength(SEMILLAS.vacantes.length)
  })
})
