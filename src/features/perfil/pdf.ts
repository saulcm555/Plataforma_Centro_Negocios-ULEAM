import { initialsOf } from '@/lib/format'
import type { ContenidoCv, IdiomaCv } from './perfil'

const MARGEN = 18
const ANCHO = 210 - MARGEN * 2
/** Última línea útil de la página A4 (297 mm); debajo va el pie. */
const FONDO = 276

/** Las fuentes estándar del PDF solo tienen caracteres latinos: quita emojis y otros símbolos. */
export function textoPdf(valor: string): string {
  return valor.normalize('NFC').replace(/[^\n -~ -ÿ–—‘’“”•…€]/gu, '')
}

/** Lee el color de tokens.css para que el PDF use la misma paleta que la pantalla. */
function color(token: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || '#000000'
}

/** Genera la hoja de vida como PDF con texto real: se puede seleccionar, buscar y leer en voz alta. */
export async function generarPdf(cv: ContenidoCv, idioma: IdiomaCv = 'es') {
  // jsPDF pesa bastante: solo se descarga al pedir el PDF.
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `${cv.encabezado} - ${cv.nombre}`, author: cv.nombre })
  doc.setLanguage(idioma === 'es' ? 'es-EC' : 'en-US')

  // Misma paleta que la vista previa (HojaDeVida.module.css).
  const azulOscuro = color('--brand-blue-800')
  const azul = color('--brand-blue-700')
  const azulClaro = color('--brand-blue-100')
  const negro = color('--neutral-900')
  const gris = color('--neutral-600')
  let y = 0

  function espacio(alto: number) {
    if (y + alto <= FONDO) return
    doc.addPage()
    y = MARGEN + 4
  }

  function fuente(tam: number, negrita: boolean, tinta: string) {
    doc
      .setFont('helvetica', negrita ? 'bold' : 'normal')
      .setFontSize(tam)
      .setTextColor(tinta)
  }

  function parrafo(
    texto: string,
    { x = MARGEN, ancho = ANCHO, tam = 10, negrita = false, tinta = negro } = {},
  ) {
    const alto = tam * 0.48
    fuente(tam, negrita, tinta)
    for (const linea of doc.splitTextToSize(textoPdf(texto), ancho) as string[]) {
      espacio(alto)
      doc.text(linea, x, y)
      y += alto
    }
  }

  /** «Etiqueta: valor» con la etiqueta en negrita, como en la vista previa. */
  function conEtiqueta(etiqueta: string, texto: string) {
    const tam = 10
    const alto = tam * 0.48
    const prefijo = `${textoPdf(etiqueta)}: `
    fuente(tam, false, gris)
    const lineas = doc.splitTextToSize(prefijo + textoPdf(texto), ANCHO) as string[]
    lineas.forEach((linea, index) => {
      espacio(alto)
      if (index === 0 && linea.startsWith(prefijo)) {
        fuente(tam, true, negro)
        doc.text(prefijo, MARGEN, y)
        const anchoPrefijo = doc.getTextWidth(prefijo)
        fuente(tam, false, gris)
        doc.text(linea.slice(prefijo.length), MARGEN + anchoPrefijo, y)
      } else {
        doc.text(linea, MARGEN, y)
      }
      y += alto
    })
  }

  // Encabezado: foto (o iniciales) en círculo con aro azul, y los datos a la derecha.
  const radio = 15
  const centro = { x: MARGEN + radio, y: 14 + radio }
  if (cv.foto) {
    doc.saveGraphicsState()
    doc.circle(centro.x, centro.y, radio, null).clip().discardPath()
    doc.addImage(cv.foto, 'JPEG', centro.x - radio, centro.y - radio, radio * 2, radio * 2)
    doc.restoreGraphicsState()
  } else {
    doc.setFillColor(color('--brand-blue-50')).circle(centro.x, centro.y, radio, 'F')
    fuente(20, true, azulOscuro)
    doc.text(textoPdf(initialsOf(cv.nombre)), centro.x, centro.y + 2.6, { align: 'center' })
  }
  doc.setDrawColor(azulOscuro).setLineWidth(0.9).circle(centro.x, centro.y, radio, 'S')

  const derecha = { x: MARGEN + radio * 2 + 8, ancho: ANCHO - radio * 2 - 8 }
  y = 21
  parrafo(cv.nombre.toUpperCase(), { ...derecha, tam: 18, negrita: true, tinta: azulOscuro })
  y += 1
  parrafo(cv.profesion.toUpperCase(), { ...derecha, tam: 9.5, negrita: true, tinta: azul })
  y += 1
  if (cv.ubicacion) parrafo(cv.ubicacion, { ...derecha, tam: 9.5, tinta: gris })
  parrafo(cv.contacto.join('  |  '), { ...derecha, tam: 9.5, tinta: gris })
  y = Math.max(y, centro.y + radio + 4) + 1
  doc
    .setDrawColor(azulOscuro)
    .setLineWidth(0.9)
    .line(MARGEN, y, 210 - MARGEN, y)
  y += 3

  for (const seccion of cv.secciones) {
    y += 5
    espacio(18) // El título nunca queda solo al final de la página.
    parrafo(seccion.titulo.toUpperCase(), { tam: 10.5, negrita: true, tinta: azulOscuro })
    doc
      .setDrawColor(azulClaro)
      .setLineWidth(0.3)
      .line(MARGEN, y - 3, 210 - MARGEN, y - 3)
    y += 1.5
    for (const bloque of seccion.bloques) {
      if (bloque.titulo || bloque.fecha) {
        espacio(10)
        if (bloque.fecha) {
          fuente(9, false, gris)
          doc.text(textoPdf(bloque.fecha), 210 - MARGEN, y, { align: 'right' })
        }
        const anchoFecha = bloque.fecha ? doc.getTextWidth(textoPdf(bloque.fecha)) + 6 : 0
        parrafo(bloque.titulo ?? '', { ancho: ANCHO - anchoFecha, negrita: true })
      }
      if (bloque.detalle) parrafo(bloque.detalle, { tam: 9.5, tinta: gris })
      if (bloque.texto) {
        if (bloque.etiqueta) conEtiqueta(bloque.etiqueta, bloque.texto)
        else parrafo(bloque.texto, { tinta: gris })
      }
      for (const punto of bloque.puntos ?? []) {
        espacio(5)
        fuente(10, false, gris)
        doc.text('•', MARGEN + 1, y)
        parrafo(punto, { x: MARGEN + 5, ancho: ANCHO - 5, tinta: gris })
      }
      y += 1.5
    }
  }

  const paginas = doc.getNumberOfPages()
  for (let pagina = 1; pagina <= paginas; pagina += 1) {
    doc.setPage(pagina)
    doc
      .setDrawColor(color('--color-border-default'))
      .setLineWidth(0.2)
      .line(MARGEN, 282, 210 - MARGEN, 282)
    fuente(8, false, gris)
    doc.text(textoPdf(`${cv.pie} · ${pagina} / ${paginas}`), MARGEN, 287)
    doc.text(textoPdf(cv.aviso), 210 - MARGEN, 287, { align: 'right' })
  }
  return { blob: doc.output('blob'), paginas }
}

export function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  // Se libera después de que el navegador empezó la descarga.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
