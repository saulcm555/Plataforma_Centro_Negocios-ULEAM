import { describe, expect, it } from 'vitest'
import {
  archivo,
  celular,
  cedula,
  codigoVerificacion,
  confirmarContrasena,
  consentimiento,
  contrasena,
  correo,
  digitoVerificadorCedula,
  fecha,
  fortalezaContrasena,
  MB,
  monto,
  parseFecha,
  parseMonto,
  rangoFechas,
  rangoMontos,
  requerido,
  ruc,
  url,
} from './rules'

describe('requerido', () => {
  it('acepta texto y rechaza vacío o solo espacios', () => {
    expect(requerido('Ana')).toBeNull()
    expect(requerido('   ', 'tus nombres')).toBe('Completa tus nombres; es obligatorio.')
    expect(requerido(undefined)).not.toBeNull()
  })
})

describe('cedula (módulo 10)', () => {
  it.each(['1305123455', '1312345679', '1710034065', '0926687856'])('acepta %s', (valor) => {
    expect(cedula(valor)).toBeNull()
  })

  it('calcula el dígito verificador', () => {
    expect(digitoVerificadorCedula('130512345')).toBe(5)
  })

  it.each([
    ['', 'Escribe tu número de cédula'],
    ['13051234', 'debe tener 10 dígitos'],
    ['13051234a5', 'solo lleva números'],
    ['2505123455', 'código de provincia'],
    ['1395123455', 'tercer dígito'],
    ['1305123454', 'dígito verificador'],
  ])('rechaza "%s"', (valor, mensaje) => {
    expect(cedula(valor)).toContain(mensaje)
  })
})

describe('ruc', () => {
  it.each(['1391712345001', '1305123455001', '1760001550001'])('acepta %s', (valor) => {
    expect(ruc(valor)).toBeNull()
  })

  it.each([
    ['', 'Escribe el RUC'],
    ['139171234500', 'debe tener 13 dígitos'],
    ['13917123450O1', 'solo lleva números'],
    ['9991712345001', 'provincia'],
    ['1381712345001', 'tercer dígito'],
    ['1391712345002', 'termina en 001'],
  ])('rechaza "%s"', (valor, mensaje) => {
    expect(ruc(valor)).toContain(mensaje)
  })
})

describe('correo', () => {
  it.each(['candidato@demo.ec', 'maria.zambrano+uleam@live.uleam.edu.ec'])('acepta %s', (valor) => {
    expect(correo(valor)).toBeNull()
  })

  it.each([
    ['', 'Escribe tu correo'],
    ['Candidato@Demo.ec', 'minúsculas'],
    ['candidato demo@demo.ec', 'espacios'],
    ['candidato@demo', 'formato'],
    ['candidato.demo.ec', 'formato'],
    [`${'a'.repeat(115)}@demo.ec`, 'máximo 120'],
  ])('rechaza "%s"', (valor, mensaje) => {
    expect(correo(valor)).toContain(mensaje)
  })
})

describe('celular', () => {
  it('acepta 10 dígitos que empiezan con 09', () => {
    expect(celular('0991234567')).toBeNull()
  })

  it.each([
    ['', 'Escribe tu número'],
    ['0891234567', 'empezar con 09'],
    ['099123456', '10 dígitos'],
    ['+593991234567', 'solo lleva números'],
    ['099 123 4567', 'solo lleva números'],
  ])('rechaza "%s"', (valor, mensaje) => {
    expect(celular(valor)).toContain(mensaje)
  })
})

describe('contrasena', () => {
  it('acepta una contraseña segura', () => {
    expect(contrasena('Demo#2026uleam')).toBeNull()
  })

  it('explica qué requisitos faltan', () => {
    const error = contrasena('abc')
    expect(error).toContain('al menos 10 caracteres')
    expect(error).toContain('una letra mayúscula')
    expect(error).toContain('un número')
    expect(error).toContain('un símbolo')
    expect(error).not.toContain('minúscula')
  })

  it('rechaza vacía y con espacios', () => {
    expect(contrasena('')).toBe('Crea una contraseña.')
    expect(contrasena('Demo# 2026uleam')).toContain('espacios')
  })

  it('calcula la fortaleza', () => {
    expect(fortalezaContrasena('').nivel).toBe('vacia')
    expect(fortalezaContrasena('abc').nivel).toBe('debil')
    expect(fortalezaContrasena('Abcdefghij1').nivel).toBe('media')
    expect(fortalezaContrasena('Demo#2026uleam')).toEqual({ nivel: 'fuerte', cumplidos: 5 })
  })

  it('confirma que ambas contraseñas coinciden', () => {
    expect(confirmarContrasena('Demo#2026uleam', 'Demo#2026uleam')).toBeNull()
    expect(confirmarContrasena('Demo#2026Uleam', 'Demo#2026uleam')).toContain('no coinciden')
  })
})

describe('fecha y rangoFechas', () => {
  const hoy = new Date(2026, 11, 13)

  it('interpreta dd/mm/aaaa y aaaa-mm-dd', () => {
    expect(parseFecha('18/04/2003')).toEqual(new Date(2003, 3, 18))
    expect(parseFecha('2003-04-18')).toEqual(new Date(2003, 3, 18))
    expect(parseFecha('31/02/2024')).toBeNull()
  })

  it('acepta fechas reales, incluido el 29/02 de un año bisiesto', () => {
    expect(fecha('18/04/2003')).toBeNull()
    expect(fecha('29/02/2024')).toBeNull()
  })

  it.each([
    ['', 'formato dd/mm/aaaa'],
    ['2003/04/18', 'formato dd/mm/aaaa'],
    ['18-04-2003', 'formato dd/mm/aaaa'],
    ['31/02/2024', 'no existe'],
    ['29/02/2023', 'no existe'],
  ])('rechaza "%s"', (valor, mensaje) => {
    expect(fecha(valor)).toContain(mensaje)
  })

  it('aplica las opciones noFutura, noPasada y edadMinima', () => {
    expect(fecha('14/12/2026', { noFutura: true, hoy })).toContain('posterior a hoy')
    expect(fecha('13/12/2026', { noFutura: true, hoy })).toBeNull()
    expect(fecha('12/12/2026', { noPasada: true, hoy })).toContain('anterior a hoy')
    expect(fecha('01/01/2015', { edadMinima: 16, hoy })).toContain('al menos 16 años')
    expect(fecha('13/12/2010', { edadMinima: 16, hoy })).toBeNull()
  })

  it('exige inicio ≤ fin', () => {
    expect(rangoFechas('01/05/2025', '31/08/2025')).toBeNull()
    expect(rangoFechas('01/05/2025', '01/05/2025')).toBeNull()
    expect(rangoFechas('31/08/2025', '01/05/2025')).toContain('igual o posterior')
    expect(rangoFechas('01/05/2025', '')).toContain('Fecha de fin')
    expect(rangoFechas('01/05/2025', '', { finOpcional: true })).toBeNull()
    expect(rangoFechas('35/05/2025', '01/06/2025')).toContain('Fecha de inicio')
  })
})

describe('monto', () => {
  it.each(['850', '850.5', '850.50', '850,50', '0.01'])('acepta %s', (valor) => {
    expect(monto(valor)).toBeNull()
  })

  it('convierte el texto a número', () => {
    expect(parseMonto('850,50')).toBe(850.5)
    expect(parseMonto('$850')).toBeNull()
  })

  it.each([
    ['', 'Escribe el monto'],
    ['-100', 'positivo'],
    ['0', 'mayor que 0'],
    ['850.505', 'máximo 2 decimales'],
    ['$850', 'sin el símbolo $'],
    ['1.250,00', 'sin el símbolo $ ni separadores'],
    ['abc', 'solo números'],
  ])('rechaza "%s"', (valor, mensaje) => {
    expect(monto(valor)).toContain(mensaje)
  })

  it('respeta mínimo y máximo', () => {
    expect(monto('300', { minimo: 460 })).toContain('mínimo es 460.00')
    expect(monto('9000', { maximo: 5000 })).toContain('máximo es 5000.00')
  })

  it('valida el rango salarial de los filtros', () => {
    expect(rangoMontos('', '')).toBeNull()
    expect(rangoMontos('500', '')).toBeNull()
    expect(rangoMontos('500', '1000')).toBeNull()
    expect(rangoMontos('1000', '500')).toContain('no puede ser mayor')
    expect(rangoMontos('-5', '')).toContain('Salario mínimo')
  })
})

describe('archivo', () => {
  const pdf = (size: number, name = 'ruc.pdf', type = 'application/pdf') => ({ name, size, type })

  it('acepta PDF hasta 5 MB e imágenes JPG/PNG hasta 2 MB', () => {
    expect(archivo(pdf(5 * MB), 'pdf')).toBeNull()
    expect(archivo({ name: 'logo.PNG', size: 2 * MB, type: 'image/png' }, 'imagen')).toBeNull()
    expect(archivo({ name: 'logo.jpeg', size: 1000, type: 'image/jpeg' }, 'imagen')).toBeNull()
  })

  it('rechaza tamaño excedido, tipo incorrecto, vacío o ausente', () => {
    expect(archivo(pdf(5 * MB + 1), 'pdf')).toContain('el máximo es 5 MB')
    expect(archivo({ name: 'logo.png', size: 3 * MB, type: 'image/png' }, 'imagen')).toContain(
      'el máximo es 2 MB',
    )
    expect(archivo(pdf(1000, 'cv.docx', 'application/msword'), 'pdf')).toContain(
      'no es un archivo PDF',
    )
    expect(archivo(pdf(1000, 'falso.pdf', 'image/png'), 'pdf')).toContain('no es un archivo PDF')
    expect(archivo({ name: 'logo.gif', size: 1000, type: 'image/gif' }, 'imagen')).toContain(
      'JPG o PNG',
    )
    expect(archivo(pdf(0), 'pdf')).toContain('está vacío')
    expect(archivo(null, 'pdf')).toContain('Adjunta un archivo PDF')
  })
})

describe('url', () => {
  it.each(['https://tecnopacifico.example.com', 'https://uleam.edu.ec/empleo'])(
    'acepta %s',
    (valor) => {
      expect(url(valor)).toBeNull()
    },
  )

  it.each([
    ['', 'Escribe la dirección'],
    ['http://miempresa.ec', 'https://'],
    ['www.miempresa.ec', 'https://'],
    ['https://miempresa', 'dominio'],
    ['https://mi empresa.ec', 'espacios'],
  ])('rechaza "%s"', (valor, mensaje) => {
    expect(url(valor)).toContain(mensaje)
  })
})

describe('consentimiento', () => {
  it('solo es válido si se marcó activamente', () => {
    expect(consentimiento(true)).toBeNull()
    expect(consentimiento(false)).toContain('marca la casilla')
    expect(consentimiento(false, 'Acepta la política de privacidad.')).toBe(
      'Acepta la política de privacidad.',
    )
  })
})

describe('codigoVerificacion', () => {
  it('exige 6 dígitos', () => {
    expect(codigoVerificacion('123456')).toBeNull()
    expect(codigoVerificacion('')).toContain('6 dígitos')
    expect(codigoVerificacion('1234')).toContain('escribiste 4')
    expect(codigoVerificacion('12a456')).toContain('solo tiene números')
  })
})
