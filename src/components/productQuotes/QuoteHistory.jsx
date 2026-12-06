import React, { useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Pagination, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { posClassicSectionHeader, posMobileCard, posTableHeader } from "../POS/posSectionStyles";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import posClient from "../../config/axiosClientPOS";
import { deliverDocumentPdf } from "../../utils/saleDocument";
import QuoteConversion from "./QuoteConversion";
import { quoteCategories, quoteError, quoteImage, quoteLabel, quoteMoney, quoteTotal } from "../../services/productQuotes";
import { useVehicleMutation } from "../vehicles/VehicleRecordFields";
import useQuoteQuery from "./useQuoteQuery";

function dateLabel(value) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T12:00:00Z" : value);
  return Number.isNaN(date.valueOf()) ? null : date.toLocaleDateString("es-MX", { timeZone: "America/Mexico_City" });
}

const phoneDigits = value => String(value ?? "").replace(/[\s()+.-]/g, "");
const validPhone = value => /^\d{10,15}$/.test(phoneDigits(value));

export default function QuoteHistory({ api, issued, posStyle, checkout }) {
  const [conversion, setConversion] = useState(null);
  const [saleId, setSaleId] = useState(null);
  const [conversionNotice, setConversionNotice] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const download = useVehicleMutation();
  const sending = useVehicleMutation();
  const [recipient, setRecipient] = useState(null);
  const [phone, setPhone] = useState("");
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(null);
  const recipientDetail = useQuoteQuery(api, recipient && !recipient.customer_phone ? "detail" : null, recipient?.id);
  const savedPhone = recipient?.customer_phone || recipientDetail.data?.customer_phone;
  const openWhatsApp = row => {
    setRecipient(row);
    setPhone("");
    setSendError("");
    setSent(null);
  };
  const sendWhatsApp = event => {
    event.preventDefault();
    if (!recipient || !validPhone(phone.trim() || savedPhone)) return;
    void sending.run(async signal => {
      setSendError("");
      try {
        const result = await api.sendWhatsApp(recipient.id, phone.trim() ? phoneDigits(phone) : undefined, signal);
        if (signal.aborted) return;
        if (result?.sent === false || result?.success === false) {
          setSendError(result.message || "No se pudo enviar la cotización.");
          return;
        }
        setSent(quoteLabel(recipient));
        setRecipient(null);
      } catch (error) {
        if (!signal.aborted) setSendError(quoteError(error, "No se pudo enviar la cotización por WhatsApp."));
      }
    });
  };
  const history = useQuoteQuery(api, "list", page);
  const detail = useQuoteQuery(api, selected ? "detail" : null, selected);
  const quote = detail.data;
  const rows = history.data?.rows ?? [];
  const downloadPdf = id => download.run(async signal => {
    setDownloadError("");
    try { await api.download(id, signal); }
    catch (error) {
      if (!signal.aborted) setDownloadError(quoteError(error, "No se pudo descargar el PDF."));
    }
  });

  const openConversion = row => { setSelected(null); setConversionNotice(""); setConversion(row); };
  const classic = posStyle === "classic";
  const rowActions = row => <Stack direction="row" useFlexGap flexWrap={classic ? "wrap" : "nowrap"} spacing={1}>
    <Button onClick={() => { setDownloadError(""); setSelected(row.id); }}>Ver detalle</Button>
    <Button aria-label={`Descargar PDF de ${quoteLabel(row)}`} startIcon={<DownloadOutlinedIcon />} disabled={download.busy} onClick={() => downloadPdf(row.id)}>PDF</Button>
    {row.sale_id ? <Typography variant="caption" sx={{ alignSelf: "center" }}>Venta #{row.sale_id}</Typography>
      : <Button onClick={() => openConversion(row)}>Convertir en venta</Button>}
    <Button aria-label={`Enviar ${quoteLabel(row)} por WhatsApp`} startIcon={<WhatsAppIcon />} onClick={() => openWhatsApp(row)}>WhatsApp</Button>
  </Stack>;

  return <Stack component={Paper} variant="outlined" spacing={2} sx={{ ...(posStyle && posMobileCard), ...(classic && { borderColor: "#cfe3fa", borderTop: "1px solid #cfe3fa", boxShadow: "0 8px 22px #1734570d" }), p: { xs: 2, md: 3 }, minWidth: 0 }}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={classic ? { ...posClassicSectionHeader, p: 1.5, mb: 0 } : undefined}>
      <Typography component="h2" variant="h6">Cotizaciones emitidas</Typography>
      <Button variant={classic ? "outlined" : "text"} onClick={history.refresh} disabled={history.loading}>Actualizar</Button>
    </Stack>
    {issued && <Alert severity="success" action={<Button color="inherit" disabled={download.busy} onClick={() => downloadPdf(issued.id)}>Descargar PDF</Button>}>
      Cotización {quoteLabel(issued)} emitida{quoteTotal(issued) != null ? ` por ${quoteMoney(quoteTotal(issued))}` : ""}.
    </Alert>}
    {conversionNotice && <Alert severity="info">{conversionNotice}</Alert>}
    {saleId && <Alert severity="success" action={<Button color="inherit" onClick={() => deliverDocumentPdf(posClient, saleId).catch(error => setDownloadError(quoteError(error, "No se pudo descargar el ticket.")))}>Descargar ticket</Button>}>Venta #{saleId} registrada.</Alert>}
    {sent && <Alert severity="success">Cotización {sent} enviada por WhatsApp.</Alert>}
    {downloadError && !selected && <Alert severity="error">{downloadError}</Alert>}
    {history.loading && <CircularProgress size={24} aria-label="Cargando cotizaciones" />}
    {history.error && <Alert severity="error">{quoteError(history.error, "No se pudieron consultar las cotizaciones.")}</Alert>}
    {history.data && rows.length === 0 && <Typography color="text.secondary">No hay cotizaciones en esta página.</Typography>}
    {posStyle ? (rows.length > 0 && <TableContainer>
      <Table size="small" aria-label="Cotizaciones emitidas" sx={{ minWidth: 540 }}>
        <TableHead sx={classic ? { "& th": { bgcolor: "#eef5fa", color: "#172033", fontWeight: 800, borderBottom: "1px solid #cfe3fa" } } : posTableHeader}>
          <TableRow><TableCell>Folio</TableCell><TableCell>Cliente</TableCell><TableCell>Emisión</TableCell><TableCell align="right">Total</TableCell><TableCell>Acciones</TableCell></TableRow>
        </TableHead>
        <TableBody>{rows.map(row => <TableRow key={row.id} hover>
          <TableCell component="th" scope="row">{quoteLabel(row)}</TableCell>
          <TableCell>{row.customer_name || "Público general"}</TableCell>
          <TableCell>{dateLabel(row.issued_at ?? row.created_at) ?? "—"}</TableCell>
          <TableCell align="right">{quoteMoney(quoteTotal(row))}</TableCell>
          <TableCell>{rowActions(row)}</TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </TableContainer>) : rows.map(row => <Stack key={row.id} direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} justifyContent="space-between" spacing={1} sx={{ borderTop: 1, borderColor: "divider", pt: 1.5 }}>
      <Box>
        <Typography fontWeight={700}>{quoteLabel(row)} · {row.customer_name || "Público general"}</Typography>
        <Typography variant="body2" color="text.secondary">{[dateLabel(row.issued_at ?? row.created_at), quoteMoney(quoteTotal(row))].filter(Boolean).join(" · ")}</Typography>
      </Box>
      {rowActions(row)}
    </Stack>)}
    {history.data?.lastPage > 1 && <Pagination count={history.data.lastPage} page={page} onChange={(_, value) => setPage(value)} />}
    <Dialog open={selected != null} onClose={() => setSelected(null)} fullWidth maxWidth="sm">
      <DialogTitle>{quote ? `Cotización ${quoteLabel(quote)}` : "Detalle de cotización"}</DialogTitle>
      <DialogContent dividers>
        {detail.loading && <CircularProgress size={24} aria-label="Cargando detalle" />}
        {detail.error && <Alert severity="error" action={<Button onClick={detail.refresh}>Reintentar</Button>}>{quoteError(detail.error, "No se pudo consultar el detalle.")}</Alert>}
        {downloadError && <Alert severity="error">{downloadError}</Alert>}
        {quote && <Stack spacing={1.5}>
          <Typography fontWeight={700}>{quote.customer_name || "Público general"}</Typography>
          {quote.customer_phone && <Typography>{quote.customer_phone}</Typography>}
          {quote.customer_email && <Typography>{quote.customer_email}</Typography>}
          {dateLabel(quote.valid_until ?? quote.expires_at) && <Typography>Válida hasta el {dateLabel(quote.valid_until ?? quote.expires_at)}</Typography>}
          {(quote.items ?? []).map((item, index) => <Box key={item.id ?? index} sx={{ borderTop: 1, borderColor: "divider", pt: 1 }}>
            <Typography fontWeight={700}>{item.product_name ?? item.name ?? item.product?.name ?? `Producto #${item.product_id}`}{(item.variant_name ?? item.variant?.name) && ` · ${item.variant_name ?? item.variant.name}`}</Typography>
            {quoteImage(item) && <Box component="img" src={quoteImage(item)} alt="" sx={{ width: 64, height: 64, objectFit: "contain" }} />}
            {(item.sku || item.oe_number || quoteCategories(item).length > 0) && <Typography variant="body2" color="text.secondary">{[item.sku && `SKU ${item.sku}`, item.oe_number && `OE ${item.oe_number}`, ...quoteCategories(item).map(category => category.name)].filter(Boolean).join(" · ")}</Typography>}
            <Typography variant="body2">{item.quantity} × {quoteMoney(item.unit_price)} · {quoteMoney(item.line_total ?? item.subtotal ?? item.total)}</Typography>
          </Box>)}
          {quote.notes && <Typography sx={{ whiteSpace: "pre-wrap" }}>{quote.notes}</Typography>}
          <Typography fontWeight={800}>Total {quoteMoney(quoteTotal(quote))}</Typography>
        </Stack>}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setSelected(null)}>Cerrar</Button>
        {quote && !quote.sale_id && <Button onClick={() => openConversion(quote)}>Convertir en venta</Button>}
        {quote && <Button startIcon={<WhatsAppIcon />} onClick={() => { setSelected(null); openWhatsApp(quote); }}>Enviar por WhatsApp</Button>}
        <Button disabled={download.busy} onClick={() => downloadPdf(selected)}>Descargar PDF</Button>
      </DialogActions>
    </Dialog>
    {conversion && <QuoteConversion api={api} quote={conversion} checkout={checkout}
      onClose={() => setConversion(null)}
      onConflict={message => { setConversion(null); setConversionNotice(message); history.refresh(); }}
      onConverted={result => {
        setSaleId(result.sale?.id ?? result.quote?.sale_id);
        setConversion(null);
        history.refresh();
      }} />}
    <Dialog open={recipient != null} onClose={sending.busy ? undefined : () => setRecipient(null)} fullWidth maxWidth="xs" aria-labelledby="quote-whatsapp-title">
      <Box component="form" onSubmit={sendWhatsApp}>
        <DialogTitle id="quote-whatsapp-title">Enviar cotización por WhatsApp</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography>{recipient && quoteLabel(recipient)} · {recipient?.customer_name}</Typography>
            <TextField label="Teléfono de WhatsApp" type="tel" value={phone} onChange={event => setPhone(event.target.value)}
              disabled={sending.busy} error={Boolean(phone.trim()) && !validPhone(phone)}
              helperText={validPhone(savedPhone) ? `Número guardado: ${savedPhone}` : "Captura de 10 a 15 dígitos, con código de país si corresponde."} />
            {recipientDetail.loading && <CircularProgress size={20} aria-label="Consultando teléfono registrado" />}
            {sendError && <Alert severity="error">{sendError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={sending.busy} onClick={() => setRecipient(null)}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={sending.busy || !validPhone(phone.trim() || savedPhone)}>{sending.busy ? "Enviando…" : "Enviar por WhatsApp"}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  </Stack>;
}
