import React from "react";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  Stack, TextField, Typography,
} from "@mui/material";
import { agentBalance, agentCode } from "./AgenteCard";
import { moneyMXN } from "../../layouts/panelTheme";

export default function AgenteModal({ agent, draft, handleClose, handleEditChange, saveEditedAgente, saving, avatarBusy, error, avatarEditor }) {
  if (!agent || !draft) return null;
  const balance = agentBalance(agent);
  const code = agentCode(agent);
  const busy = saving || avatarBusy;
  const fields = [
    { name: "name", label: "Nombre" },
    { name: "apellidos", label: "Apellidos" },
    { name: "phone", label: "Teléfono", type: "tel" },
    { name: "saldo", label: "Monto de saldo (opcional)", type: "number", input: { step: "0.01", min: "0" } },
  ];

  return (
    <Dialog open onClose={handleClose} fullWidth maxWidth="sm" aria-labelledby="edit-agent-title">
      <DialogTitle id="edit-agent-title">Editar agente</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5}>
          <Box component="section" aria-label="Foto del agente" sx={{ p: 1.5, border: 1, borderColor: "divider", bgcolor: "background.default", borderRadius: "12px" }}>
            <Typography component="h3" variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>Foto del agente</Typography>
            {avatarEditor}
          </Box>
          <Stack direction="row" gap={2} flexWrap="wrap">
            <Box>
              <Typography variant="caption" color="text.secondary">Saldo actual</Typography>
              <Typography variant="body2" fontWeight={800}>{balance == null ? "—" : moneyMXN(balance)}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Código actual</Typography>
              <Typography variant="body2" fontWeight={800} sx={{ overflowWrap: "anywhere" }}>{code ?? "—"}</Typography>
            </Box>
          </Stack>
          <Divider />
          {error && <Alert severity="error">{error}</Alert>}
          <Stack component="form" id="edit-agent-form" spacing={1.5} onSubmit={(event) => { event.preventDefault(); saveEditedAgente(); }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
              {fields.map(({ name, label, type, input }) => (
                <TextField key={name} fullWidth size="small" label={label} name={name} type={type} value={draft[name]}
                  onChange={handleEditChange} disabled={busy} slotProps={{ htmlInput: input }} />
              ))}
            </Box>
            <Stack direction="row" alignItems="start" gap={1}>
              <TextField fullWidth size="small" label="Nuevo código (opcional)" name="codigo" value={draft.codigo}
                onChange={handleEditChange} disabled={busy} />
              <Button type="button" variant="outlined" disabled={busy} onClick={() => {
                const random = Math.floor(10000000 + Math.random() * 90000000);
                handleEditChange({ target: { name: "codigo", value: String(random) } });
              }}>Generar</Button>
            </Stack>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button type="button" disabled={busy} onClick={handleClose}>Cerrar</Button>
        <Button type="submit" form="edit-agent-form" disabled={busy} variant="contained">{saving ? "Guardando…" : "Guardar cambios"}</Button>
      </DialogActions>
    </Dialog>
  );
}
