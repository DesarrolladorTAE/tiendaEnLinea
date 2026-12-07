import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import POSDashboard from "./POSDashboard";
import posClient from "../config/axiosClientPOS";

let mockOperational = false;
let mockControlled = false;
jest.mock("../utils/posServices", () => ({
  ...jest.requireActual("../utils/posServices"),
  get posServicesEnabled() { return mockOperational; },
  get posControlledEnabled() { return mockControlled; },
}));
jest.mock("../pages/tours/ToursPage", () => ({ __esModule: true, default: () => <div>Catálogo de recorridos</div> }));
jest.mock("./POS/POSServiceWorkspace", () => ({ __esModule: true, default: ({ section }) => <div>Operación {section}</div> }));
jest.mock("./POS", () => ({ __esModule: true, default: ({ cart, setCart, idempotencyEnabled }) => (
  <button data-idempotency={String(Boolean(idempotencyEnabled))} onClick={() => setCart([{ id: 1 }])}>Productos en carrito: {cart.length}</button>
) }));
jest.mock("./HistorialVentas", () => () => null);
jest.mock("./ComprasFacturadas", () => () => null);
jest.mock("./ClientesPOS", () => () => null);
jest.mock("./NotasInternas", () => () => null);
jest.mock("./PendingSalePos", () => () => null);
jest.mock("./CreditoFiadoPOS", () => () => null);
jest.mock("./POS/PosLocationPrintSettings", () => () => null);
jest.mock("../config/axiosClient", () => ({ __esModule: true, default: {} }));
jest.mock("../config/axiosClientPOS", () => ({ __esModule: true, default: { get: jest.fn() } }));
let mockCanSell = true;
jest.mock("../hooks/POS/useCashStatus", () => ({
  __esModule: true,
  default: () => ({
    status: { cash_control_enabled: true, session: mockCanSell ? { id: 42, opening_amount: 500 } : null },
    canSell: mockCanSell,
  }),
}));

function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output>{location.pathname}{location.search}</output>
      <button onClick={() => navigate(-1)}>Atrás del navegador</button>
    </>
  );
}

const button = (host, label) => [...host.querySelectorAll("button")].find((item) => item.textContent === label);
const catalog = (...keys) => ({ data: { data: keys.map((key, sort_order) => ({
  key, sort_order, available: true, enabled: true, visible: true, store_enabled: true, source: "pos", operational_enabled: true,
})) } });

test.each([["actual", false], ["clasico", false], ["actual", true], ["clasico", true]])("muestra Cotizaciones en %s con caja cerrada (acceso desde administración: %s)", async (interfaceDesign, posDesdeAdmin) => {
  mockCanSell = false;
  posClient.get.mockImplementation(async path => path.startsWith("/branches/12/product-quotes")
    ? { data: { data: [] } } : catalog("cash", "sales", "product_quotes"));
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter><POSDashboard posLocationId={7} posBranchId={12} interfaceDesign={interfaceDesign} posDesdeAdmin={posDesdeAdmin} /></MemoryRouter>));
    const entry = [...host.querySelectorAll("button")].find(item => item.textContent.includes("Cotizaciones"));
    expect(entry).toBeDefined();
    await act(async () => entry.click());
    expect(host.textContent).toContain("Nueva cotización");
    expect(host.querySelector('header[aria-labelledby="quote-section-heading"]').classList.contains("bg-dark")).toBe(interfaceDesign !== "clasico");
    if (interfaceDesign === "clasico") {
      expect(document.querySelector('[aria-modal="true"]')).toBeNull();
      await act(async () => host.querySelector('[aria-label="Abrir carrito de cotización"]').click());
      expect(document.querySelector('[aria-labelledby="quote-cart-title"]').textContent).toContain("Partidas y cliente");
    }
    expect(posClient.get).toHaveBeenCalledWith("/branches/12/product-quotes/products", expect.anything());
  } finally {
    act(() => root.unmount());
    mockCanSell = true;
  }
});

test.each(["actual", "clasico"])("respeta sort_order en el menú %s", async interfaceDesign => {
  const response = catalog("settings", "history", "product_quotes", "sales");
  response.data.data.reverse();
  posClient.get.mockResolvedValue(response);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter><POSDashboard posLocationId={7} posBranchId={12} interfaceDesign={interfaceDesign} /></MemoryRouter>));
    const name = interfaceDesign === "clasico" ? "Módulos" : "Secciones";
    const items = [...host.querySelectorAll(`nav[aria-label="${name} del punto de venta"] button`)];
    expect(items.map(item => item.textContent.match(/^(Configuración|Historial|Cotizaciones|Venta)/)?.[0])).toEqual(
      interfaceDesign === "clasico"
        ? ["Historial", "Cotizaciones", "Venta", "Configuración"]
        : ["Configuración", "Historial", "Cotizaciones", "Venta"],
    );
  } finally { act(() => root.unmount()); }
});

test("excluye cotizaciones con el módulo oculto, incluso al entrar al POS desde administración por URL directa", async () => {
  posClient.get.mockClear();
  posClient.get.mockResolvedValue(catalog("sales"));
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={["/admin/prueba/pos?seccion=cotizaciones"]}><POSDashboard posLocationId={7} posBranchId={12} posDesdeAdmin /></MemoryRouter>));
    expect(host.textContent).toContain("no está habilitado");
    expect(posClient.get.mock.calls.some(([path]) => path.includes("/product-quotes"))).toBe(false);
  } finally { act(() => root.unmount()); }
});

test("mantiene las ventas de servicios heredadas sin dar acceso a la nueva agenda", async () => {
  mockOperational = true;
  const response = catalog("sales", "service_sales");
  response.data.data[1].source = "general";
  response.data.data[1].operational_enabled = false;
  posClient.get.mockImplementation(async (path) => path === "/branches/12/services" ?
    { data: { services: [{ id: 1, service_type: "tour" }] } } : response);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={["/prueba/pos?seccion=ventas_servicios"]}>
      <POSDashboard posLocationId={7} posBranchId={12} session={1} />
    </MemoryRouter>));
    expect(button(host, "Servicios")).toBeDefined();
    expect(button(host, "Agenda y citas")).toBeUndefined();
    expect(host.textContent).toContain("Catálogo de recorridos");
  } finally {
    act(() => root.unmount());
  }
});

beforeEach(() => {
  mockOperational = false;
  mockControlled = false;
  posClient.get.mockReset();
  posClient.get.mockResolvedValue(catalog("cash", "sales", "history", "web_orders", "pending_sales", "credits", "customers", "invoices", "service_sales", "service_reports", "telorecargo", "internal_notes", "settings"));
});

test.each(["pilot", "control", "failure"])("resuelve idempotencia independiente para %s con el mismo frontend", async (terminal) => {
  mockControlled = true;
  mockCanSell = true;
  posClient.get.mockImplementation(async (path) => {
    if (path === "/pos/modules/enabled") return catalog("sales");
    if (terminal === "failure") throw new Error("Capacidades no disponibles");
    if (terminal === "control") return catalog("sales");
    return catalog("sales", "sales_v2_idempotency");
  });
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={["/prueba/pos?seccion=venta"]}>
      <POSDashboard posLocationId={terminal === "pilot" ? 7 : 8} session={1} />
    </MemoryRouter>));
    expect(button(host, "Productos en carrito: 0").dataset.idempotency).toBe(String(terminal === "pilot"));
    expect(button(host, "Servicios")).toBeUndefined();
    expect(posClient.get).toHaveBeenCalledWith("/pos/modules", { signal: expect.anything() });
  } finally {
    act(() => root.unmount());
  }
});

test("permite abrir recuperación con capacidad retirada y caja cerrada", async () => {
  mockControlled = true;
  mockCanSell = false;
  localStorage.setItem("pos-v2-recovery:7", JSON.stringify({ key: "2bb3f93a-cc52-485c-95c3-fd4e8fcf56ab" }));
  posClient.get.mockResolvedValue(catalog("sales"));
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={["/prueba/pos?seccion=venta"]}>
      <POSDashboard posLocationId={7} session={1} />
    </MemoryRouter>));
    expect(button(host, "Productos en carrito: 0").dataset.idempotency).toBe("false");
  } finally {
    act(() => root.unmount());
    localStorage.removeItem("pos-v2-recovery:7");
    mockCanSell = true;
  }
});

test.each([false, true])("muestra los servicios de la sucursal y conserva el carrito con tours=%s", async (hasTours) => {
  mockOperational = true;
  mockCanSell = true;
  posClient.get.mockImplementation(async (path) => path === "/branches/12/services" ?
    { data: { services: [{ id: 2, service_type: "repair" },
      ...(hasTours ? [{ id: 3, service_type: "tour" }] : [])] } } : catalog("sales", "service_sales", "vehicle_records", "service_reports"));
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={["/prueba/pos?seccion=venta"]}>
      <POSDashboard posLocationId={7} posBranchId={12} session={1} />
    </MemoryRouter>));
    await act(async () => button(host, "Productos en carrito: 0").click());
    await act(async () => button(host, "Servicios").click());
    expect(host.textContent).toContain("Operación servicios");
    expect(Boolean(button(host, "Tours"))).toBe(hasTours);
    expect(Boolean(button(host, "Reportes de servicios"))).toBe(hasTours);
    if (hasTours) {
      await act(async () => button(host, "Tours").click());
      expect(host.textContent).toContain("Catálogo de recorridos");
      await act(async () => button(host, "Atención al cliente").click());
      expect(host.textContent).toContain("Operación servicios");
    }
    await act(async () => button(host, "Expedientes vehiculares").click());
    expect(host.textContent).toContain("Operación expedientes");
    await act(async () => button(host, "Venta").click());
    expect(button(host, "Productos en carrito: 1")).toBeDefined();
  } finally {
    act(() => root.unmount());
  }
});

test.each([
  [false, false, ["sales", "service_sales"]],
  [true, true, ["sales", "service_sales"]],
  [true, false, ["sales"]],
])("bloquea acceso directo con gate=%s, admin=%s, módulos=%j", async (gate, posDesdeAdmin, keys) => {
  mockOperational = gate;
  posClient.get.mockResolvedValue(catalog(...keys));
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={["/prueba/pos?seccion=agenda"]}>
      <POSDashboard posLocationId={7} session={1} posDesdeAdmin={posDesdeAdmin} />
    </MemoryRouter>));
    expect(host.textContent).toContain("Este módulo operativo no está disponible");
    expect(host.textContent).not.toContain("Operación servicios");
  } finally {
    act(() => root.unmount());
  }
});

test("renders only visible modules in API order and refreshes the menu in the same session", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  posClient.get.mockResolvedValueOnce(catalog("history", "sales")).mockResolvedValueOnce(catalog("cash"));
  const host = document.createElement("div");
  const root = createRoot(host);
  const options = () => [...host.querySelectorAll("nav button")].map((item) => item.textContent);
  try {
    await act(async () => root.render(
      <MemoryRouter initialEntries={["/pos?seccion=credito_fiado"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <POSDashboard posLocationId={7} />
      </MemoryRouter>,
    ));
    expect(options()).toEqual(["Historial", "Venta"]);
    expect(host.querySelector("h1").textContent).toBe("Historial");
    await act(async () => host.querySelector('[aria-label="Actualizar menú"]').click());
    expect(options()).toEqual(["Caja"]);
    expect(host.querySelector("h1").textContent).toBe("Caja");
    expect(posClient.get.mock.calls.map(([path]) => path)).toEqual(["/pos/modules/enabled", "/pos/modules/enabled"]);
  } finally {
    act(() => root.unmount());
  }
});

test("mounts the sales catalog only while the cash session permits sales", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const render = () => root.render(
    <MemoryRouter initialEntries={["/admin/prueba/pos?seccion=venta"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <POSDashboard posName="Terminal Centro" posLocationId={7} posDesdeAdmin />
    </MemoryRouter>,
  );
  try {
    mockCanSell = false;
    await act(async () => render());
    expect(host.textContent).toContain("Abre la caja para cobrar.");
    expect(button(host, "Ver caja")).toBeUndefined();
    expect(button(host, "Productos en carrito: 0")).toBeUndefined();
    mockCanSell = true;
    await act(async () => render());
    expect(button(host, "Productos en carrito: 0")).toBeDefined();
    mockCanSell = false;
    await act(async () => render());
    expect(button(host, "Productos en carrito: 0")).toBeUndefined();
  } finally {
    mockCanSell = true;
    act(() => root.unmount());
  }
});

test("opens the cut page in its own URL and preserves the cart when navigating back", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(
      <MemoryRouter initialEntries={["/admin/prueba/pos"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <POSDashboard posName="Terminal Centro" posLocationId={7} posDesdeAdmin />
        <LocationProbe />
      </MemoryRouter>,
    ));
    const shortcuts = [...host.querySelectorAll('nav[aria-label="Secciones del punto de venta"] button')];
    expect(shortcuts).toHaveLength(12);
    expect(shortcuts[0].textContent).toBe("Caja");
    expect(shortcuts[0].getAttribute("aria-current")).toBe("page");
    expect(shortcuts.every((item) => item.querySelector("svg"))).toBe(true);
    expect(button(host, "Configuración")).toBeDefined();
    expect(button(host, "Recargas Telorecargo")).toBeDefined();
    act(() => button(host, "Venta").click());
    act(() => button(host, "Productos en carrito: 0").click());
    expect(button(host, "Hacer corte")).toBeUndefined();
    act(() => button(host, "Caja").click());
    expect(host.querySelector("output").textContent).toBe("/admin/prueba/pos?seccion=caja");
    expect(host.querySelector("h1").textContent).toBe("Caja");
    expect(host.textContent).toContain("Efectivo contado (MXN)");
    expect(button(host, "Confirmar corte").disabled).toBe(true);
    expect(button(host, "Caja").getAttribute("aria-current")).toBe("page");
    act(() => button(host, "Atrás del navegador").click());
    expect(host.querySelector("h1").textContent).toBe("Venta");
    expect(button(host, "Productos en carrito: 1")).toBeDefined();
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test("classic cards show only authorized modules and preserve the cart when returning to the menu", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  posClient.get.mockResolvedValue(catalog("history", "sales"));
  const host = document.createElement("div"); document.body.appendChild(host); const root = createRoot(host);
  const card = label => [...host.querySelectorAll("button")].find(item => item.textContent.startsWith(label));
  try {
    await act(async () => root.render(<MemoryRouter><POSDashboard posName="Centro" posLocationId={7} interfaceDesign="clasico" /></MemoryRouter>));
    expect(host.querySelector('nav[aria-label="Secciones del punto de venta"]')).toBeNull();
    expect([...host.querySelectorAll('nav[aria-label="Módulos del punto de venta"] button')].map(item => item.querySelector("span").textContent)).toEqual(["Historial", "Venta"]);
    expect(card("Venta")).toBeDefined(); expect(card("Historial")).toBeDefined(); expect(card("Clientes")).toBeUndefined();
    await act(async () => card("Venta").click());
    await act(async () => button(host, "Productos en carrito: 0").click());
    await act(async () => button(host, "Panel").click());
    await act(async () => card("Venta").click());
    expect(button(host, "Productos en carrito: 1")).toBeDefined();
  } finally { act(() => root.unmount()); host.remove(); }
});

test("unknown interface defaults to the current navigation", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true; const host = document.createElement("div"), root = createRoot(host);
  try { await act(async () => root.render(<MemoryRouter><POSDashboard posLocationId={7} interfaceDesign="futuro" /></MemoryRouter>)); expect(host.querySelector('nav[aria-label="Secciones del punto de venta"]')).not.toBeNull(); } finally { act(() => root.unmount()); }
});


test.each([false, true])("el menú clásico filtra las opciones de Servicios con tours=%s", async (hasTours) => {
  mockOperational = true;
  posClient.get.mockImplementation(async (path) => path === "/branches/12/services"
    ? { data: { services: [{ id: 1, service_type: hasTours ? "tour" : "repair" }] } }
    : catalog("service_sales", "service_reports"));
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<MemoryRouter>
      <POSDashboard posLocationId={7} posBranchId={12} session={1} interfaceDesign="clasico" />
    </MemoryRouter>));
    const card = (label) => [...host.querySelectorAll("button span")]
      .find((span) => span.textContent === label)?.closest("button");
    expect(Boolean(card("Agenda y citas"))).toBe(!hasTours);
    expect(Boolean(card("Reportes de servicios"))).toBe(hasTours);
    await act(async () => card("Servicios").click());
    expect(host.textContent).toContain(hasTours ? "Catálogo de recorridos" : "Operación servicios");
  } finally {
    act(() => root.unmount());
  }
});
