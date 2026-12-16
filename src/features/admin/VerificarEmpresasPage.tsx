import { Download, Eye, FileText, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import {
  empresasRepo,
  useDatos,
  type DocumentoEmpresa,
  type Empresa,
  type EstadoEmpresa,
} from '@/data'
import { formatDate, formatFileSize } from '@/lib/format'
import { Badge, Button, Card, DataTable, EmptyState, Modal, PageHeader, Tabs } from '@/ui'
import { EstadoConsulta, Plazo } from './admin'
import { useAhora } from './useAhora'
import { descargarCsv } from './exportar'
import { pendientesPorPlazo } from './indicadores'
import { calcularFechaLimite } from '../empresa-registro/plazo'
import s from './admin.module.css'
import { DecisionEmpresa } from './DecisionEmpresa'

const etiquetas = { Pendiente: 'Pendientes', Aprobada: 'Aprobadas', Rechazada: 'Rechazadas' }
const documentos = {
  ruc: 'Certificado RUC',
  nombramiento: 'Nombramiento del representante',
  logo: 'Logotipo',
}
/** Lleva la ficha a la vista, le pasa el foco y la hace destellar para señalar el cambio. */
function mostrarFicha(ficha: HTMLElement) {
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ficha.scrollIntoView?.({ behavior: reducir ? 'auto' : 'smooth', block: 'nearest' })
  ficha.focus({ preventScroll: true })
  ficha.classList.remove(s.destello ?? '')
  void ficha.offsetWidth // Reinicia la animación si se elige otra empresa enseguida.
  ficha.classList.add(s.destello ?? '')
}

function fecha(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(+date)
    ? 'Sin fecha'
    : formatDate(date) +
        ' ' +
        date.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false })
}
function Ficha({ empresa: e, cerrar }: { empresa: Empresa; cerrar: () => void }) {
  const [doc, setDoc] = useState<DocumentoEmpresa | null>(null)
  const limite = calcularFechaLimite(e.fechaEnvio)
  return (
    <Card
      as="section"
      className={s.ficha}
      title="Revisión de empresa"
      actions={
        <Button variant="tertiary" aria-label="Cerrar revisión" onClick={cerrar}>
          <X size={20} />
        </Button>
      }
    >
      <div className={s.resumen}>
        <strong>{e.razonSocial}</strong>
        <p>
          RUC {e.ruc} · {e.ciudad} · {e.sector}
        </p>
        <p>
          {e.contactoNombre} · {e.contactoCelular}
        </p>
        <p>{e.contactoCorreo}</p>
        <p>{e.sitioWeb}</p>
        {limite && e.estado === 'Pendiente' && <p>Plazo hasta el {fecha(limite.toISOString())}</p>}
      </div>
      <div>
        <h3 className={s.subtitulo}>Documentos</h3>
        {e.documentos.map((d) => (
          <div key={d.tipo} className={s.fila}>
            <FileText size={18} aria-hidden="true" />
            <span className={s.flex}>
              {d.archivoNombre} · {formatFileSize(d.tamanoBytes)}
            </span>
            <Button
              variant="tertiary"
              size="sm"
              icon={<Eye size={16} />}
              aria-label={'Ver ' + documentos[d.tipo]}
              onClick={() => setDoc(d)}
            >
              Ver
            </Button>
          </div>
        ))}
        {!e.documentos.length && <p>Sin documentos adjuntos.</p>}
      </div>
      <Modal
        open={!!doc}
        title={doc ? documentos[doc.tipo] : 'Documento'}
        onClose={() => setDoc(null)}
      >
        {doc && (
          <div className={s.resumen}>
            <strong>{doc.archivoNombre}</strong>
            <p>
              {formatFileSize(doc.tamanoBytes)} · {e.razonSocial}
            </p>
            <p>El prototipo conserva únicamente los datos del archivo simulado.</p>
          </div>
        )}
      </Modal>
      {e.estado === 'Pendiente' ? (
        <DecisionEmpresa empresa={e} />
      ) : (
        <div>
          <strong>{e.devueltaParaCambios ? 'Devuelta para cambios' : e.estado}</strong>
          {e.fechaRevision && <p>Revisada el {fecha(e.fechaRevision)}</p>}
          <p>{e.motivoRechazo}</p>
        </div>
      )}
    </Card>
  )
}

export default function VerificarEmpresasPage() {
  const consulta = useDatos(() => empresasRepo.list(), [], { escuchar: ['empresas'] })
  const [params] = useSearchParams()
  const [id, setId] = useState<string | null>(params.get('id'))
  const [tab, setTab] = useState<EstadoEmpresa>('Pendiente')
  const ahora = useAhora()
  // La ficha solo se lleva a la vista cuando la persona elige una empresa, no al abrir la página.
  const fichaRef = useRef<HTMLDivElement>(null)
  const elegidaConClic = useRef(false)
  useEffect(() => {
    if (!elegidaConClic.current || !fichaRef.current) return
    elegidaConClic.current = false
    mostrarFicha(fichaRef.current)
    // `id` no se lee: marca el momento en que ya se pintó la ficha de la empresa elegida.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [id])

  function elegir(empresaId: string) {
    elegidaConClic.current = true
    setId(empresaId)
  }
  if (!consulta.datos || consulta.estado === 'error') return <EstadoConsulta consulta={consulta} />
  const empresas = consulta.datos
  const grupos = {
    Pendiente: pendientesPorPlazo(empresas),
    Aprobada: empresas.filter((e) => e.estado === 'Aprobada'),
    Rechazada: empresas.filter((e) => e.estado === 'Rechazada'),
  }
  const filas = grupos[tab]
  const actual = id === '' ? undefined : (filas.find((e) => e.id === id) ?? filas[0])
  function exportar() {
    descargarCsv('empresas-' + tab, [
      ['Empresa', 'RUC', 'Envío', 'Estado', 'Fecha límite', 'Revisión', 'Motivo'],
      ...filas.map((e) => [
        e.razonSocial,
        e.ruc,
        fecha(e.fechaEnvio),
        e.devueltaParaCambios ? 'Devuelta para cambios' : e.estado,
        calcularFechaLimite(e.fechaEnvio)?.toLocaleString('es-EC') ?? '',
        e.fechaRevision ? fecha(e.fechaRevision) : '',
        e.motivoRechazo ?? '',
      ]),
    ])
  }
  const contenido = filas.length ? (
    <div className={actual ? s.cola : undefined}>
      <div className={s.tabla}>
        <DataTable
          caption={'Empresas ' + etiquetas[tab].toLowerCase()}
          hideCaption
          rows={filas}
          getRowKey={(e) => e.id}
          onRowClick={(e) => elegir(e.id)}
          columns={[
            {
              key: 'empresa',
              header: 'Empresa',
              render: (e) => (
                <>
                  <Button
                    variant="tertiary"
                    className={s.nombre}
                    aria-pressed={actual?.id === e.id}
                    onClick={() => elegir(e.id)}
                  >
                    {e.razonSocial}
                  </Button>
                  <p>{e.sector}</p>
                </>
              ),
            },
            { key: 'ruc', header: 'RUC', render: (e) => e.ruc },
            { key: 'fecha', header: 'Envío', render: (e) => fecha(e.fechaEnvio) },
            {
              key: 'plazo',
              header: tab === 'Pendiente' ? 'Plazo' : 'Resultado',
              render: (e) =>
                e.estado === 'Pendiente' ? (
                  <Plazo envio={e.fechaEnvio} ahora={ahora} />
                ) : (
                  <Badge tone={e.estado === 'Aprobada' ? 'success' : 'danger'}>
                    {e.devueltaParaCambios ? 'Devuelta' : e.estado}
                  </Badge>
                ),
            },
          ]}
        />
      </div>
      {actual && (
        <div ref={fichaRef} tabIndex={-1} className={s.fichaContenedor}>
          <Ficha key={actual.id + actual.fechaEnvio} empresa={actual} cerrar={() => setId('')} />
        </div>
      )}
    </div>
  ) : (
    <EmptyState title={'No hay empresas ' + etiquetas[tab].toLowerCase()} />
  )
  return (
    <div className={s.admin}>
      <PageHeader
        title="Verificación de empresas"
        breadcrumbs={[
          { label: 'Administración', to: PATHS.admin.inicio },
          { label: 'Verificar empresas' },
        ]}
        description="Plazo máximo de respuesta de 48 horas laborables desde el envío (SOP, fase 4)."
        actions={
          <Button
            variant="secondary"
            icon={<Download size={18} />}
            onClick={exportar}
            disabled={!filas.length}
          >
            Exportar
          </Button>
        }
      />
      <Tabs
        label="Estado de verificación"
        value={tab}
        onChange={(t) => {
          setTab(t)
          setId(null)
        }}
        items={(['Pendiente', 'Aprobada', 'Rechazada'] as const).map((t) => ({
          id: t,
          label: etiquetas[t],
          count: grupos[t].length,
          content: contenido,
        }))}
      />
    </div>
  )
}
