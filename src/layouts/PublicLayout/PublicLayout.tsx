import { Outlet, ScrollRestoration } from 'react-router'
import { MAIN_ID } from '../shared/routeMeta'
import { SkipLink } from '../shared/SkipLink'
import { Footer } from './Footer'
import { Navbar } from './Navbar'
import styles from './PublicLayout.module.css'

/** Plantilla de las páginas públicas: barra institucional, navegación, contenido y pie. */
export function PublicLayout() {
  return (
    <div className={styles.page}>
      <SkipLink targetId={MAIN_ID} />
      <div className={styles.topbar}>
        <div className={`container ${styles.topbarInner}`}>
          <span>Universidad Laica Eloy Alfaro de Manabí · Centro de Negocios</span>
          <span>Servicios básicos gratuitos para graduados ULEAM</span>
        </div>
      </div>
      <Navbar />
      <main id={MAIN_ID} tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  )
}
