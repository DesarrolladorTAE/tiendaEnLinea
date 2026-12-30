import React, { act } from "react";
import { createRoot } from "react-dom/client";
import GlobalInvoice from "./GlobalInvoice";
import { TerminalTaeAccess } from "./TaeAccessDialog";
import posClient from "../../config/axiosClientPOS";
import client from "../../config/axiosClient";

jest.mock("../../config/axiosClient", () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock("../../config/axiosClientPOS", () => ({ get: jest.fn(), post: jest.fn() }));

const endpoint = "/admin/public-general-invoices";
let root, host, status;
const button = label => [...host.querySelectorAll("button"), ...document.querySelectorAll('[role="dialog"] button')]
  .find(b => b.textContent === label);
const click = label => act(async () => button(label).click());
const render = () => act(async () => root.render(<GlobalInvoice initialBranch={2} setSending={jest.fn()} />));

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem("AUTH_TOKEN", "test-store");
  host = document.createElement("div");
  root = createRoot(host);
  status = "valid";
  client.post.mockReset();
  client.get.mockReset().mockImplementation(async url => {
    if (url === "/perfil/mi-tienda") return { data: { id: 7 } };
    if (url === "/branches") return { data: [{ id: 2, name: "Centro" }] };
    if (url === "/perfil/tae") return { data: { credenciales: { correo_tae: "test@example.test" } } };
    return { data: {
      issuer: { fiscal_data_ready: true, stamp_credentials_configured: status !== "missing",
        stamp_credentials_ready: status === "valid", stamp_credentials_status: status },
      sales: { last_page: 1, data: [{ sale_id: 3, total_amount: "20.00", payment_form: "01" }] },
    } };
  });
});
afterEach(() => {
  act(() => root.unmount());
  localStorage.removeItem("AUTH_TOKEN");
  localStorage.removeItem("POS_TOKEN");
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

test.each([200, 422, 403])("la terminal usa exclusivamente su sesión para el perfil TAEConta (%i)", async code => {
  localStorage.setItem("POS_TOKEN", "test-pos");
  posClient.get.mockReset().mockResolvedValue({ data: { credenciales: { correo_tae: "pos@example.test", has_password: true } } });
  posClient.post.mockReset();
  if (code === 200) posClient.post.mockResolvedValue({ data: { status: true } });
  else posClient.post.mockRejectedValue({ response: { status: code, data: { status: false } } });
  await act(async () => root.render(<TerminalTaeAccess />));
  await click("Configurar acceso a TAEConta");
  expect(posClient.get).toHaveBeenCalledWith("/perfil/tae", expect.any(Object));
  const input = document.querySelector('input[type="password"]');
  expect(input.value).toBe("");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "test-value");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await click("Guardar y verificar");
  expect(posClient.post).toHaveBeenCalledWith("/perfil/tae", {
    correo_tae: "pos@example.test", contra_tae: "test-value",
  }, expect.any(Object));
  expect(client.get).not.toHaveBeenCalled();
  expect(client.post).not.toHaveBeenCalled();
  if (code === 200) expect(host.textContent).toContain("se guardaron");
  if (code === 422) {
    expect(document.body.textContent).toContain("Se conservó la configuración anterior");
    expect(input.value).toBe("");
  }
  if (code === 403) expect(button("Guardar y verificar").disabled).toBe(true);
});

test.each(["missing", "invalid"])("actualiza acceso %s y verifica antes de habilitar el timbrado", async state => {
  status = state;
  await render();
  await act(async () => host.querySelector('input[aria-label="Venta 3"]').click());
  expect(button("Timbrar global").disabled).toBe(true);
  await click(state === "missing" ? "Configurar acceso" : "Actualizar acceso");
  const input = document.querySelector('input[type="password"]');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "test-value");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  client.post.mockResolvedValueOnce({ data: { status: true } });
  status = "valid";
  await click("Guardar y verificar");
  expect(client.post).toHaveBeenCalledTimes(1);
  expect(client.post).toHaveBeenCalledWith("/perfil/tae", {
    correo_tae: "test@example.test", contra_tae: "test-value",
  }, expect.objectContaining({ __skipSupportIncident: true }));
  expect(client.get.mock.calls.filter(([url]) => url === endpoint + "/preview")).toHaveLength(2);
  expect(button("Timbrar global").disabled).toBe(false);
});

test.each([[503, "unavailable"], [422, "invalid"]])("rechazo %i sin reserva ni reenvío", async (code, failure) => {
  await render();
  await act(async () => host.querySelector('input[aria-label="Venta 3"]').click());
  await click("Timbrar global");
  status = failure;
  client.post.mockRejectedValueOnce({ response: { status: code, data: { stamp_credentials_status: failure } } });
  await click("Sí, timbrar");
  expect(host.textContent).toContain("No se creó ni se reservó");
  expect(host.textContent).not.toContain("Concilia el lote");
  expect(button("Timbrar global").disabled).toBe(true);
  status = "valid";
  await click("Volver a verificar");
  expect(button("Timbrar global").disabled).toBe(false);
  expect(client.post).toHaveBeenCalledTimes(1);
  expect(client.post.mock.calls[0][1]).toEqual({ branch_id: 2, period: expect.any(String), sale_ids: [3] });
});
