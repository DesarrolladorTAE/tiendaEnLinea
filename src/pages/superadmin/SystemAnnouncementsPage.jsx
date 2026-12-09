import React, { useEffect, useState } from "react";
import {
  Alert, Box, Button, Checkbox, FormControlLabel, MenuItem, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import {
  announcementDate, announcementZone, listAnnouncements, saveAnnouncement,
} from "../../services/systemAnnouncements";

const emptyForm = {
  title: "", message: "", severity: "info", is_active: true,
  starts_at: "", ends_at: "", service_paused_from: "", service_paused_until: "",
  repeat_every_minutes: 10,
};
const dateFields = [
  ["starts_at", "Inicio del aviso", true],
  ["ends_at", "Fin del aviso", true],
  ["service_paused_from", "Inicio de la pausa", false],
  ["service_paused_until", "Fin de la pausa", false],
];
const severities = { info: "Información", warning: "Advertencia", error: "Error" };

function displayDate(value, format = "DD/MM/YYYY HH:mm") {
  const date = announcementDate(value);
  return date.isValid() ? date.format(format) : "";
}

function formErrors(error) {
  const data = error.response?.data;
  return Object.values(data?.errors ?? {}).flat().join(" ") ||
    data?.message || (!error.response && error.message) || "No se pudo completar la operación. Intenta de nuevo.";
}

export default function SystemAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    listAnnouncements(controller.signal)
      .then((items) => { if (!controller.signal.aborted) setAnnouncements(items); })
      .catch((failure) => { if (!controller.signal.aborted) setError(formErrors(failure)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const openForm = (announcement) => {
    const values = { ...emptyForm };
    if (announcement) {
      for (const field of Object.keys(values)) values[field] = announcement[field] ?? values[field];
      for (const [field] of dateFields) values[field] = displayDate(values[field], "YYYY-MM-DDTHH:mm:ss");
      values.is_active = Boolean(values.is_active);
    }
    setEditingId(announcement?.id ?? null);
    setError("");
    setFeedback("");
    setForm(values);
  };

  const change = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const payload = { ...form, title: form.title.trim(), message: form.message.trim(),
      repeat_every_minutes: Number(form.repeat_every_minutes) };
    if (!payload.title || !payload.message) {
      setError("Escribe el título y el mensaje.");
      return;
    }
    if (payload.ends_at <= payload.starts_at) {
      setError("El fin del aviso debe ser posterior al inicio.");
      return;
    }
    if (payload.service_paused_from && payload.service_paused_until <= payload.service_paused_from) {
      setError("El fin de la pausa debe ser posterior al inicio.");
      return;
    }
    payload.service_paused_from ||= null;
    payload.service_paused_until ||= null;

    setSaving(true);
    try {
      await saveAnnouncement(editingId, payload);
      setFeedback(editingId == null ? "Aviso creado." : "Aviso actualizado.");
      setForm(null);
      setRevision((value) => value + 1);
    } catch (failure) {
      setError(formErrors(failure));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Typography variant="h5" component="h1">Avisos del sistema</Typography>
        <Button variant="contained" disabled={Boolean(form)} onClick={() => openForm()}>Nuevo aviso</Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {feedback && <Alert severity="success">{feedback}</Alert>}
      {form && (
        <Paper component="form" onSubmit={submit} sx={{ p: 2 }}>
          <Stack spacing={2}>
            <Typography variant="h6" component="h2">{editingId == null ? "Nuevo aviso" : "Editar aviso"}</Typography>
            <TextField label="Título" required value={form.title} onChange={(event) => change("title", event.target.value)} />
            <TextField label="Mensaje" required multiline minRows={3} value={form.message}
              onChange={(event) => change("message", event.target.value)} />
            <TextField select label="Severidad" value={form.severity} onChange={(event) => change("severity", event.target.value)}>
              {Object.entries(severities).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
            </TextField>
            <Typography variant="body2">Zona horaria de los horarios: {announcementZone}</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              {dateFields.map(([field, label, required]) => (
                <TextField key={field} label={label} type="datetime-local"
                  required={required || Boolean(field === "service_paused_from" ? form.service_paused_until : form.service_paused_from)}
                  value={form[field]} onChange={(event) => change(field, event.target.value)}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: 1 } }} />
              ))}
            </Box>
            <TextField label="Repetir cada (minutos)" type="number" required value={form.repeat_every_minutes}
              onChange={(event) => change("repeat_every_minutes", event.target.value)}
              helperText="Usa 0 para mostrar el aviso solo al iniciar sesión o recargar la página."
              slotProps={{ htmlInput: { min: 0, step: 1 } }} />
            <FormControlLabel label="Activo" control={<Checkbox checked={form.is_active}
              onChange={(event) => change("is_active", event.target.checked)} />} />
            <Stack direction="row" spacing={1}>
              <Button type="submit" variant="contained" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</Button>
              <Button disabled={saving} onClick={() => { setForm(null); setError(""); }}>Cancelar</Button>
            </Stack>
          </Stack>
        </Paper>
      )}
      {loading ? <Typography role="status">Cargando avisos…</Typography> : (
        <TableContainer component={Paper}>
          <Table aria-label="Avisos del sistema">
            <TableHead>
              <TableRow>
                {["Título", "Severidad", "Vigencia", "Activo", "Acciones"].map((label) => <TableCell key={label}>{label}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {announcements.map((announcement) => (
                <TableRow key={announcement.id}>
                  <TableCell>{announcement.title}</TableCell>
                  <TableCell>{severities[announcement.severity]}</TableCell>
                  <TableCell>{displayDate(announcement.starts_at)} al {displayDate(announcement.ends_at)}</TableCell>
                  <TableCell>{announcement.is_active ? "Sí" : "No"}</TableCell>
                  <TableCell><Button disabled={Boolean(form)} onClick={() => openForm(announcement)}>Editar</Button></TableCell>
                </TableRow>
              ))}
              {!announcements.length && <TableRow><TableCell colSpan={5}>{error ? "Lista no disponible." : "No hay avisos registrados."}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}
