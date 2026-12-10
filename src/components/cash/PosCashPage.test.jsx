import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import client from "../../config/axiosClientPOS";
import PosCashPage from "./PosCashPage";

jest.mock("../../config/axiosClientPOS", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

test.each([[false, "without"], [true, "with"]])("opens cash using the selected optional fund mode (classic: %s)", async (classic, mode) => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const cash = {
    status: { cash_control_enabled: true, opening_amount_required: false },
    refresh: jest.fn().mockResolvedValue(null),
    openSession: jest.fn().mockResolvedValue({ session: { id: 5 } }),
  };
  const button = label => [...host.querySelectorAll("button")].find(node => node.textContent === label);
  try {
    act(() => root.render(<PosCashPage cash={cash} posId={7} classic={classic} />));
    expect(button("Sin fondo").getAttribute("aria-pressed")).toBe("true");
    expect(host.querySelector('input[name="opening_amount"]')).toBeNull();
    act(() => button("Con fondo").click());
    const input = host.querySelector('input[name="opening_amount"]');
    expect(input.required).toBe(true);
    expect(button("Abrir caja").disabled).toBe(true);
    act(() => { input.value = "500"; Simulate.change(input); });
    if (mode === "without") act(() => button("Sin fondo").click());
    await act(async () => button(mode === "without" ? "Abrir sin fondo" : "Abrir caja").click());
    expect(cash.openSession).toHaveBeenCalledWith(mode === "without" ? {} : { opening_amount: 500 });
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test("keeps the opening amount required when the store requests it", () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    const cash = { status: { cash_control_enabled: true, opening_amount_required: true } };
    act(() => root.render(<PosCashPage cash={cash} posId={7} />));
    expect(host.querySelector('[aria-label="Fondo inicial"]')).toBeNull();
    expect(host.querySelector('input[name="opening_amount"]').required).toBe(true);
    expect(host.querySelector('button[type="submit"]').disabled).toBe(true);
  } finally { act(() => root.unmount()); }
});

test.each([[false, ""], [true, "0"]])("opens configured tortilla cash without production (classic: %s)", async (classic, value) => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const cash = {
    status: {
      cash_control_enabled: true,
      opening_amount_required: false,
      tortilla_config: { maize_product_id: 10, secondary_maize_product_id: 13, kg_per_bulto: 25, secondary_kg_per_bulto: 50 },
    },
    refresh: jest.fn().mockResolvedValue(null),
    openSession: jest.fn().mockResolvedValue({ session: { id: 5 } }),
  };
  try {
    act(() => root.render(<PosCashPage cash={cash} posId={7} classic={classic} />));
    for (const name of ["bultos", "bultos_secondary", "leftover_nixtamal_kg"]) {
      const field = host.querySelector(`input[name="${name}"]`);
      expect(field.required).toBe(false);
      field.value = value;
    }
    const submit = [...host.querySelectorAll("button")].find(button => button.textContent === "Abrir sin fondo");
    await act(async () => submit.click());
    expect(cash.openSession).toHaveBeenCalledWith({});
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test.each([false, true])("records opening and additional batches (classic: %s)", async classic => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const session = { id: 4, opening_amount: 0 };
  const status = {
    cash_control_enabled: true,
    opening_amount_required: false,
    tortilla_config: { maize_product_id: 10, secondary_maize_product_id: 13, kg_per_bulto: 25, secondary_kg_per_bulto: 50, warehouse_id: 45 },
    report_warehouses: [
      { id: 45, name: "Principal", assigned_to_pos: true, is_active: true },
      { id: 47, name: "Bodega", assigned_to_pos: true, is_active: true },
      { id: 48, name: "Inactivo", assigned_to_pos: true, is_active: false },
      { id: 49, name: "Solo reporte", assigned_to_pos: false, is_active: true },
    ],
  };
  const cash = {
    status,
    openSession: jest.fn().mockResolvedValue({ session }),
    refresh: jest.fn().mockResolvedValue(null),
    canSell: true,
  };
  client.post.mockResolvedValue({ data: { totals: { nixtamal_kg: 310 }, batches: [{ id: 1, bultos_secondary: 1 }] } });
  const input = name => host.querySelector(`input[name="${name}"]`);
  const warehouse = () => host.querySelector('select[name="warehouse_id"]');
  try {
    act(() => root.render(<PosCashPage cash={cash} posId={7} classic={classic} />));
    input("bultos").value = "2";
    input("bultos_secondary").value = "1";
    input("leftover_nixtamal_kg").value = "10";
    expect([...warehouse().options].map(option => option.value)).toEqual(["", "47"]);
    warehouse().value = "47";
    await act(async () => Simulate.submit(input("bultos").form));
    expect(cash.openSession).toHaveBeenCalledWith({ bultos: 2, bultos_secondary: 1, warehouse_id: 47, leftover_nixtamal_kg: 10 });

    act(() => root.render(<PosCashPage cash={{ ...cash, status: { ...status, session } }} posId={7} classic={classic} />));
    act(() => [...host.querySelectorAll("button")].find(button => button.textContent === "Hacer corte").click());
    expect(input("leftover_nixtamal_kg")).toBeNull();
    input("bultos_secondary").value = "1";
    warehouse().value = "47";
    await act(async () => Simulate.submit(input("bultos_secondary").form));
    expect(client.post).toHaveBeenLastCalledWith("/pos/7/cash/nixtamal", { bultos: 0, bultos_secondary: 1, warehouse_id: 47 });
    input("bultos_secondary").value = "1";
    await act(async () => Simulate.submit(input("bultos_secondary").form));
    expect(client.post).toHaveBeenLastCalledWith("/pos/7/cash/nixtamal", { bultos: 0, bultos_secondary: 1 });
    expect(host.textContent).toContain("310 kg");
    expect(host.textContent).toContain("Lote 1");
    expect(input("bultos_secondary").value).toBe("");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

test.each([[false, "12,5", 12.5], [true, "", null]])("saves zero separately and submits the optional closing weight (classic: %s)", async (classic, closingValue, expected) => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const session = { id: 8, opening_amount: 500 };
  const cash = {
    status: { session, cash_control_enabled: true, tortilla_config: { maize_product_id: 10, kg_per_bulto: 25 } },
    refresh: jest.fn().mockResolvedValue(null),
    recordCut: jest.fn(),
    canSell: true,
  };
  client.put.mockResolvedValue({ data: { closing_nixtamal_kg: 0 } });
  client.post.mockResolvedValue({ data: { session: { ...session, closed_at: "2026-12-10T20:00:00Z" } } });
  client.get.mockResolvedValue({ data: {
    session: { ...session, closed_at: "2026-12-10T20:00:00Z", estimated_closing_nixtamal_kg: "529.000" },
    nixtamal: {
      estimated_nixtamal_remaining_kg: "529.000", closing_nixtamal_kg: expected ?? 0,
      difference_nixtamal_kg: 529 - (expected ?? 0), sold_kg: { masa: "1.000" },
    },
  } });
  const button = label => [...host.querySelectorAll("button")].find(node => node.textContent === label);
  const change = (input, value) => act(() => { input.value = value; Simulate.change(input); });
  try {
    act(() => root.render(<PosCashPage cash={cash} posId={7} classic={classic} />));
    const input = host.querySelector('input[name="closing_nixtamal_kg"]');
    expect(button("Guardar sobrante real").disabled).toBe(true);
    change(input, "0");
    await act(async () => button("Guardar sobrante real").click());
    expect(client.put).toHaveBeenLastCalledWith("/pos/7/cash/nixtamal-leftover", { closing_nixtamal_kg: 0 });
    expect(host.textContent).toContain("Sobrante real guardado.");
    change(input, closingValue);
    change(input.form.elements.namedItem("closing_amount"), "500");
    await act(async () => Simulate.submit(input.form));
    expect(client.post).toHaveBeenLastCalledWith("/pos/7/cash/close", {
      closing_amount: 500,
      ...(expected === null ? {} : { closing_nixtamal_kg: expected }),
    });
    expect(client.get).toHaveBeenLastCalledWith("/pos/7/cash/history/8", expect.anything());
    const metric = label => [...host.querySelectorAll("dt")].find(item => item.textContent === label)?.nextElementSibling.textContent;
    expect(metric("Sobrante estimado")).toBe("529 kg");
    expect(metric("Sobrante real")).toBe(`${expected ?? 0} kg`);
    expect(metric("Masa vendida neta")).toBe("1 kg");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
