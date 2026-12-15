import { Download, Globe, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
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
  useToast,
} from '@/ui'
import { HojaDeVida } from './HojaDeVida'
import { descargar, generarPdf } from './pdf'
import {
  candidatoDeUsuario,
  codigoCv,
  contenidoCv,
  nombreArchivoCv,
  progresoPerfil,
  SECCIONES_CV,
  type ContenidoCv,
  type IdiomaCv,
  type SeccionCvId,
} from './perfil'
import styles from './perfil.module.css'

const MIGAS = [
  { label: 'Portal del candidato', to: PATHS.candidato.inicio },
  { label: 'Hoja de vida' },
]
const TITULO = 'Hoja de vida estandarizada'

/** PDF generado, asociado al contenido exacto (`clave`) que lo produjo. */
type Resultado = { clave: string; fecha: string; pdf: { blob: Blob; paginas: number } | null }

function VistaHojaDeVida({ candidato, correo }: { candidato: Candidato; correo: string }) {
  const [secciones, setSecciones] = useState<SeccionCvId[]>(() => SECCIONES_CV.map((s) => s.id))
  const [idioma, setIdioma] = useState<IdiomaCv>('es')
  const [conFoto, setConFoto] = useState(false)
  const [intento, setIntento] = useState(0)
  const { showToast } = useToast()
  const [resultado, setResultado] = useState<Resultado | null>(null)

  const archivo = nombreArchivoCv(candidato)
  const faltantes = progresoPerfil(candidato).pasos.filter((p) => p.obligatorio && !p.completo)
  const cv = contenidoCv(candidato, correo, { secciones, idioma, conFoto })

  // El PDF se regenera cuando cambia el contenido; así la descarga es inmediata.
  const clave = JSON.stringify(cv)
  useEffect(() => {
    let vigente = true
    const fecha = formatDate(new Date())
    generarPdf(JSON.parse(clave) as ContenidoCv, idioma)
      .then((pdf) => vigente && setResultado({ clave, fecha, pdf }))
      .catch((error: unknown) => {
        console.error('[hoja de vida] No se pudo generar el PDF.', error)
        if (vigente) setResultado({ clave, fecha, pdf: null })
      })
    return () => {
      vigente = false
    }
    // `intento` no se lee: vuelve a generar al pulsar "Reintentar".
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [clave, idioma, intento])

  const actual = resultado?.clave === clave ? resultado : null
  const pdf = actual?.pdf ?? null
  const hayContenido = cv.secciones.length > 0
  const paginas =
    hayContenido && pdf && `${pdf.paginas} ${pdf.paginas === 1 ? 'página' : 'páginas'}`

  function descargarPdf() {
    if (!pdf) return
    descargar(pdf.blob, archivo)
    showToast({ tone: 'success', title: 'Descarga iniciada', message: archivo })
  }

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      showToast({
        tone: 'success',
        title: 'Enlace copiado',
        message: 'Es simulado: solo abre tu hoja de vida en este navegador y con tu sesión.',
      })
    } catch {
      showToast({
        tone: 'danger',
        title: 'No pudimos copiar el enlace',
        message: 'Cópialo desde la barra de direcciones.',
      })
    }
  }

  const botonDescargar = (fullWidth: boolean) => (
    <Button
      onClick={descargarPdf}
      loading={hayContenido && !actual}
      disabled={!hayContenido || !pdf}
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
        {hayContenido && actual && pdf && (
          <Alert tone="success" title="Hoja de vida generada">
            {`Versión del ${actual.fecha} · ${paginas} · ${formatFileSize(pdf.blob.size)}. Código de verificación (simulado): ${codigoCv(candidato.id)}.`}
          </Alert>
        )}
        {actual && !pdf && (
          <Alert
            tone="danger"
            title="No pudimos generar el PDF"
            live
            actions={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setResultado(null)
                  setIntento(intento + 1)
                }}
              >
                Reintentar
              </Button>
            }
          >
            Revisa tu conexión e inténtalo otra vez.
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
              <span>
                {paginas ? `${paginas} · 100 %` : hayContenido && !actual && 'Generando…'}
              </span>
            </p>
            <div className={styles.visorHoja}>
              {hayContenido ? (
                <HojaDeVida
                  candidato={candidato}
                  correo={correo}
                  secciones={secciones}
                  idioma={idioma}
                  conFoto={conFoto}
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
                      setSecciones(
                        event.target.checked
                          ? [...secciones, id]
                          : secciones.filter((s) => s !== id),
                      )
                    }}
                  />
                ))}
                <Checkbox
                  label="Fotografía (opcional)"
                  hint={
                    candidato.foto ? undefined : 'Sube una foto en Editar perfil para incluirla.'
                  }
                  disabled={!candidato.foto}
                  checked={conFoto}
                  onChange={(event) => setConFoto(event.target.checked)}
                />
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
                  setIdioma(event.target.value === 'en' ? 'en' : 'es')
                }}
              />
              {botonDescargar(true)}
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                icon={<Globe size={18} />}
                onClick={copiarEnlace}
              >
                Copiar enlace para compartir
              </Button>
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
