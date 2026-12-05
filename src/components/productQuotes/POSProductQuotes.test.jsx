import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import { saveAs } from "file-saver";
import client from "../../config/axiosClientPOS";
import POSProductQuotes from "./POSProductQuotes";

jest.mock("../../config/axiosClientPOS", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock("../../config/axiosClient", () => ({ __esModule: true, default: {} }));
jest.mock("file-saver", () => ({ saveAs: jest.fn() }));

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
  client.post.mockResolvedValue({ data: { data: { quote } } });
  const click = selector => act(() => host.querySelector(selector).click());
  const change = (selector, value) => act(() => {
    const input = host.querySelector(selector);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  try {
    await act(async () => root.render(<POSProductQuotes branchId={12} />));
    click('[aria-label="Agregar Harina a la cotización"]');
    expect(host.querySelector('[aria-label="Agregar Masa a la cotización"]').disabled).toBe(true);
    act(() => Simulate.mouseDown(host.querySelector('[role="combobox"]'), { button: 0 }));
    act(() => Simulate.click(document.querySelector('[role="option"]')));
    click('[aria-label="Agregar Masa a la cotización"]');
    change('input[aria-label="Cantidad de Harina"]', "2");
    change('input[aria-label="Cantidad de Masa · Integral"]', "1.5");
    change('input[aria-label="Precio acordado de Masa · Integral"]', "42.50");
    expect(host.textContent).toContain("Total estimado $103.75");
    await act(async () => host.querySelector('button[type="submit"]').click());
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith(base, { items: [
      { product_id: 123, quantity: 2 }, { product_id: 456, variant_id: 789, quantity: 1.5, unit_price: 42.5 },
    ] }, expect.anything());
    expect(host.textContent).toContain("Cotización COT-77 emitida");
    await act(async () => host.querySelector('[aria-label="Descargar PDF de COT-77"]').click());
    expect(client.get).toHaveBeenCalledWith(base + "/77/pdf", expect.objectContaining({ responseType: "blob" }));
    expect(saveAs).toHaveBeenCalledWith(pdf, "cotizacion-77.pdf");
    await act(async () => [...host.querySelectorAll("button")].find(button => button.textContent === "Ver detalle").click());
    expect(document.querySelector('[role="dialog"]').textContent).toContain("2 × $20.00 · $40.00");
  } finally {
    act(() => root.unmount());
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
