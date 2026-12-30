import React, { useEffect, useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from "@mui/material";
import storeClient from "../../config/axiosClient";
import posClient from "../../config/axiosClientPOS";
import { posHeaderButton } from "../POS/posSectionStyles";
import { options } from "./globalInvoiceApi";

export function TerminalTaeAccess() {
  const [session, setSession] = useState(null);
  const [saved, setSaved] = useState(false);
  const token = localStorage.getItem("POS_TOKEN");
  return <Stack spacing={1} alignItems="flex-start">
    <Alert severity="info" sx={{ width: "100%" }}>Para consultar o emitir facturas globales, abre el POS desde el panel de la tienda.</Alert>
    {saved && <Alert severity="success">TAEConta verificó el acceso y se guardaron los datos de la tienda.</Alert>}
    {token && <Button variant="contained" sx={posHeaderButton} onClick={() => {
      setSaved(false);
      setSession(token);
    }}>Configurar acceso a TAEConta</Button>}
    {session && <TaeAccessDialog terminal token={session} onClose={() => setSession(null)}
      onSaved={() => { setSession(null); setSaved(true); }} />}
  </Stack>;
}

export default function TaeAccessDialog({ token, terminal = false, onClose, onSaved }) {
  const client = terminal ? posClient : storeClient;
  const tokenKey = terminal ? "POS_TOKEN" : "AUTH_TOKEN";
  const denied = terminal ? "Verifica que la terminal y su tienda estén activas y tengan acceso." : "Verifica la sesión y los permisos de la tienda.";
  const [blocked, setBlocked] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    client.get("/perfil/tae", { ...options, signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      setEmail(current => current || data?.credenciales?.correo_tae || "");
      setHasPassword(data?.credenciales?.has_password === true);
    }).catch(e => {
      if (controller.signal.aborted) return;
      if ([401, 403].includes(e.response?.status)) {
        setBlocked(true);
        setError(denied);
      } else setError("No se pudo consultar el acceso actual. Puedes ingresar los datos manualmente.");
    });
    return () => controller.abort();
  }, [client, denied]);

  async function save(event) {
    event.preventDefault();
    if (blocked || saving || !email.trim() || !password) return;
    if (!token || token !== localStorage.getItem(tokenKey)) {
      setError("Cambió la sesión. Vuelve a abrir Facturas.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await client.post("/perfil/tae", {
        correo_tae: email.trim(), contra_tae: password,
      }, options);
      if (data?.status !== true) {
        setError("TAEConta no confirmó la actualización. Verifica los datos.");
        return;
      }
      onSaved();
    } catch (e) {
      const status = e.response?.status;
      if ([401, 403].includes(status)) {
        setBlocked(true);
        setError(denied);
      } else if (status === 422) {
        setPassword("");
        setError("TAEConta rechazó los datos. Se conservó la configuración anterior. Revisa el correo y vuelve a escribir la contraseña.");
      } else setError("No se pudo confirmar el cambio. Vuelve a consultar el acceso.");
    } finally {
      setSaving(false);
    }
  }

  return <Dialog open fullWidth maxWidth="xs" aria-labelledby="tae-access-title"
    onClose={() => { if (!saving) onClose(); }}
    slotProps={{ paper: { sx: { borderRadius: 3, borderTop: "3px solid #ffc107" } } }}>
    <DialogTitle id="tae-access-title" sx={{ bgcolor: "#1d2025", color: "#fff !important", fontWeight: 800, py: 1.5 }}>
      Acceso a TAEConta
    </DialogTitle>
    <form onSubmit={save}>
      <DialogContent>
        <Stack spacing={2}>
          <Typography variant="body2">TAEConta verificará los datos antes de guardarlos para toda la tienda.</Typography>
          <TextField size="small" label="Correo de TAEConta" autoComplete="username" type="email" required
            value={email} disabled={saving} onChange={e => setEmail(e.target.value)} />
          <TextField size="small" label="Contraseña de TAEConta" autoComplete="current-password" type="password" required
            helperText={hasPassword ? "Ya hay una contraseña guardada. Escribe la nueva para actualizarla." : undefined}
            value={password} disabled={saving} onChange={e => setPassword(e.target.value)} />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 2, pb: 2 }}>
        <Button disabled={saving} onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained" disabled={blocked || saving || !email.trim() || !password} sx={{ ...posHeaderButton, minHeight: 36 }}>
          {saving ? "Guardando…" : "Guardar y verificar"}
        </Button>
      </DialogActions>
    </form>
  </Dialog>;
}
