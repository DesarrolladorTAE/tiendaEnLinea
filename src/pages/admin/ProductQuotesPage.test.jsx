import React, { act } from "react";
import { createRoot } from "react-dom/client";
import ProductQuotesPage from "./ProductQuotesPage";
import client from "../../config/axiosClient";

let mockPlan = 2;
jest.mock("../../context/TiendaContext", () => ({ useTienda: () => ({ tienda: { id: 9, plan_id: mockPlan } }) }));
jest.mock("../../context/AdminUiContext", () => ({ useAdminUi: () => ({ selectedBranch: { id: 12, name: "Centro" } }) }));
jest.mock("../../config/axiosClient", () => ({ __esModule: true, default: { get: jest.fn(), put: jest.fn() } }));

test("limita el historial administrativo a partir del plan Profesional", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const settings = { accent_color: "#F5A623", valid_days: 7, footer_note: "Precios sujetos a confirmación." };
  client.get.mockImplementation(async path => ({ data: { data: path.endsWith("/settings") ? settings : [] } }));
  client.put.mockResolvedValue({ data: { settings } });
  try {
    await act(async () => root.render(<ProductQuotesPage />));
    expect(host.textContent).toContain("disponible desde el plan Profesional");
    expect(client.get).not.toHaveBeenCalled();
    mockPlan = 3;
    await act(async () => root.render(<ProductQuotesPage />));
    expect(host.textContent).toContain("Cotizaciones emitidas");
    expect(client.get).toHaveBeenCalledWith("/branches/12/product-quotes", expect.anything());
    expect(client.get.mock.calls.some(([url]) => url.endsWith("/settings"))).toBe(false);
  } finally {
    mockPlan = 2;
    act(() => root.unmount());
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
