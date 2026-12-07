import React from "react";
import { Alert, Box, Button, Chip, CircularProgress, LinearProgress, Stack, Typography } from "@mui/material";
import AllInclusiveRoundedIcon from "@mui/icons-material/AllInclusiveRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import { quoteError } from "../../services/productQuotes";

const numbers = new Intl.NumberFormat("es-MX");
const dates = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "long", timeStyle: "short", timeZone: "America/Mexico_City",
});

export default function QuoteQuotaSummary({ query, classic = false }) {
  if (query.loading) return <CircularProgress size={24} aria-label="Consultando disponibilidad de cotizaciones" />;
  if (query.error) return <Alert severity="error" action={<Button color="inherit" onClick={query.refresh}>Reintentar</Button>}>
    {quoteError(query.error, "No se pudo consultar la disponibilidad de cotizaciones.")}
  </Alert>;
  const quota = query.data;
  if (!quota) return null;

  const reset = quota.next_reset_at ? new Date(quota.next_reset_at) : null;
  const resetLabel = reset && Number.isFinite(reset.valueOf()) ? dates.format(reset) : null;
  const exhausted = !quota.unlimited && quota.remaining === 0;
  const accent = classic ? "#135da5" : "#5e4300";
  const plan = quota.plan.charAt(0).toUpperCase() + quota.plan.slice(1);

  return <Stack spacing={1.5}>
    <Stack spacing={1.25} sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: classic ? "#eef5fb" : "#fff8e4", border: "1px solid",
      borderColor: classic ? "#cfe3fa" : "#f3dda0", borderRadius: 2, minWidth: 0, overflowWrap: "anywhere" }}>
      <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap gap={1} justifyContent="space-between">
        <Stack direction="row" alignItems="center" spacing={1} sx={{ color: accent }}>
          {quota.unlimited ? <AllInclusiveRoundedIcon aria-hidden="true" /> : <ReceiptLongOutlinedIcon aria-hidden="true" />}
          <Typography component="h3" fontWeight={800}>Disponibilidad de la tienda</Typography>
        </Stack>
        <Chip size="small" label={`Plan ${plan}`} sx={{ fontWeight: 800, bgcolor: "#fff", color: accent }} />
      </Stack>
      <Box role="status">
        <Typography fontWeight={900} sx={{ color: "#172033 !important", fontSize: { xs: 26, sm: 32 }, lineHeight: 1.15 }}>
          {quota.unlimited ? "Sin límite" : numbers.format(quota.remaining)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {quota.unlimited ? "Cotizaciones disponibles sin límite por período." : quota.remaining === 1 ? "Cotización disponible" : "Cotizaciones disponibles"}
        </Typography>
      </Box>
      {!quota.unlimited && <>
        <Typography variant="body2" fontWeight={700}>{numbers.format(quota.used)} de {numbers.format(quota.limit)} emitidas</Typography>
        <LinearProgress variant="determinate" value={quota.limit > 0 ? Math.min(100, quota.used / quota.limit * 100) : 0}
          aria-label="Cupo de cotizaciones utilizado" sx={{ height: 8, borderRadius: 1, bgcolor: classic ? "#cfe3fa" : "#f3dda0",
            "& .MuiLinearProgress-bar": { bgcolor: classic ? "#1976d2" : "#9b6800" } }} />
      </>}
    </Stack>
    {exhausted && <Alert severity="warning">El cupo de este período está agotado.</Alert>}
    {resetLabel && <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ px: 0.5 }}>
      <CalendarMonthOutlinedIcon fontSize="small" sx={{ color: accent, flexShrink: 0 }} />
      <Box>
        <Typography variant="body2" fontWeight={800}>Próximo restablecimiento</Typography>
        <Typography variant="body2" color="text.secondary">{resetLabel}, hora de Ciudad de México</Typography>
      </Box>
    </Stack>}
    {!quota.unlimited && <Typography variant="caption" color="text.secondary">
      Las sucursales y terminales de la tienda comparten este cupo.
    </Typography>}
  </Stack>;
}
