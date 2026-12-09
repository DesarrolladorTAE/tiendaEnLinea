import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CampaignOutlined from "@mui/icons-material/CampaignOutlined";
import AdminPanelSettingsOutlined from "@mui/icons-material/AdminPanelSettingsOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import { avisosActivos, listaAvisos } from "../../services/avisos";

const POLL_MS = 60_000;
const storageKey = (id) => `tlr:aviso:${id}:ultima-aparicion`;

function ultimaAparicion(id) {
  try {
    return Number(localStorage.getItem(storageKey(id))) || 0;
  } catch {
    return 0;
  }
}

export default function AvisosDialog({ admin, pos, bloqueado }) {
  const [avisos, setAvisos] = useState([]);
  const visibles = useRef(new Map());
  const unaVez = useRef(new Set());
  const ultimos = useRef(new Map());

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    let expiration;

    function actualizarModal() {
      clearTimeout(expiration);
      const ahora = Date.now();
      for (const [id, aviso] of visibles.current) {
        if (Date.parse(aviso.termina_en) <= ahora) visibles.current.delete(id);
      }
      setAvisos([...visibles.current.values()]);
      const termina = Math.min(...[...visibles.current.values()].map((aviso) => Date.parse(aviso.termina_en)));
      if (Number.isFinite(termina)) expiration = setTimeout(actualizarModal, Math.min(termina - ahora, POLL_MS));
    }

    async function consultar() {
      let proxima = Date.now() + POLL_MS;
      try {
        const { data } = await avisosActivos(controller.signal);
        if (controller.signal.aborted) return;
        const ahora = Date.now();
        proxima = ahora + POLL_MS;
        const activos = listaAvisos(data).filter((aviso) =>
          aviso.id != null && aviso.activo !== false &&
          Date.parse(aviso.inicia_en) <= ahora && Date.parse(aviso.termina_en) > ahora
        );
        const ids = new Set(activos.map((aviso) => aviso.id));
        for (const id of visibles.current.keys()) {
          if (!ids.has(id) || bloqueado) visibles.current.delete(id);
        }
        for (const aviso of activos) {
          const { id } = aviso;
          const intervalo = Number(aviso.intervalo_minutos) * POLL_MS;
          if (bloqueado || !Number.isFinite(intervalo) || intervalo < 0) continue;
          if (visibles.current.has(id)) {
            visibles.current.set(id, aviso);
            continue;
          }
          if (intervalo === 0) {
            if (unaVez.current.has(id)) continue;
            unaVez.current.add(id);
          } else {
            const vence = Math.max(ultimos.current.get(id) ?? 0, ultimaAparicion(id)) + intervalo;
            if (vence > ahora) {
              if (vence < Date.parse(aviso.termina_en)) proxima = Math.min(proxima, vence);
              continue;
            }
            ultimos.current.set(id, ahora);
            try {
              localStorage.setItem(storageKey(id), String(ahora));
            } catch {
              // La sesión conserva la frecuencia cuando el almacenamiento no está disponible.
            }
            proxima = Math.min(proxima, ahora + intervalo);
          }
          visibles.current.set(id, aviso);
        }
        actualizarModal();
      } catch (error) {
        if (error.response?.status === 401) return;
      }
      if (!controller.signal.aborted) timer = setTimeout(consultar, Math.max(1000, proxima - Date.now()));
    }

    actualizarModal();
    consultar();
    return () => {
      controller.abort();
      clearTimeout(timer);
      clearTimeout(expiration);
    };
  }, [bloqueado]);

  function cerrar() {
    visibles.current.clear();
    setAvisos([]);
  }

  const Icon = admin ? AdminPanelSettingsOutlined : pos ? StorefrontOutlined : CampaignOutlined;

  return (
    <Dialog
      open={!bloqueado && avisos.length > 0}
      onClose={cerrar}
      fullWidth
      maxWidth="xs"
      aria-labelledby="avisos-generales-titulo"
      slotProps={{ paper: { sx: (theme) => ({
        "--aviso-acento": admin ? (theme.palette.mode === "dark" ? "#c4b5fd" : "#5b42a6") : theme.palette.primary.main,
        borderRadius: 3,
        borderTop: "4px solid var(--aviso-acento)",
      }) } }}
    >
      <DialogTitle id="avisos-generales-titulo">
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={(theme) => ({
            display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: 2,
            color: "var(--aviso-acento)",
            bgcolor: alpha(admin ? "#8b5cf6" : theme.palette.primary.main, 0.13),
          })}><Icon aria-hidden="true" /></Box>
          {avisos.length === 1 ? "Aviso general" : "Avisos generales"}
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1.5}>
          {avisos.map(({ id, mensaje }) => (
            <Typography key={id} component="div" sx={{
              p: 1.75, border: 1, borderColor: "divider", borderRadius: 2,
              bgcolor: "background.default", whiteSpace: "pre-wrap", overflowWrap: "anywhere",
            }}>{mensaje}</Typography>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={cerrar} autoFocus>Entendido</Button>
      </DialogActions>
    </Dialog>
  );
}
