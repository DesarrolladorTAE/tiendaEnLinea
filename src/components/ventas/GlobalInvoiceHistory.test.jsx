import React, { act } from "react";
import { createRoot } from "react-dom/client";
import GlobalInvoiceHistory from "./GlobalInvoiceHistory";
import { canRelease } from "./ReleaseInvoiceDialog";
import client from "../../config/axiosClient";

jest.mock("../../config/axiosClient", () => ({
  get: jest.fn(), post: jest.fn(), defaults: { baseURL: "https://api.example.test/api/" },
}));

const review = { id: 15, status: "review", serie: "MTELMX", folio: "10", sales_count: 154, total: "22069.60" };

test.each(["uuid", "external_id", "stamped_at", "xml_url", "pdf_url"])("impide liberar si existe %s", key => {
  expect(canRelease({ ...review, [key]: "dato" })).toBe(false);
});

test.each(["cancel", "success", "conflict"])("confirmación de no emisión: %s", async mode => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem("AUTH_TOKEN", "test-store");
  const host = document.createElement("div");
  const root = createRoot(host);
  const onReleased = jest.fn();
  const path = "/admin/public-general-invoices";
  let invoice = review;
  client.get.mockReset().mockImplementation(async url => url === path
    ? { data: { invoices: { last_page: 1, data: [invoice] } } }
    : { data: { data: invoice, sale_ids: [101] } });
  client.post.mockReset().mockImplementation(async () => {
    if (mode === "conflict") throw { response: { status: 409, data: { message: "Reservas inconsistentes" } } };
    invoice = { ...review, status: "released", client_confirmation_note: "Verificación manual" };
    return { status: 200, data: { data: invoice, released_sales: 154 } };
  });
  const button = label => [...document.querySelectorAll("button")].find(b => b.textContent === label);
  const click = label => act(async () => button(label).click());
  try {
    await act(async () => root.render(<GlobalInvoiceHistory branches={[{ id: 6, name: "Centro" }]}
      initialBranch={6} initialPeriod="2026-12" token="test-store" onReleased={onReleased} onClose={jest.fn()} />));
    await click("Revisar lote");
    await click("Liberar ventas");
    expect(button("Confirmar liberación").disabled).toBe(true);
    if (mode === "cancel") {
      await click("Cancelar");
      expect(client.post).not.toHaveBeenCalled();
      return;
    }
    await act(async () => document.querySelector('input[type="checkbox"]').click());
    expect(button("Confirmar liberación").disabled).toBe(true);
    const note = document.querySelector("textarea");
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(note, "Verificación manual");
      note.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await click("Confirmar liberación");
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith(path + "/15/confirm-not-issued", {
      confirmed_not_issued: true, serie: "MTELMX", folio: "10", note: "Verificación manual",
    }, expect.any(Object));
    if (mode === "conflict") {
      expect(onReleased).not.toHaveBeenCalled();
      expect(button("Confirmar liberación").disabled).toBe(true);
      expect(document.body.textContent).toContain("Reservas inconsistentes");
    } else {
      expect(onReleased).toHaveBeenCalledWith(invoice);
      expect(document.body.textContent).toContain("Ventas liberadas: 154");
      expect(client.get.mock.calls.filter(([url]) => url === path)).toHaveLength(2);
      await click("Ver detalle");
      expect(document.body.textContent).toContain("Ventas liberadas (histórico)");
      expect(button("Liberar ventas")).toBeUndefined();
    }
  } finally {
    act(() => root.unmount());
    localStorage.removeItem("AUTH_TOKEN");
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("consulta el historial completo, muestra documentos y abre el detalle del lote", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const close = jest.fn();
  const path = "/admin/public-general-invoices";
  const invoice = { id: 15, status: "stamped", serie: "MX", folio: "123", total: "116.00", sales_count: 2, xml_url: "/storage/15.xml" };
  client.get.mockImplementation(async (url, config) => {
    if (url === path + "/15") return { data: { data: { ...invoice, uuid: "test-uuid", iva: "16.00", subtotal: "100.00" }, sale_ids: [101, 102] } };
    return { data: { invoices: { last_page: 2, data: config.params.page === 1 ? [invoice] : [{ id: 14, status: "review", sales_count: 1 }] } } };
  });
  try {
    await act(async () => root.render(<GlobalInvoiceHistory branches={[{ id: 6, name: "Centro" }]} initialBranch={6} initialPeriod="2026-12" onClose={close} />));
    const dialog = document.querySelector('[role="dialog"]');
    expect(client.get).toHaveBeenCalledWith(path, expect.objectContaining({ params: { branch_id: 6, period: "2026-12", page: 2, per_page: 100 } }));
    expect(dialog.textContent).toContain("MX 123");
    expect(dialog.textContent).toContain("Por conciliar");
    expect(dialog.querySelector("a").href).toBe("https://api.example.test/storage/15.xml");
    expect(dialog.textContent).not.toContain("PDF");
    const click = label => act(async () => [...dialog.querySelectorAll("button")].find(b => b.textContent === label).click());
    const list = dialog.querySelector(".MuiDialogContent-root");
    list.scrollTop = 120;
    await click("Ver detalle");
    expect(dialog.textContent).toContain("Detalle del lote #15");
    expect(dialog.textContent).not.toContain("Lote #14");
    expect(dialog.querySelector("input")).toBeNull();
    expect(dialog.textContent).toContain("test-uuid");
    expect(dialog.textContent).toContain("#101");
    expect(dialog.textContent).toContain("#102");
    expect(dialog.textContent).toContain("$16.00");
    await click("Volver a la tabla");
    expect(dialog.textContent).toContain("Lote #14");
    expect(dialog.textContent).not.toContain("test-uuid");
    expect(dialog.querySelector(".MuiDialogContent-root").scrollTop).toBe(120);
    expect(document.activeElement.textContent).toBe("Ver detalle");
    await click("Cerrar");
    expect(close).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
