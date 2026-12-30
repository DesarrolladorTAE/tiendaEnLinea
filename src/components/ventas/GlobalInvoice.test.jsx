import React, { act } from "react";
import { createRoot } from "react-dom/client";
import GlobalInvoice from "./GlobalInvoice";
import client from "../../config/axiosClient";
import posClient from "../../config/axiosClientPOS";
import { useTerminalSales } from "./RetainedSales";
import { invoiceBatches, mexicoPeriod, paymentGroups, selectSales } from "./globalInvoiceUtils";

jest.mock("../../config/axiosClient", () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock("../../config/axiosClientPOS", () => ({ get: jest.fn() }));

test("limita los detalles de ventas a la terminal activa", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  posClient.get.mockResolvedValue({ data: { data: [
    { id: 10, folio_venta: "A-10", isr_retention_total: "12.50" },
    { id: 11, isr_retention_total: "0" },
    { id: 12, isr_retention_total: "5", invoice_status: "timbrada" },
    { id: 13, isr_retention_total: "6", pos_location_id: 9 },
  ] } });
  try {
    function Terminal() {
      const terminal = useTerminalSales({ terminalId: 7, branch: 2, period: "2026-12" });
      return <span>{terminal.rows?.map(row => row.id).join(",")}</span>;
    }
    await act(async () => root.render(<Terminal />));
    expect(host.textContent).toBe("10,11,12");
  } finally {
    act(() => root.unmount());
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("cierre anual y 72 horas en Ciudad de México", () => {
  expect(mexicoPeriod(new Date("2027-01-01T05:59:59Z")).current).toBe("2026-12");
  expect(mexicoPeriod(new Date("2027-01-04T05:59:59Z")).valid("2026-12")).toBe(true);
  expect(mexicoPeriod(new Date("2027-01-04T06:00:00Z")).valid("2026-12")).toBe(false);
});

test("selecciona todas y separa lotes de hasta 500 ventas por forma de pago", () => {
  const rows = Array.from({ length: 501 }, (_, i) => ({ sale_id: i + 1, total_amount: "1.15", payment_form: "01" }));
  const selected = selectSales(new Map(), rows, true);
  expect(selected.size).toBe(501);
  expect(selected.get(1)).toEqual({ cents: 115, form: "01" });
  const extra = selectSales(selected, ["03", "04", "28", "99", null].map((payment_form, i) =>
    ({ sale_id: 600 + i, total_amount: "2.01", payment_form })), true);
  expect(extra.size).toBe(504);
  const groups = [...paymentGroups(extra).values()];
  expect(groups.map(g => g.cents)).toEqual([57615, 201, 201, 201]);
  expect(invoiceBatches(groups).map(g => [g.form, g.ids.length])).toEqual([
    ["01", 500], ["01", 1], ["03", 1], ["04", 1], ["28", 1],
  ]);
  expect(selectSales(selected, rows.slice(0, 2), false).size).toBe(499);
});

test.each(["together", "separate", "cancel", "mixed", "filtered"])("confirma el modo %s antes de enviar y no reintenta un 502", async mode => {
  const mixed = mode === "mixed" || mode === "filtered";
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  client.post.mockReset();
  client.get.mockImplementation(async (url, config) => {
    if (url === "/perfil/mi-tienda") return { data: { id: 7 } };
    if (url === "/branches") return { data: [{ id: 2, name: "Centro" }] };
    if (url.endsWith("/15")) return { data: { data: { id: 15, status: "review" } } };
    return { data: {
      issuer: { fiscal_data_ready: true, stamp_credentials_ready: true },
      requires_review: 1,
      payment_groups: [{ payment_form: "01", sales: 2, total_amount: "2.30" },
        ...(mixed ? [{ payment_form: "28", sales: 1, total_amount: "5.00" }] : [])],
      sales: { per_page: 2, last_page: 2, data: [
        { sale_id: config.params.page, sold_at: "2026-12-0" + config.params.page, total_amount: "1.15", iva_total: "0.00", payment_form: "01" },
        { sale_id: 99, client_id: 7, total_amount: "10.00", iva_total: "0.00", payment_form: "01" },
        ...(mixed && config.params.page === 2 ? [{ sale_id: 3, total_amount: "5.00", payment_form: "28" }] : []),
      ] },
    } };
  });
  if (mode === "separate" || mode === "mixed") client.post.mockResolvedValueOnce({ data: { data: { id: 14, status: "stamped" } } });
  client.post.mockRejectedValue({ response: { status: 502, data: { invoice_id: 15 } } });
  const click = label => act(async () => {
    const button = [...(document.querySelector('[role="dialog"]') || host).querySelectorAll("button")].find(b => b.textContent === label);
    (button || host.querySelector('input[aria-label="' + label + '"]')).click();
  });
  try {
    await act(async () => root.render(<GlobalInvoice initialBranch={2} setSending={jest.fn()} />));
    expect(host.textContent).toContain("Por revisar: 1.");
    expect(host.querySelector('input[aria-label="Venta 99"]').disabled).toBe(true);
    expect(host.textContent).not.toContain("Siguiente");
    await click("Ver por día");
    await click("Ver todas");
    expect(host.querySelector('input[aria-label="Venta 1"]')).not.toBeNull();
    expect(host.querySelector('input[aria-label="Venta 2"]')).not.toBeNull();
    await click("Seleccionar todas");
    expect(host.textContent).toContain(mixed ? "$7.30" : "$2.30");
    if (mode === "filtered") {
      await act(async () => host.querySelector('button[aria-label="Tarjeta de débito"]').click());
      expect(host.querySelector('input[aria-label="Venta 2"]')).toBeNull();
      expect(host.querySelector('input[aria-label="Venta 3"]').checked).toBe(true);
    }
    await click("Timbrar global");
    expect(client.post).not.toHaveBeenCalled();
    if (mode === "filtered") {
      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog.textContent).toContain("Tarjeta de débito");
      expect(dialog.textContent).toContain("$5.00");
      expect(dialog.textContent).not.toContain("Efectivo");
      await click("Sí, timbrar");
      expect(client.post.mock.calls.map(call => call[1].sale_ids)).toEqual([[3]]);
      return;
    }
    if (mode === "cancel") {
      await click("Cancelar");
      expect(client.post).not.toHaveBeenCalled();
      return;
    }
    if (mode === "mixed") expect(document.querySelector('[role="dialog"]').textContent).toContain("Una factura por forma de pago");
    await act(async () => document.querySelector('input[value="' + (mode === "mixed" ? "together" : mode) + '"]').click());
    await click(mode === "together" ? "Sí, timbrar" : "Sí, timbrar 2 facturas");
    expect(client.post.mock.calls.map(call => call[1].sale_ids)).toEqual(mode === "mixed" ? [[1, 2], [3]] : mode === "separate" ? [[1], [2]] : [[1, 2]]);
    if (mode === "separate") expect(host.textContent).toContain("Lote #14");
    expect(host.textContent).toContain("Requiere conciliación");
    expect(localStorage.getItem("globalInvoice:7")).toBe("15");
  } finally {
    act(() => root.unmount());
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
