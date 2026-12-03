import React, { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from "@mui/material";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

const SUPPORT_WHATSAPP = "https://wa.me/5217442188925";

export default function SupportDialog({ open, onClose, name }) {
  const [problem, setProblem] = useState("");

  function openWhatsApp(event) {
    event.preventDefault();
    const description = problem.trim();
    if (!description) return;

    const greeting = name ? `Hola, soy ${name} y necesito ayuda con TeLoRecargo.` : "Hola, necesito ayuda con TeLoRecargo.";
    const url = new URL(SUPPORT_WHATSAPP);
    url.searchParams.set("text", `${greeting}\n\nProblema: ${description}`);
    window.open(url.toString(), "_blank", "noopener,noreferrer");
    onClose();
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="panel-support-title">
      <form onSubmit={openWhatsApp}>
        <DialogTitle id="panel-support-title">Contactar soporte</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>
            Describe qué pasó. Podrás revisar y enviar el mensaje en WhatsApp.
          </Typography>
          <TextField fullWidth autoFocus required multiline minRows={3} label="¿Qué problema tienes?"
            value={problem} onChange={(event) => setProblem(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 700 } }}
            helperText="Evita incluir contraseñas, códigos o datos de tarjetas." />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="contained" startIcon={<WhatsAppIcon />} disabled={!problem.trim()}>Abrir WhatsApp</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
