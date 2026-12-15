import type { Empresa } from '@/data'

/**
 * Regla de negocio F2 (Parte 4 – Cristopher):
 * Una empresa no puede publicar vacantes hasta que su estado sea "Aprobada".
 * Reutilizada por las Partes 6 (vacantes-empresa) y 8 (admin).
 */
export function puedePublicar(empresa: Pick<Empresa, 'estado'> | null | undefined): boolean {
  return empresa?.estado === 'Aprobada'
}
