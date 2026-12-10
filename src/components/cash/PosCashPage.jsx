import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import RestaurantOutlinedIcon from "@mui/icons-material/RestaurantOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import client from "../../config/axiosClientPOS";
import {
  cashAlreadyCutMessage,
  cashBlockMessage,
  cashDateTime,
  cashError,
  cashMoney,
  cashPath,
  hasCashSchedule,
  parseCashAmount,
} from "../../utils/cashControl";
import { CashHistory, CashReport } from "./CashReports";
import { cashPanel } from "./CashDialog";
import {
  closingNixtamalKg,
  NixtamalFields,
  NixtamalSummary,
  nixtamalPayload,
} from "./Nixtamal";
import { notifyInventoryChanged } from "../../utils/inventoryEvents";
import {
  classicCashAccent,
  classicCashCard,
  classicCashHeader,
  classicCashIcon,
  classicCashInset,
  classicCashOutline,
  classicCashPrimary,
} from "./classicCashStyles";

const actionButton = {
  minHeight: 44,
  borderRadius: 2,
  textTransform: "none",
  fontWeight: 700,
};

export default function PosCashPage({ cash, posId, classic }) {
  const [view, setView] = useState("operation");
  const [entry, setEntry] = useState(null);
  const [openingMode, setOpeningMode] = useState("without");
  const [validInitialNixtamal, setValidInitialNixtamal] = useState(false);
  const [report, setReport] = useState(null);
  const [openingReport, setOpeningReport] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [productionResult, setProductionResult] = useState(null);
  const [leftoverDraft, setLeftoverDraft] = useState(null);
  const [leftoverResult, setLeftoverResult] = useState(null);
  const [notice, setNotice] = useState("");
  const [catalogWarehouses, setCatalogWarehouses] = useState([]);
  const lock = useRef(false);
  const path = cashPath(posId);
  const { status, refresh } = cash;
  const session = status?.session;
  const config =
    status?.tortilla_config?.maize_product_id &&
    status.tortilla_config.enabled !== false
      ? status.tortilla_config
      : null;
  const assignedWarehouses = Array.isArray(status?.report_warehouses)
    ? status.report_warehouses.filter((warehouse) => warehouse.assigned_to_pos)
    : [];
  const needsWarehouseLookup =
    config?.warehouse_id != null && assignedWarehouses.length === 0;
  useEffect(() => {
    if (!needsWarehouseLookup) return;
    const controller = new AbortController();
    client
      .get("/my-products-by-pos1", {
        params: { pos_location_id: Number(posId), page: 1, per_page: 1 },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (
          !controller.signal.aborted &&
          Number(data?.pos?.id) === Number(posId)
        ) {
          setCatalogWarehouses(
            Array.isArray(data.pos.allowed_warehouses)
              ? data.pos.allowed_warehouses
              : [],
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogWarehouses([]);
      });
    return () => controller.abort();
  }, [needsWarehouseLookup, posId]);
  const warehouses = (
    needsWarehouseLookup ? catalogWarehouses : assignedWarehouses
  ).filter(
    (warehouse) =>
      Number.isSafeInteger(Number(warehouse.id)) &&
      Number(warehouse.id) > 0 &&
      ![false, 0, "0", "false"].includes(warehouse.is_active),
  );
  const production =
    productionResult?.sessionId === session?.id
      ? (productionResult?.production ?? status?.nixtamal)
      : status?.nixtamal;
  const enabled = status?.cash_control_enabled === true;
  const scheduled = hasCashSchedule(status);
  const optional = !session && status?.opening_amount_required === false;
  const withoutOpeningAmount = optional && openingMode === "without";
  const blockInitialNixtamal =
    !session &&
    Boolean(config) &&
    withoutOpeningAmount &&
    !validInitialNixtamal;
  const sessionKey = session?.id ?? "opening";
  const amount = entry?.sessionKey === sessionKey ? entry.amount : "";
  const parsed = parseCashAmount(amount);
  const statusLabel = session
    ? "Caja abierta"
    : cash.cutToday
      ? "Corte realizado"
      : enabled
        ? "Caja sin abrir"
        : "Control desactivado";
  const scheduleLabel = scheduled
    ? `Horario de caja ${status.schedule.open.slice(0, 5)}–${status.schedule.close.slice(0, 5)} · Ciudad de México`
    : "Horario libre";
  const panel = classic ? { ...cashPanel, ...classicCashCard } : cashPanel;
  const savedLeftover =
    leftoverResult?.sessionId === session?.id
      ? (leftoverResult?.kg ?? closingNixtamalKg(status))
      : closingNixtamalKg(status);
  const leftover =
    leftoverDraft?.sessionId === session?.id
      ? (leftoverDraft?.value ?? String(savedLeftover ?? ""))
      : String(savedLeftover ?? "");
  const leftoverText = leftover.trim().replace(",", ".");
  const leftoverKg = /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(leftoverText)
    ? Number(leftoverText)
    : null;
  const validLeftover = leftoverKg !== null && Number.isFinite(leftoverKg);

  const run = async (action, form) => {
    if (lock.current || !status) return;
    if (
      config &&
      (action === "leftover" || (action === "close" && leftoverText)) &&
      !validLeftover
    ) {
      setError("Captura un sobrante válido en kilos, mayor o igual a cero.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (action === "leftover") {
        const { data } = await client.put(`${path}/nixtamal-leftover`, {
          closing_nixtamal_kg: leftoverKg,
        });
        setLeftoverResult({
          sessionId: session.id,
          kg: closingNixtamalKg(data) ?? leftoverKg,
        });
        setLeftoverDraft(null);
        setNotice("Sobrante real guardado.");
        return;
      }
      if (action === "nixtamal") {
        const payload = nixtamalPayload(form, false);
        if (!payload.bultos && !payload.bultos_secondary) {
          setError("Captura al menos un bulto para registrar producción.");
          return;
        }
        const { data } = await client.post(`${path}/nixtamal`, payload);
        setProductionResult({
          sessionId: session.id,
          production: data.nixtamal ?? data,
        });
        form.reset();
        notifyInventoryChanged();
        return;
      }
      if (action === "opening-report") {
        const { data } = await client.get(`${path}/history/${session.id}`);
        setReport({ ...data, inventory: data.inventory?.opening });
        setOpeningReport(true);
      } else {
        const opening = action === "open";
        const payload = opening
          ? withoutOpeningAmount
            ? {}
            : { opening_amount: parsed }
          : { closing_amount: parsed };
        if (opening && config)
          Object.assign(payload, nixtamalPayload(form, true));
        if (!opening && config && validLeftover)
          payload.closing_nixtamal_kg = leftoverKg;
        const data = opening
          ? await cash.openSession(payload)
          : (await client.post(`${path}/close`, payload)).data;
        if (opening && (payload.bultos || payload.bultos_secondary))
          notifyInventoryChanged();
        if (!opening)
          cash.recordCut(data.session?.business_date ? data.session : session);
        let detail;
        if (!opening && config) {
          const response = await client
            .get(`${path}/history/${session.id}`, { timeout: 10000 })
            .catch(() => null);
          if (String(response?.data?.session?.id) === String(session.id))
            detail = response.data;
        }
        setReport({
          ...data,
          ...detail,
          tortilla_config:
            detail?.tortilla_config ?? data.tortilla_config ?? config,
          nixtamal:
            detail?.nixtamal ??
            detail?.session?.nixtamal ??
            data.nixtamal ??
            data.session?.nixtamal ??
            (!opening ? production : undefined),
          closing_nixtamal_kg: detail
            ? closingNixtamalKg(detail)
            : (closingNixtamalKg(data) ??
              (!opening
                ? (payload.closing_nixtamal_kg ?? savedLeftover)
                : null)),
        });
        setOpeningReport(opening);
        setEntry(null);
        if (opening) setOpeningMode("without");
      }
      setView("report");
    } catch (err) {
      setError(
        cashError(
          err,
          action === "leftover"
            ? "No se pudo guardar el sobrante real."
            : action === "nixtamal"
              ? "No se pudo registrar la producción de nixtamal."
              : err?.response?.status === 409 && !config
                ? "El control de caja está desactivado. La tienda puede activarlo en el admin."
                : "No se pudo completar la operación de caja.",
        ),
      );
    } finally {
      if (action !== "opening-report") {
        const current = await refresh();
        if (current?.nixtamal) setProductionResult(null);
        if (action === "leftover" && closingNixtamalKg(current) != null)
          setLeftoverResult(null);
      }
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <Stack
      spacing={2.5}
      sx={{
        "& .MuiButton-root": actionButton,
        ...(classic && {
          "& .MuiButton-outlined": classicCashOutline,
          "& .MuiOutlinedInput-root": { borderRadius: 2, bgcolor: "#fff" },
          "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline":
            { borderColor: classicCashAccent },
          "& .MuiInputLabel-root.Mui-focused:not(.Mui-error)": {
            color: classicCashAccent,
          },
        }),
      }}
    >
      {classic && (
        <Stack
          component="header"
          direction="row"
          useFlexGap
          flexWrap="wrap"
          alignItems="center"
          justifyContent="space-between"
          gap={1.5}
          sx={{ ...classicCashHeader, p: { xs: 1.5, sm: 2.25 } }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              sx={{
                ...classicCashIcon,
                bgcolor: classicCashAccent,
                color: "#fff",
              }}
            >
              <AccountBalanceWalletOutlinedIcon />
            </Box>
            <Typography
              component="h2"
              variant="h5"
              sx={{ fontWeight: 900, color: "#172033" }}
            >
              Caja
            </Typography>
          </Stack>
          {status && (
            <Chip
              size="small"
              icon={session ? <LockOpenOutlinedIcon /> : <LockOutlinedIcon />}
              color={session ? "success" : "default"}
              label={statusLabel}
              sx={{
                fontWeight: 800,
                ...(!session && {
                  bgcolor: "#e3edfd",
                  color: classicCashAccent,
                  "& .MuiChip-icon": { color: "inherit" },
                }),
              }}
            />
          )}
        </Stack>
      )}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        useFlexGap
        flexWrap="wrap"
        gap={1}
        role="group"
        aria-label="Secciones de caja"
        sx={
          classic
            ? {
                ...classicCashCard,
                p: 1,
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: `repeat(${report ? 3 : 2}, minmax(0, 1fr))`,
                },
                "& .MuiButton-root": { minWidth: 0, whiteSpace: "normal" },
                "& .MuiButton-contained": classicCashPrimary,
              }
            : {
                bgcolor: "#eef2f6",
                borderRadius: 3,
                p: 1,
                "& .MuiButton-contained": {
                  bgcolor: "#263749",
                  boxShadow: "none",
                },
                "& .MuiButton-outlined": { bgcolor: "#fff" },
              }
        }
      >
        <Button
          startIcon={<AccountBalanceWalletOutlinedIcon />}
          variant={view === "operation" ? "contained" : "outlined"}
          aria-pressed={view === "operation"}
          disabled={busy}
          onClick={() => setView("operation")}
        >
          {session ? "Hacer corte" : "Operación"}
        </Button>
        {report && (
          <Button
            startIcon={<ReceiptLongOutlinedIcon />}
            variant={view === "report" ? "contained" : "outlined"}
            aria-pressed={view === "report"}
            disabled={busy}
            onClick={() => setView("report")}
          >
            Último reporte
          </Button>
        )}
        <Button
          startIcon={<HistoryOutlinedIcon />}
          variant={view === "history" ? "contained" : "outlined"}
          aria-pressed={view === "history"}
          disabled={busy}
          onClick={() => setView("history")}
        >
          Historial de cortes
        </Button>
      </Stack>
      {view === "history" && (
        <Paper elevation={0} sx={panel}>
          <CashHistory client={client} path={path} classic={classic} />
        </Paper>
      )}
      {view === "report" && (
        <Paper elevation={0} sx={panel}>
          <CashReport
            client={client}
            path={path}
            report={report}
            opening={openingReport}
            classic={classic}
          />
        </Paper>
      )}
      {view === "operation" && (
        <>
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          {cash.error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" onClick={refresh}>
                  Reintentar
                </Button>
              }
            >
              {cash.error}
            </Alert>
          )}
          {!status && !cash.error && (
            <CircularProgress size={24} aria-label="Consultando caja" />
          )}
          {status && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  md: "minmax(0, 1fr) minmax(0, 1.2fr)",
                },
                gap: 2,
                alignItems: classic ? "stretch" : "start",
              }}
            >
              <Paper
                elevation={0}
                sx={
                  classic
                    ? panel
                    : {
                        ...cashPanel,
                        bgcolor: "#f7fafc",
                        borderColor: "#d9e4ec",
                      }
                }
              >
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box
                      sx={
                        classic
                          ? classicCashIcon
                          : {
                              bgcolor: "#fff3cc",
                              color: "#785900",
                              p: 1,
                              borderRadius: 2,
                              display: "grid",
                            }
                      }
                    >
                      <AccountBalanceWalletOutlinedIcon />
                    </Box>
                    <Typography component="h2" variant="h6" fontWeight={800}>
                      Estado de caja
                    </Typography>
                  </Stack>
                  {classic ? (
                    <Stack spacing={0.75} sx={classicCashInset}>
                      <Stack
                        direction="row"
                        spacing={0.75}
                        alignItems="center"
                        sx={{ color: classicCashAccent }}
                      >
                        <ScheduleOutlinedIcon fontSize="small" />
                        <Typography variant="body2" fontWeight={700}>
                          {scheduleLabel}
                        </Typography>
                      </Stack>
                      {session && (
                        <Typography variant="body2" color="text.secondary">
                          Apertura · {cashDateTime(session.opened_at)}
                        </Typography>
                      )}
                    </Stack>
                  ) : (
                    <>
                      <Chip
                        sx={{ alignSelf: "start", fontWeight: 700 }}
                        icon={
                          session ? (
                            <LockOpenOutlinedIcon />
                          ) : (
                            <LockOutlinedIcon />
                          )
                        }
                        color={
                          session
                            ? "success"
                            : enabled && !cash.cutToday
                              ? "warning"
                              : "default"
                        }
                        label={statusLabel}
                      />
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        color="text.secondary"
                      >
                        <ScheduleOutlinedIcon fontSize="small" />
                        <Typography variant="body2">{scheduleLabel}</Typography>
                      </Stack>
                    </>
                  )}
                  {!enabled && (
                    <Alert severity="info">
                      El control de caja está desactivado. La tienda administra
                      esta opción.
                    </Alert>
                  )}
                  {cash.cutToday && (
                    <Alert severity="info">{cashAlreadyCutMessage}</Alert>
                  )}
                  {enabled && !cash.canSell && session && (
                    <Alert severity="warning">{cashBlockMessage(status)}</Alert>
                  )}
                  {session && (
                    <Stack spacing={1}>
                      {classic ? (
                        <Box sx={classicCashInset}>
                          <Typography variant="body2" color="text.secondary">
                            Fondo inicial
                          </Typography>
                          <Typography
                            fontWeight={900}
                            sx={{
                              color: classicCashAccent,
                              fontSize: "1.25rem",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {Number(session.opening_amount) > 0
                              ? cashMoney(session.opening_amount)
                              : "Sin fondo"}
                          </Typography>
                        </Box>
                      ) : (
                        <Typography variant="body2">
                          Apertura {cashDateTime(session.opened_at)} ·{" "}
                          {Number(session.opening_amount) > 0
                            ? `Fondo inicial ${cashMoney(session.opening_amount)}`
                            : "Sin fondo inicial"}
                        </Typography>
                      )}
                      {session.authorized_until && (
                        <Typography variant="body2">
                          Tiempo extra hasta{" "}
                          {cashDateTime(session.authorized_until)}
                        </Typography>
                      )}
                      <Button
                        variant="outlined"
                        startIcon={<Inventory2OutlinedIcon />}
                        sx={{ alignSelf: { sm: "start" } }}
                        disabled={busy}
                        onClick={() => run("opening-report")}
                      >
                        Ver inventario inicial
                      </Button>
                    </Stack>
                  )}
                </Stack>
              </Paper>
              {(session || (enabled && !cash.cutToday)) && (
                <Stack
                  spacing={2}
                  sx={
                    classic
                      ? panel
                      : { ...cashPanel, bgcolor: "background.paper" }
                  }
                  component="form"
                  key={`cash-operation-${sessionKey}`}
                  onSubmit={(event) => {
                    event.preventDefault();

                    if (blockInitialNixtamal) {
                      setError(
                        "Captura las cantidades de producción inicial. Puedes ingresar 0.",
                      );
                      return;
                    }

                    if (withoutOpeningAmount || parsed !== null) {
                      void run(session ? "close" : "open", event.currentTarget);
                    }
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box
                      sx={
                        classic
                          ? classicCashIcon
                          : {
                              bgcolor: session ? "#fff3cc" : "#e0f4ea",
                              color: session ? "#785900" : "#146447",
                              p: 1,
                              borderRadius: 2,
                              display: "grid",
                            }
                      }
                    >
                      {session ? (
                        <LockOutlinedIcon />
                      ) : (
                        <LockOpenOutlinedIcon />
                      )}
                    </Box>
                    <Typography component="h2" variant="h6" fontWeight={800}>
                      {session ? "Cerrar caja" : "Apertura de caja"}
                    </Typography>
                  </Stack>
                  {optional && (
                    <ToggleButtonGroup
                      exclusive
                      fullWidth
                      size="small"
                      aria-label="Fondo inicial"
                      value={openingMode}
                      disabled={busy}
                      onChange={(_, mode) => {
                        if (mode) setOpeningMode(mode);
                      }}
                      sx={{
                        "& .MuiToggleButton-root": { ...actionButton },
                        ...(classic && {
                          "& .MuiToggleButton-root": classicCashOutline,
                        }),
                        "& .MuiToggleButton-root.Mui-selected": {
                          bgcolor: classic ? classicCashAccent : "#263749",
                          color: "#fff",
                        },
                        "& .MuiToggleButton-root.Mui-selected:hover": {
                          bgcolor: classic ? "#1c3784" : "#354c60",
                        },
                      }}
                    >
                      <ToggleButton value="without">Sin fondo</ToggleButton>
                      <ToggleButton value="with">Con fondo</ToggleButton>
                    </ToggleButtonGroup>
                  )}
                  {session && (
                    <Alert severity="warning">
                      Al confirmar el corte, se guardará el inventario final y
                      se bloquearán las ventas.{" "}
                      {scheduled
                        ? "Podrás abrir la caja de nuevo el siguiente día."
                        : "Puedes volver a abrir la caja hoy para seguir vendiendo."}
                    </Alert>
                  )}
                  {!withoutOpeningAmount && (
                    <TextField
                      name={session ? "closing_amount" : "opening_amount"}
                      label={
                        session
                          ? "Efectivo contado (MXN)"
                          : "Fondo inicial (MXN)"
                      }
                      value={amount}
                      onChange={(event) =>
                        setEntry({ sessionKey, amount: event.target.value })
                      }
                      inputProps={{ inputMode: "decimal" }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">$</InputAdornment>
                        ),
                      }}
                      required
                      disabled={busy}
                      error={Boolean(amount.trim()) && parsed === null}
                      helperText={
                        amount.trim() && parsed === null
                          ? "Ingresa un importe no negativo con hasta dos decimales."
                          : undefined
                      }
                      sx={
                        classic
                          ? {
                              "& .MuiInputBase-input": {
                                fontSize: "1.25rem",
                                fontWeight: 800,
                                fontVariantNumeric: "tabular-nums",
                              },
                            }
                          : undefined
                      }
                    />
                  )}
                  {session && config && (
                    <Stack
                      spacing={1}
                      sx={classic ? classicCashInset : undefined}
                    >
                      <TextField
                        name="closing_nixtamal_kg"
                        label="Sobrante real de nixtamal (kg)"
                        value={leftover}
                        onChange={(event) =>
                          setLeftoverDraft({
                            sessionId: session.id,
                            value: event.target.value,
                          })
                        }
                        inputProps={{ inputMode: "decimal" }}
                        disabled={busy}
                        error={Boolean(leftoverText) && !validLeftover}
                        helperText={
                          Boolean(leftoverText) && !validLeftover
                            ? "Ingresa un número mayor o igual a cero."
                            : savedLeftover == null
                              ? "Opcional. En blanco aparecerá como «Sin capturar»."
                              : `Último sobrante guardado: ${savedLeftover} kg.`
                        }
                      />
                      <Button
                        variant="outlined"
                        type="button"
                        disabled={busy || !validLeftover}
                        sx={{ alignSelf: { sm: "start" } }}
                        onClick={() => run("leftover")}
                      >
                        Guardar sobrante real
                      </Button>
                    </Stack>
                  )}
                  {!session && config && (
                    <Stack
                      spacing={1.5}
                      sx={classic ? classicCashInset : undefined}
                    >
                      <Box>
                        <Typography variant="subtitle1" fontWeight={800}>
                          Producción inicial de nixtamal
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Captura las cantidades de producción inicial. Si no
                          hay producción, ingresa 0.
                        </Typography>
                      </Box>
                      <NixtamalFields
                        config={config}
                        warehouses={warehouses}
                        opening
                        disabled={busy}
                        classic={classic}
                        onValidationChange={setValidInitialNixtamal}
                      />
                    </Stack>
                  )}
                  <Button
                    sx={
                      classic
                        ? { ...classicCashPrimary, mt: "auto" }
                        : { alignSelf: { sm: "start" } }
                    }
                    type="submit"
                    variant="contained"
                    color={session ? "warning" : "success"}
                    startIcon={
                      session ? <LockOutlinedIcon /> : <LockOpenOutlinedIcon />
                    }
                    disabled={
                      busy ||
                      blockInitialNixtamal ||
                      (!withoutOpeningAmount && parsed === null) ||
                      Boolean(
                        session && config && leftoverText && !validLeftover,
                      )
                    }
                  >
                    {busy
                      ? "Guardando…"
                      : session
                        ? "Confirmar corte"
                        : withoutOpeningAmount
                          ? "Abrir sin fondo"
                          : "Abrir caja"}
                  </Button>
                </Stack>
              )}
              {session && config && (
                <Stack
                  component="form"
                  key={session.id}
                  spacing={1.5}
                  sx={{
                    ...panel,
                    gridColumn: "1 / -1",
                    ...(classic
                      ? { p: { xs: 1.5, sm: 2 } }
                      : { bgcolor: "background.paper" }),
                  }}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void run("nixtamal", event.currentTarget);
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={1}>
                    {classic && (
                      <Box sx={classicCashIcon}>
                        <RestaurantOutlinedIcon fontSize="small" />
                      </Box>
                    )}
                    <Typography
                      component="h2"
                      variant={classic ? "subtitle1" : "h6"}
                      fontWeight={800}
                    >
                      Producción adicional de nixtamal
                    </Typography>
                  </Stack>
                  <Stack
                    spacing={classic ? 1 : 1.5}
                    sx={classic ? classicCashInset : undefined}
                  >
                    <NixtamalFields
                      config={config}
                      warehouses={warehouses}
                      disabled={busy}
                      classic={classic}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={busy}
                      sx={{
                        alignSelf: { sm: "start" },
                        ...(classic && classicCashPrimary),
                      }}
                    >
                      Registrar producción
                    </Button>
                  </Stack>
                  <NixtamalSummary
                    production={production}
                    config={config}
                    classic={classic}
                  />
                </Stack>
              )}
            </Box>
          )}
        </>
      )}
    </Stack>
  );
}
