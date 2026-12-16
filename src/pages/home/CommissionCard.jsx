import React, { useEffect, useState } from "react";
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from "@mui/material";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import RocketLaunchOutlinedIcon from "@mui/icons-material/RocketLaunchOutlined";
import StarBorderRoundedIcon from "@mui/icons-material/StarBorderRounded";
import { Link } from "react-router-dom";
import axios from "../../axiosConfig";
import { commissionGoal, commissionMeta, commissionStages, remainingForGoal } from "./commissionGoal.mjs";
import { moneyMXN } from "../../layouts/panelTheme";

const percent = new Intl.NumberFormat("es-MX", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatPercent = (value) => value == null ? "—" : percent.format(value / 100);
const formatCount = new Intl.NumberFormat("es-MX").format;
const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Mexico_City" });

function requirementPercent(value, target) {
  if (target === 0) return 100;
  return value == null || target == null || target < 0 ? null : Math.floor(Math.max(0, Math.min(1, value / target)) * 100);
}

function ProgressDetail({ label, value, target, format, color }) {
  const progress = requirementPercent(value, target);
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" justifyContent="space-between" gap={1}>
        <Typography variant="body2">{label}</Typography>
        {progress != null && <Typography variant="body2" fontWeight={800}>{progress}%</Typography>}
      </Stack>
      {progress != null && (
        <LinearProgress value={progress} variant="determinate" aria-label={label} sx={{
          height: 7, borderRadius: 8, my: 0.75, bgcolor: "var(--summary-track, #ffffff35)",
          "& .MuiLinearProgress-bar": { borderRadius: 8, bgcolor: color },
        }} />
      )}
      <Typography variant="caption" className="tlr-panel-number" sx={{ opacity: 0.9 }}>
        {value == null ? "Sin dato confirmado" : format(value)}{target != null && ` de ${format(target)}`}{progress === 100 && " · Meta cumplida"}
      </Typography>
    </Box>
  );
}

function promotionDate(value) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value);
  return Number.isNaN(date.valueOf()) ? null : dateFormat.format(date);
}

function StagesDialog({ open, onClose, stages, goal, agent }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="commission-stages-title">
      <DialogTitle id="commission-stages-title" sx={{ pb: 1 }}>Tu camino a una mejor comisión</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" gap={1.25} sx={{ p: 1.75, borderRadius: "12px", bgcolor: "action.selected" }}>
            <EmojiEventsOutlinedIcon color="primary" sx={{ fontSize: 32 }} />
            <Box>
              <Typography fontWeight={800}>Cada compra aprobada cuenta</Typography>
              <Typography variant="body2" color="text.secondary">Acumula el monto y las solicitudes requeridas para mejorar la comisión de tus próximas compras.</Typography>
            </Box>
          </Stack>
          {agent && <Typography variant="body2" color="text.secondary">El avance y los ascensos corresponden a tu cuenta propietaria.</Typography>}
          {stages.length > 0 ? (
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small" aria-label="Niveles de comisión" sx={{ "& th, & td": { px: { xs: 0.75, sm: 1.5 } } }}>
                <TableHead><TableRow>
                  <TableCell>Nivel</TableCell>
                  <TableCell align="right">Compras de saldo aprobadas</TableCell>
                  <TableCell align="right">Solicitudes</TableCell>
                </TableRow></TableHead>
                <TableBody>
                  {stages.map((stage) => (
                    <TableRow key={stage.rate} selected={stage.rate === goal.rate}>
                      <TableCell component="th" scope="row">
                        <Typography component="span" variant="body2" fontWeight={800}>{formatPercent(stage.rate)}</Typography>
                        {stage.rate === goal.rate && <Typography display="block" variant="caption" color="primary.main">Siguiente</Typography>}
                        {stage.rate === goal.current && <Typography display="block" variant="caption" color="success.main">Actual</Typography>}
                      </TableCell>
                      <TableCell align="right">{stage.amount == null ? "—" : moneyMXN(stage.amount)}</TableCell>
                      <TableCell align="right">{stage.count == null ? "—" : formatCount(stage.count)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          ) : <Typography variant="body2" color="text.secondary">La tabla de niveles no está disponible en este momento.</Typography>}
          <Stack component="ol" spacing={0.75} sx={{ pl: 2.5, my: 0 }}>
            <Typography component="li" variant="body2"><strong>Solicita saldo.</strong> Nuestro equipo valida cada solicitud. Cuando la aprobamos, la compra se suma a tu avance.</Typography>
            <Typography component="li" variant="body2"><strong>Completa ambos requisitos.</strong> Alcanza el monto y el número de solicitudes del nivel.</Typography>
            <Typography component="li" variant="body2"><strong>Estrena tu nuevo porcentaje.</strong> Al aprobar la solicitud que completa la meta, el nuevo porcentaje aplica a tus próximas compras.</Typography>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{agent ? "Entendido" : "Cerrar"}</Button>
        {!agent && <Button component={Link} to="/recargar-saldo" variant="contained" onClick={onClose}>Agregar saldo</Button>}
      </DialogActions>
    </Dialog>
  );
}

export default function CommissionCard({ meta, agent }) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const summaryGoal = commissionGoal(meta);
  const summaryStages = commissionStages(meta);
  const needsDetail = !summaryStages.length || summaryStages.some(({ amount, count }) => amount == null || count == null) ||
    (summaryGoal.rate != null && [summaryGoal.amount, summaryGoal.count, summaryGoal.goalAmount, summaryGoal.goalCount].some((value) => value == null));

  useEffect(() => {
    if (!needsDetail) return;
    const controller = new AbortController();
    axios.get("/dashboard/meta", { signal: controller.signal, viewLoading: false })
      .then(({ data }) => {
        if (!controller.signal.aborted) setDetail(commissionMeta(data) ?? {});
      })
      .catch(() => {
        if (!controller.signal.aborted) setDetail({});
      });
    return () => controller.abort();
  }, [meta, needsDetail]);

  const summary = commissionMeta(meta);
  const combined = detail ? {
    ...summary,
    ...detail,
    avance: summary?.avance || detail.avance ? { ...summary?.avance, ...detail.avance } : undefined,
  } : summary;
  const goal = commissionGoal(combined);
  const stages = commissionStages(combined);
  const nextStage = goal.rate != null && !stages.some(({ rate }) => rate === goal.rate)
    ? [{ rate: goal.rate, amount: goal.goalAmount, count: goal.goalCount }] : [];
  const upcoming = [...stages, ...nextStage].filter(({ rate }) => goal.current == null || rate >= goal.current).sort((a, b) => a.rate - b.rate);
  const path = goal.current != null && !upcoming.some(({ rate }) => rate === goal.current)
    ? [{ rate: goal.current }, ...upcoming] : upcoming;
  const amountProgress = requirementPercent(goal.amount, goal.goalAmount);
  const requestProgress = requirementPercent(goal.count, goal.goalCount);
  const progress = amountProgress == null || requestProgress == null ? null : Math.min(amountProgress, requestProgress);
  const remainingAmount = remainingForGoal(goal.amount, goal.goalAmount);
  const remainingCount = remainingForGoal(goal.count, goal.goalCount);
  const date = promotionDate(goal.promotedAt);
  const pending = [
    remainingAmount > 0 ? moneyMXN(remainingAmount) : null,
    remainingCount > 0 ? `${formatCount(remainingCount)} ${remainingCount === 1 ? "solicitud" : "solicitudes"}` : null,
  ].filter(Boolean);

  return (
    <Box component="section" className="tlr-dashboard-brand-card tlr-commission-hero tlr-home-summary" sx={{ px: { xs: 1.75, sm: 2.5 }, py: { xs: 1.5, sm: 2.5 }, minWidth: 0, borderRadius: "16px" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
        <Stack direction="row" alignItems="center" gap={0.75}>
          <EmojiEventsOutlinedIcon className="tlr-dashboard-motion" fontSize="small" />
          <Typography component="h2" variant="body2" fontWeight={800}>Tu nivel de comisión</Typography>
        </Stack>
        <Button size="small" variant="outlined" aria-haspopup="dialog" startIcon={<InfoOutlinedIcon />} onClick={() => setOpen(true)}
          sx={{ minHeight: 30, borderRadius: "999px", fontSize: 11, borderColor: "#ffffff40", bgcolor: "#ffffff0d" }}>
          Programa de comisiones
        </Button>
      </Stack>
      {agent && <Typography variant="caption">El nivel y el avance corresponden a tu cuenta propietaria.</Typography>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(0, 2fr) minmax(0, 3fr)" }, gap: { xs: 1.5, md: 3 }, my: 2 }}>
        <Stack spacing={0.5}>
          <Typography variant="caption">Tu comisión actual</Typography>
          <Stack direction="row" alignItems="center" gap={1.25}>
            <Typography className="tlr-panel-number" fontWeight={800} fontSize={{ xs: 35, sm: 44 }} lineHeight={1.1}>{formatPercent(goal.current)}</Typography>
            <EmojiEventsOutlinedIcon className="tlr-dashboard-motion" sx={{ color: "var(--summary-gold, #ffdc88)", fontSize: 30 }} />
          </Stack>
          {goal.rate != null && <Typography variant="body2">Siguiente nivel: <strong>{formatPercent(goal.rate)}</strong></Typography>}
          {goal.maxLevel && <Typography variant="body2">Nivel máximo alcanzado</Typography>}
          {goal.amount != null && <Box sx={{ pt: 0.75 }}>
            <Typography variant="caption">Compras de saldo aprobadas</Typography>
            <Typography className="tlr-panel-number" fontWeight={800}>{moneyMXN(goal.amount)}</Typography>
          </Box>}
        </Stack>
        {(goal.rate != null || goal.count != null) && (
          <Stack spacing={1.1} sx={{ pt: { xs: 1.25, sm: 0 }, borderTop: { xs: "1px solid var(--summary-line, #ffffff29)", sm: 0 } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
              <Typography variant="body2" fontWeight={800}>{goal.rate != null ? "Progreso al siguiente nivel" : "Requisitos confirmados"}</Typography>
              {progress != null && <Box component="strong" sx={{ color: "var(--summary-accent, #9beaff)", fontSize: 19 }}>{progress}%</Box>}
            </Stack>
            {progress != null && (
              <LinearProgress variant="determinate" value={progress}
                aria-label={`Avance hacia el nivel de ${formatPercent(goal.rate)}`}
                sx={{ height: 9, borderRadius: 8, bgcolor: "var(--summary-track, #ffffff35)", "& .MuiLinearProgress-bar": { bgcolor: "var(--summary-accent, #9beaff)", borderRadius: 8 } }} />
            )}
            {goal.rate != null && progress == null && (
              <Typography variant="caption">{needsDetail && detail == null ? "Consultando los requisitos…" : "Faltan datos para calcular el avance."}</Typography>
            )}
            {goal.rate != null && <ProgressDetail label="Compras de saldo" value={goal.amount} target={goal.goalAmount} format={moneyMXN} color="var(--summary-accent, #66ddf8)" />}
            <ProgressDetail label="Solicitudes aprobadas" value={goal.count} target={goal.goalCount} format={(value) => `${formatCount(value)} ${value === 1 ? "solicitud" : "solicitudes"}`} color="var(--summary-secondary, #a4cfff)" />
          </Stack>
        )}
      </Box>
      {path.length > 0 && (
        <>
          <Typography variant="body2" fontWeight={800}>{goal.maxLevel ? "Tu nivel alcanzado" : "Nivel actual y próximos niveles"}</Typography>
          <Box component="ol" aria-label="Etapas de comisión" className="tlr-commission-path" tabIndex={0}>
          {path.map((stage, index) => {
            const status = stage.rate === goal.current ? "Actual" : stage.rate === goal.rate ? "Siguiente" : "Por alcanzar";
            const Icon = status === "Actual" ? EmojiEventsOutlinedIcon : status === "Siguiente" ? StarBorderRoundedIcon : LockOutlinedIcon;
            return (
              <Box component="li" key={stage.rate} data-current={status === "Actual" || undefined}
                data-next={status === "Siguiente" || undefined}
                style={{ "--stage-delay": `${Math.min(index, 6) * 45}ms`, "--level-progress": `${progress ?? 0}%` }}>
                <span className="tlr-commission-marker tlr-dashboard-stage"><Icon fontSize="small" /></span>
                <Typography variant="body2" fontWeight={800}>{formatPercent(stage.rate)}</Typography>
                <Typography variant="caption" display="block">{status}</Typography>
                {stage.amount != null && (
                  <Typography variant="caption" display="block" className="tlr-panel-number" fontWeight={700}>
                    {moneyMXN(stage.amount)}
                  </Typography>
                )}
                {stage.count != null && (
                  <Typography variant="caption" display="block">
                    {formatCount(stage.count)} {stage.count === 1 ? "solicitud" : "solicitudes"}
                  </Typography>
                )}
              </Box>
            );
          })}
          </Box>
        </>
      )}
      {(pending.length > 0 || goal.waiting) && (
        <Stack direction="row" alignItems="center" gap={1} sx={{ p: 1.25, mt: 1, borderRadius: "10px", bgcolor: "var(--summary-tint, #ffffff12)", border: "1px solid var(--summary-line, #ffffff26)" }}>
          <RocketLaunchOutlinedIcon sx={{ color: "var(--summary-accent, #9beaff)", flexShrink: 0 }} />
          <Box>
            <Typography variant="body2" fontWeight={800}>{amountProgress === 100 ? "¡Meta de compras completada!" : goal.waiting ? "Pendiente de validación" : "Tu próximo nivel"}</Typography>
            {pending.length > 0 && <Typography variant="caption">Por completar: <strong>{pending.join(" y ")}</strong>{goal.rate != null ? ` para desbloquear el ${formatPercent(goal.rate)}` : ""}.</Typography>}
            {goal.waiting && <Typography variant="caption" display="block">Nuestro equipo valida las solicitudes pendientes.</Typography>}
          </Box>
        </Stack>
      )}
      {date && goal.promotedRate != null && (
        <Typography variant="caption" component="p" sx={{ mt: 1 }}>
          Nivel de {formatPercent(goal.promotedRate)} alcanzado el {date}. Aplica a las próximas compras.
        </Typography>
      )}
      {open && <StagesDialog open={open} onClose={() => setOpen(false)} stages={[...stages, ...nextStage].sort((a, b) => a.rate - b.rate)} goal={goal} agent={agent} />}
    </Box>
  );
}
