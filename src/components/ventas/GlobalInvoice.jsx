import React, { useEffect, useState } from "react";
import {
  Alert, Box, Button, Checkbox, Chip, Divider, LinearProgress, MenuItem, Paper, Stack, FormControlLabel,
  TextField, Typography, Dialog, DialogTitle, DialogContent, DialogActions, Radio, RadioGroup,
} from "@mui/material";
import client from "../../config/axiosClient";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import CreditScoreOutlinedIcon from "@mui/icons-material/CreditScoreOutlined";
import PointOfSaleRoundedIcon from "@mui/icons-material/PointOfSaleRounded";
import PaymentFilter from "./PaymentFilter";
import FiltersBar from "../FiltersBar";
import SalesTable from "../SalesTable";
import { useTerminalSales } from "./RetainedSales";
import { posMobileCard, posHeaderButton } from "../POS/posSectionStyles";
import { invoicePanel, invoiceTable } from "./invoiceStyles";
import { posMoney, path, options, statuses, message, documentUrl } from "./globalInvoiceApi";
import GlobalInvoiceHistory from "./GlobalInvoiceHistory";
import TaeAccessDialog from "./TaeAccessDialog";
import HistoryIcon from "@mui/icons-material/History";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import { invoiceBatches, mexicoPeriod, paymentForms, paymentGroups, selectSales } from "./globalInvoiceUtils";

const accessMessages = {
  invalid: "Revisa el correo y la contraseña de la tienda para poder timbrar.",
  missing: "Falta configurar el correo y la contraseña de TAEConta.",
  unavailable: "No se pudo comprobar el acceso a TAEConta. Vuelve a verificar más tarde.",
};

function accessStatus(issuer) {
  if (issuer?.stamp_credentials_ready && issuer.stamp_credentials_status == null) return "valid";
  if (!issuer?.stamp_credentials_ready && issuer?.stamp_credentials_status === "valid") return "unavailable";
  return issuer?.stamp_credentials_status || (issuer?.stamp_credentials_configured ? "unavailable" : "missing");
}

export default function GlobalInvoice({ initialBranch, terminalId, sending, setSending }) {
  const [editAccess, setEditAccess] = useState(false);
  const [accessFailure, setAccessFailure] = useState("");
  const [initial] = useState(initialBranch);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [store, setStore] = useState(null);
  const [branches, setBranches] = useState([]);
  const [branch, setBranch] = useState("");
  const [period, setPeriod] = useState(() => mexicoPeriod().current);
  const [revision, setRevision] = useState(0);
  const [preview, setPreview] = useState(null);
  const [selection, setSelection] = useState(new Map());
  const [payment, setPayment] = useState("");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [batchId, setBatchId] = useState("");
  const [batch, setBatch] = useState(null);
  const [checking, setChecking] = useState(false);
  const [batchError, setBatchError] = useState("");
  const [token] = useState(() => localStorage.getItem("AUTH_TOKEN"));
  const [mode, setMode] = useState(null);
  const [issued, setIssued] = useState([]);
  const running = React.useRef(false);
  const mounted = React.useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const config = { ...options, signal: controller.signal };
    async function load() {
      const { data } = await client.get("/perfil/mi-tienda", config);
      if (!data?.id) throw new Error();
      const response = await client.get("/branches", { ...config, params: { store_id: data.id } });
      const rows = Array.isArray(response.data) ? response.data : response.data.data;
      if (controller.signal.aborted) return;
      setStore(data.id);
      setBatchId(localStorage.getItem("globalInvoice:" + data.id) || "");
      setBranches(rows);
      setBranch(rows.find(row => Number(row.id) === Number(initial))?.id || rows[0]?.id || "");
      if (!rows.length) setError("La tienda no tiene sucursales disponibles.");
    }
    load().catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [initial]);

  useEffect(() => {
    if (!branch || !period) return;
    const controller = new AbortController();
    setError("");
    // The API paginates before filtering by payment. Build one monthly list.
    async function loadMonth() {
      const fetchPage = page => client.get(path + "/preview", {
        ...options, signal: controller.signal, params: { branch_id: branch, period, page, per_page: 100 },
      });
      const { data } = await fetchPage(1);
      let verifiedIssuer = data.issuer;
      const sales = new Map(data.sales.data.map(row => [row.sale_id, row]));
      for (let n = 2; n <= data.sales.last_page; n++) {
        if (controller.signal.aborted) return;
        const response = await fetchPage(n);
        if (response.data.issuer && accessStatus(response.data.issuer) !== "valid") verifiedIssuer = response.data.issuer;
        for (const row of response.data.sales.data) sales.set(row.sale_id, row);
      }
      if (!controller.signal.aborted) {
        setSelection(previous => new Map([...previous].filter(([id, { form, cents }]) => {
          const row = sales.get(id);
          return row?.payment_form === form && Math.round(Number(row.total_amount) * 100) === cents;
        })));
        setPreview({ ...data, issuer: verifiedIssuer, sales: { ...data.sales, data: [...sales.values()] } });
      }
    }
    loadMonth().catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [branch, period, revision]);

  function refresh() {
    if (accessFailure) setNotice("");
    setAccessFailure("");
    setPreview(null);
    setFilter("");
    setPayment("");
    setSelection(new Map());
    setRevision(v => v + 1);
  }

  function verifyAccess() {
    if (accessFailure) setNotice("");
    setEditAccess(false);
    setAccessFailure("");
    setPreview(null);
    setRevision(v => v + 1);
  }

  async function lookup(id) {
    setChecking(true);
    setBatch(null);
    setBatchError("");
    try {
      const { data } = await client.get(path + "/" + id, options);
      setBatch(data.data);
    } catch (e) {
      setBatchError(e.response?.status === 404 ? "No se encontró ese lote en la tienda." : message(e));
    } finally { setChecking(false); }
  }

  function remember(id) {
    setBatchId(String(id));
    try { localStorage.setItem("globalInvoice:" + store, String(id)); }
    catch { setBatchError("Anota el número de lote. El navegador no pudo guardarlo."); }
  }

  const search = filter.trim().replace(/^#/, "").toLowerCase();
  const sameBranch = terminalId && Number(initialBranch) === Number(branch);
  const terminal = useTerminalSales({ terminalId: sameBranch ? terminalId : null, branch, period });
  const details = new Map(terminal.rows?.map(sale => [String(sale.id), sale]));
  const matches = (preview?.sales.data || []).filter(row => {
    if (payment && row.payment_form !== payment) return false;
    const folio = details.get(String(row.sale_id))?.folio_venta ?? row.sale_id;
    return String(folio).toLowerCase().includes(search);
  });
  const matchingIds = new Set(matches.map(row => row.sale_id));
  const selected = new Map([...selection].filter(([id]) => matchingIds.has(id)));
  const hiddenCount = selection.size - selected.size;
  const allGroups = paymentGroups(selection);
  const byForm = paymentGroups(selected);
  const breakdown = [...byForm.values()];
  const batches = invoiceBatches(breakdown);
  const invoiceCount = mode === "separate" ? selected.size : batches.length;
  const total = posMoney(breakdown.reduce((sum, group) => sum + group.cents, 0) / 100);
  const issuer = preview?.issuer;
  const access = accessFailure || accessStatus(issuer);
  const ready = issuer?.fiscal_data_ready && issuer?.stamp_credentials_ready && access === "valid";
  const valid = mexicoPeriod().valid(period);
  const branchName = branches.find(b => b.id === branch)?.name || "#" + branch;
  const locked = sending || checking;

  async function stamp() {
    if (running.current || locked || !mode || !ready || !selected.size || hasAssignedSelection || changedPayment) return;
    if (!mexicoPeriod().valid(period) || token !== localStorage.getItem("AUTH_TOKEN")) {
      setMode(null);
      setError("Verifica el periodo y la sesión de tienda antes de timbrar.");
      return;
    }
    const groups = mode === "separate"
      ? [...selected].map(([id, { form }]) => ({ form, ids: [id] }))
      : batches;
    if (groups.some(group => !paymentForms.has(group.form) || !group.ids.length || group.ids.length > 500)) return;
    running.current = true;
    const completed = [];
    let failedAccess = "";
    setIssued([]);
    setSending(true);
    setNotice("");
    setBatch(null);
    setBatchError("");
    try {
      for (const { form, ids: sale_ids } of groups) {
        if (!mounted.current || token !== localStorage.getItem("AUTH_TOKEN") || !mexicoPeriod().valid(period)) {
          setNotice("Proceso detenido. Verifica la sesión y el periodo antes de continuar.");
          break;
        }
        const { data } = await client.post(path, {
          branch_id: Number(branch), period, sale_ids,
        }, { ...options, timeout: 120000 });
        const invoice = data.data;
        remember(invoice.id);
        setBatch(invoice);
        if (invoice.status !== "stamped") {
          setNotice("Proceso detenido. Revisa el lote #" + invoice.id + " antes de continuar.");
          break;
        }
        const { id, uuid, serie, folio, pdf_url, xml_url } = invoice;
        completed.push({ id, form, count: sale_ids.length, uuid, serie, folio, pdf_url, xml_url });
        setIssued([...completed]);
        if (groups.length > 1) {
          try { localStorage.setItem("globalInvoiceResults:" + store, JSON.stringify(completed.map(item => item.id))); }
          catch { setBatchError("Guarda los números de lote antes de salir."); }
        }
      }
    } catch (e) {
      const id = e.response?.data?.invoice_id;
      const status = e.response?.status;
      if (id) remember(id);
      const failed = groups[completed.length];
      const prefix = failed ? "Proceso detenido en " + paymentForms.get(failed.form) + (failed.ids.length === 1 ? " (venta #" + failed.ids[0] + ")" : "") + ". " : "";
      const credentialStatus = e.response?.data?.stamp_credentials_status;
      if (!id && ((status === 503 && credentialStatus === "unavailable") ||
        (status === 422 && ["invalid", "missing"].includes(credentialStatus)))) {
        failedAccess = credentialStatus;
        setAccessFailure(credentialStatus);
        setNotice(prefix + "No se creó ni se reservó el lote de este envío. " + (e.response.data.message || ""));
      } else if (!status || status >= 500) {
        setNotice(prefix + "Timbrado sin confirmar. No vuelvas a enviarlo. Concilia el lote con TAEConta." + (id ? " Lote #" + id : ""));
        if (id) await lookup(id);
      } else setNotice(prefix + message(e));
    } finally {
      running.current = false;
      setMode(null);
      if (!failedAccess) refresh();
      else if (completed.length || failedAccess !== "unavailable") {
        setPreview(null);
        setRevision(v => v + 1);
      }
      setSending(false);
    }
  }

  // The preview normally omits client_id. Only block explicit assignments.
  const assigned = new Set([...details.values()].filter(sale => sale.client_id != null).map(sale => String(sale.id)));
  for (const row of preview?.sales.data || []) {
    if (row.client_id != null) assigned.add(String(row.sale_id));
  }
  const hasAssignedSelection = [...selected.keys()].some(id => assigned.has(String(id)));
  const changedPayment = preview?.sales.data.some(row => selected.has(row.sale_id) && selected.get(row.sale_id).form !== row.payment_form);
  const rows = matches.map(row => {
    const sale = details.get(String(row.sale_id));
    return {
      ...sale, ...row, id: row.sale_id,
      folio: sale?.folio_venta || "#" + row.sale_id,
      created_at: sale?.created_at || row.sold_at,
      invoice_period_date: row.sold_at,
      net_total_amount: row.total_amount,
      tipoPago: paymentForms.get(row.payment_form) || "Sin identificar",
      missingDetails: !sale,
      globalStatus: !paymentForms.has(row.payment_form) ? { label: "Revisar pago", color: "warning" } : assigned.has(String(row.sale_id))
        ? { label: "Cliente asignado", color: "warning" }
        : { label: "Disponible", color: "success" },
    };
  });

  function selectAll(rowsShown) {
    const visible = rowsShown.filter(row => paymentForms.has(row.payment_form) && !assigned.has(String(row.sale_id)));
    const count = visible.filter(row => selected.has(row.sale_id)).length;
    return <FormControlLabel label="Seleccionar todas" control={<Checkbox
        checked={visible.length > 0 && count === visible.length} indeterminate={count > 0 && count < visible.length}
        disabled={locked || !visible.length} slotProps={{ input: { "aria-label": "Seleccionar todas" } }}
        onChange={(_, checked) => setSelection(selectSales(selection, visible, checked))} />} />
  }
  return (
    <>
      <Dialog open={mode !== null} onClose={() => { if (!sending) setMode(null); }} fullWidth maxWidth="sm"
        aria-labelledby="stamp-title" slotProps={{ paper: { sx: { borderRadius: 3, borderTop: "4px solid #ffc107" } } }}>
        <DialogTitle id="stamp-title" sx={{ fontWeight: 800 }}>
          {sending ? "Timbrando facturas" : "¿Seguro que quieres timbrar?"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.25}>
            <Box sx={{ bgcolor: "#1d2025", color: "#fff", "&& .MuiTypography-root": { color: "#fff !important" }, p: 1.5, borderRadius: 2.5 }}>
              <Typography variant="body2">{branchName} · {period}</Typography>
              <Typography fontWeight={800} fontSize={26} sx={{ color: "#ffc107" }}>{total}</Typography>
              <Typography variant="body2">{selected.size === 1 ? "1 venta" : selected.size + " ventas"} · {paymentForms.get(payment) || "Todos los métodos"}{search && " · Folio " + filter}</Typography>
            </Box>
            {breakdown.length > 1 && breakdown.map(group => <Stack direction="row" justifyContent="space-between" key={group.form}>
              <Typography>{paymentForms.get(group.form)} · {group.ids.length} {group.ids.length === 1 ? "venta" : "ventas"}</Typography>
              <Typography fontWeight={700}>{posMoney(group.cents / 100)}</Typography>
            </Stack>)}
            {hiddenCount > 0 && <Typography variant="body2" color="text.secondary">Fuera del filtro: {hiddenCount}. Estas ventas no se timbrarán.</Typography>}
            {sending ? <>
              <LinearProgress />
              <Typography>Facturas timbradas: {issued.length} de {invoiceCount}. Mantén abierta esta pantalla.</Typography>
            </> : selected.size > 1 ? <>
              <Typography id="invoice-mode" fontWeight={700}>¿Cómo quieres facturar las ventas seleccionadas?</Typography>
              <RadioGroup sx={{ gap: 1, "& .MuiFormControlLabel-root": { m: 0, p: 0.75, borderRadius: 2, border: "1px solid", borderColor: "divider" }, "& .MuiFormControlLabel-root:has(.Mui-checked)": { borderColor: "#d59b00", bgcolor: "rgba(255,193,7,.10)" } }} aria-labelledby="invoice-mode" value={mode || ""} onChange={e => setMode(e.target.value)}>
                <FormControlLabel value="together" control={<Radio />} label={batches.length > byForm.size
                  ? "Agrupar por forma de pago en lotes de hasta 500 ventas (" + batches.length + " facturas)"
                  : byForm.size === 1 ? "Una sola factura global de " + paymentForms.get(breakdown[0].form).toLowerCase() : "Una factura por forma de pago (" + byForm.size + " facturas)"} />
                <FormControlLabel value="separate" control={<Radio />} label={"Una factura global por venta (" + selected.size + " facturas)"} />
              </RadioGroup>
              {invoiceCount > 1 && <Alert severity="warning">Se timbrarán una por una. Si ocurre un error, el proceso se detendrá y las facturas ya emitidas seguirán vigentes.</Alert>}
            </> : <Typography>Se emitirá una factura global para la venta #{[...selected.keys()][0]}.</Typography>}
          </Stack>
        </DialogContent>
        {!sending && <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setMode(null)}>Cancelar</Button>
          <Button variant="contained" sx={{ ...posHeaderButton, minHeight: 36 }} disabled={!mode || locked || hasAssignedSelection || changedPayment} onClick={stamp}>
            {invoiceCount > 1 ? "Sí, timbrar " + invoiceCount + " facturas" : "Sí, timbrar"}
          </Button>
        </DialogActions>}
      </Dialog>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: 1, mb: 1 }}>
        {[
          ["Total facturable", posMoney(preview?.total_amount), "Ventas pendientes del mes", ReceiptLongOutlinedIcon, "#fff3cc", "#785900"],
          ["IVA del mes", posMoney(preview?.total_iva), "Ventas facturables", PaymentsOutlinedIcon, "#eaf8f1", "#206348"],
          ["Total seleccionado", total, selected.size + " ventas seleccionadas", CreditScoreOutlinedIcon, "#eef3ff", "#294c81"],
          ["Por revisar", preview?.requires_review, "Ventas excluidas del lote", PointOfSaleRoundedIcon, "#f2edff", "#634390"],
        ].map(([label, value, detail, Icon, background, foreground]) => <Paper key={label} elevation={0} sx={{ ...posMobileCard, px: 1.25, py: 0.75 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.25 }}>
            <Box sx={{ display: "grid", placeItems: "center", width: 24, height: 24, borderRadius: 1.5, bgcolor: background, color: foreground }}><Icon fontSize="small" /></Box>
            <Typography variant="body2" color="text.secondary" fontWeight={700}>{label}</Typography>
          </Stack>
          <Typography fontWeight={850} sx={{ fontSize: { xs: 16, sm: 18 }, lineHeight: 1.25, fontVariantNumeric: "tabular-nums" }}>{preview ? value : "—"}</Typography>
          <Typography variant="caption">{detail}</Typography>
        </Paper>)}
      </Box>
      <Paper elevation={0} sx={invoicePanel}>
        {editAccess && <TaeAccessDialog token={token} onClose={() => setEditAccess(false)} onSaved={verifyAccess} />}
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} justifyContent="space-between"
          gap={1.5} sx={{ px: { xs: 1.5, sm: 2.5 }, py: 1.5 }}>
          <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1}>
            <Typography variant="body2" fontWeight={700}>Ventas pendientes de facturar</Typography>
            {period && <Typography variant="body2" color="text.secondary">
              {new Date(period + "-01T12:00:00Z").toLocaleDateString("es-MX", { month: "long", year: "numeric", timeZone: "UTC" })}
            </Typography>}
            <Chip label={preview ? matches.length + (matches.length === 1 ? " registro" : " registros") : error ? "Sin datos" : "Cargando ventas…"} color="primary" variant="outlined" size="small" sx={{ fontWeight: 700 }} />
          </Stack>
          <Button startIcon={<HistoryIcon />} variant="contained" sx={{ ...posHeaderButton, flexShrink: 0, minHeight: 36, px: 2, py: 0.75, whiteSpace: "nowrap" }}
            disabled={locked || !branch} onClick={() => setHistoryOpen(true)}>Ver facturas</Button>
        </Stack>
        {historyOpen && <GlobalInvoiceHistory branches={branches} initialBranch={branch} initialPeriod={period}
          token={token} onReleased={invoice => {
            if (String(invoice.id) === String(batchId)) {
              setBatch(invoice);
              setNotice("");
              setBatchError("");
            }
            setPreview(null);
            setRevision(n => n + 1);
          }}
          onClose={() => setHistoryOpen(false)} />}
        <Divider />
        <Stack spacing={1.5} sx={{ px: { xs: 1.5, sm: 2.5 }, pt: 2.25, pb: 1.5, "& .MuiAlert-root": { py: 0, px: 1, fontSize: 13 } }}>
        <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 1.5, rowGap: 2, alignItems: "center",
          "& > form": { flex: "1 1 560px", minWidth: 0 }, "& > .MuiStack-root": { flex: "1 1 250px", minWidth: 0 } }}>
        <form id="global-invoice-refresh" onSubmit={e => {
          e.preventDefault();
          if (!locked && branch && period && e.nativeEvent.submitter?.getAttribute("form") === "global-invoice-refresh") refresh();
        }}>
        <FiltersBar compact mes={period} folio={filter} disabled={locked} searchLabel="Folio"
          onChangeMes={e => { setPeriod(e.target.value); refresh(); }}
          onChangeFolio={e => setFilter(e.target.value)}
          onSearch={() => document.getElementById("global-sales")?.scrollIntoView({ block: "nearest" })}>
          <TextField select fullWidth size="small" label="Sucursal" value={branch} disabled={locked || !branches.length}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3, bgcolor: "background.paper" } }}
            onChange={e => { setBranch(e.target.value); refresh(); }}>
            {branches.map(b => <MenuItem key={b.id} value={b.id}>{b.name || "#" + b.id}</MenuItem>)}
          </TextField>
        </FiltersBar>
        </form>
        <Stack direction="row" spacing={0.75} alignItems="center">
          <TextField size="small" label="Número de lote" value={batchId} disabled={locked} fullWidth
            sx={{ "& .MuiOutlinedInput-root": { height: 36, fontSize: 14, borderRadius: 3 }, "& .MuiInputLabel-root": { fontSize: 14 } }}
            onChange={e => { setBatchId(e.target.value.replace(/\D/g, "")); setBatch(null); setBatchError(""); }} />
          <Button size="small" sx={{ whiteSpace: "nowrap", textTransform: "none", flexShrink: 0 }} disabled={locked || !Number(batchId)} onClick={() => lookup(batchId)}>Consultar lote</Button>
        </Stack>
        </Box>
        {notice && <Alert severity="warning">{notice}</Alert>}
        {!sending && issued.length > 0 && <Box sx={{ maxHeight: 190, overflow: "auto" }}>
          <Typography fontWeight={700}>Facturas timbradas en este proceso: {issued.length}</Typography>
          {issued.map(item => <Box key={item.id} sx={{ overflowWrap: "anywhere" }}><Button disabled={locked} onClick={() => {
            setBatchId(String(item.id));
            lookup(item.id);
          }}>{paymentForms.get(item.form)} · {item.count} venta(s) · Lote #{item.id}</Button>
            {item.folio && <Typography variant="body2">Folio {item.serie} {item.folio}</Typography>}
            {item.uuid && <Typography variant="body2">UUID {item.uuid}</Typography>}
            {["pdf", "xml"].map(type => {
              const url = documentUrl(item[type + "_url"]);
              return url && <Button key={type} href={url} target="_blank" rel="noopener noreferrer">{type.toUpperCase()}</Button>;
            })}
          </Box>)}
        </Box>}

        {batchError && <Alert severity="error">{batchError}</Alert>}
        {batch && <Alert severity={batch.status === "stamped" ? "success" : batch.status === "released" ? "info" : "warning"} sx={{ overflowWrap: "anywhere" }}>
          Lote #{batch.id} · {statuses[batch.status]} · {batch.period} · {batch.sales_count} ventas · {posMoney(batch.total)}
          {batch.folio && <div>Folio {batch.serie} {batch.folio}</div>}
          {batch.uuid && <div>UUID {batch.uuid}</div>}
          {["pdf", "xml"].map(type => {
            const url = documentUrl(batch[type + "_url"]);
            return url && <Button key={type} href={url} target="_blank" rel="noopener noreferrer">{type.toUpperCase()}</Button>;
          })}
        </Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        {!error && !preview && period && <LinearProgress />}
        {preview && <>
          {!issuer?.fiscal_data_ready && <Alert severity="warning">Falta completar los datos fiscales de la tienda.</Alert>}
          {access !== "valid" && <Stack role="alert" direction="row" alignItems="center" flexWrap="wrap" gap={1.25}
            sx={{ p: 1.5, borderRadius: 2.5, border: "1px solid", borderColor: access === "invalid" ? "#f0baba" : "#eed598",
              bgcolor: access === "invalid" ? "#fff5f5" : "#fffaed", color: access === "invalid" ? "#951e27" : "#785000" }}>
            <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flex: "1 1 330px", minWidth: 0 }}>
              <Box sx={{ display: "grid", placeItems: "center", width: 36, height: 36, flexShrink: 0, borderRadius: 2,
                bgcolor: access === "invalid" ? "#fce0e1" : "#ffefc5" }}>
                <LockOutlinedIcon fontSize="small" />
              </Box>
              <Box>
                <Typography variant="body2" fontWeight={800} sx={{ color: "inherit !important" }}>
                  {access === "invalid" ? "Acceso a TAEConta rechazado" : access === "missing" ? "Configura TAEConta" : "Verificación pendiente"}
                </Typography>
                <Typography variant="body2" sx={{ fontSize: 13, color: "#563c3c !important" }}>
                  {accessMessages[access] || accessMessages.unavailable}
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ width: { xs: "100%", sm: "auto" },
              "& .MuiButton-root": { minHeight: 36, px: 1.5, flexGrow: 1, fontWeight: 700, textTransform: "none", borderRadius: 2 } }}>
              {access !== "unavailable" && <Button size="small" variant="contained" sx={posHeaderButton} disabled={locked} onClick={() => setEditAccess(true)}>
                {access === "missing" ? "Configurar acceso" : "Actualizar acceso"}
              </Button>}
              <Button size="small" variant="outlined" startIcon={<RefreshRoundedIcon />} disabled={locked} onClick={verifyAccess}
                sx={{ color: "#282d35", borderColor: "#b7bbc1", bgcolor: "#fff", "&:hover": { bgcolor: "#f3f4f6", borderColor: "#747983" } }}>Volver a verificar</Button>
            </Stack>
          </Stack>}
          {!valid && <Alert severity="info">Solo puedes timbrar el mes actual o el anterior durante las primeras 72 horas del mes, en horario de Ciudad de México.</Alert>}
          {preview.requires_review > 0 && <Box component="details" sx={{ fontSize: 13, color: "text.secondary", px: 0.5 }}><Box component="summary" sx={{ cursor: "pointer", fontWeight: 700 }}>Por revisar: {preview.requires_review}. Ver motivos de exclusión</Box>Se excluyen ventas con cliente asignado, solicitud individual, retención de ISR, importe no positivo, IVA incompatible con un solo concepto al 0 % o 16 %, pago desconocido o pago dividido entre distintas formas. Cada venta se cuenta una sola vez.</Box>}
          {changedPayment && <Alert severity="warning">Cambió la forma de pago de una venta. Actualiza la lista antes de timbrar.</Alert>}
          <PaymentFilter preview={preview} value={payment} disabled={locked} groups={allGroups}
            onChange={setPayment} />
          {hasAssignedSelection && <Alert severity="warning">Una venta seleccionada tiene cliente asignado. Actualiza la lista antes de timbrar.</Alert>}
          <Stack direction={{ xs: "column", sm: "row" }} gap={1} justifyContent="space-between" alignItems="center"
            sx={{ bgcolor: "action.hover", borderRadius: 2, px: 1, py: 0.5 }}>
            <Box aria-live="polite">
              <Typography variant="body2" fontWeight={700}>{paymentForms.get(payment) || "Todos los métodos"} · {selected.size} seleccionadas · {total}</Typography>
              {hiddenCount > 0 && <Typography variant="caption" color="text.secondary">Fuera del filtro: {hiddenCount}. Se excluyen del timbrado.</Typography>}
            </Box>
            <Stack direction="row" gap={1}>
              <Button disabled={locked || !selected.size} onClick={() => setSelection(new Map([...selection].filter(([id]) => !matchingIds.has(id))))}>Limpiar</Button>
              <Button variant="contained" sx={posHeaderButton} disabled={locked || !selected.size || !ready || !valid || hasAssignedSelection || changedPayment}
                onClick={() => setMode(selected.size === 1 ? "together" : "")}>
                {sending ? "Timbrando…" : "Timbrar global"}
              </Button>
            </Stack>
          </Stack>
          <Box id="global-sales" sx={invoiceTable}>
            <SalesTable compact key={payment + ":" + search} rows={rows} renderSelection={selectAll} renderAction={row =>
              <FormControlLabel label="Seleccionar" control={<Checkbox checked={selected.has(row.sale_id)}
                disabled={locked || !paymentForms.has(row.payment_form) || assigned.has(String(row.sale_id))}
                slotProps={{ input: { "aria-label": "Venta " + row.sale_id } }}
                onChange={(_, checked) => setSelection(selectSales(selection, [row], checked))} />} />
            } />
          </Box>
        </>}
      </Stack>
    </Paper>
    </>
  );
}
