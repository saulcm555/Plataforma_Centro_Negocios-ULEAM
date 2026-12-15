import { RotateCcw, SearchX } from 'lucide-react'
import { useState } from 'react'
import { PATHS } from '@/app/paths'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SuccessState,
  useToast,
} from '@/ui'
import styles from './EstadosPage.module.css'

type DemoStatus = 'loading' | 'error' | 'empty' | 'success'

const SIMULATED_DELAY_MS = 1200

/**
 * E2 · Estados de interfaz (Parte 1). Guía viva para el equipo: muestra cómo se ve y se usa
 * cada estado (carga, vacío, error, éxito), las alertas, los toasts y las insignias de estado.
 */
export default function EstadosPage() {
  const { showToast } = useToast()
  const [status, setStatus] = useState<DemoStatus>('empty')

  function simulateRequest(result: Exclude<DemoStatus, 'loading'>) {
    setStatus('loading')
    window.setTimeout(() => setStatus(result), SIMULATED_DELAY_MS)
  }

  return (
    <div className={`container ${styles.page}`}>
      <PageHeader
        overline="Sistema de diseño · E2"
        title="Estados de interfaz"
        description="Referencia para el equipo: cada pantalla con datos debe resolver carga, vacío, error y éxito con estos componentes."
      />

      <div className={styles.grid}>
        <section className={styles.section} aria-labelledby="demo-title">
          <h2 id="demo-title" className={styles.sectionTitle}>
            Simulador de una consulta
          </h2>
          <p className={styles.sectionText}>
            Así debe comportarse una lista que carga datos: primero esqueletos, luego el resultado.
          </p>
          <div className={styles.row}>
            <Button variant="secondary" size="sm" onClick={() => simulateRequest('success')}>
              Simular éxito
            </Button>
            <Button variant="secondary" size="sm" onClick={() => simulateRequest('empty')}>
              Simular sin resultados
            </Button>
            <Button variant="secondary" size="sm" onClick={() => simulateRequest('error')}>
              Simular error
            </Button>
          </div>
          {status === 'loading' && <LoadingState label="Buscando vacantes…" />}
          {status === 'empty' && (
            <EmptyState
              icon={SearchX}
              title="No encontramos vacantes con esos filtros"
              description="Prueba con otra palabra clave o quita algunos filtros."
              actions={
                <Button variant="secondary" onClick={() => simulateRequest('success')}>
                  Limpiar filtros
                </Button>
              }
            />
          )}
          {status === 'error' && (
            <ErrorState
              title="No pudimos cargar las vacantes"
              description="Revisa tu conexión e inténtalo otra vez. Tus filtros se conservan."
              actions={
                <Button icon={<RotateCcw size={18} />} onClick={() => simulateRequest('success')}>
                  Reintentar
                </Button>
              }
            />
          )}
          {status === 'success' && (
            <SuccessState
              title="¡Postulación enviada!"
              description="La empresa revisará tu perfil. Puedes seguir el estado en «Mis postulaciones»."
              actions={
                <ButtonLink to={PATHS.candidato.postulaciones} variant="secondary">
                  Ver mis postulaciones
                </ButtonLink>
              }
            />
          )}
        </section>

        <section className={styles.section} aria-labelledby="alerts-title">
          <h2 id="alerts-title" className={styles.sectionTitle}>
            Alertas en la página
          </h2>
          <div className={styles.twoCols}>
            <Alert tone="info" title="Tu empresa está en verificación">
              El Centro de Negocios la revisará en máximo 48 horas laborables.
            </Alert>
            <Alert tone="success" title="Empresa aprobada">
              Ya puedes publicar vacantes y pasantías.
            </Alert>
            <Alert tone="warning" title="Perfil incompleto">
              Completa tus competencias para generar tu hoja de vida.
            </Alert>
            <Alert tone="danger" title="Solicitud rechazada">
              El RUC no coincide con el documento adjunto. Corrige y vuelve a enviar.
            </Alert>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="toast-title">
          <h2 id="toast-title" className={styles.sectionTitle}>
            Mensajes breves (toast)
          </h2>
          <p className={styles.sectionText}>
            Para confirmar acciones sin interrumpir; se anuncian al lector de pantalla.
          </p>
          <div className={styles.row}>
            <Button
              size="sm"
              onClick={() =>
                showToast({ title: 'Perfil guardado', message: 'Tus cambios se guardaron.' })
              }
            >
              Toast de éxito
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                showToast({
                  tone: 'danger',
                  title: 'No se pudo guardar',
                  message: 'Inténtalo nuevamente.',
                })
              }
            >
              Toast de error
            </Button>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="badges-title">
          <h2 id="badges-title" className={styles.sectionTitle}>
            Insignias de estado
          </h2>
          <p className={styles.sectionText}>
            El texto siempre nombra el estado; el color solo lo refuerza (WCAG 1.4.1).
          </p>
          <div className={styles.row}>
            <Badge tone="warning">Pendiente</Badge>
            <Badge tone="success">Aprobada</Badge>
            <Badge tone="danger">Rechazada</Badge>
            <Badge tone="info">En revisión</Badge>
            <Badge tone="warning">Entrevista</Badge>
            <Badge>Cerrada</Badge>
          </div>
        </section>
      </div>
    </div>
  )
}
