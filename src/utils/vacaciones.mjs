const fechaMexico = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Mexico_City",
  year: "numeric", month: "2-digit", day: "2-digit",
});

export function vacacionesEnFecha(fecha) {
  if (fecha < "2026-12-01" || fecha >= "2026-12-28") return null;
  if (fecha < "2026-12-21") return "aviso";
  return "cerrado";
}

export function vacaciones(ahora = new Date()) {
  return vacacionesEnFecha(fechaMexico.format(ahora));
}

export function operacionBloqueada(url, ahora) {
  return /^\/?recargar-saldo\/?(?:\?|$)/.test(url)
    && vacaciones(ahora) === "cerrado";
}
