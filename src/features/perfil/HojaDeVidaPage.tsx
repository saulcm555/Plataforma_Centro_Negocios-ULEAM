import { Download, Pencil } from 'lucide-react'
import { useState } from 'react'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { useDatos, type Candidato } from '@/data'
import { Encabezado } from '@/features/vacantes-empresa/Encabezado'
import { formatDate, formatFileSize } from '@/lib/format'
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  Checkbox,
  EmptyState,
  ErrorState,
  LoadingState,
  Select,
} from '@/ui'
import { HojaDeVida } from './HojaDeVida'
import { descargar, generarPdf } from './pdf'
import {
  candidatoDeUsuario,
  contenidoCv,
  nombreArchivoCv,
  progresoPerfil,
  SECCIONES_CV,
  type IdiomaCv,
  type SeccionCvId,
} from './perfil'
import styles from './perfil.module.css'

const MIGAS = [
  { label: 'Portal del candidato', to: PATHS.candidato.inicio },
  { label: 'Hoja de vida' },
]
const TITULO = 'Hoja de vida estandarizada'

type Resultado = { ok: true; detalle: string } | { ok: false }

function VistaHojaDeVida({ candidato, correo }: { candidato: Candidato; correo: string }) {
  const [secciones, setSecciones] = useState<SeccionCvId[]>(() => SECCIONES_CV.map((s) => s.id))
  const [idioma, setIdioma] = useState<IdiomaCv>('es')
  const [generando, setGenerando] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  const archivo = nombreArchivoCv(candidato)
  const faltantes = progresoPerfil(candidato).pasos.filter((p) => p.obligatorio && !p.completo)
  const cv = contenidoCv(candidato, correo, { secciones, idioma })

  async function descargarPdf() {
    setGenerando(true)
    setResultado(null)
    try {
      const { blob, paginas } = await generarPdf(cv, idioma)
      descargar(blob, archivo)
      setResultado({
        ok: true,
        detalle: `Versión del ${formatDate(new Date())} · ${paginas} ${paginas === 1 ? 'página' : 'páginas'} · ${formatFileSize(blob.size)}. Búscala en tus descargas como ${archivo}.`,
      })
    } catch (error) {
      console.error('[hoja de vida] No se pudo generar el PDF.', error)
      setResultado({ ok: false })
    } finally {
      setGenerando(false)
    }
  }

  const botonDescargar = (fullWidth: boolean) => (
    <Button
      onClick={descargarPdf}
      loading={generando}
      disabled={cv.secciones.length === 0}
      fullWidth={fullWidth}
      icon={<Download size={18} />}
    >
      Descargar PDF
    </Button>
  )

  return (
    <>
      <Encabezado
        migas={MIGAS}
        title={TITULO}
        description="Formato institucional ULEAM generado a partir de tu perfil. Actualiza tu perfil y vuelve a generarla."
        actions={
          <>
            <ButtonLink to={PATHS.candidato.perfil} variant="secondary" icon={<Pencil size={18} />}>
              Editar perfil
            </ButtonLink>
            {botonDescargar(false)}
          </>
        }
      />
      <div className={styles.columna}>
        {resultado?.ok && (
          <Alert tone="success" title="Hoja de vida generada" live>
            {resultado.detalle}
          </Alert>
        )}
        {resultado && !resultado.ok && (
          <Alert tone="danger" title="No pudimos generar el PDF" live>
            Revisa tu conexión y pulsa «Descargar PDF» otra vez.
          </Alert>
        )}
        {faltantes.length > 0 && (
          <Alert
            tone="warning"
            title="Faltan secciones obligatorias"
            actions={
              <ButtonLink to={PATHS.candidato.perfil} size="sm" variant="secondary">
                Completar perfil
              </ButtonLink>
            }
          >
            <p>Puedes descargarla, pero las empresas la verán incompleta:</p>
            <ul className={styles.faltantes}>
              {faltantes.map((p) => (
                <li key={p.id}>{`${p.titulo}: ${p.pendiente}.`}</li>
              ))}
            </ul>
          </Alert>
        )}
        <div className={styles.conLateral}>
          <section className={styles.visor} aria-label="Vista previa">
            <p className={styles.visorBarra}>
              <span>{archivo}</span>
              <span>Vista previa</span>
            </p>
            <div className={styles.visorHoja}>
              {cv.secciones.length > 0 ? (
                <HojaDeVida
                  candidato={candidato}
                  correo={correo}
                  secciones={secciones}
                  idioma={idioma}
                />
              ) : (
                <EmptyState
                  title="No hay secciones para mostrar"
                  description="Marca al menos una sección que tenga información."
                />
              )}
            </div>
          </section>
          <div className={styles.columna}>
            <Card as="section" title="Opciones de la hoja de vida">
              <fieldset className={styles.grupo}>
                <legend className={styles.leyenda}>Secciones incluidas</legend>
                {SECCIONES_CV.map(({ id, label }) => (
                  <Checkbox
                    key={id}
                    label={label}
                    checked={secciones.includes(id)}
                    onChange={(event) => {
                      setResultado(null)
                      setSecciones(
                        event.target.checked
                          ? [...secciones, id]
                          : secciones.filter((s) => s !== id),
                      )
                    }}
                  />
                ))}
              </fieldset>
              <Select
                label="Idioma del documento"
                hint="Cambia los títulos y niveles; lo que tú escribiste no se traduce."
                options={[
                  { value: 'es', label: 'Español' },
                  { value: 'en', label: 'Inglés' },
                ]}
                value={idioma}
                onChange={(event) => {
                  setResultado(null)
                  setIdioma(event.target.value === 'en' ? 'en' : 'es')
                }}
              />
              {botonDescargar(true)}
            </Card>
            <Alert title="Formato estandarizado">
              Todas las hojas de vida usan la misma estructura para facilitar la lectura de las
              empresas. No incluye cédula ni fecha de nacimiento.
            </Alert>
          </div>
        </div>
      </div>
    </>
  )
}

/** C3 – Hoja de vida estandarizada con descarga en PDF. */
export default function HojaDeVidaPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const { estado, datos, error, recargar } = useDatos(
    () => candidatoDeUsuario(usuarioId),
    [usuarioId],
  )
  if (estado === 'listo' && datos && user) {
    return <VistaHojaDeVida candidato={datos} correo={user.correo} />
  }
  return (
    <>
      <Encabezado migas={MIGAS} title={TITULO} />
      {estado === 'error' ? (
        <ErrorState
          title="No pudimos cargar tu hoja de vida"
          description={error ?? undefined}
          actions={<Button onClick={recargar}>Reintentar</Button>}
        />
      ) : (
        <LoadingState label="Cargando tu hoja de vida…" />
      )}
    </>
  )
}
