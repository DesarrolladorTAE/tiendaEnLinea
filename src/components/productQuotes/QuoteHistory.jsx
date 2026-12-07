import React, { useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { posMobileCard, posTableHeader } from "../POS/posSectionStyles";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import PointOfSaleRoundedIcon from "@mui/icons-material/PointOfSaleRounded";
import { showError, showSuccess } from "../../utils/alerts";
import { useDebounce } from "../../hooks/useDebounce";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SpeedOutlinedIcon from "@mui/icons-material/SpeedOutlined";
import { classicQuotePanel, classicQuoteDialog, classicQuoteDialogTitle, classicQuoteFilter, quoteDialogLayout } from "./quoteStyles";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import posClient from "../../config/axiosClientPOS";
import { deliverDocumentPdf } from "../../utils/saleDocument";
import QuoteConversion from "./QuoteConversion";
import { quoteCategories, quoteError, quoteImage, quoteLabel, quoteMoney, quoteStatus, quoteTotal } from "../../services/productQuotes";
import { useVehicleMutation } from "../vehicles/VehicleRecordFields";
import useQuoteQuery from "./useQuoteQuery";
import QuoteQuotaSummary from "./QuoteQuotaSummary";

function dateLabel(value) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T12:00:00Z" : value);
  return Number.isNaN(date.valueOf()) ? null : date.toLocaleDateString("es-MX", { timeZone: "America/Mexico_City" });
}

const statusLabels = { active: "Vigente", issued: "Emitida", expired: "Vencida", converted: "Convertida", cancelled: "Cancelada" };
const statusColors = { active: "#166534", expired: "#92400e", converted: "#1d4ed8", cancelled: "#b91c1c" };
const canConvert = row => ["active", "issued"].includes(quoteStatus(row));

const phoneDigits = value => String(value ?? "").replace(/\D/g, "").slice(-10);

export default function QuoteHistory({ api, issued, posStyle, checkout }) {
  const [conversion, setConversion] = useState(null);
  const [quotaOpen, setQuotaOpen] = useState(false);
  const quota = useQuoteQuery(api, quotaOpen ? "quota" : null);
  const [saleId, setSaleId] = useState(null);
  const [conversionNotice, setConversionNotice] = useState("");
  const [page, setPage] = useState(1);
  const [customer, setCustomer] = useState("");
  const [month, setMonth] = useState("");
  const [status, setStatus] = useState("");
  const customerTerm = useDebounce(customer.trim(), 300);
  const searching = customerTerm !== customer.trim();
  const [selected, setSelected] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const download = useVehicleMutation();
  const sending = useVehicleMutation();
  const [recipient, setRecipient] = useState(null);
  const [phone, setPhone] = useState("");
  const recipientDetail = useQuoteQuery(api, recipient && !recipient.customer_phone ? "detail" : null, recipient?.id);
  const savedPhone = phoneDigits(recipient?.customer_phone || recipientDetail.data?.customer_phone);
  const destination = phone || savedPhone;
  const openWhatsApp = row => {
    setRecipient(row);
    setPhone("");
  };
  const sendWhatsApp = event => {
    event.preventDefault();
    if (!recipient || destination.length !== 10) return;
    void sending.run(async signal => {
      try {
        const result = await api.sendWhatsApp(recipient.id, destination, signal);
        if (signal.aborted) return;
        if (result?.sent === false || result?.success === false) {
          await showError(result.message || "No se pudo enviar la cotización.");
          return;
        }
        await showSuccess(`Cotización ${quoteLabel(recipient)} enviada por WhatsApp.`);
        if (!signal.aborted) setRecipient(null);
      } catch (error) {
        if (!signal.aborted) await showError(quoteError(error, "No se pudo enviar la cotización por WhatsApp."));
      }
    });
  };
  const history = useQuoteQuery(api, searching ? null : "list", page, customerTerm, month, status);
  const detail = useQuoteQuery(api, selected ? "detail" : null, selected);
  const quote = detail.data;
  const rows = history.data?.rows ?? [];
  const downloadPdf = row => download.run(async signal => {
    setDownloadError("");
    try { await api.download(row, signal); }
    catch (error) {
      if (!signal.aborted) setDownloadError(quoteError(error, "No se pudo descargar el PDF."));
    }
  });

  const openConversion = row => { setSelected(null); setConversionNotice(""); setConversion(row); };
  const classic = posStyle === "classic";
  const dialogStyle = classic ? classicQuoteDialog : quoteDialogLayout;
  const actionStyle = { width: { xs: 42, sm: 36 }, height: { xs: 42, sm: 36 }, minWidth: "0 !important", minHeight: "0 !important" };
  const rowActions = row => <Stack direction="row" useFlexGap flexWrap="wrap" spacing={0.25} sx={classic ? {
    display: { md: "grid" },
    gridTemplateColumns: { md: "repeat(4, 36px)" },
    justifyContent: { md: "center" },
    alignItems: { md: "center" },
  } : undefined}>
    <IconButton title="Ver detalle" aria-label={`Ver detalle de ${quoteLabel(row)}`} size="small" sx={actionStyle}
      onClick={() => { setDownloadError(""); setSelected(row.id); }}><VisibilityOutlinedIcon fontSize="small" /></IconButton>
    <IconButton title="Descargar PDF" aria-label={`Descargar PDF de ${quoteLabel(row)}`} size="small" sx={actionStyle}
      disabled={download.busy} onClick={() => downloadPdf(row)}><DownloadOutlinedIcon fontSize="small" /></IconButton>
    <IconButton title="Enviar por WhatsApp" aria-label={`Enviar ${quoteLabel(row)} por WhatsApp`} color="success" size="small" sx={actionStyle}
      onClick={() => openWhatsApp(row)}><WhatsAppIcon fontSize="small" /></IconButton>
    {canConvert(row) && <IconButton title="Convertir en venta" aria-label={`Convertir ${quoteLabel(row)} en venta`} color="primary" size="small" sx={actionStyle}
      onClick={() => openConversion(row)}><PointOfSaleRoundedIcon fontSize="small" /></IconButton>}
  </Stack>;

  return <Stack component={Paper} variant="outlined" spacing={1.5} sx={{ ...(posStyle && posMobileCard), ...(classic && classicQuotePanel), p: { xs: 1, sm: 2 }, minWidth: 0 }}>
    <Box sx={classic ? { p: { xs: 1.25, sm: 1.75 }, bgcolor: "#f5f8fb", border: "1px solid #cfe3fa", borderRadius: 2 } : undefined}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap gap={1} sx={{ mb: 1.25 }}>
      <Typography component="h2" variant="h6" fontWeight={800} sx={classic ? { display: "flex", alignItems: "center", gap: 1, color: "#172033" } : undefined}>
        {classic && <HistoryOutlinedIcon color="primary" />} Cotizaciones emitidas
      </Typography>
      <Stack direction="row" gap={0.75} flexWrap="wrap">
      <Button variant="outlined" startIcon={<SpeedOutlinedIcon />} onClick={() => { quota.refresh(); setQuotaOpen(true); }}
        aria-haspopup="dialog" sx={{ minHeight: 44, textTransform: "none", fontWeight: 800,
          ...(classic ? { borderColor: "#bed6ef", color: "#135da5", bgcolor: "#eef5fb" } :
            { borderColor: "#edc663", color: "#493500", bgcolor: "#fff8e4", "&:hover": { bgcolor: "#fff0c5" } }) }}>
        Disponibilidad
      </Button>
      <Button variant={classic ? "outlined" : "text"} aria-label="Actualizar historial" title="Actualizar historial"
        sx={{ minWidth: { xs: 44, sm: "auto" }, minHeight: 44, px: { xs: 0.75, sm: 1.5 } }}
        onClick={history.refresh} disabled={history.loading}>
        <RefreshRoundedIcon aria-hidden="true" sx={{ display: { xs: "block", sm: "none" } }} />
        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Actualizar</Box>
      </Button>
      </Stack>
    </Stack>
    <Box sx={{ ...(classic && classicQuoteFilter), display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "minmax(0, 2fr) repeat(2, minmax(0, 1fr))" }, gap: 1 }}>
      <TextField label="Cliente" size="small" value={customer} sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}
        onChange={event => { setCustomer(event.target.value); setPage(1); }} />
      <TextField label="Mes de emisión" type="month" size="small" value={month} InputLabelProps={{ shrink: true }}
        onChange={event => { setMonth(event.target.value); setPage(1); }} />
      <TextField select label="Estado" size="small" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}
        slotProps={{ inputLabel: { shrink: true }, select: {
          displayEmpty: true,
          MenuProps: {
            disableScrollLock: true,
            anchorOrigin: { vertical: "bottom", horizontal: "left" },
            transformOrigin: { vertical: "top", horizontal: "left" },
            slotProps: { paper: { sx: { mt: 0.5, maxHeight: "min(320px, 50dvh)" } } },
          },
        } }}>
        <MenuItem value="">Todos</MenuItem>
        {Object.entries(statusLabels).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
      </TextField>
    </Box>
    </Box>
    {issued && <Alert severity="success" action={<Button color="inherit" disabled={download.busy} onClick={() => downloadPdf(issued)}>Descargar PDF</Button>}>
      Cotización {quoteLabel(issued)} emitida{quoteTotal(issued) != null ? ` por ${quoteMoney(quoteTotal(issued))}` : ""}.
    </Alert>}
    {conversionNotice && <Alert severity="info">{conversionNotice}</Alert>}
    {saleId && <Alert severity="success" action={<Button color="inherit" onClick={() => deliverDocumentPdf(posClient, saleId).catch(error => setDownloadError(quoteError(error, "No se pudo descargar el ticket.")))}>Descargar ticket</Button>}>Venta #{saleId} registrada.</Alert>}
    {downloadError && !selected && <Alert severity="error">{downloadError}</Alert>}
    {(history.loading || searching) && <CircularProgress size={24} aria-label="Cargando cotizaciones" />}
    {history.error && <Alert severity="error">{quoteError(history.error, "No se pudieron consultar las cotizaciones.")}</Alert>}
    {history.data && rows.length === 0 && <Typography color="text.secondary">{customerTerm || month || status ? "No hay cotizaciones con estos filtros." : "No hay cotizaciones en esta página."}</Typography>}
    {rows.length > 0 && <TableContainer sx={{ overflowX: "visible" }}>
      <Table size="small" role="table" aria-label="Cotizaciones emitidas" sx={{
        tableLayout: "fixed",
        "& .MuiTableCell-root": { px: 1, py: 0.75, overflowWrap: "anywhere", fontSize: "0.8125rem" },
        "@media (max-width:899.95px)": {
          display: "block",
          "& thead": { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" },
          "& tbody": { display: "grid", gap: 0.75 },
          "& tbody tr": { display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", border: "1px solid", borderColor: classic ? "#cfe3fa" : "divider", borderRadius: 2, p: 0.5,
            ...(classic && { background: "linear-gradient(#eef5fa, #fff)" }),
          },
          "& tbody .MuiTableCell-root": { borderBottom: 0, display: "block", minWidth: 0, py: 0.4 },
          "& tbody .quote-history-actions": { gridColumn: "1 / -1", borderTop: "1px solid", borderColor: "divider" },
        },
      }}>
        <TableHead sx={classic ? { "& th": { bgcolor: "#eef5fa", color: "#172033", fontWeight: 800 } } : posTableHeader}>
          <TableRow>
            <TableCell>Folio</TableCell><TableCell>Cliente</TableCell><TableCell>Emisión</TableCell><TableCell>Estado</TableCell><TableCell align="right">Total</TableCell>
            <TableCell sx={classic ? { width: { xs: 164, md: 184 }, textAlign: { md: "center" } } : { width: 164 }}>Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody role="rowgroup">{rows.map(row => {
          const state = quoteStatus(row);
          return <TableRow key={row.id} role="row" hover sx={classic ? { "&:nth-of-type(even)": { bgcolor: "#f6faff" } } : undefined}>
            <TableCell component="th" scope="row" role="rowheader" sx={{ fontWeight: 800 }}>{quoteLabel(row)}</TableCell>
            <TableCell role="cell">{row.customer_name || "Público general"}</TableCell>
            <TableCell role="cell">{dateLabel(row.issued_at ?? row.created_at) ?? "—"}</TableCell>
            <TableCell role="cell"><Typography variant="caption" fontWeight={800} sx={{ color: statusColors[state] ?? "text.secondary" }}>{statusLabels[state]}</Typography>
              {row.sale_id && <Typography variant="caption" display="block">Venta #{row.sale_id}</Typography>}
            </TableCell>
            <TableCell role="cell" align="right" sx={{ fontWeight: 800, textAlign: { xs: "left", md: "right" } }}>{quoteMoney(quoteTotal(row))}</TableCell>
            <TableCell role="cell" className="quote-history-actions">{rowActions(row)}</TableCell>
          </TableRow>;
        })}</TableBody>
      </Table>
    </TableContainer>}
    {history.data?.lastPage > 1 && <Stack direction="row" justifyContent="space-between" alignItems="center" gap={0.5}>
      <Button size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</Button>
      <Typography variant="caption" aria-live="polite">Página {page} de {history.data.lastPage}</Typography>
      <Button size="small" disabled={page >= history.data.lastPage} onClick={() => setPage(page + 1)}>Siguiente</Button>
    </Stack>}
    <Dialog open={quotaOpen} disableScrollLock onClose={() => setQuotaOpen(false)} fullWidth maxWidth="xs" scroll="paper"
      sx={dialogStyle} aria-labelledby="quote-quota-title">
      <DialogTitle id="quote-quota-title" sx={classic ? classicQuoteDialogTitle : {
        display: "flex", alignItems: "center", gap: 1.25, bgcolor: "#1d2025", borderTop: "3px solid #ffc107",
        color: "#fff !important", fontWeight: 800, "& .MuiSvgIcon-root": { color: "#ffc107", flexShrink: 0 },
      }}>
        <SpeedOutlinedIcon aria-hidden="true" /> Cupo de cotizaciones
      </DialogTitle>
      <DialogContent dividers sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <QuoteQuotaSummary query={quota} classic={classic} />
      </DialogContent>
      <DialogActions><Button onClick={() => setQuotaOpen(false)} sx={{ minHeight: 44, textTransform: "none", gridColumn: "1 / -1", justifySelf: "end" }}>Cerrar</Button></DialogActions>
    </Dialog>
    <Dialog open={selected != null} disableScrollLock onClose={() => setSelected(null)} fullWidth scroll="paper" maxWidth="sm" sx={dialogStyle} aria-labelledby="quote-detail-title">
      <DialogTitle id="quote-detail-title" sx={classic ? classicQuoteDialogTitle : undefined}>{classic && <ReceiptLongOutlinedIcon />} {quote ? `Cotización ${quoteLabel(quote)}` : "Detalle de cotización"}</DialogTitle>
      <DialogContent dividers>
        {detail.loading && <CircularProgress size={24} aria-label="Cargando detalle" />}
        {detail.error && <Alert severity="error" action={<Button onClick={detail.refresh}>Reintentar</Button>}>{quoteError(detail.error, "No se pudo consultar el detalle.")}</Alert>}
        {downloadError && <Alert severity="error">{downloadError}</Alert>}
        {quote && <Stack spacing={1.5}>
          <Typography fontWeight={700}>{quote.customer_name || "Público general"}</Typography>
          {quote.customer_phone && <Typography>{quote.customer_phone}</Typography>}
          {quote.customer_email && <Typography>{quote.customer_email}</Typography>}
          {dateLabel(quote.valid_until ?? quote.expires_at) && <Typography>Válida hasta el {dateLabel(quote.valid_until ?? quote.expires_at)}</Typography>}
          {(quote.items ?? []).map((item, index) => <Stack key={item.id ?? index} direction="row" spacing={1.25} sx={{ minWidth: 0, border: 1, borderColor: classic ? "#cfe3fa" : "divider", borderRadius: 2, p: 1, bgcolor: "background.paper" }}>
            {quoteImage(item) && <Box component="img" src={quoteImage(item)} alt="" sx={{ width: { xs: 48, sm: 64 }, height: { xs: 48, sm: 64 }, flexShrink: 0, objectFit: "contain" }} />}
            <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography fontWeight={700}>{item.product_name ?? item.name ?? item.product?.name ?? `Producto #${item.product_id}`}{(item.variant_name ?? item.variant?.name) && ` · ${item.variant_name ?? item.variant.name}`}</Typography>
            {(item.sku || item.oe_number || quoteCategories(item).length > 0) && <Typography variant="body2" color="text.secondary">{[item.sku && `SKU ${item.sku}`, item.oe_number && `OE ${item.oe_number}`, ...quoteCategories(item).map(category => category.name)].filter(Boolean).join(" · ")}</Typography>}
            <Typography variant="body2">{item.quantity} × {quoteMoney(item.unit_price)} · {quoteMoney(item.line_total ?? item.subtotal ?? item.total)}</Typography>
            </Box>
          </Stack>)}
          {quote.notes && <Typography sx={{ whiteSpace: "pre-wrap" }}>{quote.notes}</Typography>}
          <Typography fontWeight={800}>Total {quoteMoney(quoteTotal(quote))}</Typography>
        </Stack>}
      </DialogContent>
      <DialogActions sx={{ justifyContent: "center" }}>
        <Button onClick={() => setSelected(null)} sx={{ gridColumn: "1 / -1", justifySelf: "center" }}>Cerrar</Button>
      </DialogActions>
    </Dialog>
    {conversion && <QuoteConversion api={api} quote={conversion} checkout={checkout} classic={classic}
      onClose={() => setConversion(null)}
      onConflict={message => { setConversion(null); setConversionNotice(message); history.refresh(); }}
      onConverted={result => {
        setSaleId(result.sale?.id ?? result.quote?.sale_id);
        setConversion(null);
        history.refresh();
      }} />}
    <Dialog open={recipient != null} disableScrollLock disableEnforceFocus={sending.busy} onClose={sending.busy ? undefined : () => setRecipient(null)} fullWidth scroll="paper" maxWidth="xs" sx={dialogStyle} aria-labelledby="quote-whatsapp-title">
      <Box component="form" onSubmit={sendWhatsApp}>
        <DialogTitle id="quote-whatsapp-title" sx={classic ? classicQuoteDialogTitle : undefined}>{classic && <WhatsAppIcon />} Enviar cotización por WhatsApp</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography>{recipient && quoteLabel(recipient)} · {recipient?.customer_name}</Typography>
            <TextField label="Teléfono de WhatsApp" type="tel" value={phone}
              onChange={event => setPhone(phoneDigits(event.target.value))}
              onPaste={event => {
                event.preventDefault();
                setPhone(phoneDigits(event.clipboardData.getData("text")));
              }}
              slotProps={{ htmlInput: { maxLength: 10, inputMode: "numeric" } }}
              disabled={sending.busy} error={Boolean(phone) && phone.length !== 10}
              helperText={savedPhone.length === 10 ? `Número guardado: ${savedPhone}` : "Captura 10 dígitos."} />
            {recipientDetail.loading && <CircularProgress size={20} aria-label="Consultando teléfono registrado" />}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={sending.busy} onClick={() => setRecipient(null)}>Cancelar</Button>
          <Button type="submit" variant="contained" disableElevation={classic} disabled={sending.busy || destination.length !== 10}>{sending.busy ? "Enviando…" : "Enviar por WhatsApp"}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  </Stack>;
}
