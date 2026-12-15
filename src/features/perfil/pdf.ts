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

async function cargarLogo(): Promise<HTMLImageElement | null> {
  const imagen = new Image()
  imagen.src = `${import.meta.env.BASE_URL}brand/logo-uleam.png`
  try {
    await imagen.decode()
    return imagen
  } catch {
    return null // El PDF sigue siendo válido sin el logo.
  }
}

/** Genera la hoja de vida como PDF con texto real: se puede seleccionar, buscar y leer en voz alta. */
export async function generarPdf(cv: ContenidoCv, idioma: IdiomaCv = 'es') {
  // jsPDF pesa bastante: solo se descarga al pedir el PDF.
  const [{ jsPDF }, logo] = await Promise.all([import('jspdf'), cargarLogo()])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `${cv.encabezado} - ${cv.nombre}`, author: cv.nombre })
  doc.setLanguage(idioma === 'es' ? 'es-EC' : 'en-US')

  const rojo = color('--brand-red-700')
  const negro = color('--neutral-900')
  const gris = color('--neutral-600')
  let y = 0

  function espacio(alto: number) {
    if (y + alto <= FONDO) return
    doc.addPage()
    y = MARGEN + 4
  }

  function parrafo(
    texto: string,
    { x = MARGEN, ancho = ANCHO, tam = 10, negrita = false, tinta = negro } = {},
  ) {
    const alto = tam * 0.48
    doc
      .setFont('helvetica', negrita ? 'bold' : 'normal')
      .setFontSize(tam)
      .setTextColor(tinta)
    for (const linea of doc.splitTextToSize(textoPdf(texto), ancho) as string[]) {
      espacio(alto)
      doc.text(linea, x, y)
      y += alto
    }
  }

  // Encabezado institucional
  if (logo) doc.addImage(logo, 'PNG', MARGEN, 10, 42, 14, undefined, 'FAST')
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(rojo)
  doc.text(textoPdf(cv.encabezado.toUpperCase()), 210 - MARGEN, 16, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(gris)
  doc.text(textoPdf(cv.origen), 210 - MARGEN, 21, { align: 'right' })
  doc.setDrawColor(color('--color-action-primary')).setLineWidth(0.7).line(0, 29, 210, 29)

  // Identificación
  if (cv.foto) {
    doc.addImage(cv.foto, 'JPEG', MARGEN, 36, 18, 18)
  } else {
    doc.setFillColor(color('--brand-red-100')).circle(MARGEN + 9, 45, 9, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(rojo)
    doc.text(textoPdf(initialsOf(cv.nombre)), MARGEN + 9, 46.7, { align: 'center' })
  }
  y = 43
  const derecha = { x: MARGEN + 24, ancho: ANCHO - 24, negrita: true }
  parrafo(cv.nombre, { ...derecha, tam: 17 })
  parrafo(cv.profesion, { ...derecha, tam: 10.5, tinta: rojo })
  y = Math.max(y, 56) + 4
  parrafo(cv.contacto.join('   ·   '), { tam: 9.5, tinta: gris })

  for (const seccion of cv.secciones) {
    y += 5
    espacio(18) // El título nunca queda solo al final de la página.
    doc.setFillColor(color('--brand-lime-500')).rect(MARGEN, y - 3.4, 0.9, 4.4, 'F')
    parrafo(seccion.titulo.toUpperCase(), { x: MARGEN + 3, negrita: true })
    y += 1.5
    for (const bloque of seccion.bloques) {
      if (bloque.titulo) {
        espacio(10)
        parrafo(bloque.titulo, { negrita: true })
      }
      if (bloque.detalle) parrafo(bloque.detalle, { tam: 9.5, tinta: gris })
      if (bloque.texto) parrafo(bloque.texto)
      y += 1.5
    }
  }

  const paginas = doc.getNumberOfPages()
  for (let pagina = 1; pagina <= paginas; pagina += 1) {
    doc.setPage(pagina)
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(gris)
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
