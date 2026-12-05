import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Snackbar,
  Alert,
  Paper,
  Divider,
  Chip,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import PrintIcon from "@mui/icons-material/Print";
import SmsIcon from "@mui/icons-material/Sms";
import GetAppIcon from "@mui/icons-material/GetApp";
import ReplayIcon from "@mui/icons-material/Replay";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import axios from "../../axiosConfig";

const getApiErrorMessage = (err) => {
  const data = err?.response?.data;
  if (typeof data === "string") return data;
  if (data?.errors && typeof data.errors === "object") {
    const msgs = Object.values(data.errors).flat().filter(Boolean);
    if (msgs.length) return msgs.join("\n");
  }
  return data?.message || data?.error || err?.message || "Ocurrió un error inesperado.";
};

const RecargaResultado = ({ resultado, onClose, onReiniciar }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const transID = resultado?.transaccion?.transID || "—";
  const numero = resultado?.transaccion?.referencia || "";
  const recargaId = resultado?.transaccion?.id;

  const [modalOpen, setModalOpen] = useState(false);
  const [telefono, setTelefono] = useState("");
  const [loadingSend, setLoadingSend] = useState(false);
  const [loadingTicket, setLoadingTicket] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const [modalVistaPrevia, setModalVistaPrevia] = useState(false);
  const [ticketBlobUrl, setTicketBlobUrl] = useState("");
  const iframeRef = useRef(null);

  const closeSnack = () => setSnackbar((p) => ({ ...p, open: false }));

  const safeRecargaId = useMemo(() => {
    return recargaId ?? null;
  }, [recargaId]);

  // ✅ Limpieza de URL blob para evitar memory leaks
  useEffect(() => {
    return () => {
      if (ticketBlobUrl) URL.revokeObjectURL(ticketBlobUrl);
    };
  }, [ticketBlobUrl]);

  const openPreviewWithTicket = async () => {
    if (!safeRecargaId) {
      setSnackbar({ open: true, message: "No se encontró el ID de la recarga.", severity: "error" });
      return;
    }

    try {
      setLoadingTicket(true);

      const response = await axios.get(`/descargar-ticket/${safeRecargaId}`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "application/pdf" });

      if (ticketBlobUrl) URL.revokeObjectURL(ticketBlobUrl);
      const url = URL.createObjectURL(blob);

      setTicketBlobUrl(url);
      setModalVistaPrevia(true);
    } catch (err) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err) || "Error cargando ticket",
        severity: "error",
      });
    } finally {
      setLoadingTicket(false);
    }
  };

  const enviarTicket = async (numeroDestino) => {
    if (!safeRecargaId) {
      setSnackbar({ open: true, message: "No se encontró el ID de la recarga.", severity: "error" });
      return;
    }

    const clean = String(numeroDestino || "").replace(/\D/g, "").slice(0, 10);

    if (!clean.match(/^\d{10}$/)) {
      setSnackbar({ open: true, message: "Número inválido (10 dígitos)", severity: "error" });
      return;
    }

    setLoadingSend(true);
    try {
      const { data } = await axios.post(`/recargas/${safeRecargaId}/enviar-ticket`, {
        telefono: clean,
      });

      if (data?.success) {
        setSnackbar({
          open: true,
          message: `Ticket enviado por WhatsApp ✅ (${clean})`,
          severity: "success",
        });
      } else {
        setSnackbar({
          open: true,
          message: data?.message || "No se pudo enviar el ticket",
          severity: "error",
        });
      }
    } catch (err) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err) || "Error al enviar ticket",
        severity: "error",
      });
    } finally {
      setLoadingSend(false);
      setModalOpen(false);
    }
  };

  const descargarTicket = async () => {
    if (!safeRecargaId) {
      setSnackbar({ open: true, message: "No se encontró el ID de la recarga.", severity: "error" });
      return;
    }

    try {
      setLoadingTicket(true);

      const response = await axios.get(`/descargar-ticket/${safeRecargaId}`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `ticket-${safeRecargaId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setSnackbar({ open: true, message: "Ticket descargado ✅", severity: "success" });
    } catch (err) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err) || "Error al descargar",
        severity: "error",
      });
    } finally {
      setLoadingTicket(false);
    }
  };

  const printPreview = () => {
    try {
      iframeRef.current?.contentWindow?.print?.();
    } catch {
      setSnackbar({ open: true, message: "No se pudo imprimir la vista previa.", severity: "error" });
    }
  };

  const closePreview = () => {
    setModalVistaPrevia(false);
  };

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, bgcolor: "background.paper" }}>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, bgcolor: "background.default" }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }}
            justifyContent="space-between" gap={1}>
            <Box>
              <Typography component="h3" variant="h6" color="text.primary">¡Recarga exitosa!</Typography>
              <Typography variant="body2" color="text.secondary">
                Tu ticket está disponible para imprimir, descargar o enviar por WhatsApp.
              </Typography>
            </Box>
            <Chip label="Completado" color="success" variant="outlined" />
          </Stack>
          <Divider />
          <Box component="dl" sx={{
            display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1, m: 0,
          }}>
            {[["ID transacción", transID], ["Número recargado", numero || "—"]].map(([label, value]) => (
              <Paper key={label} variant="outlined" sx={{ p: 1.5 }}>
                <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
                <Typography component="dd" color="text.primary" fontWeight={800} sx={{ m: 0, overflowWrap: "anywhere" }}>
                  {value}
                </Typography>
              </Paper>
            ))}
          </Box>
          <Box sx={{
            display: "grid", gap: 1,
            gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" },
          }}>
            <Button variant="outlined" onClick={openPreviewWithTicket} disabled={loadingTicket}
              startIcon={loadingTicket ? <CircularProgress size={16} color="inherit" /> : <PrintIcon />}>
              Imprimir
            </Button>
            <Button variant="outlined" onClick={descargarTicket} disabled={loadingTicket}
              startIcon={loadingTicket ? <CircularProgress size={16} color="inherit" /> : <GetAppIcon />}>
              Descargar
            </Button>
            <Button variant="outlined" onClick={() => setModalOpen(true)} startIcon={<SmsIcon />}>
              Otro número
            </Button>
            <Button variant="contained" onClick={() => enviarTicket(numero)} disabled={loadingSend || !numero}
              startIcon={loadingSend ? <CircularProgress size={16} color="inherit" /> : <WhatsAppIcon />}>
              Enviar al recargado
            </Button>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={1}>
            <Button variant="outlined" onClick={onClose}>Salir</Button>
            <Button onClick={onReiniciar} startIcon={<ReplayIcon />}>Hacer otra recarga</Button>
          </Stack>
        </Stack>
      </Paper>

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="xs"
        aria-labelledby="recharge-whatsapp-title">
        <DialogTitle id="recharge-whatsapp-title">Enviar a otro número</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth margin="dense" label="Teléfono (10 dígitos)" type="tel" value={telefono}
            onChange={(event) => setTelefono(event.target.value.replace(/\D/g, "").slice(0, 10))}
            slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button onClick={() => enviarTicket(telefono)} variant="contained" disabled={loadingSend || telefono.length !== 10}
            startIcon={loadingSend ? <CircularProgress size={16} color="inherit" /> : <WhatsAppIcon />}>
            Enviar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={modalVistaPrevia} onClose={closePreview} maxWidth="md" fullWidth fullScreen={isMobile}
        aria-labelledby="recharge-ticket-title">
        <DialogTitle id="recharge-ticket-title">Vista previa del ticket</DialogTitle>
        <DialogContent dividers sx={{ p: 0, bgcolor: "background.default" }}>
          {ticketBlobUrl ? (
            <Box component="iframe" ref={iframeRef} src={ticketBlobUrl} title="Vista previa del ticket"
              sx={{ width: "100%", height: { xs: "100%", sm: "min(62dvh, 620px)" }, border: 0, display: "block" }} />
          ) : (
            <Typography color="text.secondary" sx={{ p: 3 }}>No hay ticket para mostrar.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closePreview}>Cerrar</Button>
          <Button onClick={printPreview} variant="contained" startIcon={<PrintIcon />}>Imprimir</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={closeSnack}>
        <Alert onClose={closeSnack} severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default RecargaResultado;
