import { vacacionesEnFecha } from "./vacaciones.mjs";

const reloj = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const fechaLarga = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", dateStyle: "full" });

export function horarioSaldo(ahora = new Date()) {
  const partes = Object.fromEntries(reloj.formatToParts(ahora).map(({ type, value }) => [type, value]));
  // Usamos UTC solo para avanzar días de calendario sin depender del huso del navegador.
  const fecha = new Date(Date.UTC(+partes.year, partes.month - 1, +partes.day));
  let minutos = partes.hour * 60 + Number(partes.minute);
  for (;;) {
    const dia = fecha.getUTCDay();
    const apertura = dia === 6 ? 510 : 480;
    const cierre = dia === 6 ? 840 : 1020;
    const vacaciones = vacacionesEnFecha(fecha.toISOString().slice(0, 10)) === "cerrado";
    if (dia !== 0 && !vacaciones && minutos < cierre) {
      if (minutos >= apertura) return { abierto: true, proxima: null };
      return {
        abierto: false,
        proxima: fechaLarga.format(fecha) + " a las " + (dia === 6 ? "8:30" : "8:00") + " a. m.",
      };
    }
    fecha.setUTCDate(fecha.getUTCDate() + 1);
    minutos = 0;
  }
}
