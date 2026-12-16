export const MARKETING_PAGES = {
  '/como-vender-recargas': {
    label: 'Cómo vender recargas',
    title: 'Cómo vender recargas electrónicas en mi tienda | TeLoRecargo',
    description: 'Guía para tiendas en México. Aprende a elegir proveedor, preparar tu saldo, vender tiempo aire o paquetes y comprobar cada operación con TeLoRecargo.',
    eyebrow: 'GUÍA PARA TIENDAS EN MÉXICO',
    heading: 'Cómo vender recargas electrónicas en mi tienda',
    image: '/og/como-vender-recargas.png',
  },
  '/': { label: 'Inicio', title: 'Recargas y paquetes para tu negocio | TeLoRecargo', description: 'Haz más con tu negocio. Vende recargas y paquetes, comparte comprobantes y administra tus ventas desde una sola plataforma con TeLoRecargo.', eyebrow: 'HECHO PARA TU NEGOCIO', heading: 'Tu negocio, siempre conectado.', image: '/og/inicio.png' },
  '/servicios': { label: 'Servicios', title: 'Servicios de recargas, paquetes y control de ventas | TeLoRecargo', description: 'Conoce las herramientas de TeLoRecargo: recargas de tiempo aire, paquetes, tickets digitales, contactos, historial de ventas e integraciones por sistema.', eyebrow: 'MÁS PARA OFRECER', heading: 'Cada servicio suma a tu negocio.', image: '/og/servicios.png' },
  '/como-funciona': { label: 'Cómo funciona', title: 'Cómo empezar a vender recargas y paquetes | TeLoRecargo', description: 'Conoce cómo utilizar TeLoRecargo: accede a tu cuenta, agrega saldo, elige el servicio, confirma los datos y consulta el comprobante de tu recarga.', eyebrow: 'DEL PRIMER PASO A TU PRIMERA RECARGA', heading: 'Empieza con claridad. Opera con confianza.', image: '/og/como-funciona.png' },
  '/nosotros': { label: 'Nosotros', title: 'Tecnología cercana para tu negocio | TeLoRecargo', description: 'Conoce TeLoRecargo, una plataforma para negocios que venden recargas y paquetes en México. Herramientas claras, control de ventas y atención cercana.', eyebrow: 'DE ESTE LADO DEL MOSTRADOR', heading: 'La tecnología al ritmo de tu negocio.', image: '/og/nosotros.png' },
  '/preguntas-frecuentes': { label: 'Preguntas frecuentes', title: 'Preguntas frecuentes sobre recargas y paquetes | TeLoRecargo', description: 'Resuelve tus dudas sobre cuentas, saldo, recargas, paquetes, comprobantes y tokens de integración en TeLoRecargo.', eyebrow: 'RESPUESTAS SIN VUELTAS', heading: 'Lo que necesitas saber, aquí.', image: '/og/preguntas-frecuentes.png' },
  '/contacto': { label: 'Contacto', title: 'Contacto y atención para tu negocio | TeLoRecargo', description: 'Contacta a TeLoRecargo por WhatsApp, correo o formulario. Recibe orientación para empezar a vender recargas y paquetes o resolver dudas de tu cuenta.', eyebrow: 'HABLEMOS DE TU NEGOCIO', heading: 'Una buena conexión empieza conversando.', image: '/og/contacto.png' },
};
export const MARKETING_LINKS = ['/', '/servicios', '/como-funciona', '/paquetes/', '/nosotros'];
export const CONTACT = { email: 'contacto@tecnologiasadministrativas.com', phone: '+52 744 218 8925', phoneHref: 'tel:+527442188925', whatsapp: 'https://wa.me/527442188925', address: 'C. 24 202, Las Cruces, 39770, Acapulco de Juárez, Guerrero.' };
export const SERVICES = [
  { icon: 'phone', title: 'Tiempo aire', text: 'Ofrece recargas de las compañías disponibles y confirma cada operación desde tu cuenta.', tag: 'PARA EL DÍA A DÍA', link: '/iniciar-sesion', cta: 'Entrar a mi cuenta' },
  { icon: 'wifi', title: 'Paquetes y servicios', text: 'Consulta beneficios, precios y vigencias. Comparte una ficha pública para que tus clientes elijan.', tag: 'MÁS OPCIONES', link: '/paquetes/', cta: 'Explorar paquetes' },
  { icon: 'receipt', title: 'Comprobantes digitales', text: 'Consulta el resultado de tus recargas y las opciones para imprimir, descargar o compartir su comprobante.', tag: 'CADA VENTA, EN ORDEN', link: '/como-funciona', cta: 'Conocer el proceso' },
  { icon: 'users', title: 'Contactos frecuentes', text: 'Guarda los contactos de tus clientes para encontrarlos al preparar una nueva recarga.', tag: 'ATENCIÓN MÁS ÁGIL', link: '/iniciar-sesion', cta: 'Administrar contactos' },
  { icon: 'chart', title: 'Historial de ventas', text: 'Revisa tus operaciones y utiliza los filtros disponibles para dar seguimiento a tus ventas.', tag: 'EL CONTROL ES TUYO', link: '/iniciar-sesion', cta: 'Consultar mis ventas' },
  { icon: 'code', title: 'Integraciones por sistema', text: 'Administra tokens independientes para ClicMenu, MiTiendaEnLineaMx y TAEConta, con el saldo de tu cuenta.', tag: 'CONECTA TU OPERACIÓN', link: '/preguntas-frecuentes#integraciones', cta: 'Ver cómo se conectan' },
];
export const STEPS = [
  { title: 'Accede a tu cuenta', text: 'Entra a TeLoRecargo desde tu navegador. Si aún no tienes cuenta, utiliza la opción de registro disponible al iniciar sesión.', detail: 'Tu punto de partida, en el celular o la computadora.', icon: 'users' },
  { title: 'Prepara tu saldo', text: 'Consulta las opciones de carga de saldo dentro de tu cuenta y sigue las instrucciones que aparecen en el panel.', detail: 'Revisa los datos de pago antes de realizar un depósito.', icon: 'wallet' },
  { title: 'Elige y confirma', text: 'Selecciona la compañía y el servicio. Comprueba el número, el paquete y el monto antes de confirmar la operación.', detail: 'Una última revisión hace la diferencia.', icon: 'phone' },
  { title: 'Consulta el resultado', text: 'Verifica el estado de la recarga y las opciones de su comprobante. Tus operaciones quedan disponibles en el historial.', detail: 'El seguimiento continúa después de la venta.', icon: 'receipt' },
];
export const FAQS = [
  { group: 'antes-de-empezar', question: '¿Qué es TeLoRecargo?', answer: 'Es una plataforma para vender recargas electrónicas y paquetes, administrar contactos y consultar el historial de operaciones desde una misma cuenta.' },
  { group: 'antes-de-empezar', question: '¿Necesito instalar una aplicación?', answer: 'No. Puedes utilizar la plataforma desde el navegador de tu celular o computadora.' },
  { group: 'antes-de-empezar', question: '¿Cómo puedo empezar?', answer: 'Entra en Mi cuenta y utiliza la opción de registro si aún no tienes acceso. Después consulta las instrucciones para preparar tu saldo y realizar operaciones.' },
  { group: 'antes-de-empezar', question: '¿Dónde consulto los paquetes disponibles?', answer: 'En el catálogo público de Paquetes. Cada ficha incluye descripción, precio de catálogo y vigencia, y se puede compartir sin iniciar sesión. Confirma disponibilidad y condiciones con tu proveedor.' },
  { group: 'operacion', question: '¿Cómo agrego saldo a mi cuenta?', answer: 'Consulta la sección de carga de saldo dentro de tu cuenta y sigue las instrucciones vigentes. Confirma los datos que aparecen en el panel antes de realizar un pago.' },
  { group: 'operacion', question: '¿Qué debo revisar antes de confirmar una recarga?', answer: 'Verifica la compañía, el número de teléfono, el paquete o monto seleccionado y el saldo disponible. Consulta el resultado de la operación antes de volver a intentarla.' },
  { group: 'operacion', question: '¿Puedo compartir un comprobante?', answer: 'Al consultar una recarga, revisa las opciones disponibles de su comprobante para imprimirlo, descargarlo o compartirlo. Puedes dar seguimiento a tus operaciones desde Ventas.' },
  { group: 'operacion', question: '¿Qué hago si tengo un problema con una operación?', answer: 'Revisa su estado y su referencia en el historial. Contacta al equipo por los canales de Contacto e indica la referencia para facilitar la revisión. No compartas tu contraseña ni tus claves de integración.' },
  { group: 'integraciones', question: '¿Puedo conectar más de un sistema?', answer: 'Sí. Tu cuenta puede tener un token para ClicMenu, otro para MiTiendaEnLineaMx y otro para TAEConta. Se administran por separado y comparten el saldo y el historial de tu cuenta.' },
  { group: 'integraciones', question: '¿Los tokens tienen vencimiento?', answer: 'Los tokens externos no vencen. Puedes consultar, regenerar o eliminar el de cada sistema desde Tokens. Regenerar invalida únicamente la clave anterior de ese sistema.' },
  { group: 'integraciones', question: '¿Dónde debo guardar una clave de integración?', answer: 'En el servidor de tu integración. No la incluyas en código público del navegador y no la compartas en mensajes o capturas.' },
];
