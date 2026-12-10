import React, { act } from "react";
import { createRoot } from "react-dom/client";
import client from "../../config/axiosClient";
import AdminCashDialog from "./AdminCashDialog";

jest.mock("../../config/axiosClient", () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn() },
}));

test("loads the saved report warehouses and saves only additional IDs, including an empty selection", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  client.get.mockResolvedValue({
    data: {
      report_warehouses: [
        { id: 10, name: "Mostrador", assigned_to_pos: true, included_in_cash_report: true },
        { id: 11, name: "Bodega", assigned_to_pos: false, included_in_cash_report: true },
        { id: 12, name: "Anexo", assigned_to_pos: false, included_in_cash_report: false },
      ],
    },
  });
  client.put.mockResolvedValue({});

  try {
    await act(async () => root.render(<AdminCashDialog pos={{ id: 7, name: "Terminal" }} onClose={jest.fn()} />));
    const section = label => [...document.querySelectorAll('[aria-pressed]')].find(button => button.textContent === label);
    const schedule = document.querySelector('input[type="time"]');
    expect(section("Control y horario").getAttribute("aria-pressed")).toBe("true");
    expect(schedule.closest("[hidden]")).toBeNull();
    act(() => section("Otras configuraciones").click());
    expect(section("Otras configuraciones").getAttribute("aria-pressed")).toBe("true");
    expect(section("Almacenes")).toBeUndefined();
    expect(section("Tiempo extra")).toBeUndefined();
    expect(document.querySelector('[role="dialog"]').textContent).toContain("Tiempo extra");
    expect(schedule.closest("[hidden]")).not.toBeNull();
    const save = [...document.querySelectorAll("button")].find((button) => button.textContent === "Guardar almacenes del reporte");
    const [assigned, saved, extra] = save.form.querySelectorAll('input[type="checkbox"]');
    expect(assigned.checked).toBe(true);
    expect(assigned.disabled).toBe(true);
    expect(saved.checked).toBe(true);
    expect(extra.checked).toBe(false);

    act(() => saved.click());
    await act(async () => save.click());
    expect(client.put).toHaveBeenLastCalledWith("/pos/7/cash/report-warehouses", { warehouse_ids: [] });

    act(() => extra.click());
    await act(async () => save.click());
    expect(client.put).toHaveBeenLastCalledWith("/pos/7/cash/report-warehouses", { warehouse_ids: [11, 12] });
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test("saves both maize sizes with the assigned warehouse and the default factors", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const tortilla_config = {
    maize_product_id: 10, secondary_maize_product_id: 13, kg_per_bulto: 25,
    secondary_kg_per_bulto: 50, masa_product_id: 11, tortilla_product_id: 12, nixtamal_product_id: 14, warehouse_id: 7,
    additional_masa_product_ids: [15], additional_tortilla_product_ids: [16, 17],
  };
  client.get.mockImplementation(async url => ({
    data: url.endsWith("products-with-variants")
      ? [10, 11, 12, 13, 14, 15, 16, 17].map(id => ({ id, name: `Producto ${id}`, use_warehouse_inventory: id === 10 || id === 13 }))
      : { session: null, tortilla_config, report_warehouses: [{ id: 7, assigned_to_pos: true, name: "Bodega" }] },
  }));
  const button = label => [...document.querySelectorAll("button")].find(row => row.textContent === label);
  try {
    await act(async () => root.render(<AdminCashDialog pos={{ id: 7, branch_id: 2 }} onClose={jest.fn()} />));
    expect(button("Editar producción").closest("[hidden]")).not.toBeNull();
    act(() => button("Nixtamal").click());
    expect(button("Editar producción").closest("[hidden]")).toBeNull();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog.textContent).toContain("168 kg de tortillas estimadas");
    expect(dialog.querySelector('[role="combobox"]')).toBeNull();
    await act(async () => button("Editar producción").click());
    expect(dialog.querySelector('[role="combobox"]')).not.toBeNull();
    expect(dialog.textContent).not.toContain("Cómo se calculan los kilos");
    await act(async () => button("Guardar producción").click());
    expect(client.put).toHaveBeenLastCalledWith("/pos/7/cash/tortilla", { ...tortilla_config, nixtamal_factor: 2, tortilla_factor: 0.8 });
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
