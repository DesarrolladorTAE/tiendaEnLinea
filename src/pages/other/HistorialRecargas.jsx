import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "../../axiosConfig";
import withAuth from "../../components/withAuth";
import SEO from "../../components/seo";
import DatePicker from "react-datepicker";
import {
  eachDayOfInterval, eachHourOfInterval, eachMonthOfInterval, format, isSameDay, isSameWeek, parseISO,
} from "date-fns";
import { FiDownload, FiPrinter, FiSend } from "react-icons/fi";
import "react-datepicker/dist/react-datepicker.css";
import HistoryOutlined from "@mui/icons-material/HistoryOutlined";
import { ActivityPlot, Panel } from "../home/DashboardChart";

import {
  Typography,
  Box,
  Paper,
  Button,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Snackbar,
  Alert,
  Chip,
  Divider,
  Stack,
  Tooltip,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { motion, AnimatePresence } from "framer-motion";

const thSx = { whiteSpace: "nowrap" };

const fieldSx = { bgcolor: "background.paper" };

const iconBtnSx = {
  borderRadius: 2,
  border: 1,
  borderColor: "divider",
};

const iconBtnSxPrimary = { ...iconBtnSx, color: "primary.main" };

function moneyMXN(n) {
  const num = Number(n || 0);
  return num.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

function statusChip(status) {
  const normalized = (status ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (normalized.includes("exito") || normalized.includes("success") || normalized === "confirmado") return "success";
  if (normalized.includes("pend")) return "warning";
  if (normalized.includes("rech")) return "error";
  return "default";
}

function buildYearsFrom2024ToNow() {
  const currentYear = new Date().getFullYear();
  const start = 2024;
  const years = [];
  for (let y = start; y <= currentYear; y++) years.push(y);
  return years;
}

const meses = [
  { value: 0, label: "Enero" },
  { value: 1, label: "Febrero" },
  { value: 2, label: "Marzo" },
  { value: 3, label: "Abril" },
  { value: 4, label: "Mayo" },
  { value: 5, label: "Junio" },
  { value: 6, label: "Julio" },
  { value: 7, label: "Agosto" },
  { value: 8, label: "Septiembre" },
  { value: 9, label: "Octubre" },
  { value: 10, label: "Noviembre" },
  { value: 11, label: "Diciembre" },
];

const ranges = [
  { value: "hoy", label: "Hoy" },
  { value: "dia", label: "Día específico" },
  { value: "semana", label: "Esta semana" },
  { value: "mes", label: "Por mes" },
  { value: "anio", label: "Por año" },
];

const countFormat = new Intl.NumberFormat("es-MX");

function salesActivity(sales, range) {
  const byHour = range === "hoy" || range === "dia";
  const byMonth = range === "anio";
  const keyFormat = byHour ? "yyyy-MM-dd HH" : byMonth ? "yyyy-MM" : "yyyy-MM-dd";
  const totals = new Map();
  let start = Infinity;
  let end = -Infinity;

  for (const sale of sales) {
    const date = parseISO(sale.created_at ?? "");
    const timestamp = date.getTime();
    if (!Number.isFinite(timestamp)) continue;
    start = Math.min(start, timestamp);
    end = Math.max(end, timestamp);
    const key = format(date, keyFormat);
    const bucket = totals.get(key) ?? { operaciones: 0, monto: 0 };
    const amount = Number(sale.monto);
    bucket.operaciones += 1;
    if (Number.isFinite(amount)) bucket.monto += amount;
    totals.set(key, bucket);
  }

  if (!totals.size) return [];
  const interval = { start: new Date(start), end: new Date(end) };
  const dates = byHour ? eachHourOfInterval(interval) : byMonth ? eachMonthOfInterval(interval) : eachDayOfInterval(interval);
  const label = new Intl.DateTimeFormat("es-MX", byHour
    ? { hour: "2-digit", minute: "2-digit", hour12: false }
    : byMonth ? { month: "short" } : { day: "numeric", month: "short" });
  return dates.map((date) => ({
    label: label.format(date),
    ...(totals.get(format(date, keyFormat)) ?? { operaciones: 0, monto: 0 }),
  }));
}

const HistorialRecargas = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const [recargas, setRecargas] = useState([]);
  const [historyStatus, setHistoryStatus] = useState("loading");

  // ✅ Nuevo filtro: rango + controles
  const [rango, setRango] = useState("hoy");
  const [fechaSeleccionada, setFechaSeleccionada] = useState(new Date());
  const [mesSeleccionado, setMesSeleccionado] = useState(new Date().getMonth());
  const [anioSeleccionado, setAnioSeleccionado] = useState(new Date().getFullYear());

  const years = useMemo(() => buildYearsFrom2024ToNow(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [telefono, setTelefono] = useState("");
  const [loading, setLoading] = useState(false);
  const [recargaSeleccionada, setRecargaSeleccionada] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const [modalVistaPrevia, setModalVistaPrevia] = useState(false);
  const [ticketBlobUrl, setTicketBlobUrl] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    axios.get("/ver-recargas", { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!Array.isArray(data)) throw new Error("Respuesta de historial inválida.");
      setRecargas(data);
      setHistoryStatus("ready");
    }).catch(() => {
      if (!controller.signal.aborted) setHistoryStatus("error");
    });
    return () => controller.abort();
  }, []);

  const recargasFiltradas = useMemo(() => {
    const hoy = new Date();
    return recargas.filter((r) => {
      const fecha = parseISO(r.created_at ?? "");
      switch (rango) {
        case "hoy":
          return isSameDay(fecha, hoy);
        case "dia":
          return isSameDay(fecha, fechaSeleccionada);
        case "semana":
          return isSameWeek(fecha, hoy);
        case "mes":
          return fecha.getMonth() === mesSeleccionado && fecha.getFullYear() === anioSeleccionado;
        case "anio":
          return fecha.getFullYear() === anioSeleccionado;
        default:
          return true;
      }
    });
  }, [recargas, rango, fechaSeleccionada, mesSeleccionado, anioSeleccionado]);

  const activity = useMemo(() => salesActivity(recargasFiltradas, rango), [recargasFiltradas, rango]);
  const totalAmount = activity.reduce((total, row) => total + row.monto, 0);
  const granularity = rango === "hoy" || rango === "dia" ? "por hora" : rango === "anio" ? "por mes" : "por día";

  const abrirModalEnvio = (recarga) => {
    setRecargaSeleccionada(recarga);
    setModalOpen(true);
    setTelefono("");
  };

  const enviarTicket = async () => {
    if (!telefono.match(/^\d{10}$/)) {
      setSnackbar({ open: true, message: "Número inválido (10 dígitos).", severity: "error" });
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(
        `/recargas/${recargaSeleccionada.id}/enviar-ticket`,
        { telefono }
      );
      if (data.success) {
        setSnackbar({ open: true, message: "Ticket enviado por WhatsApp ✅", severity: "success" });
      } else {
        setSnackbar({ open: true, message: "No se pudo enviar el ticket ❌", severity: "error" });
      }
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Error al enviar el ticket ❌", severity: "error" });
    } finally {
      setLoading(false);
      setModalOpen(false);
    }
  };

  const verVistaPrevia = async (recargaId) => {
    try {
      const response = await axios.get(`/descargar-ticket/${recargaId}`, { responseType: "blob" });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setTicketBlobUrl(url);
      setModalVistaPrevia(true);
    } catch (err) {
      console.error("Error cargando vista previa:", err);
      setSnackbar({ open: true, message: "Error cargando vista previa", severity: "error" });
    }
  };

  const descargarTicket = async (recargaId) => {
    try {
      const response = await axios.get(`/descargar-ticket/${recargaId}`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `ticket-${recargaId}.pdf`);
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      console.error("Error al descargar:", err);
      setSnackbar({ open: true, message: "Error al descargar el ticket", severity: "error" });
    }
  };

  // Cuando cambias de rango, ajustamos defaults “bonitos”
  const handleChangeRango = (val) => {
    setRango(val);
    const now = new Date();
    if (val === "mes") {
      setMesSeleccionado(now.getMonth());
      setAnioSeleccionado(now.getFullYear());
    }
    if (val === "anio") setAnioSeleccionado(now.getFullYear());
    if (val === "dia") setFechaSeleccionada(now);
  };

  return (
    <>
      <SEO titleTemplate="Ventas" />

      <Stack spacing={1.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Typography component="h1" variant="h4">Historial de ventas</Typography>
          <Button component={Link} to="/tokens" variant="outlined" size="small">Tokens</Button>
        </Stack>

        {historyStatus === "error" && <Alert severity="error">No se pudo cargar el historial de ventas.</Alert>}

        <Panel title="Periodo">
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} alignItems={{ xs: "stretch", md: "center" }}>
            {/* Rango */}
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontWeight: 950, color: "text.primary", mb: 0.8 }}>
                Rango
              </Typography>
              <Select
                value={rango}
                onChange={(e) => handleChangeRango(e.target.value)}
                fullWidth
                size="small"
                sx={fieldSx}
                inputProps={{ "aria-label": "Rango" }}
              >
                {ranges.map((r) => (
                  <MenuItem key={r.value} value={r.value}>
                    {r.label}
                  </MenuItem>
                ))}
              </Select>
            </Box>

            {/* Controles dinámicos */}
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontWeight: 950, color: "text.primary", mb: 0.8 }}>
                Ajustes
              </Typography>

              {rango === "dia" && (
                <Box sx={{ width: "100%" }}>
                  <DatePicker
                    selected={fechaSeleccionada}
                    onChange={(date) => date && setFechaSeleccionada(date)}
                    withPortal={isMobile} // ✅ mejor UX móvil
                    popperPlacement="bottom-start"
                    popperProps={{ strategy: "fixed" }}
                    customInput={
                      <Button
                        variant="outlined"
                        fullWidth
                        sx={{
                          textTransform: "none",
                          fontWeight: 950,
                          borderRadius: 2.6,
                          py: 1,
                          borderColor: "rgba(0,123,255,0.25)",
                          color: "text.primary",
                          background: "rgba(0,123,255,0.05)",
                          "&:hover": { background: "rgba(0,123,255,0.09)" },
                        }}
                      >
                        📅 Elegir día: {format(fechaSeleccionada, "yyyy-MM-dd")}
                      </Button>
                    }
                  />
                </Box>
              )}

              {rango === "mes" && (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                  <Select
                    value={mesSeleccionado}
                    onChange={(e) => setMesSeleccionado(Number(e.target.value))}
                    size="small"
                    fullWidth
                    sx={fieldSx}
                  >
                    {meses.map((m) => (
                      <MenuItem key={m.value} value={m.value}>
                        {m.label}
                      </MenuItem>
                    ))}
                  </Select>

                  <Select
                    value={anioSeleccionado}
                    onChange={(e) => setAnioSeleccionado(Number(e.target.value))}
                    size="small"
                    fullWidth
                    sx={fieldSx}
                  >
                    {years.map((y) => (
                      <MenuItem key={y} value={y}>
                        {y}
                      </MenuItem>
                    ))}
                  </Select>
                </Stack>
              )}

              {rango === "anio" && (
                <Select
                  value={anioSeleccionado}
                  onChange={(e) => setAnioSeleccionado(Number(e.target.value))}
                  size="small"
                  fullWidth
                  sx={fieldSx}
                >
                  {years.map((y) => (
                    <MenuItem key={y} value={y}>
                      {y}
                    </MenuItem>
                  ))}
                </Select>
              )}

              {(rango === "hoy" || rango === "semana") && (
                <Box
                  sx={{
                    p: 1.4,
                    borderRadius: 2.6,
                    border: "1px solid rgba(0,123,255,0.20)",
                    background: "rgba(0,123,255,0.05)",
                    color: "text.secondary",
                    fontWeight: 800,
                  }}
                >
                  {rango === "hoy" ? "Mostrando ventas de hoy." : "Mostrando ventas de esta semana."}
                </Box>
              )}
            </Box>

          </Stack>
        </Panel>

        {historyStatus === "loading" && <CircularProgress size={24} aria-label="Cargando historial de ventas" />}

        {historyStatus === "ready" && (
          <>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
              <Stack component="section" className="tlr-dashboard-brand-card tlr-commission-hero" spacing={0.75} sx={{ p: 2, borderRadius: "16px" }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
                  <Typography component="h2" variant="body2" fontWeight={800}>Operaciones del periodo</Typography>
                  <Box aria-hidden="true" sx={{ display: "grid", placeItems: "center", bgcolor: "#ffffff19", borderRadius: "8px", width: 30, height: 30 }}>
                    <HistoryOutlined fontSize="small" />
                  </Box>
                </Stack>
                <Typography className="tlr-panel-number" fontWeight={800} fontSize={24}>
                  {countFormat.format(recargasFiltradas.length)}
                </Typography>
              </Stack>
              <Panel title="Monto registrado" description="Incluye todos los estados">
                <Typography className="tlr-panel-number" fontWeight={800} fontSize={24}>
                  {moneyMXN(totalAmount)} MXN
                </Typography>
              </Panel>
            </Box>

            {activity.length > 0 && (
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
                <Panel title={`Operaciones ${granularity}`}>
                  <ActivityPlot title="Operaciones del periodo" rows={activity} measure="operaciones" operationsLabel="Operaciones" />
                </Panel>
                <Panel title={`Monto ${granularity}`} description="Incluye todos los estados">
                  <ActivityPlot title="Monto del periodo" rows={activity} measure="monto" amountLabel="Monto registrado" />
                </Panel>
              </Box>
            )}
          </>
        )}

        {historyStatus === "ready" && (
          <Paper component="section" aria-label="Detalle de ventas" variant="outlined" sx={{ minWidth: 0, overflow: "hidden" }}>
            {isMobile ? (
              <Box sx={{ p: 2 }}>
                <AnimatePresence>
                  {recargasFiltradas.length ? (
                    <Stack spacing={1.6}>
                      {recargasFiltradas.map((r) => {
                        const chip = statusChip(r.status);
                        const carrierName = r.producto?.carrier?.Nombre || "Sin compañía";
                        const carrierLogo = r.producto?.carrier?.Logotipo;
                        const codigo = r.producto?.Codigo || "N/A";
                        const tipo =
                          codigo.startsWith("TEL") || codigo.startsWith("MOV")
                            ? "Tiempo Aire"
                            : "Paquete";

                        return (
                          <motion.div
                            key={r.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            transition={{ duration: 0.25 }}
                          >
                            <Box
                              sx={{
                                borderRadius: 3,
                                border: "1px solid rgba(15,23,42,0.10)",
                                bgcolor: "background.default",
                                p: 2,
                                boxShadow: "0 12px 30px rgba(2,6,23,0.06)",
                              }}
                            >
                              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
                                <Box>
                                  <Typography sx={{ fontWeight: 950, color: "text.primary" }}>
                                    {moneyMXN(r.monto)}
                                  </Typography>
                                  <Typography sx={{ color: "text.secondary", fontSize: 13, mt: 0.3 }}>
                                    {format(parseISO(r.created_at), "yyyy-MM-dd HH:mm")}
                                  </Typography>
                                </Box>
                                <Chip
                                  label={r.status || "—"}
$3size="small"
$3variant="outlined"
$3color={chip}
                                />
                              </Stack>

                              <Divider sx={{ my: 1.3, borderColor: "rgba(15,23,42,0.10)" }} />

                              <Stack spacing={0.7}>
                                <Typography sx={{ color: "text.secondary" }}>
                                  <b>Producto:</b> {codigo}
                                </Typography>
                                <Typography sx={{ color: "text.secondary" }}>
                                  <b>Referencia:</b> {r.referencia || "—"}
                                </Typography>

                                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                  {carrierLogo && (
                                    <img src={carrierLogo} alt={carrierName} style={{ height: 20, width: "auto" }} />
                                  )}
                                  <Typography sx={{ color: "text.secondary" }}>
                                    <b>Compañía:</b> {carrierName}
                                  </Typography>
                                </Stack>

                                <Typography sx={{ color: "text.secondary" }}>
                                  <b>Tipo:</b> {tipo}
                                </Typography>
                              </Stack>

                              <Stack direction="row" spacing={1} mt={1.6} flexWrap="wrap">
                                <Tooltip title="Vista previa">
                                  <IconButton onClick={() => verVistaPrevia(r.id)} sx={iconBtnSx}>
                                    <FiPrinter />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Descargar PDF">
                                  <IconButton onClick={() => descargarTicket(r.id)} sx={iconBtnSx}>
                                    <FiDownload />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Enviar WhatsApp">
                                  <IconButton onClick={() => abrirModalEnvio(r)} sx={iconBtnSxPrimary}>
                                    <FiSend />
                                  </IconButton>
                                </Tooltip>
                              </Stack>
                            </Box>
                          </motion.div>
                        );
                      })}
                    </Stack>
                  ) : (
                    <Box sx={{ py: 5, textAlign: "center" }}>
                      <Typography sx={{ color: "text.secondary", fontWeight: 800 }}>
                        No hay recargas para este filtro.
                      </Typography>
                    </Box>
                  )}
                </AnimatePresence>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={thSx}>Fecha</TableCell>
                      <TableCell sx={thSx}>Producto</TableCell>
                      <TableCell sx={thSx}>Referencia</TableCell>
                      <TableCell sx={thSx}>Monto</TableCell>
                      <TableCell sx={thSx}>Compañía</TableCell>
                      <TableCell sx={thSx}>Tipo</TableCell>
                      <TableCell sx={thSx}>Estado</TableCell>
                      <TableCell sx={thSx}>Opciones</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {!recargasFiltradas.length && (
                      <TableRow><TableCell colSpan={8} align="center">No hay recargas para este filtro.</TableCell></TableRow>
                    )}
                    {recargasFiltradas.map((r) => {
                      const chip = statusChip(r.status);
                      const carrierName = r.producto?.carrier?.Nombre || "Sin compañía";
                      const carrierLogo = r.producto?.carrier?.Logotipo;
                      const codigo = r.producto?.Codigo || "N/A";
                      const tipo =
                        codigo.startsWith("TEL") || codigo.startsWith("MOV")
                          ? "Tiempo Aire"
                          : "Paquete";

                      return (
                        <TableRow
                          key={r.id}
                          hover
                          sx={{
                            "&:hover td": { background: "rgba(0,123,255,0.03)" },
                            transition: "background .2s ease",
                          }}
                        >
                          <TableCell>{format(parseISO(r.created_at), "yyyy-MM-dd HH:mm")}</TableCell>
                          <TableCell>{codigo}</TableCell>
                          <TableCell>{r.referencia}</TableCell>
                          <TableCell>{moneyMXN(r.monto)}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1} alignItems="center">
                              {carrierLogo && (
                                <img src={carrierLogo} alt={carrierName} style={{ height: 20, width: "auto" }} />
                              )}
                              <span>{carrierName}</span>
                            </Stack>
                          </TableCell>
                          <TableCell>{tipo}</TableCell>
                          <TableCell>
                            <Chip
                              label={r.status || "—"}
$3size="small"
$3variant="outlined"
$3color={chip}
                            />
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1}>
                              <Tooltip title="Vista previa">
                                <IconButton onClick={() => verVistaPrevia(r.id)} sx={iconBtnSx}>
                                  <FiPrinter />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Descargar PDF">
                                <IconButton onClick={() => descargarTicket(r.id)} sx={iconBtnSx}>
                                  <FiDownload />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Enviar WhatsApp">
                                <IconButton onClick={() => abrirModalEnvio(r)} sx={iconBtnSxPrimary}>
                                  <FiSend />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        )}

          {/* Modal WhatsApp */}
          <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ fontWeight: 950 }}>Enviar ticket por WhatsApp</DialogTitle>
            <DialogContent>
              <TextField
                autoFocus
                fullWidth
                label="Teléfono (10 dígitos)"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value.replace(/\D/g, "").slice(0, 10))}
                margin="dense"
                type="tel"
                sx={fieldSx}
              />
              <Typography sx={{ mt: 1, color: "text.secondary", fontSize: 13 }}>
                Asegúrate de incluir solo números (10 dígitos).
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={() => setModalOpen(false)}
                sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2, color: "text.primary" }}
              >
                Cancelar
              </Button>
              <Button
                onClick={enviarTicket}
                disabled={loading}
                sx={{
                  textTransform: "none",
                  fontWeight: 950,
                  borderRadius: 2,
                  color: "#fff",
                  bgcolor: "var(--tlr-solid-blue, #005d9c)",
                  boxShadow: "0 12px 25px rgba(0, 86, 210, 0.18)",
                  "&:hover": { filter: "brightness(1.05)" },
                }}
              >
                {loading ? <CircularProgress size={20} sx={{ color: "#fff" }} /> : "Enviar"}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Modal vista previa */}
          <Dialog open={modalVistaPrevia} onClose={() => setModalVistaPrevia(false)} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 950 }}>Vista previa del ticket</DialogTitle>
            <DialogContent dividers>
              {ticketBlobUrl && (
                <iframe
                  src={ticketBlobUrl}
                  title="Vista previa"
                  width="100%"
                  height="420px"
                  style={{ border: "none", borderRadius: 12 }}
                />
              )}
            </DialogContent>
            <DialogActions>
              <Button
                onClick={() => setModalVistaPrevia(false)}
                sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2, color: "text.primary" }}
              >
                Cerrar
              </Button>
              <Button
                onClick={() => document.querySelector("iframe")?.contentWindow?.print()}
                sx={{
                  textTransform: "none",
                  fontWeight: 950,
                  borderRadius: 2,
                  color: "#fff",
                  bgcolor: "var(--tlr-solid-blue, #005d9c)",
                  boxShadow: "0 12px 25px rgba(0, 86, 210, 0.18)",
                  "&:hover": { filter: "brightness(1.05)" },
                }}
              >
                Imprimir
              </Button>
            </DialogActions>
          </Dialog>

          {/* Snackbar */}
          <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar({ ...snackbar, open: false })}>
            <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: "100%" }}>
              {snackbar.message}
            </Alert>
          </Snackbar>
      </Stack>
    </>
  );
};

export default withAuth(HistorialRecargas);
