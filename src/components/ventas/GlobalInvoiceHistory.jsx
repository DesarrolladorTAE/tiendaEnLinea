import React, { useEffect, useState } from "react";
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, LinearProgress, MenuItem, Stack, TextField, Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from "@mui/icons-material/Refresh";
import HistoryIcon from "@mui/icons-material/History";
import client from "../../config/axiosClient";
import { posHeaderButton } from "../POS/posSectionStyles";
import { documentUrl, message, options, path, posMoney, statuses } from "./globalInvoiceApi";
import { mexicoPeriod } from "./globalInvoiceUtils";
import ReleaseInvoiceDialog, { canRelease } from "./ReleaseInvoiceDialog";

const statusNames = { ...statuses, review: "Por conciliar" };
const colors = { pending: "default", submitted: "info", review: "warning", stamped: "success", released: "default" };

function Documents({ invoice }) {
  return ["pdf", "xml"].map(type => {
    const url = documentUrl(invoice[type + "_url"]);
    return url && <Button key={type} href={url} target="_blank" rel="noopener noreferrer"
      size="small" variant="outlined" sx={{ minWidth: 44, py: 0.25 }}>{type.toUpperCase()}</Button>;
  });
}

function InvoiceDetail({ invoice, token, onReleased, branchName, period }) {
  const id = invoice.id;
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    client.get(path + "/" + id, { ...options, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult(data); })
      .catch(e => {
        if (!controller.signal.aborted) setError(e.response?.status === 404 ? "No se encontró el lote en esta tienda." : message(e));
      });
    return () => controller.abort();
  }, [id, retry]);

  if (error) return <Alert severity="error" action={<Button onClick={() => setRetry(v => v + 1)}>Reintentar</Button>}>{error}</Alert>;
  if (!result) return <LinearProgress aria-label="Consultando lote" />;
  const { data, sale_ids } = result;
  return <Stack spacing={1.75} sx={{ p: { xs: 1.5, sm: 2.5 }, overflowWrap: "anywhere" }}>
    <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap">
      <Box sx={{ flex: "1 1 180px" }}>
        <Typography variant="caption" color="text.secondary">{branchName} · {data.period || period}</Typography>
        <Typography fontSize={20} fontWeight={800}>Serie {data.serie || "—"} · Folio {data.folio ?? "—"}</Typography>
      </Box>
      <Chip label={statusNames[data.status] || data.status} color={colors[data.status]} sx={{ fontWeight: 700 }} />
      <Documents invoice={data} />
    </Stack>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, minmax(0, 1fr))" },
      borderRadius: 2.5, border: 1, borderColor: "divider", overflow: "hidden", bgcolor: "action.hover" }}>
      {[
        ["Ventas", data.sales_count ?? sale_ids?.length ?? "—"],
        ["Subtotal", posMoney(data.subtotal)],
        ["IVA", posMoney(data.iva)],
        ["Total", posMoney(data.total)],
      ].map(([label, value]) => <Box key={label} sx={{ px: 1.75, py: 1.25, minWidth: 0,
        ...(label === "Total" && { bgcolor: "#1d2025", "& .MuiTypography-root": { color: "#fff !important" },
          "& .MuiTypography-caption": { color: "#ffc107 !important" } }) }}>
        <Typography variant="caption" color="text.secondary" fontWeight={700}>{label}</Typography>
        <Typography fontWeight={800} sx={{ fontSize: { xs: 16, sm: 18 }, fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
      </Box>)}
    </Box>
    <Stack direction="row" gap={1.5} flexWrap="wrap">
      {[["Creación", data.created_at || invoice.created_at], ["Timbrado", data.stamped_at], ["UUID", data.uuid]]
        .filter(([, value]) => value).map(([label, value]) => <Box key={label}>
          <Typography variant="caption" color="text.secondary">{label}</Typography>
          <Typography variant="body2" fontWeight={600}>{value}</Typography>
        </Box>)}
    </Stack>
    {data.status === "review" && <Alert severity="warning" sx={{ py: 0 }}>Verifica la serie y el folio en tu cuenta de TAEConta antes de liberar las ventas.</Alert>}
    {data.error_message && <Typography variant="body2" color="error.main">{data.error_message}</Typography>}
    {canRelease(data) && canRelease(invoice) && data.id === id && <>
      <Button variant="contained" sx={{ ...posHeaderButton, alignSelf: "flex-start", minHeight: 34 }}
        onClick={() => setConfirming(true)}>Liberar ventas</Button>
      {confirming && <ReleaseInvoiceDialog invoice={data} token={token} onClose={() => setConfirming(false)}
        onReleased={onReleased} />}
    </>}
    {data.status === "released" && <Alert severity="info">
      Liberación confirmada por la tienda #{data.client_confirmed_by_store_id} el {data.client_confirmed_not_issued_at}.
      <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>{data.client_confirmation_note}</Typography>
    </Alert>}

    {sale_ids?.length > 0 && <Box>
      <Typography variant="body2" fontWeight={800} gutterBottom>{data.status === "released" ? "Ventas liberadas (histórico)" : "Ventas del lote"} ({sale_ids.length})</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(82px, 1fr))", gap: 0.75 }}>
        {sale_ids.map(n => <Typography key={n} variant="body2" align="center" sx={{
          bgcolor: "action.hover", borderRadius: 1.5, py: 0.6, px: 0.5, fontVariantNumeric: "tabular-nums",
        }}>#{n}</Typography>)}
      </Box>
    </Box>}
  </Stack>;
}

export default function GlobalInvoiceHistory({ branches, initialBranch, initialPeriod, onClose, token, onReleased }) {
  const [success, setSuccess] = useState("");
  function handleReleased(result) {
    setSuccess("Lote #" + result.data.id + " liberado. Ventas liberadas: " + result.released_sales + ". No se emitió una nueva factura.");
    setExpanded(null);
    setRevision(n => n + 1);
    onReleased(result.data);
  }
  const [branch, setBranch] = useState(initialBranch);
  const [period, setPeriod] = useState(initialPeriod || mexicoPeriod().current);
  const [status, setStatus] = useState("");
  const [revision, setRevision] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const listRef = React.useRef(null);
  const scrollTop = React.useRef(0);
  const previousId = React.useRef(null);
  const backButton = React.useRef(null);
  React.useLayoutEffect(() => {
    if (expanded) backButton.current?.focus();
    else if (previousId.current != null && listRef.current) {
      listRef.current.scrollTop = scrollTop.current;
      listRef.current.querySelector('[data-invoice="' + previousId.current + '"]')?.focus({ preventScroll: true });
      previousId.current = null;
    }
  }, [expanded]);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setExpanded(null);
    setRows(null);
    setError("");
    if (!branch || !period) return undefined;
    async function load() {
      const invoices = new Map();
      let lastPage = 1;
      for (let page = 1; page <= lastPage; page++) {
        const params = { branch_id: Number(branch), period, page, per_page: 100 };
        if (status) params.status = status;
        const { data } = await client.get(path, { ...options, params, signal: controller.signal });
        if (controller.signal.aborted) return;
        const list = data.invoices;
        if (page === 1) lastPage = list.last_page ?? Math.ceil(list.total / list.per_page);
        for (const invoice of list.data) invoices.set(invoice.id, invoice);
      }
      setRows([...invoices.values()]);
    }
    load().catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [branch, period, status, revision]);

  return <Dialog open onClose={onClose} fullWidth maxWidth="md" aria-labelledby="global-history-title"
    slotProps={{ paper: { sx: { borderRadius: 3, m: { xs: 1, sm: 3 }, width: "100%", borderTop: "3px solid #ffc107" } } }}>
    <DialogTitle id="global-history-title" sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, py: 1,
      bgcolor: "#1d2025", color: "#fff !important", fontSize: 18, fontWeight: 800 }}>
      {expanded ? <><ReceiptLongOutlinedIcon sx={{ color: "#ffc107" }} />Detalle del lote #{expanded.id}</>
        : <><HistoryIcon sx={{ color: "#ffc107" }} />Historial de facturas globales</>}
      <IconButton aria-label="Cerrar historial" onClick={onClose} sx={{ ml: "auto", color: "#fff" }}><CloseIcon /></IconButton>
    </DialogTitle>
    {expanded ? <>
      <DialogContent key="detail" dividers sx={{ p: 0, minHeight: 130 }}>
        <InvoiceDetail invoice={expanded} token={token} onReleased={handleReleased}
          branchName={branches.find(b => b.id === branch)?.name || "Sucursal #" + branch} period={period} />
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1.25, justifyContent: "space-between" }}>
        <Button ref={backButton} startIcon={<ArrowBackRoundedIcon />} variant="contained"
          sx={{ ...posHeaderButton, minHeight: 36 }} onClick={() => setExpanded(null)}>Volver a la tabla</Button>
        <Button sx={{ textTransform: "none" }} onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </> : <>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "1.4fr 1fr 1fr" }, gap: 1, px: 1.5, py: 1.75,
      "& .MuiOutlinedInput-root": { fontSize: 14, borderRadius: 2 }, "& > *": { minWidth: 0 } }}>
      <TextField select label="Sucursal" size="small" value={branch} onChange={e => setBranch(e.target.value)}
        sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}>
        {branches.map(b => <MenuItem key={b.id} value={b.id}>{b.name || "#" + b.id}</MenuItem>)}
      </TextField>
      <TextField label="Mes" type="month" size="small" value={period} onChange={e => setPeriod(e.target.value)}
        slotProps={{ inputLabel: { shrink: true } }} />
      <TextField select label="Estado" size="small" value={status || "all"} onChange={e => setStatus(e.target.value === "all" ? "" : e.target.value)}>
        <MenuItem value="all">Todos</MenuItem>
        {Object.entries(statusNames).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
      </TextField>
    </Box>
    <DialogContent ref={listRef} dividers sx={{ p: 0, minHeight: 130 }}>
      {success && <Alert severity="success" onClose={() => setSuccess("")}>{success}</Alert>}
      {!period ? <Alert severity="info">Selecciona un mes para consultar el historial.</Alert>
        : error ? <Alert severity="error">{error}</Alert>
        : !rows ? <LinearProgress aria-label="Cargando facturas" />
        : !rows.length ? <Typography textAlign="center" color="text.secondary" sx={{ py: 5 }}>No hay facturas con estos filtros.</Typography>
        : rows.map(invoice => {
          return <Box key={invoice.id} sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Box sx={{ display: "grid", alignItems: "center", gap: 1, px: 1.5, py: 1, "&:hover": { bgcolor: "action.hover" },
              gridTemplateColumns: { xs: "1fr auto", md: "1.3fr 1fr 1fr auto auto" } }}>
              <Box sx={{ overflowWrap: "anywhere" }}>
                <Typography variant="body2" fontWeight={800}>{invoice.folio ? [invoice.serie, invoice.folio].filter(Boolean).join(" ") : "Sin folio"}</Typography>
                <Typography variant="caption" color="text.secondary">Lote #{invoice.id} · {invoice.created_at}</Typography>
              </Box>
              <Chip size="small" label={statusNames[invoice.status] || invoice.status} color={colors[invoice.status]} variant="outlined" sx={{ justifySelf: "start", fontWeight: 700 }} />
              <Box sx={{ fontVariantNumeric: "tabular-nums" }}>
                <Typography variant="body2" fontWeight={800}>{posMoney(invoice.total)}</Typography>
                <Typography variant="caption">{invoice.sales_count} {invoice.sales_count === 1 ? "venta" : "ventas"}</Typography>
              </Box>
              <Stack direction="row" gap={0.5} sx={{ minWidth: 94 }}><Documents invoice={invoice} /></Stack>
              <Button size="small" onClick={() => {
                scrollTop.current = listRef.current.scrollTop;
                previousId.current = invoice.id;
                setExpanded(invoice);
              }} data-invoice={invoice.id}
                sx={{ textTransform: "none", justifySelf: "start", fontWeight: 700 }}>{invoice.status === "review" ? "Revisar lote" : "Ver detalle"}</Button>
            </Box>
          </Box>;
        })}
    </DialogContent>
    <DialogActions sx={{ px: 1.5, py: 1 }}>
      <Typography variant="body2" sx={{ mr: "auto" }} aria-live="polite">{rows && rows.length + (rows.length === 1 ? " lote" : " lotes")}</Typography>
      <Button size="small" startIcon={<RefreshIcon />} sx={{ textTransform: "none" }} onClick={() => setRevision(n => n + 1)}>Actualizar</Button>
      <Button variant="contained" sx={{ ...posHeaderButton, minHeight: 34 }} onClick={onClose}>Cerrar</Button>
    </DialogActions>
    </>}
  </Dialog>;
}
