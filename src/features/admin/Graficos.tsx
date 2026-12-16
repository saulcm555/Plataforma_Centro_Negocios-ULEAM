import { useState } from 'react'
import { Button, Card, DataTable } from '@/ui'
import type { Resumen } from './indicadores'
import s from './admin.module.css'

export function Graficos({
  resumen: r,
  mostrarDetalle = false,
}: {
  resumen: Resumen
  mostrarDetalle?: boolean
}) {
  const [tabla, setTabla] = useState(false)
  const max = Math.max(1, ...r.serie.map((m) => m.total))
  return (
    <div className={s.graficos}>
      <Card
        title="Postulaciones por mes"
        subtitle={'Total del período: ' + r.total + ' postulaciones'}
        actions={
          <Button variant="tertiary" size="sm" onClick={() => setTabla(!tabla)}>
            {tabla ? 'Ver gráfico' : 'Ver tabla de datos'}
          </Button>
        }
      >
        {tabla ? (
          <DataTable
            caption="Postulaciones por mes"
            hideCaption
            columns={[
              { key: 'mes', header: 'Mes', render: (m) => m.mes },
              { key: 'total', header: 'Postulaciones', render: (m) => m.total, align: 'end' },
            ]}
            rows={r.serie}
            getRowKey={(m) => m.mes}
          />
        ) : r.total ? (
          <div className={s.barras}>
            {r.serie.map((m) => (
              <div className={s.barra} key={m.mes} aria-label={m.mes + ' · ' + m.total} role="img">
                {m.total}
                <span style={{ height: 'calc(var(--alto-grafico) * ' + m.total / max + ')' }} />
                <small>{m.mes.split(' ')[0]}</small>
              </div>
            ))}
          </div>
        ) : (
          <p>No hay postulaciones para los filtros seleccionados.</p>
        )}
        <p>Datos ficticios. El mes actual incluye los registros hasta hoy.</p>
      </Card>
      <Card
        title="Inserción laboral por carrera"
        subtitle="Porcentaje de postulantes seleccionados para empleo o pasantía"
      >
        {r.insercion.map((g) => (
          <div key={g.nombre}>
            <div className={s.carrera}>
              <span>{g.nombre}</span>
              <strong>{g.porcentaje} %</strong>
            </div>
            <div className={s.medidor}>
              <div style={{ width: g.porcentaje + '%' }} />
            </div>
            {mostrarDetalle && (
              <p className={s.datosCarrera}>
                Postulaciones: {g.postulaciones} · Postulantes: {g.total} · Seleccionados:{' '}
                {g.seleccionados}
              </p>
            )}
          </div>
        ))}
        {!r.insercion.length && <p>Sin postulantes para esta selección.</p>}
      </Card>
    </div>
  )
}
