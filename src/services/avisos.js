import api from "../axiosConfig";

export function listaAvisos(payload) {
  const lista = payload?.data ?? payload?.avisos ?? payload;
  return Array.isArray(lista) ? lista : [];
}

export function avisosActivos(signal) {
  return api.get("/avisos/activos", { signal, viewLoading: false, timeout: 15000 });
}

export function avisosAdministrativos(signal) {
  return api.get("/admin/avisos", { signal, viewLoading: false });
}

export function guardarAviso(id, aviso) {
  return id == null ? api.post("/admin/avisos", aviso) : api.put(`/admin/avisos/${id}`, aviso);
}
