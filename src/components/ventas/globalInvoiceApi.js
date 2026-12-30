import client from "../../config/axiosClient";
import { posMoney as formatMoney } from "../../utils/posSaleInfo";

export const posMoney = value => formatMoney(value == null ? null : Number(value));
export const path = "/admin/public-general-invoices";
export const options = { __skipAuthRedirect: true, __skipSupportIncident: true, timeout: 30000 };
export const statuses = {
  released: "Liberado",
  pending: "Pendiente", submitted: "Enviado", review: "Requiere conciliación con TAEConta", stamped: "Timbrado",
};

export function message(error) {
  const { status, data } = error.response || {};
  if ([401, 403].includes(status)) return "Verifica la sesión y los permisos de la tienda.";
  const details = Object.values(data?.errors || {}).flat().join(" ");
  return details || data?.message || "No se pudo completar la consulta. Verifica tu conexión.";
}

export function documentUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value, new URL(client.defaults.baseURL).origin);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}
