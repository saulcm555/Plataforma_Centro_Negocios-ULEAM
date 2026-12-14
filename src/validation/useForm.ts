import { useCallback, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import type { ResultadoValidacion } from './rules'

export type ReglasFormulario<V> = {
  [K in keyof V]?: (valor: V[K], valores: V) => ResultadoValidacion
}

export type ErroresFormulario<V> = Partial<Record<keyof V, string>>

interface OpcionesFormulario<V> {
  valoresIniciales: V
  reglas: ReglasFormulario<V>
}

type CampoTexto<V> = {
  [K in keyof V]: V[K] extends string ? K : never
}[keyof V]

type CampoBooleano<V> = {
  [K in keyof V]: V[K] extends boolean ? K : never
}[keyof V]

/**
 * Estado y validación de un formulario, con errores JUNTO AL CAMPO (criterio 4 y 6).
 *
 * - Valida un campo al salir de él (blur) y, si ya tenía error, mientras se corrige.
 * - Al enviar valida todo y lleva el foco al primer campo con error.
 *
 *   const form = useForm({
 *     valoresIniciales: { correo: '', acepto: false },
 *     reglas: { correo: validar.correo, acepto: (v) => validar.consentimiento(v) },
 *   })
 *   <form onSubmit={form.handleSubmit(async (valores) => { … })} noValidate>
 *     <TextField label="Correo" {...form.campo('correo')} />
 *     <Checkbox label="Acepto…" {...form.casilla('acepto')} />
 *     <Button type="submit" loading={form.enviando}>Enviar</Button>
 *   </form>
 */
export function useForm<V extends Record<string, unknown>>({
  valoresIniciales,
  reglas,
}: OpcionesFormulario<V>) {
  const [valores, setValores] = useState<V>(valoresIniciales)
  const [errores, setErrores] = useState<ErroresFormulario<V>>({})
  const [enviando, setEnviando] = useState(false)
  // Copia de los valores para leerlos en eventos asíncronos (se actualiza junto con el estado).
  const valoresRef = useRef(valoresIniciales)
  const inicialesRef = useRef(valoresIniciales)

  function errorDe(nombre: keyof V, todos: V): string | undefined {
    const regla = reglas[nombre]
    return regla?.(todos[nombre], todos) ?? undefined
  }

  const setError = useCallback((nombre: keyof V, mensaje: string | undefined) => {
    setErrores((previos) => {
      if (previos[nombre] === mensaje) return previos
      const siguientes = { ...previos }
      if (mensaje) siguientes[nombre] = mensaje
      else delete siguientes[nombre]
      return siguientes
    })
  }, [])

  function setValor<K extends keyof V>(nombre: K, valor: V[K]) {
    const siguientes = { ...valoresRef.current, [nombre]: valor }
    valoresRef.current = siguientes
    setValores(siguientes)
    // Si el campo ya mostraba un error, se revalida en vivo para que desaparezca al corregirlo.
    setErrores((previos) => {
      if (!previos[nombre]) return previos
      const mensaje = errorDe(nombre, siguientes)
      const nuevos = { ...previos }
      if (mensaje) nuevos[nombre] = mensaje
      else delete nuevos[nombre]
      return nuevos
    })
  }

  function validarCampo(nombre: keyof V): boolean {
    const mensaje = errorDe(nombre, valoresRef.current)
    setError(nombre, mensaje)
    return !mensaje
  }

  /** Valida todos los campos con regla; devuelve los errores encontrados. */
  function validarTodo(): ErroresFormulario<V> {
    const encontrados: ErroresFormulario<V> = {}
    for (const nombre of Object.keys(reglas) as (keyof V)[]) {
      const mensaje = errorDe(nombre, valoresRef.current)
      if (mensaje) encontrados[nombre] = mensaje
    }
    setErrores(encontrados)
    return encontrados
  }

  /** Props para TextField, Select o TextArea: `<TextField {...form.campo('correo')} />`. */
  function campo<K extends CampoTexto<V>>(nombre: K) {
    return {
      name: String(nombre),
      value: valores[nombre] as string,
      error: errores[nombre],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        setValor(nombre, event.target.value as V[K]),
      onBlur: () => {
        validarCampo(nombre)
      },
    }
  }

  /** Props para Checkbox: `<Checkbox {...form.casilla('acepto')} />`. */
  function casilla<K extends CampoBooleano<V>>(nombre: K) {
    return {
      name: String(nombre),
      checked: valores[nombre] as boolean,
      error: errores[nombre],
      onChange: (event: ChangeEvent<HTMLInputElement>) =>
        setValor(nombre, event.target.checked as V[K]),
    }
  }

  function enfocarPrimerError(form: HTMLFormElement, invalidos: Set<string>) {
    for (const elemento of Array.from(form.elements)) {
      const nombre = elemento.getAttribute('name')
      if (nombre && invalidos.has(nombre) && elemento instanceof HTMLElement) {
        elemento.focus()
        return
      }
    }
  }

  /**
   * Envuelve el `onSubmit`: valida todo, enfoca el primer error y, si no hay errores,
   * ejecuta `alEnviar` con `enviando = true` (para deshabilitar el botón).
   */
  function handleSubmit(alEnviar: (valores: V) => void | Promise<void>) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (enviando) return
      const form = event.currentTarget
      const encontrados = validarTodo()
      const invalidos = new Set(Object.keys(encontrados))
      if (invalidos.size > 0) {
        enfocarPrimerError(form, invalidos)
        return
      }
      setEnviando(true)
      try {
        await alEnviar(valoresRef.current)
      } finally {
        setEnviando(false)
      }
    }
  }

  const reset = useCallback((nuevos?: V) => {
    const base = nuevos ?? inicialesRef.current
    valoresRef.current = base
    setValores(base)
    setErrores({})
  }, [])

  return {
    valores,
    errores,
    enviando,
    setValor,
    /** Muestra un error que viene de fuera (p. ej. "este correo ya está registrado"). */
    setError,
    validarCampo,
    validarTodo,
    campo,
    casilla,
    handleSubmit,
    reset,
  }
}
