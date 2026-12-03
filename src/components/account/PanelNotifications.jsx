import React, { useState } from "react";
import { Alert, Badge, Box, Button, IconButton, Popover, Tooltip, Typography } from "@mui/material";
import { DeleteOutline, NotificationsNone } from "@mui/icons-material";
import { useDispatch, useSelector, useStore } from "react-redux";
import axios from "../../axiosConfig";
import { removeNotificacion } from "../../store/slices/userSlice";

export default function PanelNotifications() {
  const { token, notificaciones } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const store = useStore();
  const [anchor, setAnchor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove(id) {
    setBusy(true);
    setError("");
    const ids = id == null ? notificaciones.map((item) => item.id) : [id];
    try {
      await axios.delete(id == null ? "/mis-notificaciones/vaciar" : `/mis-notificaciones/${id}`);
      if (store.getState().user.token === token) {
        ids.forEach((itemId) => dispatch(removeNotificacion(itemId)));
      }
    } catch {
      setError("No se pudieron eliminar las notificaciones. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Tooltip title="Notificaciones">
        <IconButton aria-label={`Notificaciones (${notificaciones.length})`} onClick={(event) => setAnchor(event.currentTarget)}>
          <Badge badgeContent={notificaciones.length} color="error"><NotificationsNone /></Badge>
        </IconButton>
      </Tooltip>
      <Popover
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { width: 360, maxWidth: "calc(100vw - 24px)", p: 2 } } }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography component="h2" variant="h6">Notificaciones</Typography>
          {notificaciones.length > 0 && <Button size="small" disabled={busy} onClick={() => remove()}>Vaciar</Button>}
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        {notificaciones.length === 0 && <Typography color="text.secondary">No tienes notificaciones.</Typography>}
        {notificaciones.map((item) => (
          <Box key={item.id} sx={{ display: "flex", alignItems: "center", gap: 1, py: 1, borderTop: 1, borderColor: "divider" }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2">{item.mensaje}</Typography>
              {item.created_at && <Typography variant="caption" color="text.secondary">{new Date(item.created_at).toLocaleString("es-MX")}</Typography>}
            </Box>
            <Tooltip title="Quitar notificación">
              <span><IconButton size="small" aria-label="Quitar notificación" disabled={busy} onClick={() => remove(item.id)}><DeleteOutline /></IconButton></span>
            </Tooltip>
          </Box>
        ))}
      </Popover>
    </>
  );
}
