import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { CashHistory, CashReport } from "./CashReports";

test("shows the production and reconciliation of a cut without a captured leftover", () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    act(() => root.render(<CashReport client={{}} path="/cash" report={{
      session: { id: 4 },
      nixtamal: {
        totals: { maize_kg: 100, nixtamal_kg: 210, estimated_tortilla_kg: 168 },
        batches: [{ id: 1, bultos: 2, kg_per_bulto: 25, bultos_secondary: 1, secondary_kg_per_bulto: 50, leftover_nixtamal_kg: 10 }],
        sold_kg: { masa: "10.000", tortilla: "20.000", nixtamal: "5.000" },
        estimated_nixtamal_remaining_kg: "170.000", closing_nixtamal_kg: null, difference_nixtamal_kg: null,
      },
    }} />));
    for (const text of ["Bultos de 25 kg · 2", "Bultos de 50 kg · 1", "Sobrante anterior · 10 kg"]) {
      expect(host.textContent).toContain(text);
    }
    const metrics = [...host.querySelectorAll("dt")].map(term => [term.textContent, term.nextElementSibling.textContent]);
    expect(Object.fromEntries(metrics)).toEqual({
      "Masa vendida neta": "10 kg", "Tortillas vendidas netas": "20 kg", "Nixtamal vendido neto": "5 kg",
      "Sobrante estimado": "170 kg", "Sobrante real": "Sin capturar", "Diferencia": "Sin capturar",
    });
  } finally {
    act(() => root.unmount());
  }
});

test("shows the POS sale states in Spanish in the cash report", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const statuses = ["paid", "credit", "credit_paid", "cancelled", "partially_cancelled", "devuelta", "devuelta_parcial", "open"];
  try {
    await act(async () => root.render(
      <CashReport client={{}} path="/cash" report={{
        session: { id: 4 },
        sales: statuses.map((status, id) => ({ id, status })),
      }} />,
    ));
    expect([...host.querySelectorAll("tbody .MuiChip-label")].map((label) => label.textContent)).toEqual([
      "Venta pagada", "Venta a crédito pendiente", "Venta a crédito saldada", "Venta cancelada",
      "Cancelación parcial", "Venta devuelta", "Devolución parcial", "Venta pendiente",
    ]);
  } finally {
    act(() => root.unmount());
  }
});

test("shows compact classic production with expandable lots and inventory tables with icons", () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const item = { product_id: 10, warehouse_id: 45, sku: "MAIZ", product: "Bulto de maíz", warehouse: "Principal", quantity: "5.500" };
  const report = {
    session: { id: 4 },
    nixtamal: { totals: { nixtamal_kg: "50.000" }, batches: [
      { id: 1, bultos: 1, kg_per_bulto: 25, nixtamal_kg: 50, warehouse_name: "Principal" },
    ] },
    inventory: { opening: { items: [item] }, closing: { items: [{ ...item, quantity: "4.500" }] } },
  };
  try {
    act(() => root.render(<CashReport client={{}} path="/cash" report={report} classic />));
    const lot = host.querySelector("details");
    expect(lot.querySelector("summary").textContent).toContain("Lote 1");
    expect(lot.open).toBe(false);
    act(() => lot.querySelector("summary").click());
    expect(lot.open).toBe(true);
    expect(lot.textContent).toContain("1 bulto(s) de 25 kg");
    expect(lot.textContent).toContain("Principal");
    const tables = [...host.querySelectorAll("table")];
    expect(tables).toHaveLength(2);
    expect(tables[0].querySelectorAll("thead svg")).toHaveLength(5);
    expect(tables[0].querySelector("tbody .MuiChip-label").textContent).toBe("5.5");
    expect(tables[1].querySelector("tbody .MuiChip-label").textContent).toBe("4.5");
  } finally { act(() => root.unmount()); }
});

test("shows classic cash cuts as cards and opens the selected report", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const session = { id: 9, opened_at: "2026-12-10T15:00:00Z", closed_at: "2026-12-10T22:00:00Z", has_difference: false };
  const client = { get: jest.fn().mockImplementation(async url => ({ data: url.endsWith("/9")
    ? { session } : { data: [session, { id: 10, opened_at: "2026-12-10T22:00:00Z" }], last_page: 1 } })) };
  try {
    await act(async () => root.render(<CashHistory client={client} path="/cash" classic />));
    expect(host.querySelector("table")).toBeNull();
    const cards = [...host.querySelectorAll("article")];
    expect(cards.map(card => card.getAttribute("aria-label"))).toEqual(["Sesión de caja #9", "Sesión de caja #10"]);
    expect(cards[0].textContent).toContain("Sin diferencia");
    expect(cards[1].textContent).toContain("Pendiente");
    await act(async () => cards[0].querySelector('[aria-label="Ver reporte de caja 9"]').click());
    expect(client.get).toHaveBeenLastCalledWith("/cash/history/9", expect.anything());
    expect(host.textContent).toContain("Reporte de caja #9");
  } finally { act(() => root.unmount()); }
});

test("requests one filtered API page at a time with a Monday-to-Monday range in Mexico City", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-11-19T19:00:00Z"));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const session = (id, date, has_difference) => ({ id, opened_at: date, closed_at: date, has_difference });
  const client = { get: jest.fn().mockResolvedValue({ data: { last_page: 2, data: [
    session(3, "2026-11-23T05:59:59Z", true),
    session(2, "2026-11-16T06:00:00Z", false),
  ] } }) };
  const rows = () => [...host.querySelectorAll("tbody th")].map((cell) => cell.textContent);
  const button = (label) => [...host.querySelectorAll("button")].find((item) => item.textContent === label);
  const range = { from: "2026-11-16T00:00:00-06:00", to: "2026-11-23T00:00:00-06:00" };
  const request = (index) => client.get.mock.calls[index][1].params;
  try {
    await act(async () => root.render(<CashHistory client={client} path="/cash" />));
    expect(rows()).toEqual(["#3", "#2"]);
    expect(host.querySelector(".MuiChip-colorError").textContent).toBe("Con diferencia");
    expect(host.querySelector(".MuiChip-colorSuccess").textContent).toBe("Sin diferencia");
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(request(0)).toEqual({ ...range, page: 1 });
    expect(button("Siguiente").disabled).toBe(true);
    await act(async () => host.querySelector('input[type="checkbox"]').click());
    expect(request(1)).toEqual({ ...range, page: 1, has_difference: 1 });
    await act(async () => button("2").click());
    expect(request(2)).toEqual({ ...range, page: 2, has_difference: 1 });
    await act(async () => button("Anterior").click());
    expect(request(3)).toEqual({ from: "2026-11-09T00:00:00-06:00", to: range.from, page: 1, has_difference: 1 });
    expect(client.get).toHaveBeenCalledTimes(4);
  } finally {
    act(() => root.unmount());
    host.remove();
    jest.useRealTimers();
  }
});
