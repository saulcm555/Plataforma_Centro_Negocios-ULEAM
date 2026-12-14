import { FileText, Upload, X } from 'lucide-react'
import { useId, useState, type DragEvent } from 'react'
import { cx } from '@/lib/cx'
import { formatFileSize } from '@/lib/format'
import fieldStyles from '../Field/Field.module.css'
import { describedBy } from '../Field/fieldIds'
import { FieldShell } from '../Field/FieldShell'
import styles from './FileInput.module.css'

export interface FileInputProps {
  label: string
  /** Tipos aceptados, p. ej. "application/pdf" o ".jpg,.jpeg,.png". */
  accept: string
  /** Texto de ayuda con formatos y tamaño, p. ej. "PDF, máximo 5 MB". */
  hint: string
  files: readonly File[]
  onFilesChange: (files: File[]) => void
  multiple?: boolean
  required?: boolean
  /** La validación (tipo y tamaño, Anexo A.1) la hace `src/validation` (Parte 2); aquí solo se muestra. */
  error?: string
}

/** Selector de archivos con arrastrar y soltar, lista de archivos y opción de quitar. */
export function FileInput({
  label,
  accept,
  hint,
  files,
  onFilesChange,
  multiple = false,
  required,
  error,
}: FileInputProps) {
  const inputId = useId()
  const [dragging, setDragging] = useState(false)

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    const incoming = Array.from(list)
    onFilesChange(multiple ? [...files, ...incoming] : incoming.slice(0, 1))
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    addFiles(event.dataTransfer.files)
  }

  return (
    <FieldShell id={inputId} label={label} hint={hint} error={error} required={required}>
      {/* Arrastrar y soltar es una mejora para ratón; con teclado se usa el <input> interno. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <label
        htmlFor={inputId}
        className={cx(
          styles.dropzone,
          dragging && styles.dragging,
          Boolean(error) && styles.invalid,
        )}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <Upload className={styles.icon} size={28} aria-hidden="true" />
        <span className={styles.primary}>Selecciona {multiple ? 'archivos' : 'un archivo'}</span>
        <span className={styles.secondary}>o arrástralo aquí</span>
        <input
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          required={required && files.length === 0}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, hint, error)}
          className={cx('visually-hidden', fieldStyles.input)}
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = '' // permite volver a elegir el mismo archivo
          }}
        />
      </label>
      {files.length > 0 && (
        <ul className={styles.files} aria-label="Archivos seleccionados">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className={styles.file}>
              <FileText size={18} aria-hidden="true" />
              <span className={styles.fileName}>{file.name}</span>
              <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
              <button
                type="button"
                className={styles.remove}
                aria-label={`Quitar ${file.name}`}
                onClick={() => onFilesChange(files.filter((_, i) => i !== index))}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </FieldShell>
  )
}
