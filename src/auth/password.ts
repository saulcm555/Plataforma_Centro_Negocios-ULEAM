/**
 * HASH SIMULADO de contraseñas (Parte 2).
 *
 * ⚠️ Solo para el prototipo: FNV-1a no es un algoritmo seguro para contraseñas.
 * En un sistema real se usaría bcrypt/Argon2 en el servidor. Aquí sirve para no guardar
 * las contraseñas de prueba en texto plano dentro de localStorage ni de las semillas.
 */

function fnv1a(texto: string, semilla: number): string {
  let hash = semilla >>> 0
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/** Hash de 64 bits (dos pasadas FNV-1a de 32 bits) con el id del usuario como "sal". */
export function hashContrasena(contrasena: string, sal: string): string {
  const base = `${sal}:${contrasena}`
  const invertida = Array.from(base).reverse().join('')
  return `fnv1a$${fnv1a(base, 0x811c9dc5)}${fnv1a(invertida, 0x9e3779b9)}`
}

export function verificarContrasena(contrasena: string, sal: string, hash: string): boolean {
  return hashContrasena(contrasena, sal) === hash
}
