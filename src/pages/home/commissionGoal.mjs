function asNumber(value) {
  if (value == null || value === "" || !["number", "string"].includes(typeof value)) return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

const levelRate = (level) => asNumber(level?.porcentaje ?? level?.porcentaje_comision ?? level?.comision_porcentaje ??
  level?.comision ?? level?.nivel ?? level?.tasa ?? level?.rate);

export function commissionMeta(payload) {
  const data = payload?.data ?? payload;
  return data?.meta && typeof data.meta === "object" ? { ...data, ...data.meta } : data;
}

function levelsFrom(meta) {
  const levels = meta?.metas ?? meta?.niveles ?? meta?.etapas;
  if (Array.isArray(levels)) return levels;
  return Object.entries(levels ?? {}).map(([key, level]) => ({
    ...level,
    rate: levelRate(level) ?? asNumber(key.replace(/%$/, "")),
  }));
}

function levelRequirements(level) {
  return {
    amount: asNumber(level?.monto ?? level?.monto_requerido ?? level?.monto_minimo ?? level?.monto_meta ??
      level?.meta_monto ?? level?.monto_objetivo ?? level?.compras_requeridas ?? level?.compras_saldo_aprobadas ?? level?.compras_aprobadas ?? level?.requisitos?.monto),
    count: asNumber(level?.solicitudes ?? level?.solicitudes_requeridas ?? level?.solicitudes_minimas ??
      level?.meta_solicitudes ?? level?.solicitudes_meta ?? level?.solicitudes_objetivo ?? level?.min_solicitudes ?? level?.requisitos?.solicitudes),
  };
}

export function commissionStages(payload) {
  return levelsFrom(commissionMeta(payload)).map((level) => ({ rate: levelRate(level), ...levelRequirements(level) }))
    .filter(({ rate }) => rate != null)
    .sort((a, b) => a.rate - b.rate);
}

export function commissionGoal(payload) {
  const meta = commissionMeta(payload);
  const current = asNumber(
    meta?.porcentaje_actual ?? meta?.comision_actual?.porcentaje ?? meta?.comision_actual ??
    meta?.porcentaje_comision ?? meta?.comision_porcentaje ?? meta?.nivel_actual?.porcentaje ?? meta?.porcentaje
  );
  const levels = levelsFrom(meta);
  const candidates = levels.filter((level) => current != null && levelRate(level) > current);
  const next = meta?.siguiente_meta ?? meta?.proxima_meta ?? meta?.siguiente_nivel ?? meta?.siguiente ??
    candidates.reduce((closest, level) => !closest || levelRate(level) < levelRate(closest) ? level : closest, null);
  const rate = levelRate(next) ?? asNumber(meta?.siguiente_porcentaje ?? meta?.porcentaje_siguiente);
  const nextLevel = levels.find((level) => rate != null && levelRate(level) === rate);
  const progress = meta?.avance ?? meta?.progreso;
  const requirements = levelRequirements(next);
  const listedRequirements = levelRequirements(nextLevel);
  const goalAmount = requirements.amount ?? listedRequirements.amount ??
    asNumber(meta?.siguiente_monto ?? meta?.monto_siguiente ?? meta?.monto_meta ?? progress?.compras?.meta);
  const goalCount = requirements.count ?? listedRequirements.count ??
    asNumber(meta?.siguientes_solicitudes ?? meta?.solicitudes_siguiente ?? meta?.solicitudes_meta ?? progress?.solicitudes?.meta);
  const amount = asNumber(progress?.monto ?? progress?.monto_aprobado ?? meta?.monto_aprobado ?? meta?.monto_confirmado ?? meta?.monto_acumulado ?? meta?.compras_aprobadas?.monto ?? meta?.compras_aprobadas);
  const count = asNumber(progress?.solicitudes_confirmadas ?? progress?.solicitudes?.actual ?? progress?.solicitudes ??
    meta?.solicitudes_confirmadas ?? meta?.solicitudes_aprobadas ?? meta?.solicitudes_validadas ?? meta?.solicitudes_acumuladas ??
    meta?.total_solicitudes_aprobadas ?? meta?.compras_aprobadas?.solicitudes);
  const state = String(meta?.estado_ascenso ?? meta?.estado ?? progress?.estado ?? "").toLowerCase();
  const waiting = Boolean(
    meta?.requiere_verificacion === true || meta?.pendiente_verificacion === true ||
    meta?.requiere_registro_taecel === true || /pendient|espera|por.verificar|requiere|sin.registr/.test(state)
  );
  const promotion = meta?.ultimo_ascenso ?? meta?.ultima_promocion ?? meta?.ultimo_cambio;

  return {
    current, rate, amount, goalAmount, count, goalCount, waiting,
    promotedRate: levelRate(promotion) ?? asNumber(promotion?.porcentaje_nuevo ?? promotion?.nuevo_porcentaje) ?? current,
    promotedAt: promotion?.fecha ?? promotion?.aplicado_en ?? promotion?.created_at ?? meta?.fecha_ultimo_ascenso,
    maxLevel: levels.length > 0 && current != null && rate == null && levels.every((level) => levelRate(level) != null && levelRate(level) <= current),
  };
}

export function remainingForGoal(value, target) {
  return value == null || target == null ? null : Math.max(0, target - value);
}
