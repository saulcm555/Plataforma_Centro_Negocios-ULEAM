import { useState } from 'react'
import type { Empresa } from '@/data'
import { Alert, Button, Checkbox, RadioGroup, Select, TextArea, useToast } from '@/ui'
import { controles, decidirEmpresa, documentosCompletos, type Decision } from './verificacion'
import s from './admin.module.css'

const motivos = [
  'Documento ilegible o incompleto',
  'Datos del RUC inconsistentes',
  'Nombramiento no válido',
  'Otro',
]
const acciones: Decision[] = ['Aprobar', 'Rechazar', 'Devolver para cambios']

export function DecisionEmpresa({ empresa }: { empresa: Empresa }) {
  const [marcas, setMarcas] = useState(() => controles.map(() => false))
  const [decision, setDecision] = useState<Decision | null>(null)
  const [motivo, setMotivo] = useState('')
  const [nota, setNota] = useState('')
  const [intento, setIntento] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const { showToast } = useToast()
  const faltan = !documentosCompletos(empresa)
  const sinRevisar = marcas.slice(0, 3).includes(false)
  const explicar = decision !== null && decision !== 'Aprobar'
  const detalle = motivo === 'Otro' ? nota.trim() : [motivo, nota.trim()].filter(Boolean).join('. ')
  async function guardar(form: HTMLFormElement) {
    setIntento(true)
    setError('')
    if (!decision) {
      form.querySelector<HTMLInputElement>('input[type="radio"]:enabled')?.focus()
      return
    }
    if (explicar && (!motivo || !detalle)) {
      form.querySelector<HTMLElement>(!motivo ? 'select' : 'textarea')?.focus()
      return
    }
    if (!explicar && (faltan || sinRevisar)) {
      form.querySelector<HTMLInputElement>('input[type="checkbox"]:not(:checked)')?.focus()
      return
    }
    setOcupado(true)
    try {
      const resultado = await decidirEmpresa(empresa, decision, marcas, detalle)
      showToast({
        tone: 'success',
        title: resultado.devueltaParaCambios
          ? 'Solicitud devuelta para cambios'
          : resultado.estado === 'Aprobada'
            ? 'Empresa aprobada'
            : 'Solicitud rechazada',
        message: empresa.razonSocial,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la decisión.')
      setOcupado(false)
    }
  }
  return (
    <form
      className={s.formulario}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void guardar(e.currentTarget)
      }}
    >
      <div>
        <h3 className={s.subtitulo}>Lista de verificación</h3>
        {controles.map((texto, i) => (
          <Checkbox
            key={texto}
            label={texto}
            checked={marcas[i]}
            error={
              intento && decision === 'Aprobar' && i < 3 && !marcas[i]
                ? 'Confirma esta comprobación para aprobar.'
                : undefined
            }
            disabled={ocupado}
            onChange={() => setMarcas(marcas.map((v, j) => (j === i ? !v : v)))}
          />
        ))}
        {faltan && (
          <Alert tone="warning">
            Falta el RUC o el nombramiento. Solicita la corrección antes de aprobar.
          </Alert>
        )}
      </div>
      <RadioGroup
        legend="Decisión"
        name="decision"
        required
        orientation="horizontal"
        value={decision}
        options={acciones.map((value) => ({
          value,
          label: value,
          disabled: ocupado || (value === 'Aprobar' && faltan),
        }))}
        onChange={(v) => {
          setDecision(v)
          setIntento(false)
          setError('')
        }}
        error={intento && !decision ? 'Selecciona una decisión.' : undefined}
      />
      {explicar && (
        <>
          <Select
            label="Motivo"
            required
            value={motivo}
            placeholder="Selecciona un motivo"
            options={motivos.map((value) => ({ value, label: value }))}
            onChange={(e) => setMotivo(e.target.value)}
            onBlur={() => {
              if (!motivo) setIntento(true)
            }}
            disabled={ocupado}
            error={intento && !motivo ? 'Selecciona el motivo que verá la empresa.' : undefined}
          />
          <TextArea
            label="Observaciones para la empresa"
            required={motivo === 'Otro'}
            value={nota}
            rows={3}
            onChange={(e) => setNota(e.target.value)}
            onBlur={() => {
              if (motivo === 'Otro' && !nota.trim()) setIntento(true)
            }}
            disabled={ocupado}
            error={
              intento && motivo === 'Otro' && !nota.trim()
                ? 'Escribe el motivo de la decisión.'
                : undefined
            }
          />
        </>
      )}
      {error && (
        <Alert live tone="danger">
          {error}
        </Alert>
      )}
      <Button
        type="submit"
        variant={decision === 'Rechazar' ? 'danger' : 'primary'}
        loading={ocupado}
      >
        {decision === 'Aprobar'
          ? 'Aprobar empresa'
          : decision === 'Rechazar'
            ? 'Rechazar empresa'
            : decision
              ? 'Devolver solicitud'
              : 'Confirmar decisión'}
      </Button>
    </form>
  )
}
