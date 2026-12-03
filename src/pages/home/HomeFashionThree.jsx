import React, { useEffect, useState } from "react";
import {
  Alert, Avatar, Box, Button, Chip, LinearProgress, Paper, Stack, Tab, Tabs,
  Table, TableBody, TableCell, TableHead, TableRow, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import {
  AccountBalanceWalletOutlined, Add, ArrowForward, CalendarTodayOutlined, ContactsOutlined,
  History, LayersOutlined, PhoneAndroid, ShowChartOutlined,
} from "@mui/icons-material";
import { useTheme } from "@mui/material/styles";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import SEO from "../../components/seo";
import withAuth from "../../components/withAuth";
import axios from "../../axiosConfig";
import { moneyMXN } from "../../layouts/panelTheme";
import CommissionCard from "./CommissionCard";
import "./dashboard.css";

const shortcuts = [
  ["/recargas", "Enviar recarga", PhoneAndroid],
  ["/ventas/paquetes", "Comprar paquete", LayersOutlined],
  ["/recargar-saldo", "Agregar saldo", Add],
  ["/contactos", "Mis contactos", ContactsOutlined],
];

const number = new Intl.NumberFormat("es-MX");
const mexicoCity = "America/Mexico_City";
const dateTime = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium", timeStyle: "short", timeZone: mexicoCity,
});
const calendarDay = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });
const shortMonth = new Intl.DateTimeFormat("es-MX", { month: "short", year: "2-digit", timeZone: "UTC" });
const periods = [7, 30, 90];

function metric(value) {
  if (value && typeof value === "object") return value.operaciones ?? value.ventas ?? value.cantidad ?? value.total;
  return value;
}

function numericValue(value) {
  return value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);
}

function formatValue(value, formatter = number.format) {
  const parsed = numericValue(value);
  return parsed == null ? "—" : formatter(parsed);
}

function transactionAmount(row) {
  const amounts = [row.monto, row.monto_nominal, row.monto_total, row.total_monto, row.importe, row.importe_total];
  return amounts.find((value) => numericValue(value) != null);
}

function AmountCell({ row, children }) {
  return (
    <TableCell align="right" className="tlr-panel-number" sx={{
      px: { xs: 1, sm: 2 }, whiteSpace: "nowrap", color: "text.primary", fontWeight: 800,
    }}>
      {formatValue(transactionAmount(row), moneyMXN)}
      {children}
    </TableCell>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return String(value);
  return (dateOnly ? calendarDay : dateTime).format(date);
}

function shortPeriod(value, monthly) {
  if (!value) return "";
  if (monthly && !/^\d{4}-\d{2}(?:-\d{2})?$/.test(value)) return String(value);
  const date = new Date(/^\d{4}-\d{2}$/.test(value) ? `${value}-01` : value);
  return Number.isNaN(date.valueOf()) ? String(value) : (monthly ? shortMonth : shortDay).format(date);
}

function Panel({ title, children, action, description }) {
  return (
    <Paper component="section" variant="outlined" sx={{ minWidth: 0, p: { xs: 1.5, sm: 2 }, borderRadius: "14px" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
        <Box>
          <Typography component="h2" variant="subtitle1" fontWeight={800}>{title}</Typography>
          {description && <Typography variant="caption" color="text.secondary">{description}</Typography>}
        </Box>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}

function ActivityChart({ points, monthly = false, measure, action }) {
  const { palette } = useTheme();
  const rows = (points ?? []).map((point) => {
    const period = point.fecha ?? point.dia ?? point.mes ?? point.periodo ?? point.etiqueta;
    return {
      label: shortPeriod(period, monthly),
      detail: monthly ? shortPeriod(period, true) : formatDate(period),
      operaciones: numericValue(point.operaciones ?? point.operaciones_exitosas ?? point.total_operaciones ?? point.ventas ?? point.cantidad),
      monto: numericValue(point.monto ?? point.monto_nominal ?? point.total_monto),
    };
  });
  const title = monthly ? "Consumo mensual" : "Resumen de consumo";

  return (
    <Panel title={title} description={monthly ? "Últimos seis meses" : "Evolución de tus ventas confirmadas"} action={action}>
      {!rows.some((row) => row[measure] != null) ? <Typography color="text.secondary">Sin datos para graficar.</Typography> : (
        <>
          <Box role="img" aria-label={`${title} · ${measure === "monto" ? "Monto nominal" : "Operaciones exitosas"}`} sx={{ height: { xs: 158, sm: 188 } }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rows} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={palette.divider} strokeDasharray="4 4" />
                <XAxis dataKey="label" tick={{ fill: palette.text.secondary, fontSize: 11 }} tickLine={false} minTickGap={22} />
                <YAxis width={measure === "monto" ? 60 : 38} allowDecimals={measure === "monto"}
                  tick={{ fill: palette.text.secondary, fontSize: 11 }} tickLine={false}
                  tickFormatter={(value) => measure === "monto" ? `$${number.format(value)}` : number.format(value)} />
                <Tooltip labelFormatter={(label, entries) => entries[0]?.payload?.detail || label}
                  contentStyle={{ background: palette.background.paper, color: palette.text.primary, borderColor: palette.divider, borderRadius: 10 }}
                  labelStyle={{ color: palette.text.secondary }}
                  formatter={(value) => measure === "monto" ? [moneyMXN(value), "Monto nominal"] : [number.format(value), "Operaciones"]} />
                <Area type="monotone" dataKey={measure} stroke={palette.primary.main} strokeWidth={2} fill={palette.primary.main} fillOpacity={0.12} dot={rows.length <= 10 ? { r: 2.5, fill: palette.background.paper } : false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Box>
          {rows.every((row) => row[measure] === 0) && <Typography variant="body2" color="text.secondary">Sin actividad en este periodo.</Typography>}
        </>
      )}
    </Panel>
  );
}

function CarrierLogo({ name, url }) {
  return (
    <Avatar
      aria-hidden="true"
      alt=""
      src={typeof url === "string" ? url.trim() || undefined : undefined}
      slotProps={{ img: { loading: "lazy" } }}
      variant="rounded"
      sx={{
        width: 30, height: 30, flexShrink: 0, bgcolor: "action.selected", color: "primary.main",
        fontSize: 12, fontWeight: 800,
        "& img": { objectFit: "contain", p: 0.35, bgcolor: "#fff" },
      }}
    >
      {String(name || "?").slice(0, 1).toUpperCase()}
    </Avatar>
  );
}

function Ranking({ title, rows, kind }) {
  return (
    <Box role="tabpanel" aria-labelledby={`dashboard-rank-tab-${kind}`} id={`dashboard-rank-${kind}`} sx={{ overflowX: "auto" }}>
      {!rows?.length ? <Typography color="text.secondary">Sin operaciones en el periodo.</Typography> : (
        <Table size="small" aria-label={title}>
          <TableHead><TableRow>
            <TableCell>{title}</TableCell>
            <TableCell align="right">Operaciones</TableCell>
            <TableCell align="right">Monto</TableCell>
          </TableRow></TableHead>
          <TableBody>
          {rows.map((row, index) => {
            const phone = row.numero ?? row.telefono ?? row.referencia;
            const name = kind === "contact" ? (row.nombre || row.nombre_contacto || phone) :
              kind === "company" ? (row.compania || row.nombre) : (row.nombre || row.codigo);
            const detail = kind === "contact" ? [
              phone !== name ? phone : null,
              row.ultima_venta ? `Última venta: ${formatDate(row.ultima_venta)}` : null,
            ] : kind === "product" ? [row.codigo !== name ? row.codigo : null, row.compania, row.categoria] : [];
            return (
              <TableRow key={`${row.codigo ?? row.carrier_id ?? phone ?? name}-${index}`}>
                <TableCell sx={{ overflowWrap: "anywhere" }}>
                  <Stack direction="row" alignItems="center" gap={0.75}>
                    {kind !== "contact" && <CarrierLogo name={row.compania || name} url={row.logo_url} />}
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={800}>{name || "—"}</Typography>
                      {detail.some(Boolean) && <Typography variant="caption" color="text.secondary">{detail.filter(Boolean).join(" · ")}</Typography>}
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell align="right">{formatValue(row.operaciones)}</TableCell>
                <AmountCell row={row} />
              </TableRow>
            );
          })}
          </TableBody>
        </Table>
      )}
    </Box>
  );
}

function RecentSales({ rows }) {
  return (
    <Panel title="Últimas transacciones" description="Historial de recargas y paquetes confirmados" action={<Button component={Link} to="/ventas" endIcon={<ArrowForward fontSize="small" />}>Ver historial</Button>}>
      {!rows?.length ? <Typography color="text.secondary">No hay ventas exitosas en este periodo.</Typography> : (
        <Table size="small" aria-label="Ventas recientes">
          <TableHead><TableRow>
            <TableCell>Compañía / Servicio</TableCell>
            <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Fecha</TableCell>
            <TableCell align="right">Monto</TableCell>
            <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Estado</TableCell>
          </TableRow></TableHead>
          <TableBody>
          {rows.map((sale, index) => {
            const product = sale.producto;
            const title = sale.nombre ?? sale.nombre_producto ?? (typeof product === "string" ? product : product?.nombre ?? product?.Nombre) ?? sale.codigo;
            const detail = [sale.compania, sale.numero ?? sale.referencia].filter(Boolean).join(" · ");
            const date = formatDate(sale.fecha ?? sale.created_at);
            return (
              <TableRow key={sale.id ?? sale.folio ?? index}>
                <TableCell sx={{ overflowWrap: "anywhere" }}>
                  <Stack direction="row" alignItems="center" gap={1}>
                    <CarrierLogo name={sale.compania || title || "Venta"} url={sale.logo_url} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={800}>{title || "Venta"}</Typography>
                      {detail && <Typography variant="caption" color="text.secondary">{detail}</Typography>}
                      <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "block", sm: "none" } }}>{date}</Typography>
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{date}</TableCell>
                <AmountCell row={sale}>
                  <Typography variant="caption" color="success.main" sx={{ display: { xs: "block", sm: "none" } }}>Confirmada</Typography>
                </AmountCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}><Chip size="small" color="success" variant="outlined" label="Confirmada" /></TableCell>
              </TableRow>
            );
          })}
          </TableBody>
        </Table>
      )}
    </Panel>
  );
}

function ActivitySummary({ label, activity, periodAmount }) {
  const count = metric(activity);
  const amount = (activity && typeof activity === "object" ? transactionAmount(activity) : null) ?? periodAmount;
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      {amount != null && <Typography className="tlr-panel-number" fontWeight={800}>{formatValue(amount, moneyMXN)}</Typography>}
      <Typography variant="body2" color="text.secondary">
        {numericValue(count) == null ? "Operaciones sin dato" : `${formatValue(count)} ${Number(count) === 1 ? "operación" : "operaciones"}`}
      </Typography>
    </Box>
  );
}

function Companies({ rows }) {
  const { palette } = useTheme();
  const [activeIndex, setActiveIndex] = useState(null);
  const colors = [palette.primary.main, palette.info.main, palette.secondary.main];
  const entries = (rows ?? []).map((row, index) => ({
    id: row.carrier_id ?? index,
    name: row.compania || row.nombre || "Sin compañía",
    logo: row.logo_url,
    value: numericValue(row.operaciones),
    color: colors[index % colors.length],
  })).filter(({ value }) => value > 0);
  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  const active = entries[activeIndex];

  return (
    <Panel title="Mis compañías" description="Compañías con más operaciones confirmadas">
      {total > 0 ? (
        <>
          <Box sx={{ height: 150, position: "relative" }}>
            <Box role="img" aria-label={`${formatValue(total)} operaciones de las compañías mostradas`} sx={{ height: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={entries} dataKey="value" nameKey="name" innerRadius={44} outerRadius={64}
                    stroke={palette.background.paper} isAnimationActive={false}
                    onMouseEnter={(_, index) => setActiveIndex(index)} onMouseLeave={() => setActiveIndex(null)}>
                    {entries.map(({ id, color }) => <Cell key={id} fill={color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </Box>
            <Box aria-hidden="true" sx={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", textAlign: "center", pointerEvents: "none" }}>
              <Typography fontWeight={800} variant="h5">{formatValue(total)}</Typography>
              <Typography variant="caption" color="text.secondary">Operaciones</Typography>
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", minHeight: 22, textAlign: "center" }}>
            {active && `${active.name} · ${formatValue(active.value)} ${active.value === 1 ? "operación" : "operaciones"}`}
          </Typography>
          <Stack component="ul" spacing={0.75} sx={{ listStyle: "none", p: 0, m: 0 }}>
            {entries.map(({ id, name, logo, value, color }) => (
              <Stack component="li" key={id} direction="row" alignItems="center" gap={0.75}>
                <Box sx={{ height: 8, width: 8, borderRadius: "50%", bgcolor: color, flexShrink: 0 }} />
                <CarrierLogo name={name} url={logo} />
                <Typography variant="body2" sx={{ flex: 1 }}>{name}</Typography>
                <Typography variant="caption" color="text.secondary">{formatValue(value)} · {Math.round(value / total * 100)}%</Typography>
              </Stack>
            ))}
          </Stack>
        </>
      ) : <Typography variant="body2" color="text.secondary">Sin operaciones por compañía.</Typography>}
    </Panel>
  );
}

function FrequentContacts({ rows }) {
  return (
    <Panel title="Contactos frecuentes" action={<Button component={Link} to="/contactos" size="small">Ver contactos</Button>}>
      {rows?.length ? (
        <Stack component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {rows.slice(0, 3).map((row, index) => {
            const phone = row.numero ?? row.telefono ?? row.referencia;
            const name = row.nombre || row.nombre_contacto || "Contacto";
            return (
              <Stack component="li" key={phone ?? index} direction="row" alignItems="center" gap={1} sx={{ py: 1, borderTop: 1, borderColor: "divider" }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: "action.selected", color: "primary.main", fontSize: 13 }}>{String(name).slice(0, 1)}</Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={800}>{name}</Typography>
                  {phone && <Typography variant="caption" color="text.secondary">•• {String(phone).slice(-4)}</Typography>}
                </Box>
                <Typography variant="caption" color="text.secondary">{formatValue(row.operaciones)} op.</Typography>
              </Stack>
            );
          })}
        </Stack>
      ) : <Typography variant="body2" color="text.secondary">Sin contactos frecuentes en este periodo.</Typography>}
    </Panel>
  );
}

function Consumption({ breakdown }) {
  const useMoney = breakdown.every(([, entry]) => numericValue(entry?.monto ?? entry?.monto_nominal) != null);
  const entries = breakdown.map(([label, entry]) => [label, numericValue(useMoney ? entry.monto ?? entry.monto_nominal : metric(entry))]);
  const total = entries.reduce((sum, [, value]) => sum + (value ?? 0), 0);

  return (
    <Panel title="Preferencias de consumo" description={useMoney ? "Monto por tipo de servicio" : "Operaciones por tipo de servicio"}>
      <Stack spacing={1.25}>
        {entries.map(([label, value]) => (
          <Box key={label}>
            <Stack direction="row" justifyContent="space-between" gap={1}>
              <Typography variant="body2">{label}</Typography>
              <Typography variant="body2" fontWeight={800}>{formatValue(value, useMoney ? moneyMXN : undefined)}</Typography>
            </Stack>
            {value != null && total > 0 && <LinearProgress variant="determinate" value={Math.min(100, Math.max(0, value / total * 100))} aria-label={label} sx={{ mt: 0.5, height: 5, borderRadius: 3 }} />}
          </Box>
        ))}
      </Stack>
    </Panel>
  );
}

function DashboardContent({ dashboard, measure, setMeasure, balance }) {
  const { resumen, graficas, meta } = dashboard;
  const [rank, setRank] = useState("product");
  const total = numericValue(resumen.operaciones_exitosas ?? resumen.operaciones);
  const rankings = {
    product: ["Productos", dashboard.top_productos],
    company: ["Compañías", dashboard.top_companias],
    contact: ["Contactos", dashboard.top_contactos],
  };
  const latest = [
    ["Hoy", resumen.hoy ?? resumen.actividad_hoy ?? resumen.operaciones_hoy, resumen.monto_hoy ?? resumen.monto_nominal_hoy],
    ["Mes actual", resumen.mes_actual ?? resumen.actividad_mes_actual ?? resumen.actividad_mes ?? resumen.operaciones_mes,
      resumen.monto_mes_actual ?? resumen.monto_mes ?? resumen.monto_nominal_mes],
  ];
  const breakdown = [["Tiempo aire", resumen.recargas], ["Paquetes", resumen.paquetes], ["Otros servicios", resumen.otros]];
  const halfGrid = { display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 };

  return (
    <>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "1.3fr 1fr 1fr" }, gap: 1.25 }}>
        <Stack component="section" className="tlr-dashboard-brand-card tlr-commission-hero" spacing={0.75} sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, p: 2, borderRadius: "16px" }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
            <Typography component="h2" variant="body2" fontWeight={800}>Saldo disponible</Typography>
            <Box className="tlr-dashboard-motion" sx={{ display: "grid", placeItems: "center", bgcolor: "#ffffff19", borderRadius: "8px", width: 30, height: 30 }}><AccountBalanceWalletOutlined fontSize="small" /></Box>
          </Stack>
          <Typography className="tlr-panel-number" fontWeight={800} fontSize={{ xs: 24, sm: 27 }} sx={{ overflowWrap: "anywhere" }}>
            {formatValue(balance ?? resumen.saldo_actual ?? resumen.saldo, moneyMXN)}
          </Typography>
          <Button component={Link} to="/recargar-saldo" color="inherit" size="small" variant="outlined" startIcon={<Add />}
            sx={{ alignSelf: "start", px: 1.25, minHeight: 32, borderRadius: "999px", borderColor: "#ffffff40", bgcolor: "#ffffff0d", "&:hover": { bgcolor: "#ffffff25" } }}>
            Agregar saldo
          </Button>
        </Stack>
        {[
          ["Consumo total", resumen.monto_nominal ?? resumen.monto, moneyMXN, "Ventas confirmadas", ShowChartOutlined],
          ["Mis operaciones", total, undefined, "Operaciones exitosas", History],
        ].map(([label, value, format, description, Icon]) => (
          <Paper key={label} variant="outlined" sx={{ minWidth: 0, p: { xs: 1.25, sm: 2 }, borderRadius: "14px", borderTop: 2, borderTopColor: "primary.main" }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={0.5}>
              <Typography component="h2" variant="caption" color="text.secondary" fontWeight={800}>{label}</Typography>
              <Box sx={{ display: "grid", placeItems: "center", bgcolor: "action.selected", borderRadius: "8px", width: 30, height: 30, flexShrink: 0 }}>
                <Icon sx={{ fontSize: 17, color: "primary.main" }} />
              </Box>
            </Stack>
            <Typography className="tlr-panel-number" sx={{ fontSize: { xs: 18, md: 24 }, fontWeight: 800, mt: 0.5, overflowWrap: "anywhere" }}>
              {formatValue(value, format)}
            </Typography>
            <Typography variant="caption" color="text.secondary">{description}</Typography>
          </Paper>
        ))}
      </Box>

      <CommissionCard meta={meta} agent={dashboard.alcance === "agente"} />

      <Box component="section" aria-label="Accesos rápidos">
        <Typography component="h2" variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>Accesos rápidos</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1 }}>
          {shortcuts.map(([path, label, Icon]) => (
            <Button key={path} component={Link} to={path} variant="outlined" sx={{ justifyContent: "start", gap: 1, bgcolor: "background.paper", borderColor: "divider", color: "text.primary", minHeight: 48 }}>
              <Icon sx={{ fontSize: 18, color: "primary.main" }} /> {label}
            </Button>
          ))}
        </Box>
      </Box>

      <Box sx={{ ...halfGrid, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.5fr) minmax(0, 1fr)" } }}>
        <ActivityChart points={graficas?.diaria} measure={measure} action={
          <ToggleButtonGroup exclusive size="small" value={measure} onChange={(_, value) => value && setMeasure(value)} aria-label="Medida de las gráficas">
            <ToggleButton value="monto">Monto</ToggleButton>
            <ToggleButton value="operaciones">Operaciones</ToggleButton>
          </ToggleButtonGroup>
        } />
        <Companies rows={dashboard.top_companias} />
      </Box>

      <Panel title="Actividad de ventas" description="Ventas exitosas de hoy y del mes en curso">
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.5 }}>
          {latest.map(([label, activity, periodAmount]) => (
            <ActivitySummary key={label} label={label} activity={activity} periodAmount={periodAmount} />
          ))}
        </Box>
        <Typography color="text.secondary" variant="caption" component="p" sx={{ mt: 1.25, pt: 1, borderTop: 1, borderColor: "divider" }}>
          Clientes únicos: {formatValue(resumen.clientes_unicos)} · Contactos guardados: {formatValue(resumen.contactos_guardados ?? resumen.contactos)}
        </Typography>
      </Panel>
      <RecentSales rows={dashboard.ventas_recientes} />

      <Box sx={halfGrid}>
        <FrequentContacts rows={dashboard.top_contactos} />
        <Consumption breakdown={breakdown} />
      </Box>

      <ActivityChart points={graficas?.mensual} measure={measure} monthly />

      <Panel title="Clasificación">
        <Tabs value={rank} onChange={(_, value) => setRank(value)} aria-label="Clasificación de ventas"
          sx={{ minHeight: 36, mb: 1, "& .MuiTab-root": { minHeight: 36, minWidth: 0, px: { xs: 1, sm: 1.5 } } }}>
          {Object.entries(rankings).map(([key, [label]]) => (
            <Tab key={key} value={key} label={label} id={`dashboard-rank-tab-${key}`} aria-controls={`dashboard-rank-${key}`} />
          ))}
        </Tabs>
        <Ranking title={rankings[rank][0]} rows={rankings[rank][1]} kind={rank} />
      </Panel>
    </>
  );
}

function Dashboard({ token, balance }) {
  const [days, setDays] = useState(30);
  const [measure, setMeasure] = useState("monto");
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState(null);
  const current = response?.days === days && response?.attempt === attempt ? response : null;
  const dashboard = current?.dashboard;

  useEffect(() => {
    const controller = new AbortController();
    axios.get("/dashboard/usuario", {
      params: { dias: days },
      signal: controller.signal,
      viewLoading: false,
    }).then(({ data }) => {
      if (!data?.resumen || !data?.graficas) throw new Error("Dashboard incompleto");
      if (!controller.signal.aborted) setResponse({ days, attempt, dashboard: data });
    }).catch(() => {
      if (!controller.signal.aborted) setResponse({ days, attempt, error: true });
    });
    return () => controller.abort();
  }, [token, days, attempt]);

  const period = dashboard?.periodo;
  const start = period?.desde ?? period?.inicio ?? period?.fecha_inicio;
  const end = period?.hasta ?? period?.fin ?? period?.fecha_fin;

  return (
    <Stack spacing={1.75}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={1.5}>
        <Box>
          <Stack direction="row" alignItems="center" useFlexGap flexWrap="wrap" gap={1}>
            <Typography component="h1" variant="h4">Resumen de ventas</Typography>
            {dashboard?.alcance === "cuenta_y_agentes" && <Chip size="small" label="Cuenta y agentes" />}
            {dashboard?.alcance === "agente" && <Chip size="small" label="Mis ventas" />}
          </Stack>
          {start && end && (
            <Stack direction="row" alignItems="center" gap={0.75} mt={0.75} color="text.secondary">
              <CalendarTodayOutlined sx={{ fontSize: 15 }} />
              <Typography variant="body2">{formatDate(start)} – {formatDate(end)} · Hora de Ciudad de México</Typography>
            </Stack>
          )}
        </Box>
        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <ToggleButtonGroup exclusive size="small" value={days} onChange={(_, value) => value && setDays(value)} aria-label="Periodo del dashboard">
            {periods.map((periodDays) => <ToggleButton key={periodDays} value={periodDays}>{periodDays} días</ToggleButton>)}
          </ToggleButtonGroup>
          <Button component={Link} to="/recargas" variant="contained" startIcon={<Add />} size="small">Nueva recarga</Button>
        </Stack>
      </Stack>
      {!current && <LinearProgress aria-label="Cargando resumen de ventas" />}
      {current?.error && (
        <Alert severity="error" action={<Button color="inherit" onClick={() => setAttempt((value) => value + 1)}>Reintentar</Button>}>
          No se pudo cargar el resumen de ventas.
        </Alert>
      )}
      {dashboard && <DashboardContent dashboard={dashboard} measure={measure} setMeasure={setMeasure} balance={balance} />}
    </Stack>
  );
}

function HomeFashionThree() {
  const { token, user } = useSelector((state) => state.user);
  return (
    <>
      <SEO titleTemplate="Inicio" description="Consulta tus ventas, actividad y metas en TeLoRecargo." />
      {token && <Dashboard key={token} token={token} balance={user?.saldo ?? user?.saldo_asignado} />}
    </>
  );
}

export default withAuth(HomeFashionThree);
