import React, { useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from "@mui/material";
import PaymentMethodButton, { paymentMethods, paymentDetailsStyle } from "../POS/PaymentMethodButton";
import PointOfSaleRoundedIcon from "@mui/icons-material/PointOfSaleRounded";
import { classicQuoteDialog, classicQuoteDialogTitle, quoteDialogLayout } from "./quoteStyles";
import { quoteError, quoteLabel, quoteMoney } from "../../services/productQuotes";
import { notifyInventoryChanged } from "../../utils/inventoryEvents";
import { useVehicleMutation } from "../vehicles/VehicleRecordFields";
import useQuoteQuery from "./useQuoteQuery";

const payment = (method = "efectivo") => ({ method, amount: "", referencia: "", ultimos_4: "" });
const cents = value => /^\d+(?:[.,]\d{1,2})?$/.test(String(value ?? "").trim())
  ? Math.round(Number(String(value).trim().replace(",", ".")) * 100)
  : NaN;

export default function QuoteConversion({ api, quote, checkout, classic, onClose, onConverted, onConflict }) {
  const preview = useQuoteQuery(api, "conversionPreview", quote.id);
  const mutation = useVehicleMutation();
  const [payments, setPayments] = useState(() => [payment()]);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const due = preview.data?.amount_to_pay;
  const amountDue = due == null || due === "" ? NaN : Math.round(Number(due) * 100);
  const total = payments.reduce((sum, row) => sum + cents(row.amount), 0);
  const nonCash = payments.reduce((sum, row) => row.method === "efectivo" ? sum : sum + cents(row.amount), 0);
  const valid = Number.isSafeInteger(amountDue) && total >= amountDue && nonCash <= amountDue &&
    payments.every(row => Number.isSafeInteger(cents(row.amount)) && cents(row.amount) > 0 &&
      (row.method === "efectivo" || (row.referencia.trim() && /^\d{4}$/.test(row.ultimos_4))));
  const change = (method, field, value) => setPayments(rows => rows.map(row => row.method === method ? { ...row, [field]: value } : row));
  const toggleMethod = method => setPayments(rows => {
    if (!rows.some(row => row.method === method)) return [...rows, payment(method)];
    if (rows.length > 1) return rows.filter(row => row.method !== method);
    return method === "efectivo" ? rows : [payment()];
  });
  const refresh = () => {
    setError("");
    setUncertain(false);
    preview.refresh();
  };
  const submit = event => {
    event.preventDefault();
    if (!valid || uncertain || mutation.busy) return;
    void mutation.run(async signal => {
      if (checkout?.start && !checkout.start()) return;
      setError("");
      try {
        const cashError = await checkout?.verify?.();
        if (signal.aborted) return;
        if (cashError) { setError(cashError); return; }
        const result = await api.convert(quote.id, payments.map(row => ({
          method: row.method, amount: (cents(row.amount) / 100).toFixed(2),
          ...(row.method !== "efectivo" && { referencia: row.referencia.trim(), ultimos_4: row.ultimos_4 }),
        })), signal);
        if (signal.aborted) return;
        if (!result?.sale?.id && !result?.quote?.sale_id) {
          setUncertain(true);
          setError("No se pudo confirmar el resultado. Vuelve a consultar la cotización.");
          return;
        }
        notifyInventoryChanged();
        void checkout?.refresh?.();
        onConverted(result);
      } catch (failure) {
        if (signal.aborted) return;
        const status = failure.response?.status;
        if (status === 409) {
          onConflict(quoteError(failure, "La cotización ya fue convertida. Se actualizó el historial."));
          return;
        }
        const needsReview = !status || status >= 500 || status === 408;
        setUncertain(needsReview);
        setError(quoteError(failure, needsReview
          ? "No se pudo confirmar el resultado. Vuelve a consultar la cotización."
          : "No se pudo confirmar la venta."));
      } finally {
        checkout?.finish?.();
      }
    });
  };

  return <Dialog open disableScrollLock onClose={mutation.busy ? undefined : onClose} fullWidth scroll="paper" maxWidth="sm" aria-labelledby="quote-conversion-title" sx={classic ? classicQuoteDialog : quoteDialogLayout}>
    <DialogTitle id="quote-conversion-title" sx={classic ? classicQuoteDialogTitle : undefined}>{classic && <PointOfSaleRoundedIcon />} Convertir {quoteLabel(quote)} en venta</DialogTitle>
    <Box component="form" onSubmit={submit}>
      <DialogContent dividers>
        <Stack spacing={2}>
          {preview.loading && <CircularProgress size={24} aria-label="Verificando existencias" />}
          {preview.error && <Alert severity="error" action={<Button onClick={refresh}>Reintentar</Button>}>{quoteError(preview.error, "No se pudo preparar la venta.")}</Alert>}
          {preview.data && <>
            <Typography fontWeight={900}>Importe a cobrar {quoteMoney(preview.data.amount_to_pay)}</Typography>
            {preview.data.total_amount != null && Number(preview.data.total_amount) !== Number(preview.data.amount_to_pay) &&
              <Typography variant="body2">Total bruto {quoteMoney(preview.data.total_amount)}</Typography>}
            {(preview.data.items ?? []).map((item, index) => <Box key={index} sx={{ borderBottom: 1, borderColor: "divider", pb: 1 }}>
              <Typography fontWeight={700}>{item.product_name ?? item.name ?? item.product?.name ?? `Producto #${item.product_id}`}</Typography>
              <Typography variant="body2">{item.quantity} × {quoteMoney(item.unit_price)}{item.warehouse_name || item.warehouse_id ? ` · ${item.warehouse_name ?? `Almacén #${item.warehouse_id}`}` : ""}</Typography>
            </Box>)}
            <Stack component="fieldset" disabled={mutation.busy} spacing={0.75} sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}>
              <Typography component="legend" variant="subtitle2" fontWeight={800}>Método(s) de pago</Typography>
              {paymentMethods.map(({ key, label }) => {
                const row = payments.find(item => item.method === key);
                return <Box key={key}>
                  <PaymentMethodButton label={label} selected={Boolean(row)} disabled={mutation.busy} onClick={() => toggleMethod(key)} />
                  {row && <Stack spacing={1} sx={paymentDetailsStyle}>
                    <TextField label={key === "efectivo" ? "Efectivo recibido" : "Importe"} size="small" value={row.amount}
                      onChange={event => change(key, "amount", event.target.value)} inputProps={{ inputMode: "decimal" }} fullWidth required />
                    {key !== "efectivo" && <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                      <TextField label="Referencia" size="small" required value={row.referencia} onChange={event => change(key, "referencia", event.target.value)} fullWidth />
                      <TextField label="Últimos 4 dígitos" size="small" required value={row.ultimos_4} onChange={event => change(key, "ultimos_4", event.target.value)} inputProps={{ inputMode: "numeric", maxLength: 4, pattern: "[0-9]{4}" }} fullWidth />
                    </Stack>}
                  </Stack>}
                </Box>;
              })}
            </Stack>
            {Number.isFinite(total) && total < amountDue && <Typography variant="body2">Falta {quoteMoney((amountDue - total) / 100)}</Typography>}
            {nonCash > amountDue && <Alert severity="info">Sólo el efectivo puede exceder el importe a cobrar.</Alert>}
            {valid && total > amountDue && <Typography fontWeight={700}>Cambio {quoteMoney((total - amountDue) / 100)}</Typography>}
          </>}
          {error && <Alert severity="error" action={<Button disabled={mutation.busy} onClick={refresh}>Revisar disponibilidad</Button>}>{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={mutation.busy} onClick={onClose}>Cerrar</Button>
        <Button type="submit" variant="contained" disableElevation={classic} disabled={!valid || uncertain || mutation.busy}>{mutation.busy ? "Confirmando…" : "Confirmar venta"}</Button>
      </DialogActions>
    </Box>
  </Dialog>;
}
