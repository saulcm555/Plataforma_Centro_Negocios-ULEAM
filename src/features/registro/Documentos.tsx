import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { Alert, ButtonLink, Card, PageHeader } from '@/ui'
import { titulos, versionDocumento, type Documento } from './versionDocumento'
import styles from './Documentos.module.css'

function Terminos() {
  return (
    <>
      <h3>Uso de la bolsa de empleo</h3>
      <p>
        Como estudiante o graduado puedes crear un perfil, explorar vacantes y simular
        postulaciones. Los servicios básicos son gratuitos para graduados. Las empresas requieren
        verificación para publicar ofertas.
      </p>
      <h3>Tu cuenta</h3>
      <p>
        Usa una sola cuenta por cédula y correo. Elige una contraseña de prueba que no uses en otros
        sitios. Para activar la cuenta, introduce el código que aparece en la pantalla de
        verificación.
      </p>
      <h3>Uso responsable</h3>
      <p>
        Respeta la identidad de otras personas. Evita publicar información real, contenido
        discriminatorio u ofertas engañosas. Las vacantes son ejemplos y una postulación no genera
        una relación laboral.
      </p>
      <h3>Aceptación</h3>
      <p>
        Para crear tu cuenta debes aceptar estos términos y autorizar el tratamiento de los datos de
        prueba. El registro conserva el texto de cada aceptación, su versión y la fecha. Las alertas
        de vacantes son opcionales.
      </p>
    </>
  )
}

function Privacidad() {
  return (
    <>
      <h3>Datos y finalidad</h3>
      <p>
        En esta simulación, el Centro de Negocios de la ULEAM representa al responsable del
        tratamiento. Con tu autorización, el prototipo usa los nombres, apellidos, cédula, fecha de
        nacimiento, celular, condición académica y carrera que ingresas para identificar tu perfil y
        evitar registros duplicados.
      </p>
      <p>
        El correo y el resumen de la contraseña permiten simular el acceso. Guardamos también tus
        aceptaciones y su fecha. Si no autorizas este uso, puedes seguir consultando las páginas
        públicas sin crear una cuenta.
      </p>
      <h3>Acceso y conservación</h3>
      <p>
        Los datos se guardan en este navegador y pueden quedar al alcance de quienes usen el mismo
        dispositivo. El registro no envía correos ni comparte tu perfil con empresas reales. La
        preferencia de alertas es opcional. Para compartir tu hoja de vida al postular se solicita
        una autorización aparte.
      </p>
      <p>
        Los datos permanecen hasta que borres los datos del sitio o uses «Restablecer datos de
        demostración» en la pantalla de inicio de sesión. Esa opción elimina todas las cuentas y
        actividades creadas en este navegador y recupera los ejemplos iniciales.
      </p>
      <h3>Tus derechos</h3>
      <p>
        La Ley Orgánica de Protección de Datos Personales (LOPDP) reconoce derechos como acceder a
        tus datos, rectificarlos, pedir su eliminación y oponerte a su uso. Puedes retirar tu
        consentimiento. En esta demostración puedes abandonar el registro antes de enviarlo o borrar
        los datos locales después.
      </p>
      <p>
        Consulta la{' '}
        <a
          href="https://www.spdp.gob.ec/docs/proteccion-de-datos-personales/cuales-son-mis-derechos/"
          target="_blank"
          rel="noopener noreferrer"
        >
          guía de derechos de la Superintendencia de Protección de Datos Personales
        </a>{' '}
        para conocer su alcance en Ecuador.
      </p>
    </>
  )
}

export function ContenidoLegal({ tipo }: { tipo: Documento }) {
  return (
    <div className={styles.texto}>
      <Alert title="Simulación académica">
        Usa solo datos ficticios. Este documento es un ejemplo para el prototipo y carece de validez
        institucional.
      </Alert>
      {tipo === 'terminos' ? <Terminos /> : <Privacidad />}
    </div>
  )
}

export function PaginaLegal({ tipo }: { tipo: Documento }) {
  const otro = tipo === 'terminos' ? 'privacidad' : 'terminos'
  return (
    <div className={`container ${styles.pagina}`}>
      <PageHeader title={titulos[tipo]} description={versionDocumento(tipo)} />
      <Card as="article">
        <h2 className="visually-hidden">Condiciones del prototipo</h2>
        <ContenidoLegal tipo={tipo} />
        <div className={styles.acciones}>
          <Link to={PATHS[otro]}>{titulos[otro]}</Link>
          <ButtonLink variant="secondary" to={PATHS.registro}>
            Crear cuenta
          </ButtonLink>
        </div>
      </Card>
    </div>
  )
}
