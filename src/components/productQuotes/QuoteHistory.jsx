import React, { useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Pagination, Paper, Stack, Typography } from "@mui/material";
import { posMobileCard } from "../POS/posSectionStyles";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import { quoteError, quoteLabel, quoteMoney, quoteTotal } from "../../services/productQuotes";
import { useVehicleMutation } from "../vehicles/VehicleRecordFields";
import useQuoteQuery from "./useQuoteQuery";

function dateLabel(value) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T12:00:00Z" : value);
  return Number.isNaN(date.valueOf()) ? null : date.toLocaleDateString("es-MX", { timeZone: "America/Mexico_City" });
}

export default function QuoteHistory({ api, issued, posStyle }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const download = useVehicleMutation();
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

  return <Stack component={Paper} variant="outlined" spacing={2} sx={{ ...(posStyle && posMobileCard), ...(posStyle === "classic" && { borderTop: "1px solid #dce3ec" }), p: { xs: 2, md: 3 }, minWidth: 0 }}>
    <Stack direction="row" alignItems="center" justifyContent="space-between">
      <Typography component="h2" variant="h6">Cotizaciones emitidas</Typography>
      <Button onClick={history.refresh} disabled={history.loading}>Actualizar</Button>
    </Stack>
    {issued && <Alert severity="success" action={<Button color="inherit" disabled={download.busy} onClick={() => downloadPdf(issued.id)}>Descargar PDF</Button>}>
      Cotización {quoteLabel(issued)} emitida{quoteTotal(issued) != null ? ` por ${quoteMoney(quoteTotal(issued))}` : ""}.
    </Alert>}
    {downloadError && !selected && <Alert severity="error">{downloadError}</Alert>}
    {history.loading && <CircularProgress size={24} aria-label="Cargando cotizaciones" />}
    {history.error && <Alert severity="error">{quoteError(history.error, "No se pudieron consultar las cotizaciones.")}</Alert>}
    {history.data && rows.length === 0 && <Typography color="text.secondary">No hay cotizaciones en esta página.</Typography>}
    {rows.map(row => <Stack key={row.id} direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} justifyContent="space-between" spacing={1} sx={{ borderTop: 1, borderColor: "divider", pt: 1.5 }}>
      <Box>
        <Typography fontWeight={700}>{quoteLabel(row)} · {row.customer_name || "Público general"}</Typography>
        <Typography variant="body2" color="text.secondary">{[dateLabel(row.issued_at ?? row.created_at), quoteMoney(quoteTotal(row))].filter(Boolean).join(" · ")}</Typography>
      </Box>
      <Stack direction="row" spacing={1}>
        <Button onClick={() => { setDownloadError(""); setSelected(row.id); }}>Ver detalle</Button>
        <Button aria-label={`Descargar PDF de ${quoteLabel(row)}`} startIcon={<DownloadOutlinedIcon />} disabled={download.busy} onClick={() => downloadPdf(row.id)}>PDF</Button>
      </Stack>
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
          {dateLabel(quote.valid_until ?? quote.expires_at) && <Typography>Válida hasta el {dateLabel(quote.valid_until ?? quote.expires_at)}</Typography>}
          {(quote.items ?? []).map((item, index) => <Box key={item.id ?? index} sx={{ borderTop: 1, borderColor: "divider", pt: 1 }}>
            <Typography fontWeight={700}>{item.product_name ?? item.name ?? item.product?.name ?? `Producto #${item.product_id}`}{(item.variant_name ?? item.variant?.name) && ` · ${item.variant_name ?? item.variant.name}`}</Typography>
            <Typography variant="body2">{item.quantity} × {quoteMoney(item.unit_price)} · {quoteMoney(item.line_total ?? item.subtotal ?? item.total)}</Typography>
          </Box>)}
          {quote.notes && <Typography sx={{ whiteSpace: "pre-wrap" }}>{quote.notes}</Typography>}
          <Typography fontWeight={800}>Total {quoteMoney(quoteTotal(quote))}</Typography>
        </Stack>}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setSelected(null)}>Cerrar</Button>
        <Button disabled={download.busy} onClick={() => downloadPdf(selected)}>Descargar PDF</Button>
      </DialogActions>
    </Dialog>
  </Stack>;
}
