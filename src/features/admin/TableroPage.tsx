import {
  BriefcaseBusiness,
  Clock,
  Download,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useMatch } from 'react-router'
import { PATHS } from '@/app/paths'
import { useDatos } from '@/data'
import { formatDate } from '@/lib/format'
import { Badge, Button, Card, Modal, PageHeader, Select } from '@/ui'
import { EstadoConsulta, Plazo } from './admin'
import { useAhora } from './useAhora'
import { Graficos } from './Graficos'
import { exportarReporte } from './exportar'
import { cargarTablero, indicadores } from './indicadores'
import s from './admin.module.css'

function Indicador({
  icon: Icon,
  titulo,
  valor,
  detalle,
  tono,
}: {
  icon: LucideIcon
  titulo: string
  valor: number
  detalle: string
  tono?: string
}) {
  return (
    <Card compact>
      <div className={s.etiqueta}>
        <Icon size={20} aria-hidden="true" />
        {titulo}
      </div>
      <strong className={s.valor}>{valor.toLocaleString('es-EC')}</strong>
      <span className={tono}>{detalle}</span>
    </Card>
  )
}

export default function TableroPage() {
  const consulta = useDatos(cargarTablero, [], {
    escuchar: ['usuarios', 'empresas', 'vacantes', 'postulaciones', 'candidatos'],
  })
  const [meses, setMeses] = useState(6)
  const [carrera, setCarrera] = useState('')
  const [verTodo, setVerTodo] = useState(false)
  const reportes = !!useMatch(PATHS.admin.reportes)
  const ahora = useAhora()
  if (!consulta.datos || consulta.estado === 'error') return <EstadoConsulta consulta={consulta} />
  const r = indicadores(consulta.datos, ahora, meses, carrera)
  const periodo = formatDate(r.inicio) + ' – ' + formatDate(ahora)
  const tareas = (todas: boolean) => (
    <div>
      {(todas ? r.pendientes : r.pendientes.slice(0, 2)).map((e) => (
        <Link
          key={e.id}
          className={s.fila}
          to={PATHS.admin.empresas + '?id=' + encodeURIComponent(e.id)}
        >
          <span>Verificar · {e.nombreComercial || e.razonSocial}</span>
          <Plazo envio={e.fechaEnvio} ahora={ahora} />
        </Link>
      ))}
      {(todas ? r.moderacion : r.moderacion.slice(0, 2)).map((v) => (
        <Link
          key={v.id}
          className={s.fila}
          to={PATHS.admin.vacantes + '?id=' + encodeURIComponent(v.id)}
        >
          <span>Moderar · {v.titulo}</span>
          <Badge tone={v.marcadaInapropiada ? 'danger' : 'info'}>Revisar</Badge>
        </Link>
      ))}
      {!r.pendientes.length && !r.moderacion.length && <p>No hay solicitudes pendientes.</p>}
    </div>
  )
  return (
    <div className={s.admin}>
      <PageHeader
        title={reportes ? 'Reportes por carrera' : 'Tablero de indicadores'}
        breadcrumbs={
          reportes
            ? [{ label: 'Tablero', to: PATHS.admin.inicio }, { label: 'Reportes por carrera' }]
            : [{ label: 'Administración' }, { label: 'Tablero' }]
        }
        description={'Resumen del núcleo de empleo · ' + periodo}
        actions={
          <div className={s.filtros}>
            <Select
              label="Período"
              options={[1, 3, 6, 12].map((n) => ({
                value: String(n),
                label: n === 1 ? 'Este mes' : 'Últimos ' + n + ' meses',
              }))}
              value={meses}
              onChange={(e) => setMeses(Number(e.target.value))}
            />
            <Select
              label="Carrera"
              placeholder="Todas las carreras"
              value={carrera}
              options={r.carreras.map((c) => ({ value: c, label: c }))}
              onChange={(e) => setCarrera(e.target.value)}
            />
            <Button
              variant="secondary"
              icon={<Download size={18} />}
              onClick={() => exportarReporte(r, periodo, carrera)}
            >
              Exportar reporte
            </Button>
          </div>
        }
      />
      {reportes ? (
        <Graficos resumen={r} mostrarDetalle />
      ) : (
        <div className={s.bloques}>
          <div className={s.cifras}>
            <Indicador
              icon={Users}
              titulo="Usuarios registrados"
              valor={r.usuarios}
              detalle={r.altas + ' altas en el período'}
              tono={s.exito}
            />
            <Indicador
              icon={ShieldCheck}
              titulo="Empresas aprobadas"
              valor={r.aprobadas}
              detalle={r.nuevas + ' nuevas en el período'}
              tono={s.exito}
            />
            <Indicador
              icon={Clock}
              titulo="Verificaciones pendientes"
              valor={r.pendientes.length}
              detalle={r.urgentes + ' vencidas o por vencer en 12 h'}
              tono={s.aviso}
            />
            <Indicador
              icon={BriefcaseBusiness}
              titulo="Vacantes activas"
              valor={r.activas}
              detalle={r.moderacion.length + ' en moderación'}
            />
          </div>
          <Graficos resumen={r} />
          <div className={s.inferior}>
            <Card title="Tiempo de verificación de empresas">
              {r.promedio === null ? (
                <p>Sin aprobaciones en este período.</p>
              ) : (
                <>
                  <p>
                    <strong className={s.valor}>{r.promedio} h</strong> promedio · meta ≤ 48 h
                    laborables
                  </p>
                  <progress
                    value={r.cumplimiento ?? 0}
                    max={100}
                    aria-label="Porcentaje dentro del plazo"
                  />
                  <strong className={s.exito}>
                    {r.cumplimiento} % de empresas verificadas dentro del plazo
                  </strong>
                </>
              )}
            </Card>
            <Card
              title="Requiere atención"
              actions={
                <Button variant="tertiary" size="sm" onClick={() => setVerTodo(true)}>
                  Ver todo
                </Button>
              }
            >
              {tareas(false)}
              <Modal
                title="Empresas y vacantes pendientes"
                open={verTodo}
                onClose={() => setVerTodo(false)}
              >
                {tareas(true)}
              </Modal>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
