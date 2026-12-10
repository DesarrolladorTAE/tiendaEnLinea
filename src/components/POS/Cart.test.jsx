import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import client from "../../config/axiosClientPOS";
import Cart from "./Cart";

jest.mock("../../config/axiosClientPOS", () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));
jest.mock("../../utils/alerts", () => ({ showError: jest.fn(), showSuccess: jest.fn() }));

test("recalculates an edited weight and prevents moving to payment with invalid precision or stock", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  client.get.mockResolvedValue({ data: [] });
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  function Harness() {
    const [cart, setCart] = useState([{
      id: "20-w7-kg-40", product_id: 20, warehouse_id: 7, name: "Masa",
      sold_by_weight: true, price: 40, quantity: 0.350, stock_available: 2,
    }]);
    return <Cart cart={cart} setCart={setCart} />;
  }
  try {
    await act(async () => root.render(<Harness />));
    const input = host.querySelector('input[aria-label="Peso en kg de Masa"]');
    const next = [...host.querySelectorAll("button")].find(button => button.textContent === "Continuar");
    const changeWeight = value => act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(host.textContent).toContain("$14.00");
    changeWeight("1.3501");
    expect(next.disabled).toBe(true);
    changeWeight("2.001");
    expect(next.disabled).toBe(true);
    changeWeight("1.350");
    expect(next.disabled).toBe(false);
    expect(host.textContent).toContain("$54.00");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test("registers a fully discounted product with no payment", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  client.get.mockResolvedValue({ data: [] });
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const onCheckout = jest.fn().mockResolvedValue({ id: 1 });
  function Harness() {
    const [cart, setCart] = useState([{ id: 1, name: "Producto", price: 100, price_original: 100, quantity: 1 }]);
    return <Cart classic cart={cart} setCart={setCart} onCheckout={onCheckout} />;
  }
  const button = (label) => [...document.querySelectorAll("button")].find((item) => item.textContent === label);

  try {
    await act(async () => root.render(<Harness />));
    act(() => host.querySelector('[aria-label="Editar descuento"]').click());
    const dialog = document.querySelector('[role="dialog"]');
    const [discount, price] = dialog.querySelectorAll('input[type="number"]');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(price, "0");
      price.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(discount.value).toBe("100");
    act(() => button("Aplicar cambios").click());
    expect(host.textContent).not.toContain("Método(s) de pago");
    await act(async () => button("Registrar venta sin pago").click());
    expect(onCheckout).toHaveBeenCalledWith(expect.objectContaining({
      total_amount: "0.000000",
      payments: [],
      items: [expect.objectContaining({
        unit_price: "0.000000",
        original_price: "100.000000",
        discount_percent: "100.00",
      })],
    }), expect.anything());
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test("increases and edits the quantity of a product sold without stock", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  client.get.mockResolvedValue({ data: [] });
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  function Harness() {
    const [cart, setCart] = useState([{
      id: 16, name: "Servicio", price: 25, quantity: 1, stock_available: 0, sell_without_stock: true,
    }]);
    return <Cart cart={cart} setCart={setCart} />;
  }
  try {
    await act(async () => root.render(<Harness />));
    const input = host.querySelector('input[aria-label="Piezas de Servicio"]');
    const increment = host.querySelector('[aria-label="Aumentar cantidad"]');
    expect(increment.disabled).toBe(false);
    act(() => increment.click());
    expect(input.value).toBe("2");
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "4");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(host.textContent).toContain("$100.00");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
