import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, FormGroup, Stack, Switch, TextField, Typography,
} from "@mui/material";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import client from "../../config/axiosClient";
import { cashDateTime, cashError, cashPath, cashTimeZone } from "../../utils/cashControl";
import { CashHistory } from "./CashReports";
import CashDialog, { cashPanel } from "./CashDialog";
import TortillaSettings from "./TortillaSettings";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import RestaurantOutlinedIcon from "@mui/icons-material/RestaurantOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";

dayjs.extend(utc);
dayjs.extend(timezone);

const sections = [
  { id: "schedule", label: "Control y horario", Icon: SettingsOutlinedIcon },
  { id: "tortilla", label: "Nixtamal", Icon: RestaurantOutlinedIcon },
  { id: "other", label: "Otras configuraciones", Icon: TuneOutlinedIcon },
  { id: "history", label: "Historial de cortes", Icon: HistoryOutlinedIcon },
];

export default function AdminCashDialog({ pos, branchId, onClose }) {
  const [section, setSection] = useState("schedule");
  const [status, setStatus] = useState(null);
  const [settings, setSettings] = useState(null);
  const [warehouseDraft, setWarehouseDraft] = useState(null);
  const [until, setUntil] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const path = cashPath(pos.id);
  const warehouses = status?.report_warehouses;
  const warehouseIds = warehouseDraft ?? warehouses
    ?.filter(({ assigned_to_pos, included_in_cash_report }) => !assigned_to_pos && included_in_cash_report)
    .map(({ id }) => id) ?? [];
  const load = useCallback(async (signal, updateSettings = true) => {
    try {
      const { data } = await client.get(path, { signal });
      if (signal?.aborted) return;
      setStatus(data);
      if (updateSettings) setSettings({
        cash_control_enabled: data.cash_control_enabled === true,
        cash_opening_amount_required: data.opening_amount_required === true,
        cash_open_time: data.schedule?.open?.slice(0, 5) ?? "",
        cash_close_time: data.schedule?.close?.slice(0, 5) ?? "",
      });
      return true;
    } catch (err) {
      if (!signal?.aborted) setError(cashError(err, "No se pudo consultar la caja."));
    }
  }, [path]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const set = (key, value) => setSettings((current) => ({ ...current, [key]: value }));
  const save = async (event, action, payload) => {
    event?.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    if (action === "schedule" && Boolean(settings.cash_open_time) !== Boolean(settings.cash_close_time)) {
      setError("Indica ambas horas o deja ambas vacías para usar horario libre.");
      return;
    }
    setBusy(true);
    try {
      if (action === "extend") {
        const date = dayjs.tz(until, cashTimeZone);
        if (!date.isValid() || date.valueOf() <= Date.now()) {
          setError("Indica una fecha y hora futuras en Ciudad de México.");
          return;
        }
        await client.post(`${path}/extend`, { authorized_until: date.format("YYYY-MM-DDTHH:mm:ssZ") });
        setNotice("Tiempo extra autorizado.");
      } else if (action === "tortilla") {
        await client.put(`${path}/tortilla`, payload);
        setNotice("Configuración de nixtamal guardada.");
      } else if (action === "warehouses") {
        await client.put(`${path}/report-warehouses`, {
          warehouse_ids: warehouses.filter(({ id, assigned_to_pos }) => !assigned_to_pos && warehouseIds.includes(id)).map(({ id }) => id),
        });
        setNotice("Almacenes del reporte guardados.");
      } else {
        await client.put(`${path}/schedule`, {
          ...settings,
          cash_open_time: settings.cash_open_time || null,
          cash_close_time: settings.cash_close_time || null,
        });
        setNotice("Configuración guardada.");
      }
      if (await load(undefined, action === "schedule") && action === "warehouses") setWarehouseDraft(null);
      return true;
    } catch (err) {
      setError(cashError(err, "No se pudieron guardar los cambios de caja."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <CashDialog titleId="admin-cash-title" posName={pos.name || pos.code} busy={busy} onClose={onClose}>
      <Stack spacing={2}>
        {status && (
          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
            <Chip size="small" color={status.session ? "success" : "default"}
              label={status.session ? "Caja abierta" : status.cash_control_enabled ? "Caja cerrada" : "Control de caja desactivado"} />
            {status.cash_control_enabled && (
              <Typography variant="body2" color="text.secondary">
                {status.schedule?.open && status.schedule?.close
                  ? `${status.schedule.open.slice(0, 5)} – ${status.schedule.close.slice(0, 5)} · Ciudad de México`
                  : "Horario libre"}
              </Typography>
            )}
          </Stack>
        )}
        <Box role="group" aria-label="Secciones de caja" sx={{
          display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 0.75,
          p: 0.75, bgcolor: "action.hover", borderRadius: 3,
        }}>
          {sections.map(({ id, label, Icon }) => (
            <Button key={id} variant={section === id ? "contained" : "text"} aria-pressed={section === id}
              disabled={busy} startIcon={<Icon />} sx={{ minWidth: 0, lineHeight: 1.2, px: 0.75, color: "text.primary" }}
              onClick={() => {
                if (section === id) return;
                setSection(id);
                setNotice("");
                if (settings) setError("");
              }}>
              {label}
            </Button>
          ))}
        </Box>
        {section === "history" && <CashHistory client={client} path={path} />}
        <Box hidden={section === "history"}>
          <Stack spacing={2}>
            {error && <Alert severity="error" action={!settings && <Button color="inherit" onClick={() => { setError(""); void load(); }}>Reintentar</Button>}>{error}</Alert>}
            {notice && <Alert severity="success">{notice}</Alert>}
            {!settings && !error && <CircularProgress size={24} aria-label="Cargando configuración" />}
            {settings && (
              <>
                <Box hidden={section !== "schedule"}>
                  <Stack spacing={1.5} sx={cashPanel} component="form" onSubmit={(event) => save(event, "schedule")}>
                    <Stack direction="row" spacing={1} alignItems="center"><SettingsOutlinedIcon sx={{ color: "#ad7900" }} /><Typography variant="h6" fontWeight={800}>Control y horario</Typography></Stack>
                    <FormControlLabel label="Activar control de caja" control={<Switch checked={settings.cash_control_enabled} disabled={busy} onChange={(_, checked) => set("cash_control_enabled", checked)} />} />
                    <FormControlLabel label="Pedir fondo inicial antes de cobrar" control={<Switch checked={settings.cash_opening_amount_required} disabled={busy || !settings.cash_control_enabled} onChange={(_, checked) => set("cash_opening_amount_required", checked)} />} />
                    <Typography variant="body2" color="text.secondary">
                      {!settings.cash_control_enabled
                        ? "El POS puede cobrar sin abrir caja."
                        : settings.cash_opening_amount_required
                          ? "El operador declara el fondo y abre la caja antes de cobrar."
                          : "El operador puede iniciar la caja con fondo de $0 antes de cobrar."}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">Horario de Ciudad de México. Deja ambas horas vacías para usar horario libre.</Typography>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                      <TextField fullWidth label="Hora de apertura" type="time" value={settings.cash_open_time} onChange={(event) => set("cash_open_time", event.target.value)} InputLabelProps={{ shrink: true }} disabled={busy} />
                      <TextField fullWidth label="Hora de cierre" type="time" value={settings.cash_close_time} onChange={(event) => set("cash_close_time", event.target.value)} InputLabelProps={{ shrink: true }} disabled={busy} />
                    </Stack>
                    <Button variant="contained" type="submit" disabled={busy} sx={{ alignSelf: "start" }}>Guardar configuración</Button>
                  </Stack>
                </Box>
                <Box hidden={section !== "tortilla"}>
                  <TortillaSettings config={status.tortilla_config} branchId={pos.branch_id ?? branchId}
                    warehouses={warehouses} closed={!status.session} busy={busy}
                    onSave={payload => save(null, "tortilla", payload)} />
                </Box>
                {section === "other" && (
                  <Stack spacing={2}>
                    {Array.isArray(warehouses) ? (
                      <Stack spacing={1.5} sx={cashPanel} component="form" onSubmit={(event) => save(event, "warehouses")}>
                        <Typography variant="h6" fontWeight={800}>Almacenes del reporte de caja</Typography>
                        <Typography variant="body2" color="text.secondary">
                          Los almacenes seleccionados se incluyen en las capturas de inventario de apertura y corte.
                        </Typography>
                        <FormGroup>
                          {warehouses.map(({ id, name, assigned_to_pos }) => (
                            <FormControlLabel
                              key={id}
                              label={assigned_to_pos ? `${name} (siempre incluido)` : name}
                              control={
                                <Checkbox
                                  checked={Boolean(assigned_to_pos) || warehouseIds.includes(id)}
                                  disabled={busy || assigned_to_pos}
                                  onChange={(_, checked) => setWarehouseDraft(
                                    checked ? [...warehouseIds, id] : warehouseIds.filter((selected) => selected !== id),
                                  )}
                                />
                              }
                            />
                          ))}
                        </FormGroup>
                        {!warehouses.length && <Typography variant="body2">No hay almacenes disponibles.</Typography>}
                        <Button variant="contained" type="submit" disabled={busy || !warehouseDraft} sx={{ alignSelf: "start" }}>
                          Guardar almacenes del reporte
                        </Button>
                      </Stack>
                    ) : <Alert severity="info">No hay almacenes disponibles para el reporte.</Alert>}
                    <Stack spacing={1.5} sx={cashPanel} component="form" onSubmit={(event) => save(event, "extend")}>
                      <Stack direction="row" spacing={1} alignItems="center"><ScheduleOutlinedIcon sx={{ color: "#ad7900" }} /><Typography variant="h6" fontWeight={800}>Tiempo extra</Typography></Stack>
                      <Typography variant="body2" color="text.secondary">Permite que una caja abierta continúe operando hasta la fecha y hora autorizadas.</Typography>
                      <Chip sx={{ alignSelf: "start" }} label={status.session ? `Caja abierta #${status.session.id}` : "Sin sesión de caja abierta"} />
                      {status.session?.authorized_until && <Typography variant="body2">Autorizado hasta {cashDateTime(status.session.authorized_until)}</Typography>}
                      {status.cash_control_enabled && status.session && (
                        <>
                          <TextField type="datetime-local" label="Autorizar hasta (Ciudad de México)" value={until} onChange={(event) => setUntil(event.target.value)} InputLabelProps={{ shrink: true }} required disabled={busy} />
                          <Button type="submit" variant="outlined" disabled={busy || !until} sx={{ alignSelf: "start" }}>Autorizar tiempo extra</Button>
                        </>
                      )}
                    </Stack>
                  </Stack>
                )}
              </>
            )}
          </Stack>
        </Box>
      </Stack>
    </CashDialog>
  );
}
