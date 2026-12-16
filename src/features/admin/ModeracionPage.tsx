import { Check, Eye, Flag, Pencil } from 'lucide-react'
import { useId, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { useDatos, type Empresa, type Vacante } from '@/data'
import { formatDate, formatIsoDate, formatMoney, initialsOf } from '@/lib/format'
import { cx } from '@/lib/cx'
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Modal,
  PageHeader,
  Tabs,
  TextArea,
} from '@/ui'
import { puedePublicar } from '../empresa-registro/puedePublicar'
import { hoyLocal } from '../vacantes-candidato/catalogo'
import { EstadoConsulta } from './admin'
import { cargarModeracion, moderar, requiereRevision, type Accion } from './moderacion'
import s from './admin.module.css'

const etiquetas = {
  EnModeracion: 'En moderación',
  Publicada: 'Publicadas',
  Rechazada: 'Devueltas y rechazadas',
}
const mensajes = {
  Aprobar: 'Vacante aprobada',
  Rechazar: 'Vacante rechazada',
  'Devolver para cambios': 'Vacante devuelta para cambios',
  Marcar: 'Contenido marcado como inapropiado',
  Desmarcar: 'Marca retirada',
}

function Detalle({ vacante: v }: { vacante: Vacante }) {
  return (
    <div className={s.resumen}>
      <p>{v.descripcion}</p>
      <p>
        {v.tipo} · {v.area} · {v.modalidad} · {v.ubicacion}
      </p>
      <p>
        {v.salario === null
          ? 'Salario no informado'
          : formatMoney(v.salario) + (v.salarioMaximo ? ' – ' + formatMoney(v.salarioMaximo) : '')}
      </p>
      <p>
        Del {formatIsoDate(v.fechaPublicacion)} al {formatIsoDate(v.fechaCierre)}
      </p>
      <strong>Requisitos</strong>
      {v.requisitos.map((r, i) => (
        <p key={i}>{r}</p>
      ))}
      {v.competenciasRequeridas.map((c) => (
        <p key={c.nombre}>
          {c.nombre} · {c.nivel}
        </p>
      ))}
      {v.motivoRechazo && (
        <Alert
          tone="warning"
          title={v.devueltaParaCambios ? 'Cambios solicitados' : 'Motivo del rechazo'}
        >
          {v.motivoRechazo}
        </Alert>
      )}
    </div>
  )
}

function Revision({
  vacante: v,
  empresa,
  abierta,
  alternar,
  recargando,
  notificar,
}: {
  vacante: Vacante
  empresa?: Empresa
  abierta: boolean
  alternar: () => void
  recargando: boolean
  notificar: (titulo: string, vacante: string) => void
}) {
  const [mensaje, setMensaje] = useState('')
  const mensajeId = useId()
  const [detalle, setDetalle] = useState(false)
  const [error, setError] = useState('')
  const [errorCampo, setErrorCampo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const ocupado = guardando || recargando
  const alertas = v.requisitos.filter(requiereRevision).length
  const riesgo = v.marcadaInapropiada || alertas > 0
  const pendiente = v.estado === 'EnModeracion'
  const bloqueo = !puedePublicar(empresa)
    ? 'La empresa debe estar aprobada para publicar.'
    : v.fechaCierre < hoyLocal()
      ? 'La fecha de cierre ya pasó. Solicita una nueva fecha.'
      : v.marcadaInapropiada
        ? 'Retira la marca solo si confirmas que el contenido es adecuado.'
        : ''
  const nombre = empresa?.nombreComercial || empresa?.razonSocial || 'Empresa no disponible'
  async function ejecutar(accion: Accion) {
    setError('')
    if ((accion === 'Rechazar' || accion === 'Devolver para cambios') && !mensaje.trim()) {
      setErrorCampo('Escribe el motivo y explica a la empresa qué debe corregir.')
      document.getElementById(mensajeId)?.focus()
      return
    }
    setGuardando(true)
    try {
      await moderar(v, accion, mensaje)
      notificar(mensajes[accion], v.titulo)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la vacante.')
    } finally {
      setGuardando(false)
    }
  }
  const aprobar = (
    <Button
      size="sm"
      icon={<Check size={16} />}
      disabled={ocupado || !!bloqueo}
      onClick={() => void ejecutar('Aprobar')}
    >
      Aprobar
    </Button>
  )
  return (
    <Card compact={!abierta} className={abierta && riesgo ? s.riesgo : undefined}>
      <div className={s.vacante}>
        <div className={s.identidad}>
          {abierta && (
            <span aria-hidden="true" className={s.avatar}>
              {initialsOf(nombre)}
            </span>
          )}
          <div className={s.flex}>
            <h2>{v.titulo}</h2>
            <p>
              {nombre} · {v.ubicacion} · {v.modalidad} · Enviada el{' '}
              {formatDate(new Date(v.creadaEn))}
            </p>
          </div>
        </div>
        {pendiente ? (
          <Badge tone={riesgo ? 'danger' : bloqueo ? 'warning' : 'success'}>
            {v.marcadaInapropiada
              ? 'Inapropiada'
              : alertas
                ? 'Posible sesgo'
                : bloqueo
                  ? 'Revisar'
                  : 'Sin alertas'}
          </Badge>
        ) : (
          <Badge tone={v.estado === 'Publicada' ? 'success' : 'danger'}>
            {v.devueltaParaCambios ? 'Devuelta' : v.estado}
          </Badge>
        )}
        {!abierta && (
          <div className={s.botones}>
            <Button
              size="sm"
              variant="secondary"
              onClick={pendiente ? alternar : () => setDetalle(true)}
            >
              {pendiente ? 'Revisar' : 'Ver detalle'}
            </Button>
            {pendiente && !riesgo && !bloqueo && aprobar}
          </div>
        )}
      </div>
      {abierta && (
        <>
          {alertas > 0 && (
            <Alert
              tone="danger"
              title={
                alertas === 1
                  ? 'Se detectó un posible requisito discriminatorio'
                  : 'Se detectaron ' + alertas + ' posibles requisitos discriminatorios'
              }
            >
              La alerta es orientativa. Revisa si cada requisito es necesario para el puesto.
            </Alert>
          )}
          <div className={s.resumen}>
            <strong>Requisitos publicados por la empresa</strong>
            {v.requisitos.map((r, i) => (
              <p key={i} className={cx(s.criterio, requiereRevision(r) && s.alerta)}>
                {requiereRevision(r) ? <Flag size={16} aria-label="Revisar" /> : '•'}
                {r}
              </p>
            ))}
            {!v.requisitos.length && <p>Sin requisitos adicionales.</p>}
          </div>
          <Checkbox
            label="Marcar contenido inapropiado"
            checked={!!v.marcadaInapropiada}
            disabled={ocupado}
            onChange={() => void ejecutar(v.marcadaInapropiada ? 'Desmarcar' : 'Marcar')}
          />
          {bloqueo && <Alert tone="warning">{bloqueo}</Alert>}
          <TextArea
            id={mensajeId}
            label="Mensaje para la empresa"
            rows={2}
            hint="Obligatorio para rechazar o devolver para cambios."
            value={mensaje}
            onChange={(e) => {
              setMensaje(e.target.value)
              setErrorCampo('')
            }}
            error={errorCampo || undefined}
          />
          <div className={s.botones}>
            <Button variant="tertiary" icon={<Eye size={18} />} onClick={() => setDetalle(true)}>
              Ver vacante completa
            </Button>
            <Button variant="danger" disabled={ocupado} onClick={() => void ejecutar('Rechazar')}>
              Rechazar
            </Button>
            <Button
              variant={riesgo ? 'primary' : 'secondary'}
              icon={<Pencil size={16} />}
              disabled={ocupado}
              onClick={() => void ejecutar('Devolver para cambios')}
            >
              Devolver para cambios
            </Button>
            {!bloqueo && aprobar}
          </div>
        </>
      )}
      {error && (
        <Alert tone="danger" live>
          {error}
        </Alert>
      )}
      <Modal title={v.titulo} description={nombre} open={detalle} onClose={() => setDetalle(false)}>
        <Detalle vacante={v} />
      </Modal>
    </Card>
  )
}

export default function ModeracionPage() {
  const consulta = useDatos(cargarModeracion, [], { escuchar: ['vacantes', 'empresas'] })
  const [params] = useSearchParams()
  const [id, setId] = useState(params.get('id'))
  const [tab, setTab] = useState<keyof typeof etiquetas>('EnModeracion')
  const [aviso, setAviso] = useState<{ titulo: string; vacante: string } | null>(null)
  const datos = consulta.datos
  if (!datos || consulta.estado === 'error') return <EstadoConsulta consulta={consulta} />
  const lista = datos.vacantes.filter((v) => v.estado === tab)
  const seleccion = lista.find((v) => v.id === id) ?? lista[0]
  const contenido = lista.length ? (
    <div className={s.lista}>
      {lista.map((v) => (
        <Revision
          key={v.id}
          empresa={datos.empresas.get(v.empresaId)}
          vacante={v}
          abierta={tab === 'EnModeracion' && seleccion === v}
          alternar={() => setId(v.id)}
          recargando={consulta.estado === 'cargando'}
          notificar={(titulo, vacante) => setAviso({ titulo, vacante })}
        />
      ))}
    </div>
  ) : (
    <EmptyState title="No hay vacantes en esta sección" />
  )
  return (
    <div className={s.admin}>
      <PageHeader
        title="Moderación de vacantes"
        breadcrumbs={[
          { label: 'Administración', to: PATHS.admin.inicio },
          { label: 'Moderar vacantes' },
        ]}
        description="Revisa que cada vacante cumpla la normativa laboral y el principio de igualdad de oportunidades antes de publicarse."
      />
      <Tabs
        label="Estado de las vacantes"
        value={tab}
        onChange={(t) => {
          setTab(t)
          setAviso(null)
          setId(null)
        }}
        items={(['EnModeracion', 'Publicada', 'Rechazada'] as const).map((t) => ({
          id: t,
          label: etiquetas[t],
          count: datos.vacantes.filter((v) => v.estado === t).length,
          content: (
            <div className={s.lista}>
              {aviso && (
                <Alert
                  tone="success"
                  live
                  title={aviso.titulo}
                  actions={
                    <Button size="sm" variant="tertiary" onClick={() => setAviso(null)}>
                      Cerrar aviso
                    </Button>
                  }
                >
                  {aviso.vacante}
                </Alert>
              )}
              {contenido}
            </div>
          ),
        }))}
      />
    </div>
  )
}
