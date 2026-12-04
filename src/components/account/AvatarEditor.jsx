import React, { useRef, useState } from "react";
import { Alert, Avatar, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import { useStore } from "react-redux";
import axios from "../../axiosConfig";
import { AVATAR_ACCEPT, avatarSrc, readAvatar, validateAvatar } from "./avatar.mjs";

export async function uploadAvatar(endpoint, file, readCurrent) {
  const form = new FormData();
  form.append("avatar", file);
  const { data } = await axios.post(endpoint, form, { headers: { "Content-Type": "multipart/form-data" } });
  const url = readAvatar(data) ?? await readCurrent();
  if (!url) throw new Error("La imagen se subió, pero el servidor no devolvió su URL.");
  return url;
}

export default function AvatarEditor({ name, avatarUrl, endpoint, readCurrent, onChange, onBusy, onSelect, disabled = false }) {
  const input = useRef(null);
  const inFlight = useRef(false);
  const store = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function save(file) {
    if (disabled || inFlight.current) return;
    const token = store.getState().user.token;
    if (!token) return;
    const uploading = file != null;
    if (uploading) {
      const validation = validateAvatar(file);
      if (validation) {
        setMessage({ severity: "error", text: validation });
        return;
      }
    }
    if (onSelect) {
      setMessage(null);
      onSelect(file);
      return;
    }
    inFlight.current = true;
    setMessage(null);
    setBusy(true);
    onBusy?.(true);
    try {
      let url = null;
      if (uploading) {
        url = await uploadAvatar(endpoint, file, async () => store.getState().user.token === token ? readCurrent() : null);
      } else {
        await axios.delete(endpoint);
      }
      if (store.getState().user.token !== token) return;
      onChange(url);
      setMessage({ severity: "success", text: uploading ? "Foto actualizada." : "Foto eliminada." });
    } catch (error) {
      if (store.getState().user.token !== token) return;
      const details = error.response?.data;
      setMessage({ severity: "error", text: details?.errors?.avatar?.[0] || details?.message || error.message || "No se pudo actualizar la foto." });
    } finally {
      inFlight.current = false;
      setBusy(false);
      onBusy?.(false);
    }
  }

  return (
    <Stack spacing={1.25}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "start", sm: "center" }} gap={1.5}>
        <Avatar src={onSelect ? avatarUrl : avatarSrc(avatarUrl)} alt="" sx={{ width: 64, height: 64, bgcolor: "action.selected", color: "primary.main", fontWeight: 800, fontSize: 25 }}>
          {name?.trim().slice(0, 1).toUpperCase() || "?"}
        </Avatar>
        <Box>
          <Typography fontWeight={800}>{name || "Foto de perfil"}</Typography>
          <Typography variant="caption" color="text.secondary">JPG, PNG o WebP de hasta 5 MB.</Typography>
        </Box>
      </Stack>
      <Stack direction="row" flexWrap="wrap" gap={1}>
        <input hidden type="file" ref={input} accept={AVATAR_ACCEPT} aria-label="Seleccionar foto" onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void save(file);
        }} />
        <Button variant="contained" disabled={busy || disabled} onClick={() => input.current?.click()}
          startIcon={busy ? <CircularProgress size={16} /> : <AddPhotoAlternateOutlined />}>
          {avatarUrl ? "Cambiar foto" : "Subir foto"}
        </Button>
        {avatarUrl && <Button disabled={busy || disabled} color="error" onClick={() => save(null)} startIcon={<DeleteOutline />}>Quitar foto</Button>}
      </Stack>
      {message && <Alert severity={message.severity}>{message.text}</Alert>}
    </Stack>
  );
}
