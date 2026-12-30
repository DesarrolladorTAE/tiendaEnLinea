import React, { useRef, useState } from "react";
import {
  Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, Stack, TextField, Typography,
} from "@mui/material";
import client from "../../config/axiosClient";
import { message, options, path, posMoney } from "./globalInvoiceApi";

export function canRelease(invoice) {
  return invoice?.status === "review" && Number(invoice.id) > 0 &&
    Boolean(invoice.serie?.trim() && String(invoice.folio ?? "").trim()) &&
    !invoice.uuid && !invoice.external_id && !invoice.stamped_at && !invoice.xml_url && !invoice.pdf_url;
}

export default function ReleaseInvoiceDialog({ invoice, token, onClose, onReleased }) {
  const [checked, setChecked] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const pending = useRef(false);
  const length = note.trim().length;
  const valid = checked && length >= 10 && length <= 1000 && canRelease(invoice) && !blocked;

  async function confirmRelease() {
    if (!valid || pending.current) return;
    if (!token || localStorage.getItem("AUTH_TOKEN") !== token) {
      setBlocked(true);
      setError("Cambió la sesión de tienda. Cierra el historial y vuelve a abrir Facturas.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await client.post(path + "/" + invoice.id + "/confirm-not-issued", {
        confirmed_not_issued: true,
        serie: invoice.serie,
        folio: String(invoice.folio),
        note: note.trim(),
      }, options);
      const result = response.data;
      if (response.status !== 200 || result?.data?.status !== "released" || result.data.id !== invoice.id) {
        throw new Error("Respuesta inesperada");
      }
      onReleased(result);
    } catch (e) {
      const status = e.response?.status;
      setBlocked(status !== 422);
      if (status === 409) setError((e.response.data?.message || "El lote ya no admite liberación.") + " Actualiza el historial y revisa el lote.");
      else if (!status || status >= 500) setError("No se pudo confirmar el resultado. Actualiza el historial antes de realizar otra acción.");
      else setError(message(e));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <Dialog open fullWidth maxWidth="sm" aria-labelledby="release-title"
    onClose={() => { if (!busy) onClose(); }}
    slotProps={{ paper: { sx: { borderRadius: 3, borderTop: "3px solid #ffc107" } } }}>
    <DialogTitle id="release-title" sx={{ bgcolor: "#1d2025", color: "#fff !important", fontWeight: 800, py: 1.5 }}>
      Liberar ventas del lote #{invoice.id}
    </DialogTitle>
    <DialogContent dividers>
      <Stack spacing={1.5}>
        <Typography fontWeight={800}>Serie {invoice.serie} · Folio {invoice.folio}</Typography>
        <Typography variant="body2">{invoice.period} · {invoice.sales_count} ventas · {posMoney(invoice.total)}</Typography>
        <Alert severity="warning">Verifica esta serie y folio en tu cuenta de TAEConta. Si existe un CFDI o tienes dudas, cancela. Volver a facturar esas ventas podría duplicar el comprobante.</Alert>
        <FormControlLabel control={<Checkbox checked={checked} disabled={busy || blocked}
          onChange={e => setChecked(e.target.checked)} />}
          label="Revisé mi cuenta de TAEConta y confirmo que no se emitió un CFDI para esta serie y folio." />
        <TextField label="Nota de verificación" required multiline minRows={2} maxRows={5}
          value={note} disabled={busy || blocked} onChange={e => setNote(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 1000 } }} helperText={length + "/1000 caracteres · Mínimo 10"} />
        <Typography variant="body2" color="text.secondary">Se registrará tu declaración y se quitará la reserva. Solo las ventas que sigan siendo elegibles volverán a aparecer. Esta acción no timbra facturas.</Typography>
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions sx={{ p: 1.5 }}>
      <Button onClick={onClose} disabled={busy}>Cancelar</Button>
      <Button variant="contained" color="error" disabled={!valid || busy} onClick={confirmRelease}
        sx={{ textTransform: "none", fontWeight: 700, borderRadius: 2 }}>
        {busy ? "Liberando…" : "Confirmar liberación"}
      </Button>
    </DialogActions>
  </Dialog>;
}
