import assert from "node:assert/strict";
import { horarioSaldo } from "../src/utils/horarioSaldo.mjs";
import { operacionBloqueada } from "../src/utils/vacaciones.mjs";

const local = fecha => new Date(fecha + ":00-06:00");
const casos = [
  ["2026-12-15T07:59", "15 de diciembre de 2026 a las 8:00"],
  ["2026-12-15T08:00", null],
  ["2026-12-15T16:59", null],
  ["2026-12-15T17:00", "16 de diciembre de 2026 a las 8:00"],
  ["2026-12-18T18:00", "19 de diciembre de 2026 a las 8:30"],
  ["2026-12-19T08:29", "19 de diciembre de 2026 a las 8:30"],
  ["2026-12-19T08:30", null],
  ["2026-12-12T14:00", "14 de diciembre de 2026 a las 8:00"],
  ["2026-12-13T12:00", "14 de diciembre de 2026 a las 8:00"],
  ["2026-12-19T14:00", "28 de diciembre de 2026 a las 8:00"],
  ["2026-12-20T12:00", "28 de diciembre de 2026 a las 8:00"],
  ["2026-12-27T23:59", "28 de diciembre de 2026 a las 8:00"],
  ["2026-12-28T00:00", "28 de diciembre de 2026 a las 8:00"],
  ["2026-12-28T08:00", null],
];
for (const [fecha, estimada] of casos) {
  const { abierto, proxima } = horarioSaldo(local(fecha));
  assert.equal(abierto, estimada === null, fecha);
  if (estimada) assert.ok(proxima.includes(estimada), fecha);
  else assert.equal(proxima, null);
}
assert.equal(operacionBloqueada("/recargar-saldo", local("2026-12-27T23:59")), true);
assert.equal(operacionBloqueada("/recargar-saldo", local("2026-12-28T00:00")), false);
console.log("Horario y vacaciones OK");
