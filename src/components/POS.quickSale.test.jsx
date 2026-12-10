import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import { MemoryRouter } from "react-router-dom";
import client from "../config/axiosClientPOS";
import POS from "./POS";

jest.mock("../config/axiosClientPOS", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));
jest.mock("../config/axiosClient", () => ({ __esModule: true, default: {} }));

const tortilla = { id: 28112, name: "Tortilla blanca", price: 26, sold_by_weight: true, sell_without_stock: true, image_url: "/tortilla.jpg" };
const masa = { id: 28116, name: "Masa", price: 20, sold_by_weight: true, sell_without_stock: true };
const catalog = { id: 99, name: "Producto por pieza", price: 30, stock: 5 };
const saleItem = { product_id: 28112, quantity: "1.077", original_price: "26.000000", unit_price: "25.998143", discount_percent: "0.00" };
const preview = { quantity_kg: "1.077", catalog_price_per_kg: "26.000000", total_amount: "28.000000", sale_item: saleItem };
let host, root, productIds;
const button = label => [...host.querySelectorAll("button")].find(row => row.textContent.trim() === label);
const field = (name = "weight_kg") => host.querySelector(`[aria-label="Cobro rápido"] input[name="${name}"]`);
const change = (value, name) => act(() => { const input = field(name); input.value = value; Simulate.change(input); });
const cash = { canSell: true };
function Harness({ classic }) {
  const [cart, setCart] = useState([]);
  return <MemoryRouter><POS cash={cash} cart={cart} setCart={setCart} classic={classic} /></MemoryRouter>;
}
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  productIds = [28112, 28116];
  localStorage.setItem("POS_LOCATION_ID", "4");
  localStorage.setItem("POS_TOKEN", "test");
  localStorage.setItem("pos:favorites:4", "[99]");
  client.post.mockImplementation(async path => ({ data: path.endsWith("/preview") ? preview : path === "/v2/sales" ? { sale: { id: 35 } } : { id: 4, warehouse_ids: [] } }));
  client.get.mockImplementation(async path => ({ data: path === "/pos/4/quick-sale"
    ? { pos_location_id: 4, product_ids: productIds, products: [masa, tortilla] }
    : path === "/pos/products/28116" ? { pos: { id: 4 }, product: { ...masa, images: [{ url: "/masa.jpg" }] } }
      : path === "my-products-by-pos1" ? { products: [catalog], meta: { last_page: 1, total: 1 } } : { categories: [] } }));
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); localStorage.clear(); });

test.each([false, true])("charges the exact amount and item from the preview in one action (classic: %s)", async classic => {
  let confirmPreview;
  client.post.mockImplementation(async path => path.endsWith("/preview")
    ? new Promise(resolve => { confirmPreview = resolve; })
    : { data: path === "/v2/sales" ? { sale: { id: 35 } } : { id: 4, warehouse_ids: [] } });
  await act(async () => root.render(<Harness classic={classic} />));
  expect(client.get).toHaveBeenCalledWith("/pos/4/quick-sale", expect.anything());
  expect(host.querySelector("h2").textContent).toBe("Tortilla blanca");
  expect(host.textContent).not.toContain("Producto por pieza");
  expect(button("Favoritos")).toBeUndefined();
  expect(document.activeElement).toBe(field());
  change("0.500");
  expect(field("amount").value).toBe("13.00");
  act(() => field("amount").focus());
  expect(field("amount").selectionEnd - field("amount").selectionStart).toBe(5);
  change("28,001", "amount");
  expect(button("Cobrar").disabled).toBe(true);
  expect(field().value).toBe("");
  change("28", "amount");
  expect(field().value).toBe("1.077");
  await act(async () => button("Cobrar").click());
  expect(button("Cobrando…").disabled).toBe(true);
  expect(button("Buscar otros productos").disabled).toBe(true);
  expect(client.post).toHaveBeenCalledWith("/pos/4/quick-sale/preview", { product_id: 28112, amount: "28.00" });
  expect(client.post.mock.calls.filter(([path]) => path === "/v2/sales")).toHaveLength(0);
  await act(async () => confirmPreview({ data: preview }));
  expect(client.post).toHaveBeenCalledWith("/v2/sales", {
    items: [saleItem], total_amount: "28.000000", payments: [{ method: "efectivo", amount: "28.000000" }],
  });
  expect(field().value).toBe("");
  expect(field("amount").value).toBe("");
  expect(document.activeElement).toBe(field());
  expect(host.textContent).toContain("Venta #35 cobrada");
});

test("keeps the entered weight after a failed sale, then previews it again on retry", async () => {
  client.post.mockImplementation(async (path, payload) => {
    if (path.endsWith("/preview")) return { data: { ...preview, sale_item: { ...saleItem, product_id: payload.product_id, quantity: "0.500" } } };
    if (path === "/v2/sales") throw { response: { status: 422, data: { message: "Pago rechazado" } } };
    return { data: { id: 4, warehouse_ids: [] } };
  });
  await act(async () => root.render(<Harness classic />));
  act(() => button("Cambiar a Masa").click());
  expect(host.querySelector("h2").textContent).toBe("Masa");
  change("0,500");
  expect(field("amount").value).toBe("10.00");
  await act(async () => button("Cobrar").click());
  expect(client.post).toHaveBeenCalledWith("/pos/4/quick-sale/preview", { product_id: 28116, weight_kg: "0.500" });
  expect(field().value).toBe("0,500");
  expect(host.textContent).toContain("Pago rechazado");
  await act(async () => button("Cobrar").click());
  expect(client.post.mock.calls.filter(([path]) => path.endsWith("/preview"))).toHaveLength(2);
});

test("zero configured favorites restores the catalog and ignores old browser favorites", async () => {
  productIds = [];
  await act(async () => root.render(<Harness classic />));
  await act(async () => new Promise(resolve => setTimeout(resolve, 20)));
  expect(host.textContent).toContain("Producto por pieza");
  expect(button("Cobrar")).toBeUndefined();
});

test.each([false, true])("can search the full catalog and return to the default favorite (classic: %s)", async classic => {
  await act(async () => root.render(<Harness classic={classic} />));
  expect(host.querySelector('input[inputmode="search"]')).toBeNull();
  await act(async () => button("Buscar otros productos").click());
  await act(async () => new Promise(resolve => setTimeout(resolve, 20)));
  const search = host.querySelector('input[inputmode="search"]');
  expect(search).not.toBeNull();
  expect(document.activeElement).toBe(search);
  expect(host.textContent).toContain("Producto por pieza");
  expect(button("Cobrar")).toBeUndefined();
  await act(async () => button("Volver a cobro rápido").click());
  expect(host.querySelector("h2").textContent).toBe("Tortilla blanca");
  expect(host.querySelector('input[inputmode="search"]')).toBeNull();
});

test.each([false, true])("shows the selected product photo and falls back to the scoped product detail (classic: %s)", async classic => {
  await act(async () => root.render(<Harness classic={classic} />));
  expect(host.querySelector('figure img[alt="Tortilla blanca"]').getAttribute("src")).toBe("/tortilla.jpg");
  expect(client.get).not.toHaveBeenCalledWith("/pos/products/28112", expect.anything());
  await act(async () => button("Cambiar a Masa").click());
  expect(client.get).toHaveBeenCalledWith("/pos/products/28116", expect.anything());
  const image = host.querySelector('figure img[alt="Masa"]');
  expect(image.getAttribute("src")).toBe("/masa.jpg");
  expect(host.querySelector('figure img[alt="Tortilla blanca"]')).toBeNull();
  act(() => Simulate.error(image));
  expect(host.querySelector("figure").textContent).toBe("Sin foto");
  expect(field()).not.toBeNull();
});
