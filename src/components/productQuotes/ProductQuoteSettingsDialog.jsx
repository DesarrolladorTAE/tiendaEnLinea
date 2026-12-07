import React, { useMemo, useState } from "react";
import { Alert, Box, Button, CircularProgress, Paper, Stack, Tab, Tabs, TextField, Typography } from "@mui/material";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import SpeedOutlinedIcon from "@mui/icons-material/SpeedOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import AllInclusiveRoundedIcon from "@mui/icons-material/AllInclusiveRounded";
import adminClient from "../../config/axiosClient";
import { showError, showSuccess } from "../../utils/alerts";
import { productQuotes, quoteError } from "../../services/productQuotes";
import CashDialog, { cashPanel } from "../cash/CashDialog";
import { useVehicleMutation } from "../vehicles/VehicleRecordFields";
import useQuoteQuery from "./useQuoteQuery";
import QuoteQuotaSummary from "./QuoteQuotaSummary";

const validColor = value => /^#[0-9a-f]{6}$/i.test(value);
const formValues = settings => ({
  accent_color: settings.accent_color ?? "#F5A623",
  valid_days: String(settings.valid_days ?? 7),
  footer_note: settings.footer_note ?? "",
});

function QuoteSettingsForm({ api, settings, mutation, onClose }) {
  const [value, setValue] = useState(() => formValues(settings));
  const [feedback, setFeedback] = useState(null);
  const days = Number(value.valid_days);
  const valid = validColor(value.accent_color) && Number.isSafeInteger(days) && days > 0;
  const change = field => event => {
    setValue(previous => ({ ...previous, [field]: event.target.value }));
    setFeedback(null);
  };
  const submit = event => {
    event.preventDefault();
    if (!valid) return;
    void mutation.run(async signal => {
      setFeedback(null);
      try {
        const payload = { ...value, valid_days: days, footer_note: value.footer_note.trim() };
        await api.saveSettings(payload, signal);
        if (signal.aborted) return;
        await showSuccess("Formato guardado para las próximas cotizaciones.");
        if (!signal.aborted) onClose?.();
      } catch (error) {
        if (signal.aborted) return;
        const message = quoteError(error, "No se pudo guardar el formato.");
        setFeedback({ severity: "error", message });
        await showError(message);
      }
    });
  };

  return <Paper variant="outlined" sx={cashPanel}>
    <form onSubmit={submit}>
      <Stack component="fieldset" spacing={2} disabled={mutation.busy} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Typography component="legend" variant="h6">Formato del PDF</Typography>
        <Stack direction="row" spacing={1}>
          <TextField label="Color de acento" size="small" fullWidth value={value.accent_color}
            error={!validColor(value.accent_color)} helperText="Formato hexadecimal, por ejemplo #F5A623" onChange={change("accent_color")} />
          <TextField type="color" size="small" value={validColor(value.accent_color) ? value.accent_color : "#F5A623"}
            inputProps={{ "aria-label": "Elegir color de acento" }} onChange={change("accent_color")} sx={{ width: 64, flexShrink: 0 }} />
        </Stack>
        <TextField label="Vigencia en días" type="number" size="small" value={value.valid_days} onChange={change("valid_days")}
          inputProps={{ min: 1, step: 1 }} required />
        <TextField label="Pie de página" multiline minRows={3} value={value.footer_note} onChange={change("footer_note")} />
        {feedback && <Alert severity={feedback.severity}>{feedback.message}</Alert>}
        <Button type="submit" variant="contained" disabled={!valid || mutation.busy}>Guardar formato</Button>
      </Stack>
    </form>
  </Paper>;
}

export default function ProductQuoteSettingsDialog({ branch, onClose }) {
  const api = useMemo(() => productQuotes(adminClient, branch.id), [branch.id]);
  const settings = useQuoteQuery(api, "settings");
  const mutation = useVehicleMutation();
  const [tab, setTab] = useState("format");
  const quota = useQuoteQuery(api, tab === "quota" ? "quota" : null);
  return <CashDialog titleId="quote-settings-title" title="Configuración de cotizaciones" Icon={RequestQuoteOutlinedIcon}
    posName={branch.name || `Sucursal #${branch.id}`} closeLabel="Cerrar configuración de cotizaciones" busy={mutation.busy} onClose={onClose}>
    <Tabs value={tab} onChange={(_, value) => { if (value === "quota") quota.refresh(); setTab(value); }} aria-label="Secciones de configuración de cotizaciones"
      variant="fullWidth" sx={{ mb: 2, "& .MuiTab-root": { minWidth: 0, minHeight: 48, px: 0.75, textTransform: "none", fontWeight: 800 } }}>
      <Tab id="quote-format-tab" aria-controls="quote-format-panel" value="format" disabled={mutation.busy}
        label="Formato del PDF" icon={<DescriptionOutlinedIcon fontSize="small" />} iconPosition="start" />
      <Tab id="quote-quota-tab" aria-controls="quote-quota-panel" value="quota" disabled={mutation.busy}
        label="Límites por plan" icon={<SpeedOutlinedIcon fontSize="small" />} iconPosition="start" />
    </Tabs>
    <Box role="tabpanel" id="quote-format-panel" aria-labelledby="quote-format-tab" hidden={tab !== "format"}>
      {settings.loading && <CircularProgress size={24} aria-label="Cargando formato de cotizaciones" />}
      {settings.error && <Alert severity="error" action={<Button onClick={settings.refresh}>Reintentar</Button>}>{quoteError(settings.error, "No se pudo consultar el formato.")}</Alert>}
      {settings.data && <QuoteSettingsForm api={api} settings={settings.data} mutation={mutation} onClose={onClose} />}
    </Box>
    <Box role="tabpanel" id="quote-quota-panel" aria-labelledby="quote-quota-tab" hidden={tab !== "quota"}>
      {tab === "quota" && <Stack spacing={2}>
        <QuoteQuotaSummary query={quota} />
        <Paper variant="outlined" sx={cashPanel}>
          <Stack spacing={1.5}>
            <Stack direction="row" gap={1} alignItems="flex-start">
              <DescriptionOutlinedIcon color="primary" sx={{ flexShrink: 0 }} />
              <Box><Typography fontWeight={800}>Negocio</Typography>
                <Typography variant="body2" color="text.secondary">Hasta 30 cotizaciones por período mensual, compartidas entre todas las sucursales y terminales de la tienda.</Typography></Box>
            </Stack>
            <Stack direction="row" gap={1} alignItems="flex-start">
              <AllInclusiveRoundedIcon color="primary" sx={{ flexShrink: 0 }} />
              <Box><Typography fontWeight={800}>Demo, Profesional y Avanzado</Typography>
                <Typography variant="body2" color="text.secondary">Cotizaciones sin límite por período.</Typography></Box>
            </Stack>
            <Stack direction="row" gap={1} alignItems="flex-start">
              <CalendarMonthOutlinedIcon color="primary" sx={{ flexShrink: 0 }} />
              <Box><Typography fontWeight={800}>Cuándo se restablece el cupo</Typography>
                <Typography variant="body2" color="text.secondary">
                  A las 00:00, hora de Ciudad de México, el día del mes en que comenzó la vigencia pagada. Esto también aplica a pagos anuales.
                  Si ese día no existe, se usa el último día del mes y se retoma el día original cuando vuelva a existir.
                  Pagar por adelantado conserva la fecha de corte. El período termina al vencer el plan si esa fecha llega primero.
                </Typography></Box>
            </Stack>
          </Stack>
        </Paper>
      </Stack>}
    </Box>
  </CashDialog>;
}
