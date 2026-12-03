import AppLoading from '../../components/loading/AppLoading';
import React, { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle,
  MenuItem, Paper, Stack, TextField, Typography, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Avatar, GlobalStyles, Tabs, Tab,
} from "@mui/material";
import { FiHelpCircle, FiCopy, FiEye, FiEyeOff, FiKey, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import axios from "../../axiosConfig";
import SEO from "../../components/seo";
import Swal from "../../layouts/panelAlert";

const requestConfig = { headers: { Accept: "application/json" } };
const systemStyles = {
  mtelmx: { name: "MiTiendaEnLineaMx", logo: "/assets/img/integraciones/mtelmx.png" },
  taeconta: { name: "TAEConta", logo: "/assets/img/integraciones/taeconta.webp" },
  clicmenu: { name: "ClicMenu", logo: "/assets/img/integraciones/clicmenu.png" },
};
const systemStyle = (slug, name) => systemStyles[slug] || { name: name || slug };
const buttonStyle = { borderRadius: "10px", textTransform: "none", fontWeight: 700 };

function SystemLabel({ slug, name }) {
  const style = systemStyle(slug, name);
  return <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }} gap={0.75} sx={{ minWidth: 0 }}>
    <Avatar variant="rounded" src={style.logo} alt="" sx={{
      width: { xs: 84, sm: 110 }, height: 34, flexShrink: 0, bgcolor: "#fff", color: "#08385f",
      border: 1, borderColor: "divider", borderRadius: "8px",
      "& img": { objectFit: "contain", p: 0.5 },
    }}><FiKey /></Avatar>
    <Typography component="span" variant="body2" fontWeight={750} sx={{ overflowWrap: "anywhere" }}>{style.name}</Typography>
  </Stack>;
}
const dateLabel = (value, fallback) => {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : date.toLocaleString("es-MX");
};

// El listado se conserva separado de las claves, que sólo viven en esta vista.
const metadata = ({ token, ...value }) => value;
const tokenPath = slug => `/integraciones/tokens/${encodeURIComponent(slug)}`;

export function PanelIntegraciones() {
  const [systems, setSystems] = useState([]);
  const [tokens, setTokens] = useState({});
  const [keys, setKeys] = useState({});
  const [visible, setVisible] = useState({});
  const [system, setSystem] = useState("");
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState(0);
  const locked = useRef(false);
  const mounted = useRef(false);

  const forgetKey = slug => {
    setKeys(previous => { const next = { ...previous }; delete next[slug]; return next; });
    setVisible(previous => ({ ...previous, [slug]: false }));
  };
  const removeToken = slug => {
    setTokens(previous => { const next = { ...previous }; delete next[slug]; return next; });
    forgetKey(slug);
  };
  const applyToken = value => {
    setTokens(previous => ({ ...previous, [value.sistema]: metadata(value) }));
    setKeys(previous => ({ ...previous, [value.sistema]: value.token }));
    setVisible(previous => ({ ...previous, [value.sistema]: false }));
  };
  const showError = failure => {
    const status = failure.response?.status;
    if (status === 401) return; // El interceptor existente gestiona la sesión vencida.
    if (status === 429) setError("Demasiadas solicitudes. Espera un momento antes de volver a intentarlo.");
    else if (status === 422) {
      const messages = Object.values(failure.response?.data?.errors || {}).flat();
      setError(messages.length ? messages.join(" ") : failure.response?.data?.message || "Revisa el sistema seleccionado.");
    } else setError("No se pudo completar la solicitud. Inténtalo nuevamente.");
  };
  const applyList = list => {
    const next = Object.fromEntries(list.map(value => [value.sistema, metadata(value)]));
    setTokens(next);
    setKeys(previous => Object.fromEntries(Object.entries(previous).filter(([slug]) => next[slug])));
    setVisible(previous => Object.fromEntries(Object.entries(previous).filter(([slug]) => next[slug])));
  };
  const load = async signal => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setReady(false);
    setError("");
    try {
      const [available, current] = await Promise.all([
        axios.get("/integraciones/sistemas", { ...requestConfig, signal }),
        axios.get("/integraciones/tokens", { ...requestConfig, signal }),
      ]);
      if (!mounted.current || signal?.aborted) return;
      setSystems(available.data.data);
      applyList(current.data.data);
      setReady(true);
    } catch (failure) {
      if (mounted.current && !signal?.aborted) showError(failure);
    } finally {
      if (mounted.current && !signal?.aborted) { locked.current = false; setBusy(false); }
    }
  };
  useEffect(() => {
    mounted.current = true;
    locked.current = false;
    const controller = new AbortController();
    load(controller.signal);
    return () => { mounted.current = false; controller.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = async (action, slug) => {
    if (locked.current || !ready || !systems.some(item => item.slug === slug)) return;
    if (action === "show" && visible[slug]) {
      setVisible(previous => ({ ...previous, [slug]: false }));
      return;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const name = systemStyle(slug).name;
    try {
      if (action === "delete" || action === "regenerate") {
        const confirmation = await Swal.fire({
          icon: "warning",
          title: action === "delete" ? `Eliminar token de ${name}` : `Regenerar token de ${name}`,
          text: action === "delete"
            ? `Se eliminará sólo el token de ${name}. Su clave dejará de funcionar. Los otros sistemas conservarán sus tokens.`
            : `La clave anterior de ${name} dejará de funcionar. Actualiza la clave en el servidor de esa integración. Los otros tokens no cambiarán.`,
          showCancelButton: true,
          destructive: action === "delete",
          confirmButtonText: action === "delete" ? "Sí, eliminar token" : "Sí, regenerar token",
          cancelButtonText: "Cancelar",
          focusCancel: true,
        });
        if (!confirmation.isConfirmed || !mounted.current) return;
      }
      if (action === "delete") {
        await axios.delete(tokenPath(slug), requestConfig);
        if (mounted.current) { removeToken(slug); setNotice(`Token de ${name} eliminado.`); }
      } else if (action === "create" || action === "regenerate") {
        const response = action === "create"
          ? await axios.post("/integraciones/tokens", { sistema: slug }, requestConfig)
          : await axios.patch(tokenPath(slug), {}, requestConfig);
        if (mounted.current) {
          applyToken(response.data.data);
          setNotice(action === "create" ? `Token de ${name} creado.` : `Token de ${name} regenerado. La clave anterior ya no funciona.`);
          if (action === "create" && createOpen) {
            setCreateOpen(false);
            setSelected(slug);
          }
        }
      } else {
        // El listado no incluye claves: consultar detalle al mostrar o copiar.
        const response = await axios.get(tokenPath(slug), requestConfig);
        if (!mounted.current) return;
        const value = response.data.data;
        applyToken(value);
        if (action === "show") setVisible(previous => ({ ...previous, [slug]: true }));
        else {
          try {
            await navigator.clipboard.writeText(value.token);
            if (mounted.current) setNotice(`Token de ${name} copiado.`);
          } catch {
            if (mounted.current) setError("No se pudo copiar. Muestra la clave y cópiala manualmente.");
          }
        }
      }
    } catch (failure) {
      if (!mounted.current) return;
      const status = failure.response?.status;
      if (status === 404 && action !== "create") {
        removeToken(slug);
        setNotice(`${name} no tiene token. Puedes crear uno nuevo.`);
      } else if (status === 409 && action === "create") {
        forgetKey(slug);
        try {
          const response = await axios.get("/integraciones/tokens", requestConfig);
          if (mounted.current) { applyList(response.data.data); setNotice(`Se actualizó el listado. ${name} ya tiene un token.`); }
        } catch (refreshFailure) {
          if (mounted.current) { setReady(false); showError(refreshFailure); }
        }
      } else showError(failure);
    } finally {
      if (mounted.current) { locked.current = false; setBusy(false); }
    }
  };

  const openOptions = slug => {
    setError("");
    setNotice("");
    setVisible(previous => ({ ...previous, [slug]: false }));
    setSelected(slug);
  };
  const token = selected ? tokens[selected] : null;
  const activeCount = Object.keys(tokens).length;
  const availableSystems = systems.filter(item => !tokens[item.slug]);
  const statusChip = value => <Chip size="small" variant="outlined" color={value ? "success" : "default"} label={value ? "Sin vencimiento" : "Sin token"} />;
  const closeOptions = () => {
    if (busy) return;
    if (selected) forgetKey(selected);
    setSelected(null);
    setCreateOpen(false);
  };

  return (
    <>
      {/* Incluye la alerta de sesión vencida del interceptor sobre el modal. */}
      <GlobalStyles styles={{ ".swal2-container": { zIndex: "2000 !important" } }} />
      <SEO titleTemplate="Tokens" />
      <Stack spacing={1.5}>
        <Typography component="h1" variant="h4" className="tlr-panel-page-title">Tokens</Typography>
        {!selected && !createOpen && error && <Alert severity="error">{error}</Alert>}
        {!selected && !createOpen && notice && <Alert severity="success">{notice}</Alert>}
        <Paper component="section" variant="outlined" aria-label="Tokens por sistema" sx={{ p: { xs: 1.25, sm: 2 }, minWidth: 0 }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={1} sx={{ mb: 1.5 }}>
            <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
              <Typography component="h2" variant="h6">Tokens por sistema</Typography>
              {ready && <Chip size="small" variant="outlined" color="primary" label={`${activeCount} ${activeCount === 1 ? "activo" : "activos"}`} />}
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1}>
              <Button variant="outlined" startIcon={<FiHelpCircle />} onClick={() => setHelpOpen(true)}>¿Cómo funciona?</Button>
              <Button variant="contained" startIcon={<FiPlus />} disabled={busy || !ready || !availableSystems.length}
                onClick={() => { setSystem(""); setNotice(""); setError(""); setCreateOpen(true); }}>Nuevo token</Button>
            </Stack>
          </Stack>
          {busy && !ready && <Stack direction="row" gap={1} alignItems="center" role="status"><CircularProgress size={18} /><Typography variant="body2" color="text.secondary">Cargando sistemas…</Typography></Stack>}
          {!ready && !busy && <Button variant="outlined" onClick={() => load()}>Reintentar carga</Button>}
          {ready && (
            <TableContainer>
              <Table size="small" aria-label="Tokens por sistema">
                <TableHead><TableRow>
                  <TableCell>Sistema</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Estado</TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Último uso</TableCell>
                  <TableCell align="right">Acciones</TableCell>
                </TableRow></TableHead>
                <TableBody>
                  {systems.map((item) => {
                    const current = tokens[item.slug];
                    return (
                      <TableRow key={item.slug} hover>
                        <TableCell component="th" scope="row" sx={{ px: { xs: 0.75, sm: 2 }, py: 1 }}>
                          <SystemLabel slug={item.slug} name={item.name} />
                          <Box sx={{ display: { xs: "block", sm: "none" }, mt: 0.75 }}>{statusChip(current)}</Box>
                        </TableCell>
                        <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{statusChip(current)}</TableCell>
                        <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                          {current ? dateLabel(current.last_used_at, "Sin uso registrado") : "—"}
                        </TableCell>
                        <TableCell align="right" sx={{ px: { xs: 0.75, sm: 2 } }}>
                          <Button size="small" variant="outlined" disabled={busy} onClick={() => openOptions(item.slug)} sx={{ whiteSpace: "nowrap" }}
                            aria-label={`${current ? "Opciones" : "Crear token"} de ${systemStyle(item.slug, item.name).name}`}>
                            {current ? "Opciones" : "Crear token"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {!systems.length && <TableRow><TableCell colSpan={4} sx={{ py: 3, color: "text.secondary" }}>No hay sistemas disponibles.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Stack>
      <Dialog open={Boolean(selected) || createOpen} onClose={closeOptions} disableEnforceFocus maxWidth="sm" fullWidth aria-labelledby="token-options-title">
        <DialogTitle id="token-options-title">{createOpen ? "Nuevo token" : token ? "Opciones del token" : "Crear token"}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5} aria-busy={busy}>
            {!createOpen && selected && <SystemLabel slug={selected} name={systems.find((item) => item.slug === selected)?.name} />}
            {error && <Alert severity="error">{error}</Alert>}
            {notice && <Alert severity="success">{notice}</Alert>}
            {busy && <Stack direction="row" spacing={1} alignItems="center" role="status"><CircularProgress size={18} /><Typography variant="body2">Procesando solicitud…</Typography></Stack>}
            {createOpen ? (
              <>
                <Typography variant="body2" color="text.secondary">Selecciona el sistema que quieres conectar.</Typography>
                <TextField select label="Sistema" size="small" value={availableSystems.some(item => item.slug === system) ? system : ""}
                  disabled={busy || !ready} onChange={(event) => setSystem(event.target.value)} fullWidth
                  slotProps={{ select: { MenuProps: { slotProps: { paper: { sx: { maxHeight: 260 } } } } } }}>
                  {availableSystems.map(item => <MenuItem key={item.slug} value={item.slug}>{systemStyle(item.slug, item.name).name}</MenuItem>)}
                </TextField>
                <Button variant="contained" startIcon={<FiPlus />} disabled={busy || !ready || !availableSystems.some(item => item.slug === system)}
                  onClick={() => run("create", system)} sx={{ alignSelf: "flex-start" }}>Crear token</Button>
              </>
            ) : token ? <>
              <Box>{statusChip(token)}</Box>
              <Box><Typography variant="body2">Creado: {dateLabel(token.created_at, "Fecha no disponible")}</Typography><Typography variant="body2" color="text.secondary">Último uso: {dateLabel(token.last_used_at, "Sin uso registrado")}</Typography></Box>
              <TextField label="Token externo" value={visible[selected] ? keys[selected] || "" : "••••••••••••••••••••••••"} fullWidth InputProps={{ readOnly: true }} inputProps={{ style: { fontFamily: "monospace", fontSize: 14 } }} />
              <Stack direction="row" spacing={1}>
                <Button fullWidth variant="outlined" startIcon={visible[selected] ? <FiEyeOff /> : <FiEye />} disabled={busy || !ready} sx={buttonStyle} onClick={() => run("show", selected)}>{visible[selected] ? "Ocultar" : "Mostrar"}</Button>
                <Button fullWidth variant="outlined" startIcon={<FiCopy />} disabled={busy || !ready} sx={buttonStyle} onClick={() => run("copy", selected)}>Copiar</Button>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button fullWidth variant="outlined" startIcon={<FiRefreshCw />} disabled={busy || !ready} sx={buttonStyle} onClick={() => run("regenerate", selected)}>Regenerar token</Button>
                <Button fullWidth color="error" variant="outlined" startIcon={<FiTrash2 />} disabled={busy || !ready} sx={buttonStyle} onClick={() => run("delete", selected)}>Eliminar token</Button>
              </Stack>
            </> : <>
              <Typography variant="body2" color="text.secondary">Crea un token para conectar este sistema.</Typography>
              <Button variant="contained" startIcon={<FiPlus />} disabled={busy || !ready} sx={buttonStyle} onClick={() => run("create", selected)}>Crear token</Button>
            </>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}><Button disabled={busy} sx={buttonStyle} onClick={closeOptions}>Cerrar</Button></DialogActions>
      </Dialog>
      <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} maxWidth="sm" fullWidth aria-labelledby="token-help-title" PaperProps={{ sx: { borderRadius: 4, m: { xs: 1.5, sm: 4 } } }}>
        <DialogTitle id="token-help-title">¿Cómo funcionan tus tokens?</DialogTitle>
        <DialogContent dividers>
          <Typography color="text.secondary" sx={{ mb: 2 }}>Un token es una clave para conectar tu cuenta con otro sistema. Aquí sólo creas y administras esas claves.</Typography>
          <Tabs value={helpTab} onChange={(_, value) => setHelpTab(value)} variant="fullWidth" aria-label="Guía de tokens" sx={{ mb: 3, "& .MuiTab-root": { minWidth: 0, px: 0.5, fontSize: { xs: 12, sm: 14 } } }}>
            {["Crear", "Usar", "Administrar"].map((label, index) => <Tab key={label} label={label} id={`token-help-tab-${index}`} aria-controls={`token-help-panel-${index}`} />)}
          </Tabs>
          <Box role="tabpanel" id={`token-help-panel-${helpTab}`} aria-labelledby={`token-help-tab-${helpTab}`}>
            {helpTab === 0 && <Stack spacing={2}>
              <Typography variant="h6" component="h3">Elige el sistema que quieres conectar</Typography>
              <Typography>Pulsa <strong>Nuevo token</strong>, elige el sistema y confirma con <strong>Crear token</strong>.</Typography>
              <Typography>Puedes tener una clave para cada sistema. Si ya existe una, abre <strong>Opciones</strong> en su fila.</Typography>
            </Stack>}
            {helpTab === 1 && <Stack spacing={2}>
              <Typography variant="h6" component="h3">Copia la clave al otro sistema</Typography>
              <Typography>Abre <strong>Opciones</strong> y pulsa <strong>Copiar</strong>. Pega el token únicamente en la configuración privada del sistema elegido. También puedes usar <strong>Mostrar / Ocultar</strong> para revisarlo.</Typography>
              <Alert severity="info">Los sistemas conectados usan el mismo saldo de tu cuenta y sus operaciones aparecen en tu historial.</Alert>
              <Typography>No publiques tu token ni compartas capturas que lo muestren. No necesitas entregar tu contraseña.</Typography>
            </Stack>}
            {helpTab === 2 && <Stack spacing={2}>
              <Typography variant="h6" component="h3">Conserva el control de cada clave</Typography>
              <Typography><strong>Regenerar:</strong> crea una clave nueva y deja de funcionar la anterior de ese sistema. Actualízala también en el sistema donde la pegaste.</Typography>
              <Typography><strong>Eliminar:</strong> desconecta sólo ese sistema. No elimina tu cuenta ni los tokens de los demás.</Typography>
              <Typography><strong>Sin vencimiento:</strong> tu token funciona hasta que lo regeneres o elimines. La fecha de último uso indica cuándo se utilizó; si aún no hay actividad, verás “Sin uso registrado”.</Typography>
            </Stack>}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}><Button variant="contained" onClick={() => setHelpOpen(false)}>Entendido</Button></DialogActions>
      </Dialog>
    </>
  );
}

export default function Integraciones() {
  const { sessionLoaded, isAuthenticated, user } = useSelector(state => state.user);
  if (!sessionLoaded) return <AppLoading label="Recuperando tu sesión" />;
  if (!isAuthenticated) return <Navigate to="/iniciar-sesion" replace />;
  return <PanelIntegraciones key={user?.id} />;
}

