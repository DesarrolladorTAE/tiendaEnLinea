import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import { saveAs } from "file-saver";
import client from "../../config/axiosClientPOS";
import POSProductQuotes from "./POSProductQuotes";

jest.mock("../../config/axiosClientPOS", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock("../../config/axiosClient", () => ({ __esModule: true, default: {} }));
jest.mock("file-saver", () => ({ saveAs: jest.fn() }));

beforeEach(() => jest.clearAllMocks());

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
    expect(host.textContent).toContain("Harina");
    expect(host.textContent).toContain("OE 000123");
    expect(host.querySelector('img[alt="Harina"]').getAttribute("src")).toBe("/harina.png");
    const ingredients = [...host.querySelectorAll("button")].find(node => node.textContent === "Ingredientes");
    expect(ingredients).toBeDefined();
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
    await act(async () => [...host.querySelectorAll("button")].find(node => node.textContent === "Convertir en venta").click());
    const dialog = document.querySelector('[aria-labelledby="quote-conversion-title"]');
    const button = text => [...dialog.querySelectorAll("button")].find(node => node.textContent === text);
    expect(dialog.textContent).toContain("Importe a cobrar $63.75");
    expect(dialog.textContent).toContain("Total bruto $70.00");
    expect(dialog.textContent).toContain("Almacén #8");
    expect(button("Confirmar venta").disabled).toBe(true);
    act(() => button("Agregar pago").click());
    act(() => Simulate.mouseDown(dialog.querySelectorAll('[role="combobox"]')[1], { button: 0 }));
    act(() => Simulate.click([...document.querySelectorAll('[role="option"]')].find(node => node.textContent === "Transferencia")));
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
    expect(host.textContent).not.toContain("Convertir en venta");
  } finally {
    act(() => root.unmount());
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("busca clientes de la sucursal y conserva la relación por client_id", async () => {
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
    host.remove();
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("emite productos sin stock con variantes y descarga el documento sin registrar una venta", async () => {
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
    change('input[aria-label="Precio acordado de Masa · Integral"]', "42.50");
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
    expect(saveAs).toHaveBeenCalledWith(pdf, "cotizacion-77.pdf");
    await act(async () => [...host.querySelectorAll("button")].find(button => button.textContent === "Ver detalle").click());
    expect(document.querySelector('[role="dialog"]').textContent).toContain("2 × $20.00 · $40.00");
    await act(async () => [...document.querySelectorAll('[role="dialog"] button')].find(button => button.textContent === "Enviar por WhatsApp").click());
    const form = document.querySelector('[aria-labelledby="quote-whatsapp-title"] form');
    const input = form.querySelector('input[type="tel"]');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "+52 (55) 1234-5678");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => form.querySelector('button[type="submit"]').click());
    expect(client.post).toHaveBeenCalledWith(base + "/77/send-whatsapp", { phone: "525512345678" }, expect.anything());
    expect(host.textContent).toContain("enviada por WhatsApp");
  } finally {
    act(() => root.unmount());
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
