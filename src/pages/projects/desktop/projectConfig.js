import {
  LuMonitor as Monitor,
  LuNetwork as Network,
  LuWifiOff as WifiOff,
  LuBlocks as Blocks,
  LuRefreshCw as RefreshCw,
  LuCloudUpload as CloudUpload,
  LuShieldCheck as ShieldCheck,
  LuTrendingUp as TrendingUp,
  LuStore as Store,
  LuBoxes as Boxes,
  LuScale as Scale,
  LuFileText as FileText,
  LuWallet as Wallet,
  LuGift as Gift,
  LuDatabase as Database,
  LuCloud as Cloud,
  LuPackage as Package,
  LuClipboardList as ClipboardList,
  LuCodeXml as Code2,
  LuPanelsTopLeft as PanelsTopLeft,
  LuFlaskConical as FlaskConical,
  LuPlug as Plug,
  LuGitBranch as GitBranch,
  LuGithub as Github,
  LuUtensils as Utensils,
  LuWrench as Wrench,
  LuCross as Cross,
  LuCalendarDays as CalendarDays,
  LuCalendarCheck as CalendarCheck,
  LuChartNoAxesCombined as ChartNoAxesCombined,
  LuUsers as Users,
  LuFactory as Factory,
  LuCalculator as Calculator,
  LuServer as Server,
  LuBraces as Braces
} from "react-icons/lu";

export const navigation = [
  { href: "#proyecto", label: "Proyecto", Icon: Monitor },
  { href: "#arquitectura", label: "Arquitectura", Icon: Network },
  { href: "#demostraciones", label: "Demostraciones", Icon: FlaskConical },
  { href: "#metodologia", label: "Scrum", Icon: RefreshCw },
  { href: "#alcance", label: "Alcance", Icon: ClipboardList },
];

export const featureIcons = [Monitor, Network, WifiOff, Blocks, RefreshCw, CloudUpload];
export const objectiveIcons = [ClipboardList, Network, PanelsTopLeft, FlaskConical];
export const pillarDetails = [
  [Store, "Conserva el flujo de ventas ante interrupciones de conexión."],
  [WifiOff, "Trabaja localmente mientras esté vigente la autorización."],
  [Plug, "Incorpora capacidades mediante contratos de extensión."],
  [Blocks, "Organiza las funciones como módulos administrables."],
  [TrendingUp, "Amplía las capacidades de forma gradual."],
  [ShieldCheck, "Valida licencias, permisos y firmas de paquetes."],
  [Database, "Actualiza componentes y datos mediante versiones y migraciones."],
];

export const architectureIcons = [Cloud, Network, Blocks, Database];
export const architectureDetails = [
  [
    "Expone servicios y contratos para el cliente Windows.",
    "Conserva los datos consolidados de la plataforma.",
    "Distribuye paquetes versionados con acceso autorizado.",
    "Administra licencias y permisos de uso.",
    "Publica las versiones compatibles para cada componente.",
    "Recibe operaciones pendientes y devuelve confirmaciones.",
  ],
  [
    "Carga los módulos y proporciona sus servicios compartidos.",
    "Establece la identidad y el contexto del usuario.",
    "Controla el registro, activación y actualización de módulos.",
    "Comprueba requisitos y versiones antes de activar un paquete.",
    "Envía operaciones pendientes y aplica las confirmaciones recibidas.",
    "Aplica cambios versionados al esquema SQLite.",
    "Valida permisos e integridad de los componentes.",
    "Coordina actualizaciones del núcleo y de las extensiones.",
    "Comprueba la autorización y su vigencia en la operación local.",
  ],
  [
    "Registra ventas, partidas y totales de la operación comercial.",
    "Consulta existencias y registra movimientos de productos.",
    "Incorpora lecturas de peso al flujo de venta.",
    "Prepara presupuestos con sus partidas y totales.",
    "Administra saldos y recompensas asociados a clientes.",
  ],
  [
    "Almacena localmente los datos operativos y el esquema activo.",
    "Conserva las operaciones hasta que el servidor las confirme.",
    "Guarda recursos, configuración y archivos de trabajo.",
    "Permite recuperar información tras una actualización fallida.",
    "Identifica las versiones instaladas y las migraciones aplicadas.",
  ],
];

export const modules = [
  { id: "pos", name: "Punto de venta", Icon: Store, description: "Registra ventas y calcula totales en el mostrador.", version: "1.1.0", installed: "1.0.0", dependency: "Núcleo", tables: [] },
  { id: "inventory", name: "Inventarios", Icon: Boxes, description: "Consulta existencias y registra movimientos de productos.", version: "1.2.0", installed: "1.2.0", dependency: "Núcleo", tables: [] },
  { id: "scale", name: "Básculas electrónicas", Icon: Scale, description: "Integra lecturas de peso al punto de venta.", version: "1.0.0", dependency: "Punto de venta", requires: "pos", tables: [] },
  { id: "quotes", name: "Cotizaciones", Icon: FileText, description: "Prepara presupuestos comerciales y conserva sus partidas.", version: "1.0.0", dependency: "Núcleo", tables: ["quotes", "quote_items"] },
  { id: "wallet", name: "Monedero electrónico", Icon: Wallet, description: "Consulta saldos y registra movimientos del monedero.", version: "1.0.0", dependency: "Núcleo", tables: [] },
  { id: "loyalty", name: "Puntos de fidelización", Icon: Gift, description: "Administra cuentas, movimientos y reglas de puntos.", version: "1.0.0", dependency: "Monedero electrónico", requires: "wallet", tables: ["loyalty_accounts", "loyalty_movements", "loyalty_rules"] },
];

export const baseTables = ["users", "products", "customers", "sales", "sale_items", "sync_queue", "installed_modules"];
export const packageFiles = ["manifest.json", "bin/Cotizaciones.dll", "interfaces/", "resources/", "migrations/", "permissions.json", "signature.sig"];
export const packageDetails = [
  "Consulta el catálogo privado para localizar la versión disponible.",
  "Comprueba que la cuenta tiene derecho a utilizar el paquete.",
  "Verifica las versiones del núcleo y de cada dependencia requerida.",
  "Obtiene el paquete autorizado del repositorio privado.",
  "Comprueba el origen y la integridad del paquete firmado.",
  "Crea un punto de recuperación antes de aplicar cambios.",
  "Ejecuta en orden los cambios versionados del esquema local.",
  "Registra interfaces, permisos, recursos y versión instalada.",
  "Carga el módulo y habilita sus funciones dentro de la aplicación.",
];

export const technologyIcons = [Code2, Braces, Monitor, PanelsTopLeft, Database, Blocks, Server, Database, Network, GitBranch, Github, RefreshCw];
export const futureIcons = [Utensils, Wrench, Cross, Boxes, CalendarDays, CalendarCheck, Calculator, ChartNoAxesCombined, Users, Factory];
export const syncModes = [
  { id: "online", label: "Online", Icon: Cloud, description: "El servidor central recibe las nuevas ventas de la demostración." },
  { id: "offline", label: "Offline", Icon: WifiOff, description: "Las ventas se guardan en SQLite y quedan pendientes en la cola local." },
  { id: "sync", label: "Sincronizando", Icon: RefreshCw, description: "La conexión se restableció. La cola se envía y el servidor confirma cada operación." },
];
export { Package };

