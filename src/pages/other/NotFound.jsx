import React, { useEffect } from "react";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ErrorOutline from "@mui/icons-material/ErrorOutline";
import LinkOffOutlined from "@mui/icons-material/LinkOffOutlined";
import Refresh from "@mui/icons-material/Refresh";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import SEO from "../../components/seo";
import { loadUserFromStorage } from "../../store/slices/userSlice";

export default function NotFound({ systemError = false }) {
  const dispatch = useDispatch();
  const { isAuthenticated, sessionLoaded } = useSelector((state) => state.user);
  const destination = isAuthenticated ? "/inicio" : "/";
  const title = systemError ? "Algo salió mal" : "Página no encontrada";
  const description = systemError
    ? "No pudimos cargar esta pantalla. Puedes reintentar o volver al inicio."
    : "La página que buscas ya no está disponible o la dirección cambió.";
  const StatusIcon = systemError ? ErrorOutline : LinkOffOutlined;

  useEffect(() => {
    if (!sessionLoaded) dispatch(loadUserFromStorage());
  }, [dispatch, sessionLoaded]);

  return (
    <>
      <SEO titleTemplate={title} description={description} noindex />
      <Box component="main" sx={{ minHeight: "100dvh", display: "grid", placeItems: "center", px: 2, py: 4, bgcolor: "background.default" }}>
        <Paper variant="outlined" sx={{ width: "100%", maxWidth: 520, p: { xs: 2.5, sm: 4 } }}>
          <Stack spacing={2}>
            <Box component="svg" role="img" aria-label="TeLoRecargo" viewBox="15 110 482 295"
              sx={{ width: 132, borderRadius: 1, bgcolor: "common.white", p: 0.5 }}>
              <image href="/assets/img/logo3.png" width="512" height="512" />
            </Box>
            <Box sx={{ display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: 2, bgcolor: "action.selected", color: "primary.main" }}>
              <StatusIcon aria-hidden="true" />
            </Box>
            <Box>
              <Typography variant="body2" color="primary.main" fontWeight={800}>{systemError ? "Error del sistema" : "Error 404"}</Typography>
              <Typography component="h1" variant="h4" sx={{ mt: 0.5 }}>{title}</Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>{description}</Typography>
            </Box>
            <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
              <Button component={Link} to={destination} replace disabled={!sessionLoaded} variant="contained" startIcon={<ArrowBack />}>
                {isAuthenticated ? "Volver al inicio" : "Ir a la página principal"}
              </Button>
              {systemError && <Button variant="outlined" startIcon={<Refresh />} onClick={() => window.location.reload()}>Reintentar</Button>}
            </Stack>
          </Stack>
        </Paper>
      </Box>
    </>
  );
}
