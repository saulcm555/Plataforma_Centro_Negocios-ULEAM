import { Award, CircleAlert, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { generarId, type Certificado } from '@/data'
import { formatDate, formatFileSize } from '@/lib/format'
import { Card, EmptyState, FileInput, TextField } from '@/ui'
import { TIPOS_ARCHIVO, validar } from '@/validation'
import styles from './perfil.module.css'

interface Rechazado {
  id: string
  nombre: string
  motivo: string
}

interface CertificadosProps {
  lista: readonly Certificado[]
  onChange: (lista: Certificado[]) => void
}

/** Pestaña "Certificados" de C2: solo PDF de hasta 5 MB. */
export function Certificados({ lista, onChange }: CertificadosProps) {
  const [rechazados, setRechazados] = useState<Rechazado[]>([])

  function agregar(archivos: File[]) {
    const fallidos: Rechazado[] = []
    const nuevos: Certificado[] = []
    for (const archivo of archivos) {
      const repetido = [...lista, ...nuevos].some((c) => c.archivoNombre === archivo.name)
      const motivo =
        validar.archivo(archivo, 'pdf') ??
        (repetido ? 'Ya está en tu lista. Elige otro archivo o elimina el anterior.' : null)
      if (motivo) {
        fallidos.push({ id: generarId('rech'), nombre: archivo.name, motivo })
      } else {
        nuevos.push({
          id: generarId('cert'),
          nombre: archivo.name
            .replace(/\.pdf$/i, '')
            .replace(/[_-]+/g, ' ')
            .trim(),
          archivoNombre: archivo.name,
          tamanoBytes: archivo.size,
          subidoEn: new Date().toISOString(),
        })
      }
    }
    setRechazados(fallidos)
    if (nuevos.length > 0) onChange([...lista, ...nuevos])
  }

  return (
    <Card
      as="section"
      title="Certificados"
      subtitle="Cursos y acreditaciones que respaldan tus competencias."
      actions={<span className={styles.secundario}>PDF ≤ 5 MB</span>}
    >
      {lista.length === 0 ? (
        <EmptyState
          titleAs="h3"
          title="Aún no tienes certificados"
          description="Sube al menos uno para completar tu perfil."
        />
      ) : (
        <ul className={styles.lista}>
          {lista.map((c) => (
            <li key={c.id} className={styles.fila}>
              <span className={styles.iconoExito} aria-hidden="true">
                <Award size={18} />
              </span>
              <div className={styles.filaTexto}>
                <TextField
                  label="Nombre del certificado"
                  required
                  maxLength={80}
                  value={c.nombre}
                  error={validar.requerido(c.nombre, 'el nombre del certificado') ?? undefined}
                  onChange={(event) =>
                    onChange(
                      lista.map((x) => (x.id === c.id ? { ...x, nombre: event.target.value } : x)),
                    )
                  }
                />
                <p className={styles.secundario}>
                  {c.archivoNombre} · {formatFileSize(c.tamanoBytes)} · Cargado el{' '}
                  {formatDate(new Date(c.subidoEn))}
                </p>
              </div>
              <button
                type="button"
                className={styles.accion}
                aria-label={`Eliminar ${c.nombre || c.archivoNombre}`}
                onClick={() => onChange(lista.filter((x) => x.id !== c.id))}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div role="alert">
        {rechazados.length > 0 && (
          <ul className={styles.rechazados} aria-label="Archivos no admitidos">
            {rechazados.map((r) => (
              <li key={r.id} className={styles.rechazado}>
                <span className={styles.iconoError} aria-hidden="true">
                  <CircleAlert size={18} />
                </span>
                <div className={styles.filaTexto}>
                  <p className={styles.filaTitulo}>{r.nombre}</p>
                  <p className={styles.motivo}>{r.motivo}</p>
                </div>
                <button
                  type="button"
                  className={styles.accion}
                  aria-label={`Descartar ${r.nombre}`}
                  onClick={() => setRechazados(rechazados.filter((x) => x.id !== r.id))}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <FileInput
        label="Subir certificado"
        accept={TIPOS_ARCHIVO.pdf.accept}
        hint="PDF de máximo 5 MB. En este prototipo se guardan el nombre y el tamaño, no el archivo."
        files={[]}
        multiple
        onFilesChange={agregar}
      />
    </Card>
  )
}
