import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import ProductCard from "./ProductCard";
import { productStock } from "../../utils/productInventory";

test("variant selections create separate cart keys for each warehouse while parent stock is zero", () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"); document.body.appendChild(host);
  const root = createRoot(host), onAdd = jest.fn();
  const product = { id: 1, name: "Producto", stock: 0, has_variants: true, price: 100, use_warehouse_inventory: true, variants: [
    { id: 11, name: "Variante", stock: 0, warehouse_stocks: [{ warehouse_id: 2, warehouse_name: "Guerrero", stock: 3, price: 120 }, { warehouse_id: 3, warehouse_name: "Yucatán", stock: 4 }] },
  ] };
  const button = text => [...document.querySelectorAll("button")].find(b => b.textContent.includes(text));
  try {
    act(() => root.render(<table><tbody><ProductCard product={product} cart={[]} onAdd={onAdd} getQuantityInCart={() => 0} getAvailableStock={productStock} getProductImage={() => null} /></tbody></table>));
    expect(host.querySelector("td:last-child").textContent).toBe("7");
    expect(host.textContent).not.toContain("Sin stock");
    act(() => Simulate.click(button("Ver variantes")));
    const chooseWarehouse = name => {
      act(() => Simulate.mouseDown(document.querySelector('[role="combobox"]'), { button: 0 }));
      const option = [...document.querySelectorAll('[role="option"]')].find(option => option.textContent.includes(name));
      act(() => Simulate.click(option));
      act(() => Simulate.click(button("Agregar al carrito")));
    };
    chooseWarehouse("Guerrero");
    chooseWarehouse("Yucatán");
    expect(onAdd.mock.calls[0][0].original_price).toBe(120);
    expect(onAdd.mock.calls[0][0].price).toBe(120);
    expect(onAdd.mock.calls[1][0].original_price).toBe(100);
    expect(onAdd.mock.calls.map(([item]) => [item.cart_key, item.variant_id, item.warehouse_id])).toEqual([["1-v11-w2", 11, 2], ["1-v11-w3", 11, 3]]);
  } finally { act(() => root.unmount()); host.remove(); }
});

test.each([false, true])("captures 350 g at the warehouse price in the POS layout (classic: %s)", classic => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const onAdd = jest.fn();
  const product = { id: 20, name: "Masa", price: 50, sold_by_weight: true, use_warehouse_inventory: true,
    warehouse_inventories: [{ warehouse_id: 7, qty: "20.000", price: "40.00" }] };
  const card = <ProductCard classic={classic} product={product} cart={[]} onAdd={onAdd}
    getQuantityInCart={() => 0} getAvailableStock={productStock} getProductImage={() => null} />;
  try {
    act(() => root.render(classic ? card : <table><tbody>{card}</tbody></table>));
    act(() => host.querySelector('[aria-label="Capturar peso de Masa"]').click());
    const dialog = document.querySelector('[role="dialog"]');
    const form = dialog.querySelector("form") ?? dialog.closest("form");
    const submit = dialog.querySelector('button[type="submit"]');
    expect(submit.disabled).toBe(true);
    const unit = [...dialog.querySelectorAll('[role="combobox"]')].at(-1);
    act(() => Simulate.mouseDown(unit, { button: 0 }));
    act(() => Simulate.click([...document.querySelectorAll('[role="option"]')].find(option => option.textContent === "g")));
    const input = dialog.querySelector('input[inputmode="decimal"]');
    act(() => {
      input.value = "350";
      Simulate.change(input);
    });
    expect(dialog.textContent).toContain("14.00 MXN");
    expect(submit.disabled).toBe(false);
    act(() => Simulate.submit(form));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({
      quantity: 0.35, warehouse_id: 7, sold_by_weight: true, price: 40,
    }), product);
  } finally { act(() => root.unmount()); host.remove(); }
});

test("classic product card shows image and price and adds the same inventory selection", () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"); document.body.appendChild(host); const root = createRoot(host), onAdd = jest.fn();
  const product = { id: 2, name: "Producto", sku: "ABC", price: 100, stock: 5, discount: 15 };
  try {
    act(() => root.render(<ProductCard classic product={product} cart={[]} onAdd={onAdd} getQuantityInCart={() => 0} getAvailableStock={productStock} getProductImage={() => "https://example.com/product.png"} />));
    expect(host.querySelector("img").src).toContain("product.png"); expect(host.textContent).toContain("SKU: ABC");
    expect(host.querySelector("s").textContent).toBe("$100.00");
    expect(host.querySelector('[aria-label="15% de descuento"]').textContent).toBe("−15%");
    expect(host.textContent).toContain("$85.00");
    act(() => host.querySelector('button[aria-label="Agregar Producto"]').click());
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ product_id: 2, price: 85, quantity: 1 }));
  } finally { act(() => root.unmount()); host.remove(); }
});
