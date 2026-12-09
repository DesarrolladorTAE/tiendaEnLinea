import React, { useEffect, useState } from "react";
import {
  Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions,
  DialogContent, DialogTitle, FormControlLabel, FormGroup, Paper, Stack,
  Switch, TextField, Typography,
} from "@mui/material";
import AddOutlined from "@mui/icons-material/AddOutlined";
import CampaignOutlined from "@mui/icons-material/CampaignOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import { avisosAdministrativos, guardarAviso, listaAvisos } from "../../services/avisos";

const destinatarios = {
  superadmin: "Superadministradores",
  admin: "Administradores",
  usuario: "Usuarios",
  agent: "Agentes y puntos de venta",
};

const fechaLocal = (valor) => {
  const fecha = new Date(valor);
  if (!Number.isFinite(fecha.getTime())) return "";
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000).toISOString().slice(0, 23);
};
const fechaApi = (valor) => new Date(valor).toISOString().replace("Z", "+00:00");
const formatoFecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });
const zonaHoraria = formatoFecha.resolvedOptions().timeZone;
const mensajeError = (error, alternativo) =>
  Object.values(error.response?.data?.errors ?? {}).flat()[0] || error.response?.data?.message || alternativo;

function nuevoAviso() {
  return {
    mensaje: "", destinatarios: Object.keys(destinatarios), intervalo_minutos: 0,
    inicia_en: fechaLocal(Date.now()), termina_en: fechaLocal(Date.now() + 3_600_000), activo: true,
  };
}

export default function Avisos() {
  const [avisos, setAvisos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState("");
  const [revision, setRevision] = useState(0);
  const [form, setForm] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState("");

  useEffect(() => {
    document.title = "Avisos generales | TeLoRecargo";
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setErrorLista("");
    avisosAdministrativos(controller.signal)
      .then(({ data }) => setAvisos(listaAvisos(data)))
      .catch((error) => {
        if (!controller.signal.aborted) setErrorLista(mensajeError(error, "No se pudieron consultar los avisos."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false);
      });
    return () => controller.abort();
  }, [revision]);

  function abrir(aviso) {
    setErrorForm("");
    setForm(aviso ? {
      ...aviso, inicia_en: fechaLocal(aviso.inicia_en), termina_en: fechaLocal(aviso.termina_en),
    } : nuevoAviso());
  }

  const cambiar = (campo, valor) => setForm((actual) => ({ ...actual, [campo]: valor }));

  async function guardar(event) {
    event.preventDefault();
    if (guardando) return;
    if (!form.mensaje.trim() || !form.destinatarios.length) {
      setErrorForm("Escribe un mensaje y selecciona al menos un destinatario.");
      return;
    }
    if (!(Date.parse(form.termina_en) > Date.parse(form.inicia_en))) {
      setErrorForm("La fecha de finalización debe ser posterior al inicio.");
      return;
    }
    setGuardando(true);
    setErrorForm("");
    try {
      await guardarAviso(form.id, {
        mensaje: form.mensaje.trim(),
        destinatarios: form.destinatarios,
        intervalo_minutos: Number(form.intervalo_minutos),
        inicia_en: fechaApi(form.inicia_en),
        termina_en: fechaApi(form.termina_en),
        activo: form.activo,
      });
      setForm(null);
      setRevision((actual) => actual + 1);
    } catch (error) {
      setErrorForm(mensajeError(error, "No se pudo guardar el aviso."));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ p: { xs: 2, md: 4 } }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between">
        <Stack direction="row" spacing={1} alignItems="center">
          <CampaignOutlined color="primary" />
          <Typography variant="h4" component="h1">Avisos generales</Typography>
        </Stack>
        <Button variant="contained" startIcon={<AddOutlined />} onClick={() => abrir()}>Nuevo aviso</Button>
      </Stack>
      {cargando && <CircularProgress size={24} aria-label="Cargando avisos" />}
      {errorLista && (
        <Alert severity="error" action={<Button color="inherit" onClick={() => setRevision((actual) => actual + 1)}>Reintentar</Button>}>
          {errorLista}
        </Alert>
      )}
      {!cargando && !errorLista && avisos.length === 0 && <Typography>No hay avisos registrados.</Typography>}
      {avisos.map((aviso) => (
        <Paper key={aviso.id} variant="outlined" sx={{ p: 2 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems="flex-start">
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 750, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{aviso.mensaje}</Typography>
              <Typography variant="body2" color="text.secondary">
                {aviso.activo ? "Habilitado" : "Desactivado"} · {Number(aviso.intervalo_minutos) ? `Cada ${aviso.intervalo_minutos} min` : "Una vez por sesión o recarga"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {formatoFecha.format(new Date(aviso.inicia_en))} – {formatoFecha.format(new Date(aviso.termina_en))}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {aviso.destinatarios.map((rol) => destinatarios[rol] ?? rol).join(", ")}
              </Typography>
            </Box>
            <Button startIcon={<EditOutlined />} onClick={() => abrir(aviso)}>Editar</Button>
          </Stack>
        </Paper>
      ))}
      <Dialog open={Boolean(form)} onClose={() => { if (!guardando) setForm(null); }} fullWidth maxWidth="sm" aria-labelledby="editar-aviso-titulo">
        {form && (
          <Box component="form" onSubmit={guardar}>
            <DialogTitle id="editar-aviso-titulo">{form.id == null ? "Nuevo aviso" : "Editar aviso"}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                {errorForm && <Alert severity="error">{errorForm}</Alert>}
                <TextField label="Mensaje" required multiline minRows={3} value={form.mensaje} onChange={(e) => cambiar("mensaje", e.target.value)} />
                <Box component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
                  <Typography component="legend" variant="subtitle2">Destinatarios</Typography>
                  <FormGroup row>
                    {Object.entries(destinatarios).map(([rol, nombre]) => (
                      <FormControlLabel key={rol} label={nombre} control={<Checkbox
                        checked={form.destinatarios.includes(rol)}
                        onChange={(_, marcado) => cambiar("destinatarios", marcado
                          ? [...form.destinatarios, rol]
                          : form.destinatarios.filter((valor) => valor !== rol))}
                      />} />
                    ))}
                  </FormGroup>
                </Box>
                <TextField label="Intervalo en minutos" type="number" required value={form.intervalo_minutos}
                  onChange={(e) => cambiar("intervalo_minutos", e.target.value)}
                  slotProps={{ htmlInput: { min: 0, step: 1 } }}
                  helperText="Con 0 se muestra una vez por inicio de sesión o recarga." />
                <Typography variant="body2" color="text.secondary">Zona horaria de las fechas · {zonaHoraria}</Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  {[["inicia_en", "Inicia"], ["termina_en", "Termina"]].map(([campo, etiqueta]) => (
                    <TextField key={campo} label={etiqueta} type="datetime-local" fullWidth required
                      value={form[campo]} onChange={(e) => cambiar(campo, e.target.value)}
                      slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: "any" } }} />
                  ))}
                </Stack>
                <FormControlLabel label="Aviso habilitado" control={<Switch checked={form.activo} onChange={(_, activo) => cambiar("activo", activo)} />} />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button disabled={guardando} onClick={() => setForm(null)}>Cancelar</Button>
              <Button disabled={guardando} type="submit" variant="contained">{guardando ? "Guardando…" : "Guardar"}</Button>
            </DialogActions>
          </Box>
        )}
      </Dialog>
    </Stack>
  );
}
