import React, { act } from "react";
import { createRoot } from "react-dom/client";
import client from "../../config/axiosClient";
import QuickSaleSettingsDialog from "./QuickSaleSettingsDialog";

jest.mock("../../config/axiosClient", () => ({
  __esModule: true, default: { get: jest.fn(), put: jest.fn() },
}));

const tortilla = { id: 28112, name: "Tortilla blanca", price: 26, sold_by_weight: true, sell_without_stock: true, visible: true };
const masa = { ...tortilla, id: 28116, name: "Masa", price: 20 };

test.each([false, true])("loads store configuration and saves ordered or empty favorites (clear: %s)", async clear => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  client.get.mockImplementation(async path => ({ data: path === "/pos/4/quick-sale"
    ? { product_ids: [28112, 28116], products: [masa, tortilla] }
    : path === "/pos/4/cash" ? { tortilla_config: { maize_product_id: 99 } }
      : [masa, tortilla] }));
  client.put.mockResolvedValue({ data: {} });
  const onClose = jest.fn();
  const dialog = () => document.querySelector('[role="dialog"]');
  const action = label => dialog().querySelector(`[aria-label="${label}"]`);
  try {
    await act(async () => root.render(<QuickSaleSettingsDialog pos={{ id: 4 }} branchId={12} onClose={onClose} />));
    expect(client.get).toHaveBeenCalledWith("/pos/4/quick-sale", expect.anything());
    expect(dialog().textContent).toContain("$26.00/kg · Predeterminado");
    if (clear) {
      act(() => action("Quitar Tortilla blanca").click());
      act(() => action("Quitar Masa").click());
    } else {
      act(() => action("Subir Masa").click());
      expect(dialog().textContent).toContain("$20.00/kg · Predeterminado");
    }
    await act(async () => dialog().querySelector('button[type="submit"]').click());
    expect(client.put).toHaveBeenLastCalledWith("/pos/4/quick-sale", { product_ids: clear ? [] : [28116, 28112] });
    expect(onClose).toHaveBeenCalledTimes(1);
  } finally { act(() => root.unmount()); host.remove(); }
});
