import React, { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Stack, TextField } from "@mui/material";
import OpenInNewOutlined from "@mui/icons-material/OpenInNewOutlined";
import ShareOutlined from "@mui/icons-material/ShareOutlined";
import { DEFAULT_ORIGIN, packagePath } from "../../utils/publicSeo.mjs";

export default function PackageShare({ product }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const path = packagePath(product);
  const share = async () => {
    if (busy) return;
    setBusy(true);
    const url = new URL(path, import.meta.env.VITE_SITE_URL || DEFAULT_ORIGIN).href;
    try {
      if (navigator.share) await navigator.share({ title: product.Nombre || product.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setFeedback({ copied: true, url });
      }
    } catch (error) {
      if (error.name !== "AbortError") setFeedback({ copied: false, url });
    } finally { setBusy(false); }
  };
  return (
    <>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
        <Button variant="contained" startIcon={<ShareOutlined />} disabled={busy} onClick={share}>Compartir paquete</Button>
        <Button component="a" href={path} target="_blank" rel="noopener noreferrer" variant="outlined"
          startIcon={<OpenInNewOutlined />}>Ver ficha pública</Button>
      </Stack>
      <Dialog open={Boolean(feedback)} onClose={() => setFeedback(null)} fullWidth maxWidth="xs"
        aria-labelledby="package-share-title">
        <DialogTitle id="package-share-title">{feedback?.copied ? "Enlace copiado" : "Comparte este enlace"}</DialogTitle>
        <DialogContent>
          {feedback?.copied ? (
            <DialogContentText>Ya puedes pegar el enlace de la ficha pública donde quieras compartirlo.</DialogContentText>
          ) : (
            <TextField fullWidth margin="dense" label="Enlace de la ficha pública" value={feedback?.url ?? ""}
              slotProps={{ input: { readOnly: true } }} onFocus={(event) => event.target.select()} />
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setFeedback(null)}>Cerrar</Button></DialogActions>
      </Dialog>
    </>
  );
}
