import axios from "axios";
import api from "../axiosConfig";

const cliente = axios.create({
  adapter: "fetch",
  baseURL: api.defaults.baseURL,
  timeout: 15000,
  withCredentials: false,
  fetchOptions: { cache: "no-store" },
  headers: { Accept: "application/json" },
});

const opciones = (token, signal) => ({ headers: { Authorization: `Bearer ${token}` }, signal });

export async function abrirAccesoCuenta(id, password, tokenAdmin, signal) {
  const { data } = await cliente.post(
    `/admin/acceso-cuentas/${encodeURIComponent(id)}`, { password }, opciones(tokenAdmin, signal)
  );
  const acceso = data?.data ?? data;
  const vence = Date.parse(acceso?.expires_at);
  if (
    data?.success === false || typeof acceso?.token !== "string" || !acceso.token.trim() ||
    acceso.token === tokenAdmin || !acceso.user || String(acceso.user.id) !== String(id) ||
    String(acceso.user.role).toLowerCase() === "superadmin" || !Number.isFinite(vence) || vence <= Date.now()
  ) {
    throw new Error("La API no devolvió un acceso temporal válido para esta cuenta.");
  }
  return { token: acceso.token, user: acceso.user, vence };
}

export async function consultarSaldoTemporal(token, signal) {
  const { data } = await cliente.get("/dashboard/mini", opciones(token, signal));
  return data;
}

export async function consultarRecargasTemporales(token, signal) {
  const { data } = await cliente.get("/ver-recargas", opciones(token, signal));
  if (!Array.isArray(data)) throw new Error("Historial inválido");
  return data;
}
