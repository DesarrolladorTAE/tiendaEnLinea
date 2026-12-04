import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, IconButton, InputAdornment, LinearProgress, Pagination, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from "@mui/material";
import { Add, DeleteOutline, EditOutlined, Search } from "@mui/icons-material";
import { useSelector } from "react-redux";
import axios from "../../axiosConfig";
import SEO from "../../components/seo";
import withAuth from "../../components/withAuth";
import AvatarEditor, { uploadAvatar } from "../../components/account/AvatarEditor";
import { avatarSrc, readAvatar } from "../../components/account/avatar.mjs";
import { getAllContacts, getContactsPage } from "../../services/contacts";

const pageSize = 10;
const contactPath = (id) => `/contacts/${encodeURIComponent(id)}`;
const contactAvatarPath = (id) => `${contactPath(id)}/avatar`;

async function readContactAvatar(contact) {
  const contacts = await getAllContacts({ query: String(contact.phone ?? "") });
  return readAvatar(contacts.find((item) => String(item.id) === String(contact.id)));
}

function errorMessage(error, fallback) {
  const data = error.response?.data;
  const detail = Object.values(data?.errors ?? {}).flat().find((item) => typeof item === "string");
  return detail || data?.message || fallback;
}

function ContactEditor({ contact, onClose, onSave, onReload }) {
  const [saved, setSaved] = useState(contact);
  const [draft, setDraft] = useState({ name: contact?.name ?? "", phone: String(contact?.phone ?? "") });
  const [edited, setEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [notice, setNotice] = useState(null);
  const [validation, setValidation] = useState({});
  const inFlight = useRef(false);
  const busy = saving || avatarBusy;
  const isSaved = saved?.id != null;
  const canSave = saved == null || (isSaved && edited);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(null);
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const change = (field, value) => {
    setEdited(true);
    setDraft((previous) => ({ ...previous, [field]: value }));
    setValidation((previous) => ({ ...previous, [field]: undefined }));
    setNotice(null);
  };

  async function save(event) {
    event.preventDefault();
    if (inFlight.current || busy || !canSave) return;
    const payload = { name: draft.name.trim(), phone: draft.phone.trim() };
    const issues = {
      name: payload.name ? undefined : "Escribe el nombre.",
      phone: /^\d{10}$/.test(payload.phone) ? undefined : "Ingresa 10 dígitos.",
    };
    setValidation(issues);
    if (issues.name || issues.phone) return;

    setNotice(null);
    inFlight.current = true;
    setSaving(true);
    try {
      const { data } = isSaved ? await axios.put(contactPath(saved.id), payload) : await axios.post("/contacts", payload);
      const result = data?.contact ?? data?.data?.contact ?? data?.data ?? data;
      const next = { ...saved, ...payload, ...result };
      if (next.id == null) {
        onReload();
        if (avatarFile) {
          setSaved(next);
          setAvatarFile(null);
          setNotice({ severity: "warning", text: "Contacto creado. Abre el contacto desde la lista para subir su foto." });
          return;
        }
        onClose();
        return;
      }
      setSaved(next);
      setDraft({ name: next.name, phone: String(next.phone) });
      setEdited(false);
      onSave(next);
      if (!isSaved && avatarFile) {
        try {
          const url = await uploadAvatar(contactAvatarPath(next.id), avatarFile, () => readContactAvatar(next));
          const withAvatar = { ...next, avatar_url: url };
          setSaved(withAvatar);
          onSave(withAvatar);
        } catch (error) {
          const detail = errorMessage(error, "Intenta subir la foto de nuevo.");
          setNotice({ severity: "warning", text: `Contacto creado. No se pudo guardar la foto. ${detail}` });
          return;
        } finally {
          setAvatarFile(null);
        }
      }
      setNotice({ severity: "success", text: isSaved ? "Cambios guardados." : "Contacto creado." });
    } catch (error) {
      setNotice({ severity: "error", text: errorMessage(error, "No se pudo guardar el contacto.") });
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="sm" aria-labelledby="contact-editor-title" onClose={() => !busy && onClose()}>
      <DialogTitle id="contact-editor-title">{isSaved ? "Editar contacto" : "Nuevo contacto"}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5}>
          {notice && <Alert severity={notice.severity}>{notice.text}</Alert>}
          <Stack component="form" id="contact-details-form" spacing={1.5} noValidate onSubmit={save}>
            <TextField label="Nombre" value={draft.name} autoFocus={!isSaved} fullWidth size="small" disabled={busy || (saved != null && !isSaved)}
              onChange={(event) => change("name", event.target.value)}
              error={Boolean(validation.name)} helperText={validation.name} />
            <TextField label="Teléfono" type="tel" value={draft.phone} fullWidth size="small" disabled={busy || (saved != null && !isSaved)}
              slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 10 } }}
              onChange={(event) => change("phone", event.target.value.replace(/\D/g, "").slice(0, 10))}
              error={Boolean(validation.phone)} helperText={validation.phone ?? "10 dígitos."} />
          </Stack>
          {(isSaved || saved == null) && (
            <>
              <Divider />
              <Typography component="h3" fontWeight={800} variant="subtitle2">Foto del contacto</Typography>
              <AvatarEditor key={isSaved ? "saved" : "new"} name={draft.name || "Foto del contacto"}
                avatarUrl={isSaved ? saved.avatar_url : avatarPreview}
                endpoint={isSaved ? contactAvatarPath(saved.id) : undefined}
                readCurrent={() => readContactAvatar(saved)}
                onSelect={isSaved ? undefined : setAvatarFile}
                disabled={saving}
                onBusy={setAvatarBusy}
                onChange={(url) => {
                  const next = { ...saved, avatar_url: url };
                  setSaved(next);
                  onSave(next);
                }} />
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button type="button" onClick={onClose} disabled={busy}>{saved != null && !edited ? "Cerrar" : "Cancelar"}</Button>
        <Button type="submit" form="contact-details-form" variant="contained" disabled={busy || !canSave}>
          {saving ? "Guardando…" : isSaved ? "Guardar cambios" : "Crear contacto"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function ContactDirectory() {
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const term = search.trim();

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      getContactsPage({ page, perPage: pageSize, query: term, signal: controller.signal }).then((result) => {
        if (controller.signal.aborted) return;
        if (page > result.lastPage) {
          setPage(result.lastPage);
          return;
        }
        setResults(result);
        setStatus("ready");
      }).catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    }, term ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt, page, term]);

  const rows = results?.items ?? [];

  function reload() {
    setStatus("loading");
    setAttempt((previous) => previous + 1);
  }

  async function remove() {
    if (deleteBusy || !deleting) return;
    setDeleteBusy(true);
    setNotice(null);
    try {
      await axios.delete(contactPath(deleting.id));
      setDeleting(null);
      setNotice({ severity: "success", text: "Contacto eliminado." });
      reload();
    } catch (error) {
      setDeleting(null);
      setNotice({ severity: "error", text: errorMessage(error, "No se pudo eliminar el contacto.") });
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <Stack spacing={1.5}>
      <Typography component="h1" variant="h4" className="tlr-panel-page-title">Contactos</Typography>
      {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)}>{notice.text}</Alert>}
      <Paper component="section" variant="outlined" aria-label="Lista de contactos" sx={{ p: { xs: 1.25, sm: 2 }, minWidth: 0 }}>
        <Stack direction={{ xs: "column", sm: "row" }} gap={1} justifyContent="space-between" sx={{ mb: 1.5 }}>
          <TextField label="Buscar por nombre o teléfono" value={search} size="small"
            onChange={(event) => {
              const value = event.target.value;
              setSearch(value);
              if (value.trim() !== term || page !== 1) {
                setStatus("loading");
                setPage(1);
              }
            }}
            sx={{ width: { xs: "100%", sm: 320 } }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }} />
          <Button variant="contained" startIcon={<Add />} onClick={() => setEditor({})} disabled={status !== "ready"}>
            Nuevo contacto
          </Button>
        </Stack>

        {status === "loading" && <LinearProgress aria-label="Cargando contactos" />}
        {status === "error" && <Alert severity="error" action={<Button color="inherit" onClick={reload}>Reintentar</Button>}>
          No se pudieron cargar los contactos.
        </Alert>}
        {status === "ready" && (
          <TableContainer>
            <Table size="small" aria-label="Contactos" sx={{ tableLayout: "fixed" }}>
              <TableHead>
                <TableRow>
                  <TableCell>Nombre</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, width: "32%" }}>Teléfono</TableCell>
                  <TableCell align="right" sx={{ width: { xs: 92, sm: 120 } }}>Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((contact) => (
                  <TableRow key={contact.id} hover>
                    <TableCell component="th" scope="row" sx={{ overflowWrap: "anywhere", pl: { xs: 0.75, sm: 2 } }}>
                      <Stack direction="row" alignItems="center" gap={1}>
                        <Avatar src={avatarSrc(contact.avatar_url)} alt=""
                          sx={{ width: 34, height: 34, flexShrink: 0, bgcolor: "action.selected", color: "primary.main", fontSize: 14 }}>
                          {String(contact.name || "C").trim().charAt(0).toUpperCase()}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={750}>{contact.name}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "block", sm: "none" } }}>{contact.phone || "—"}</Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{contact.phone || "—"}</TableCell>
                    <TableCell align="right" sx={{ px: { xs: 0, sm: 1 } }}>
                      <Stack direction="row" justifyContent="flex-end">
                        <Tooltip title="Editar contacto">
                          <IconButton size="small" color="primary" aria-label={`Editar a ${contact.name}`}
                            onClick={() => setEditor({ contact })} sx={{ width: 38, height: 38 }}>
                            <EditOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar contacto">
                          <IconButton size="small" color="error" aria-label={`Eliminar a ${contact.name}`}
                            onClick={() => setDeleting(contact)} sx={{ width: 38, height: 38 }}>
                            <DeleteOutline fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 && <TableRow><TableCell colSpan={3} sx={{ py: 3, color: "text.secondary" }}>
                  {term ? "No hay contactos que coincidan con la búsqueda." : "Aún no tienes contactos."}
                </TableCell></TableRow>}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {status === "ready" && results && rows.length > 0 && (
          <Stack direction={{ xs: "column", sm: "row" }} alignItems="center" justifyContent="space-between" gap={1} sx={{ pt: 1.5 }}>
            <Typography variant="caption" color="text.secondary">
              {results.from}–{results.to}{results.total != null && ` de ${results.total}`}
            </Typography>
            {results.lastPage > 1 && <Pagination count={results.lastPage} page={results.current}
              onChange={(_, value) => { setStatus("loading"); setPage(value); }}
              size="small" siblingCount={0} color="primary" />}
          </Stack>
        )}
      </Paper>

      {editor && <ContactEditor contact={editor.contact} onClose={() => setEditor(null)} onSave={reload} onReload={reload} />}
      <Dialog open={Boolean(deleting)} onClose={() => !deleteBusy && setDeleting(null)} fullWidth maxWidth="xs" slotProps={{ paper: { className: "tlr-alert-dialog" } }} aria-labelledby="delete-contact-title">
        <DialogTitle id="delete-contact-title">Eliminar contacto</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Se eliminará a <strong>{deleting?.name}</strong> de tus contactos.</Typography>
        </DialogContent>
        <DialogActions>
          <Button autoFocus onClick={() => setDeleting(null)} disabled={deleteBusy}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={remove} disabled={deleteBusy}>{deleteBusy ? "Eliminando…" : "Eliminar"}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

function MyContacts() {
  const token = useSelector((state) => state.user.token);
  return (
    <>
      <SEO titleTemplate="Contactos" description="Administra tus contactos de TeLoRecargo." />
      {token && <ContactDirectory key={token} />}
    </>
  );
}

export default withAuth(MyContacts);
