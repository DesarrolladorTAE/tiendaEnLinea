import { DESKTOP_PROJECT_PATH, PROJECTS_PATH } from "../projects/projectCatalog.mjs";

export const SITE_URL = "https://mitiendaenlineamx.com.mx";
export const SITE_NAME = "Mi Tienda en Línea MX";
export const LANDING_PAGES = {
  [PROJECTS_PATH]: {
    title: "Proyectos de residencia profesional | Mi Tienda en Línea MX",
    description: "Consulta el catálogo de residencias profesionales de Mi Tienda en Línea MX y conoce sus proyectos tecnológicos, alcances y datos de asignación.",
  },
  [DESKTOP_PROJECT_PATH]: {
    title: "MTELMX Desktop | Punto de venta sin conexión para Windows",
    description: "Explora el proyecto MTELMX Desktop para Windows. Conoce cómo se propone registrar ventas sin internet y sincronizarlas al recuperar la conexión.",
  },
  "/": { title: "Tienda en línea y POS en la nube | Mi Tienda en Línea MX", description: "Vende por internet y administra ventas, inventarios y sucursales desde una sola plataforma para negocios en México. Conoce Mi Tienda en Línea MX." },
  "/platform": { title: "Ventas, inventario y POS | Mi Tienda en Línea MX", description: "Conoce la plataforma de Mi Tienda en Línea MX: punto de venta, tienda en línea, inventarios y sucursales conectados para administrar tu negocio." },
  "/features": { title: "Características de la plataforma | Mi Tienda en Línea MX", description: "Explora las características públicas de Mi Tienda en Línea MX y conoce sus herramientas para vender por internet y administrar tu negocio." },
  "/services": { title: "Planes de tienda en línea y POS | Mi Tienda en Línea MX", description: "Consulta los planes disponibles de Mi Tienda en Línea MX. Compara las opciones publicadas y contacta al equipo para elegir la adecuada para tu negocio." },
  "/contact": { title: "Contacto y asesoría | Mi Tienda en Línea MX", description: "Contacta al equipo de Mi Tienda en Línea MX para recibir asesoría sobre la plataforma, planes e implementación de tu tienda en línea." },
  "/blogs": { title: "Blog de ventas y comercio en línea | Mi Tienda en Línea MX", description: "Consulta las publicaciones de Mi Tienda en Línea MX sobre negocios, ventas y tiendas en línea. Encuentra información y novedades de la plataforma." },
  "/login-register": { robotsIndex: false, title: "Iniciar sesión y crear cuenta | Mi Tienda en Línea MX", description: "Inicia sesión en Mi Tienda en Línea MX o crea tu cuenta desde la página de registro. Accede con tus credenciales o consulta los planes antes de comenzar." },
};
export function landingMetadata(pathname) {
  const path = pathname.replace(/\/+$/, "").toLowerCase() || "/";
  const page = LANDING_PAGES[path];
  return page ? { ...page, path, url: `${SITE_URL}${path}` } : null;
}
export function landingStructuredData(page) {
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: `${SITE_URL}/`, logo: `${SITE_URL}/assets/logoc.png` },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: `${SITE_URL}/`, inLanguage: "es-MX", publisher: { "@id": `${SITE_URL}/#organization` } },
    { "@type": page.path === "/contact" ? "ContactPage" : "WebPage", "@id": `${page.url}#webpage`, url: page.url, name: page.title, description: page.description, inLanguage: "es-MX", isPartOf: { "@id": `${SITE_URL}/#website` } },
  ] };
}
