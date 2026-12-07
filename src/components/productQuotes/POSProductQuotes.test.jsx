import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import { showError, showSuccess } from "../../utils/alerts";
import { saveAs } from "file-saver";
import client from "../../config/axiosClientPOS";
import adminClient from "../../config/axiosClient";
import POSProductQuotes from "./POSProductQuotes";
import ProductQuoteSettingsDialog from "./ProductQuoteSettingsDialog";

jest.mock("../../config/axiosClientPOS", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock("../../config/axiosClient", () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock("../../utils/alerts", () => ({ showError: jest.fn().mockResolvedValue(), showSuccess: jest.fn().mockResolvedValue() }));
jest.mock("file-saver", () => ({ saveAs: jest.fn() }));

beforeEach(() => jest.clearAllMocks());

const businessQuota = {
  plan: "negocio", unlimited: false, limit: 30, used: 12, remaining: 18,
  next_reset_at: "2027-02-20T00:00:00-06:00", can_create: true, timezone: "America/Mexico_City",
};

test.each([false, true])("consulta la disponibilidad desde Historial (clásico: %s)", async classic => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const path = "/branches/12/product-quotes/quota";
  const unlimited = { plan: "profesional", unlimited: true, limit: null, used: null, remaining: null, can_create: true };
  client.get.mockImplementation(async url => ({ data: url === path ? businessQuota : [] }));
  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} classic={classic} />));
    await act(async () => host.querySelector("#quote-history-tab").click());
    expect(client.get.mock.calls.some(([url]) => url === path)).toBe(false);
    const trigger = [...host.querySelectorAll("button")].find(button => button.textContent === "Disponibilidad");
    await act(async () => trigger.click());
    const dialog = () => document.querySelector('[aria-labelledby="quote-quota-title"]');
    expect(dialog().querySelector('[role="status"]').textContent).toContain("18");
    expect(dialog().textContent).toContain("12 de 30 emitidas");
    expect(dialog().textContent).toContain("20 de febrero de 2027");
    await act(async () => [...dialog().querySelectorAll("button")].find(button => button.textContent === "Cerrar").click());
    client.get.mockImplementation(async url => ({ data: url === path ? unlimited : [] }));
    await act(async () => trigger.click());
    expect(dialog().textContent).toContain("Plan Profesional");
    expect(dialog().textContent).toContain("Sin límite");
    expect(dialog().textContent).not.toContain("Próximo restablecimiento");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test("la configuración del administrador muestra el cupo y conserva los cambios del PDF entre pestañas", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const path = "/branches/12/product-quotes/quota";
  adminClient.get.mockImplementation(async url => ({ data: url === path ? { data: { quota: businessQuota } } : { valid_days: 7 } }));
  try {
    await act(async () => root.render(<ProductQuoteSettingsDialog branch={{ id: 12, name: "Centro" }} onClose={jest.fn()} />));
    const days = document.querySelector('#quote-format-panel input[type="number"]');
    act(() => Simulate.change(days, { target: { value: "14" } }));
    await act(async () => document.querySelector("#quote-quota-tab").click());
    const panel = document.querySelector("#quote-quota-panel");
    expect(panel.hidden).toBe(false);
    expect(panel.textContent).toContain("Hasta 30 cotizaciones por período mensual");
    expect(panel.textContent).toContain("Demo, Profesional y Avanzado");
    expect(panel.textContent).toContain("12 de 30 emitidas");
    expect(adminClient.get).toHaveBeenCalledWith(path, expect.objectContaining({ signal: expect.anything() }));
    await act(async () => document.querySelector("#quote-format-tab").click());
    expect(days.value).toBe("14");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

function mockDesktopViewport() {
  const originalMatchMedia = window.matchMedia;
  window.matchMedia = media => ({
    media,
    matches: media === "(min-width:900px)",
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
  return () => { window.matchMedia = originalMatchMedia; };
}

test("en móvil del estilo Actual, filtra desde la burbuja de categorías", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  client.get.mockResolvedValue({ data: { products: [
    { id: 123, name: "Harina", price: 20, categories: [{ id: 2, name: "Ingredientes" }] },
    { id: 124, name: "Servicio", price: 100, categories: [{ id: 3, name: "Servicios" }] },
  ] } });
  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} classic={false} />));
    expect(host.querySelector('table[aria-label="Productos para cotizar"]')).not.toBeNull();
    expect(host.querySelector('section[aria-label="Categorías"]')).toBeNull();
    const bubble = host.querySelector('[aria-label="Abrir categorías"]');
    await act(async () => bubble.click());
    const picker = document.querySelector('[role="dialog"][aria-label="Elegir categoría"]');
    const ingredients = [...picker.querySelectorAll("button")].find(node => node.textContent === "Ingredientes");
    await act(async () => ingredients.click());
    expect(bubble.getAttribute("aria-expanded")).toBe("false");
    expect(host.querySelector('[aria-label="Agregar Harina a la cotización"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Agregar Servicio a la cotización"]')).toBeNull();
    expect(host.querySelector("form")).toBeNull();
    await act(async () => host.querySelector('[aria-label="Agregar Harina a la cotización"]').click());
    expect(host.querySelector('[aria-label="Agregar Harina a la cotización"]').title).toBe("Agregado");
    const cartBubble = host.querySelector('[aria-label="Abrir carrito de cotización"]');
    expect(cartBubble.textContent).toContain("1");
    await act(async () => cartBubble.click());
    expect(document.querySelector('[aria-labelledby="quote-cart-title"] input[aria-label="Cantidad de Harina"]').value).toBe("1");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test("en tarjetas, mantiene el catálogo visible y abre sólo el carrito desde la burbuja", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  jest.useFakeTimers();
  client.get.mockResolvedValue({ data: { products: [
    { id: 123, name: "Harina", price: 20, oe_number: "000123", image_url: "/harina.png", categories: [{ id: 2, name: "Ingredientes" }] },
    { id: 124, name: "Servicio 000123", price: 100, categories: [{ id: 3, name: "Servicios" }] },
  ] } });
  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} classic />));
    expect(host.querySelector('table[aria-label="Productos para cotizar"]')).toBeNull();
    expect(host.textContent).toContain("Harina");
    expect(host.textContent).toContain("OE 000123");
    expect(host.querySelector('img[alt="Harina"]').getAttribute("src")).toBe("/harina.png");
    expect(host.querySelector('section[aria-label="Categorías"]')).toBeNull();
    await act(async () => host.querySelector('[aria-label="Abrir categorías"]').click());
    const picker = document.querySelector('[role="dialog"][aria-label="Elegir categoría"]');
    const ingredients = [...picker.querySelectorAll("button")].find(node => node.textContent === "Ingredientes");
    expect(ingredients).toBeDefined();
    await act(async () => ingredients.click());
    expect(host.querySelector('[aria-label="Abrir categorías"]').getAttribute("aria-expanded")).toBe("false");
    expect(host.querySelector('[aria-label="Agregar Servicio 000123 a la cotización"]')).toBeNull();
    const filter = host.querySelector('[role="combobox"]');
    act(() => Simulate.mouseDown(filter, { button: 0 }));
    act(() => Simulate.click([...document.querySelectorAll('[role="option"]')].find(node => node.textContent === "Número OE")));
    const search = host.querySelector('input[inputmode="search"]');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(search, "000123");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => jest.advanceTimersByTime(300));
    expect(host.querySelector('[aria-label="Agregar Servicio 000123 a la cotización"]')).toBeNull();
    expect(client.get).toHaveBeenCalledWith("/branches/12/product-quotes/products", expect.objectContaining({ params: { search: "000123", page: 1 } }));
    expect(document.querySelector('[aria-labelledby="quote-cart-title"]')).toBeNull();
    act(() => host.querySelector('[aria-label="Agregar Harina a la cotización"]').click());
    const bubble = host.querySelector('[aria-label="Abrir carrito de cotización"]');
    expect(bubble.textContent).toContain("1");
    await act(async () => bubble.click());
    const cart = document.querySelector('[aria-labelledby="quote-cart-title"]');
    expect(cart.textContent).toContain("Harina");
    expect(cart.querySelector("input[required]")).not.toBeNull();
    await act(async () => cart.querySelector('[aria-label="Cerrar carrito"]').click());
    expect(host.querySelector('[aria-label="Agregar Harina a la cotización"]').textContent).toContain("Agregado");
  } finally {
    act(() => root.unmount());
    host.remove();
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test.each([false, true])("convierte usando el importe neto y conserva el pago dividido (clásico: %s)", async classic => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const base = "/branches/12/product-quotes";
  const quote = { id: 77, number: "COT-P50-000001", total_amount: "70.00", customer_name: "María" };
  let converted = false;
  client.get.mockImplementation(async path => ({ data: path.endsWith("/conversion-preview")
    ? { amount_to_pay: "63.750000", total_amount: "70.00", items: [{ product_name: "Harina", quantity: 2, unit_price: "35.00", warehouse_id: 8 }] }
    : path === base ? { quotes: [{ ...quote, ...(converted && { sale_id: 101 }) }] } : { products: [] } }));
  client.post.mockImplementation(async () => {
    converted = true;
    return { data: { sale: { id: 101 }, quote: { ...quote, sale_id: 101 } } };
  });
  const enter = (input, value) => act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} classic={classic} />));
    await act(async () => host.querySelector("#quote-history-tab").click());
    await act(async () => host.querySelector('[aria-label="Convertir COT-P50-000001 en venta"]').click());
    const dialog = document.querySelector('[aria-labelledby="quote-conversion-title"]');
    const button = text => [...dialog.querySelectorAll("button")].find(node => node.textContent === text);
    expect(dialog.textContent).toContain("Importe a cobrar $63.75");
    expect(dialog.textContent).toContain("Total bruto $70.00");
    expect(dialog.textContent).toContain("Almacén #8");
    expect(button("Confirmar venta").disabled).toBe(true);
    expect([...dialog.querySelectorAll('button[aria-pressed]')].map(node => node.textContent)).toEqual(["Efectivo", "Tarjeta Débito", "Tarjeta Crédito", "Transferencia"]);
    expect(button("Efectivo").getAttribute("aria-pressed")).toBe("true");
    act(() => button("Transferencia").click());
    expect(button("Transferencia").getAttribute("aria-pressed")).toBe("true");
    const inputs = [...dialog.querySelectorAll("input")].filter(node => node.getAttribute("aria-hidden") !== "true");
    enter(inputs[0], "20.00");
    enter(inputs[1], "43.75");
    expect(button("Confirmar venta").disabled).toBe(true);
    enter(inputs[2], "TR-1");
    enter(inputs[3], "1234");
    await act(async () => button("Confirmar venta").click());
    expect(client.post).toHaveBeenCalledWith(base + "/77/convert", { payments: [
      { method: "efectivo", amount: "20.00" }, { method: "transferencia", amount: "43.75", referencia: "TR-1", ultimos_4: "1234" },
    ] }, expect.anything());
    expect(host.textContent).toContain("Venta #101 registrada.");
    expect(host.querySelector('[aria-label="Convertir COT-P50-000001 en venta"]')).toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("muestra el total del catálogo aunque la API sólo devuelva una página", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  client.get.mockResolvedValue({ data: { products: [{ id: 1, name: "Harina" }], meta: { total: 24, last_page: 2 } } });
  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} />));
    const counter = host.querySelector('header [role="status"]');
    expect(counter.textContent).toContain("Total del catálogo");
    expect(counter.textContent).toContain("24");
  } finally {
    act(() => root.unmount());
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("filtra el historial completo por cliente, mes y estado", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const base = "/branches/12/product-quotes";
  const firstPage = [
    { id: 11, number: "COT-11", customer_name: "María López", issued_at: "2026-10-05", sale_id: 101 },
    { id: 12, number: "COT-12", customer_name: "Otra persona", issued_at: "2026-11-05", sale_id: 102 },
  ];
  const secondPage = [
    { id: 13, number: "COT-13", customer_name: "María López", issued_at: "2026-11-07", sale_id: 103 },
    { id: 14, number: "COT-14", customer_name: "María López", issued_at: "2026-11-10", status: "expired" },
  ];
  client.get.mockImplementation(async (path, config) => ({ data: path === base ? {
    quotes: config.params.page === 1 ? firstPage : secondPage, meta: { last_page: 2 },
  } : { products: [] } }));
  const enter = (input, value) => act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} />));
    await act(async () => host.querySelector("#quote-history-tab").click());
    const history = host.querySelector("#quote-history-panel");
    enter(history.querySelector('input[type="text"]'), "Maria");
    enter(history.querySelector('input[type="month"]'), "2026-11");
    await act(async () => jest.advanceTimersByTime(300));
    const statusFilter = history.querySelector('[role="combobox"]');
    expect(statusFilter.textContent).toBe("Todos");
    const bodyStyle = document.body.getAttribute("style");
    act(() => Simulate.mouseDown(statusFilter, { button: 0 }));
    expect(document.body.getAttribute("style")).toBe(bodyStyle);
    await act(async () => Simulate.click([...document.querySelectorAll('[role="option"]')].find(node => node.textContent === "Convertida")));
    expect(history.textContent).toContain("COT-13");
    expect(history.textContent).toContain("Convertida");
    expect(history.textContent).not.toMatch(/COT-1[124]/);
    expect(client.get).toHaveBeenCalledWith(base, expect.objectContaining({ params: { page: 2 } }));
  } finally {
    act(() => root.unmount());
    host.remove();
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("busca clientes de la sucursal y conserva la relación por client_id", async () => {
  const restoreViewport = mockDesktopViewport();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const base = "/branches/12/product-quotes";
  client.get.mockImplementation(async path => ({ data: path.endsWith("/clients")
    ? { clients: [{ id: 9, nombre_alias: "María López", phone: "525512345678" }] }
    : path.endsWith("/products") ? { products: [{ id: 123, name: "Harina", price: 20 }] } : [] }));
  client.post.mockResolvedValue({ data: { quote: { id: 78 } } });
  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} />));
    act(() => host.querySelector('[aria-label="Agregar Harina a la cotización"]').click());
    const search = host.querySelector('input[role="combobox"]');
    act(() => {
      search.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(search, "María");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => jest.advanceTimersByTime(300));
    expect(client.get).toHaveBeenCalledWith(base + "/clients", expect.objectContaining({ params: { search: "María" } }));
    act(() => Simulate.click(document.querySelector('[role="option"]')));
    expect(host.querySelector("input[required]")).toBeNull();
    await act(async () => host.querySelector('button[type="submit"]').click());
    expect(client.post).toHaveBeenCalledWith(base, { client_id: 9, items: [{ product_id: 123, quantity: 1 }] }, expect.anything());
  } finally {
    act(() => root.unmount());
    restoreViewport();
    host.remove();
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("emite productos sin stock con variantes y descarga el documento sin registrar una venta", async () => {
  const restoreViewport = mockDesktopViewport();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const base = "/branches/12/product-quotes";
  const quote = { id: 77, folio: "COT-77", total_amount: "103.75", customer_name: "María López" };
  const pdf = new Blob(["%PDF"], { type: "application/pdf" });
  client.get.mockImplementation(async path => {
    if (path.endsWith("/products")) return { data: { products: [
      { id: 123, stock: 0, price: "20", name: "Harina" },
      { id: 456, stock: 0, price: "45", name: "Masa", has_variants: true, variants: [{ id: 789, stock: 0, price: "44", name: "Integral" }] },
    ] } };
    if (path.endsWith("/pdf")) return { data: pdf };
    if (path.endsWith("/77")) return { data: { quote: { ...quote, items: [{ product_name: "Harina", quantity: 2, unit_price: 20, subtotal: 40 }] } } };
    return { data: { data: client.post.mock.calls.length ? [quote] : [] } };
  });
  client.post.mockImplementation(async path => ({ data: path.endsWith("/send-whatsapp") ? { provider: "chatingboot" } : { data: { quote } } }));
  const click = selector => act(() => host.querySelector(selector).click());
  const change = (selector, value) => act(() => {
    const input = host.querySelector(selector);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} />));
    expect(host.querySelector("#quote-history-panel").hidden).toBe(true);
    expect(host.querySelector('[aria-label="Abrir carrito de cotización"]')).toBeNull();
    click('[aria-label="Agregar Harina a la cotización"]');
    await act(async () => host.querySelector("#quote-history-tab").click());
    expect(host.textContent).toContain("No hay cotizaciones en esta página.");
    click("#quote-new-tab");
    expect(host.querySelector('input[aria-label="Cantidad de Harina"]').value).toBe("1");
    expect(host.querySelector('[aria-label="Agregar Masa a la cotización"]').disabled).toBe(true);
    const variantSelector = [...host.querySelectorAll('[role="combobox"]')].find(node => node.closest(".MuiFormControl-root")?.textContent.includes("Variante de Masa"));
    act(() => Simulate.mouseDown(variantSelector, { button: 0 }));
    act(() => Simulate.click([...document.querySelectorAll('[role="option"]')].find(node => node.textContent === "Integral")));
    click('[aria-label="Agregar Masa a la cotización"]');
    change('input[aria-label="Cantidad de Harina"]', "2");
    change('input[aria-label="Cantidad de Masa · Integral"]', "1.5");
    expect(host.querySelector('input[aria-label="Precio personalizado de Masa · Integral"]')).toBeNull();
    click('[aria-label="Personalizar precio de Masa · Integral"]');
    expect(host.querySelector('input[aria-label="Precio personalizado de Masa · Integral"]').value).toBe("44");
    change('input[aria-label="Precio personalizado de Masa · Integral"]', "42.50");
    click('[aria-label="Usar precio de catálogo de Masa · Integral"]');
    expect(host.textContent).toContain("Total estimado $106.00");
    click('[aria-label="Personalizar precio de Masa · Integral"]');
    change('input[aria-label="Precio personalizado de Masa · Integral"]', "42.50");
    expect(host.textContent).toContain("Total estimado $103.75");
    expect(host.querySelector('button[type="submit"]').disabled).toBe(true);
    change('input[required]', "María López");
    await act(async () => host.querySelector('button[type="submit"]').click());
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith(base, { customer_name: "María López", items: [
      { product_id: 123, quantity: 2 }, { product_id: 456, variant_id: 789, quantity: 1.5, unit_price: 42.5 },
    ] }, expect.anything());
    expect(host.querySelector("#quote-history-tab").getAttribute("aria-selected")).toBe("true");
    expect(host.textContent).toContain("Cotización COT-77 emitida");
    expect(host.querySelector('table[aria-label="Cotizaciones emitidas"]').textContent).toContain("COT-77");
    await act(async () => host.querySelector('[aria-label="Descargar PDF de COT-77"]').click());
    expect(client.get).toHaveBeenCalledWith(base + "/77/pdf", expect.objectContaining({ responseType: "blob" }));
    expect(saveAs).toHaveBeenCalledWith(pdf, "COT-77.pdf");
    await act(async () => host.querySelector('[aria-label="Ver detalle de COT-77"]').click());
    expect(document.querySelector('[role="dialog"]').textContent).toContain("2 × $20.00 · $40.00");
    const detail = document.querySelector('[role="dialog"]');
    expect([...detail.querySelectorAll("button")].map(button => button.textContent)).toEqual(["Cerrar"]);
    act(() => detail.querySelector("button").click());
    await act(async () => host.querySelector('[aria-label="Enviar COT-77 por WhatsApp"]').click());
    const form = document.querySelector('[aria-labelledby="quote-whatsapp-title"] form');
    const input = form.querySelector('input[type="tel"]');
    expect(form.querySelector('button[type="submit"]').disabled).toBe(true);
    act(() => Simulate.paste(input, { clipboardData: { getData: () => "+52 (55) 1234-5678" } }));
    expect(input.value).toBe("5512345678");
    client.post.mockRejectedValueOnce({ response: { status: 502, data: { message: "No disponible." } } });
    await act(async () => form.querySelector('button[type="submit"]').click());
    expect(showError).toHaveBeenCalledWith("No disponible.");
    expect(input.value).toBe("5512345678");
    await act(async () => form.querySelector('button[type="submit"]').click());
    expect(client.post).toHaveBeenCalledWith(base + "/77/send-whatsapp", { phone: "5512345678" }, expect.anything());
    expect(showSuccess).toHaveBeenCalledWith("Cotización COT-77 enviada por WhatsApp.");
  } finally {
    act(() => root.unmount());
    restoreViewport();
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
