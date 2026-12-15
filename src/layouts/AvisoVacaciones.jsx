import React, { useState } from "react";
import { Box, ButtonBase, Dialog, DialogTitle, IconButton, Paper, Stack, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

const cartel = "/assets/img/vacaciones-2026.png";

export default function AvisoVacaciones({ cerrado }) {
  const [ampliado, setAmpliado] = useState(false);
  return (
    <Paper component="aside" variant="outlined" sx={{ p: 2, color: "text.primary", bgcolor: "background.paper" }}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems="center" spacing={2}>
        <ButtonBase aria-label="Ampliar cartel de vacaciones" onClick={() => setAmpliado(true)}
          sx={{ flexShrink: 0, borderRadius: 2, overflow: "hidden", cursor: "zoom-in" }}>
          <Box component="img" src={cartel} alt="Vacaciones del 21 al 26 de diciembre de 2026"
            sx={{ width: { xs: 180, sm: 150 }, aspectRatio: "1" }} />
        </ButtonBase>
        <Stack spacing={0.75}>
          <Typography component="h2" variant="h6" fontWeight={800}>🎄 ¡Activamos el modo vacaciones!</Typography>
          <Typography>
            {cerrado
              ? "El soporte humano y las solicitudes de recarga de saldo están en pausa."
              : "A partir del 21 de diciembre pausaremos el soporte humano y las solicitudes de recarga de saldo. Solicita tu saldo antes del 21."}
          </Typography>
          <Typography fontWeight={700}>Ambos servicios vuelven el 28 de diciembre de 2026.</Typography>
          <Typography variant="body2" color="text.secondary">
            Puedes seguir vendiendo recargas y paquetes con tu saldo disponible, facturar y consultar tu historial.
          </Typography>
        </Stack>
      </Stack>
      <Dialog open={ampliado} onClose={() => setAmpliado(false)} aria-labelledby="cartel-titulo" maxWidth="md">
        <DialogTitle id="cartel-titulo" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 1 }}>
          Vacaciones 2026
          <IconButton aria-label="Cerrar cartel" onClick={() => setAmpliado(false)}><CloseIcon /></IconButton>
        </DialogTitle>
        <Box component="img" src={cartel} alt="Vacaciones del 21 al 26 de diciembre. Regresamos el 28 de diciembre de 2026."
          sx={{ width: "100%", maxHeight: "calc(100dvh - 130px)", objectFit: "contain" }} />
      </Dialog>
    </Paper>
  );
}
