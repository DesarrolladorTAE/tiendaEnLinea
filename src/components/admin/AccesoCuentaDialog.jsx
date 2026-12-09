import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, Typography,
} from "@mui/material";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import { moneyMXN } from "../../layouts/panelTheme";
import { abrirAccesoCuenta, consultarRecargasTemporales, consultarSaldoTemporal } from "../../services/accesoCuentas";

const fechaMX = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Mexico_City",
});
const horaMX = new Intl.DateTimeFormat("es-MX", {
  timeStyle: "short", timeZone: "America/Mexico_City",
});
const nombre = (user) => user.nombre_completo ||
  [user.name || user.nombre, user.apellidos].filter(Boolean).join(" ") || user.email || `Cuenta ${user.id}`;
const importe = (valor) => valor != null && valor !== "" && Number.isFinite(Number(valor)) ? moneyMXN(valor) : "—";

function iniciarConsulta(consultar, acceso, signal, setResultado, invalidar) {
  consultar(acceso.token, signal).then((data) => {
    if (signal.aborted) return;
    if (Date.now() >= acceso.vence) invalidar();
    else setResultado({ data });
  }).catch((error) => {
    if (signal.aborted) return;
    if (error.response?.status === 401 || Date.now() >= acceso.vence) invalidar();
    else setResultado({ error: true });
  });
}

function VistaTemporal({ acceso, invalidar }) {
  const [saldo, setSaldo] = useState(null);
  const [historial, setHistorial] = useState(null);
  const { user, vence } = acceso;

  useEffect(() => {
    const controller = new AbortController();
    if (Date.now() >= vence) {
      invalidar();
      return;
    }
    function revisarVigencia() {
      if (Date.now() >= vence) {
        controller.abort();
        invalidar();
      }
    }
    const timer = setTimeout(revisarVigencia, vence - Date.now());
    document.addEventListener("visibilitychange", revisarVigencia);
    window.addEventListener("focus", revisarVigencia);
    iniciarConsulta(consultarSaldoTemporal, acceso, controller.signal, setSaldo, invalidar);
    iniciarConsulta(consultarRecargasTemporales, acceso, controller.signal, setHistorial, invalidar);
    return () => {
      clearTimeout(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", revisarVigencia);
      window.removeEventListener("focus", revisarVigencia);
    };
  }, [acceso, invalidar, vence]);

  return (
    <Stack spacing={2}>
      <Alert severity="info">Vista de solo lectura. El acceso vence a las {horaMX.format(vence)} (Ciudad de México).</Alert>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Typography variant="h6">{nombre(user)}</Typography>
            {user.role && <Chip size="small" label={user.role} />}
          </Stack>
          <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
            {[user.email, user.phone ?? user.telefono].filter(Boolean).join(" · ") || `Cuenta ${user.id}`}
          </Typography>
          {saldo?.error && <Typography variant="body2" color="error">No se pudo consultar el saldo actual.</Typography>}
          <Typography>
            Saldo: {importe(saldo?.data?.saldo ?? user.saldo ?? user.saldo_asignado)}
            {!saldo && " · Consultando saldo actual…"}
          </Typography>
        </Stack>
      </Paper>
      <Typography variant="h6" component="h3">Últimas recargas</Typography>
      {!historial && <CircularProgress size={24} aria-label="Cargando recargas" />}
      {historial?.error && <Alert severity="error">No se pudo consultar el historial de recargas.</Alert>}
      {historial?.data?.length === 0 && <Typography>La cuenta aún no tiene recargas registradas.</Typography>}
      {historial?.data?.length > 0 && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" aria-label="Últimas recargas de la cuenta">
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Referencia</TableCell>
                <TableCell align="right">Monto</TableCell>
                <TableCell>Estado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {[...historial.data].sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0))
                .slice(0, 20).map((recarga) => {
                  const fecha = Date.parse(recarga.created_at);
                  return (
                    <TableRow key={recarga.id}>
                      <TableCell>{Number.isFinite(fecha) ? fechaMX.format(fecha) : "—"}</TableCell>
                      <TableCell>{recarga.referencia || "—"}</TableCell>
                      <TableCell align="right">{importe(recarga.monto)}</TableCell>
                      <TableCell>{recarga.status || "—"}</TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}

export default function AccesoCuentaDialog({ usuario, tokenAdmin, onClose }) {
  const [password, setPassword] = useState("");
  const [acceso, setAcceso] = useState(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [vencido, setVencido] = useState(false);
  const solicitud = useRef(null);

  useEffect(() => () => solicitud.current?.abort(), []);

  const invalidar = React.useCallback(() => {
    setAcceso(null);
    setVencido(true);
  }, []);

  async function abrir(event) {
    event.preventDefault();
    if (!password || solicitud.current || !tokenAdmin) return;
    const controller = new AbortController();
    solicitud.current = controller;
    setEnviando(true);
    setError("");
    setPassword("");
    try {
      const nuevoAcceso = await abrirAccesoCuenta(usuario.id, password, tokenAdmin, controller.signal);
      if (!controller.signal.aborted) setAcceso(nuevoAcceso);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.response?.data?.errors?.password?.[0] || err.response?.data?.message ||
          "No se pudo abrir la cuenta. Verifica tu contraseña e inténtalo de nuevo.");
      }
    } finally {
      if (!controller.signal.aborted) {
        solicitud.current = null;
        setEnviando(false);
      }
    }
  }

  const cerrar = () => {
    solicitud.current?.abort();
    onClose();
  };

  return (
    <Dialog open onClose={cerrar} fullWidth maxWidth={acceso ? "md" : "xs"} aria-labelledby="acceso-cuenta-titulo">
      <DialogTitle id="acceso-cuenta-titulo">
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <VisibilityOutlined color="primary" />
          <span>Acceso temporal a cuenta</span>
        </Stack>
      </DialogTitle>
      {acceso || vencido ? (
        <>
          <DialogContent dividers>
            {acceso ? <VistaTemporal acceso={acceso} invalidar={invalidar} />
              : <Alert severity="info">El acceso temporal terminó. Tu sesión administrativa sigue activa.</Alert>}
          </DialogContent>
          <DialogActions>
            <Button variant="contained" onClick={cerrar}>Volver a administración</Button>
          </DialogActions>
        </>
      ) : (
        <Box component="form" onSubmit={abrir}>
          <DialogContent>
            <Stack spacing={2}>
              <Typography>
                Ingresa tu contraseña de superadministrador para consultar la cuenta de <strong>{nombre(usuario)}</strong> durante 15 minutos.
              </Typography>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField
                autoFocus fullWidth required disabled={enviando} label="Tu contraseña actual"
                type="password" autoComplete="current-password" value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={cerrar}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={enviando || !password}>
              {enviando ? "Verificando…" : "Abrir vista temporal"}
            </Button>
          </DialogActions>
        </Box>
      )}
    </Dialog>
  );
}
