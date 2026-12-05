import React, { useMemo } from "react";
import { Box, Typography, Button, CircularProgress } from "@mui/material";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { motion } from "framer-motion";

const RecargaStatus = ({ estado, onRetry }) => {
  // estado puede traer:
  // estado.error -> string (para mostrar)
  // estado.errorMeta -> { tiempo_faltante, puedes_recargar_en, ultima_recarga, referencia, ... } (opcional)
  const meta = estado?.errorMeta || null;

  const errorFinal = useMemo(() => {
    // Si backend mandó error RECARGA_RECIENTE + tiempo faltante
    if (meta?.tiempo_faltante) {
      return `Debes esperar 12 minutos desde la última recarga a este número.\nTiempo faltante: ${meta.tiempo_faltante}`;
    }
    return estado?.error || "";
  }, [estado?.error, meta]);

  return (
    <Box
      sx={{
        px: { xs: 2, md: 4 },
        py: { xs: 3, md: 4 },
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        bgcolor: "background.paper",

        // ✅ centra bien en escritorio (y también móvil)
        flex: 1,
        minHeight: { xs: 260, md: "calc(90vh - 220px)" },
        justifyContent: estado.loading ? "center" : "flex-start",
      }}
    >
      {estado.loading && (
        <motion.div
          style={{ width: "100%" }}  // ✅
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          <CircularProgress size={36} aria-label="Procesando recarga" />

          <Typography sx={{ mt: 2, fontWeight: 950, color: "text.primary" }}>
            Procesando recarga...
          </Typography>
          <Typography sx={{ mt: 0.6, color: "text.secondary", fontWeight: 800 }}>
            No cierres esta ventana.
          </Typography>
        </motion.div>
      )}

      {!estado.loading && estado.error && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          <ErrorOutlineIcon sx={{ fontSize: 76, color: "error.main" }} />
          <Typography sx={{ mt: 1, fontWeight: 950, color: "error.main", fontSize: 16 }}>
            Ocurrió un error
          </Typography>

          <Typography
            sx={{
              mt: 1,
              maxWidth: 520,
              whiteSpace: "pre-line",
              color: "text.secondary",
              fontWeight: 800,
            }}
          >
            {errorFinal}
          </Typography>

          <Button
            onClick={onRetry}
            variant="outlined"
            color="error"
            sx={{ mt: 2.4 }}
          >
            Volver a intentar
          </Button>
        </motion.div>
      )}

      {!estado.loading && estado.data && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          <CheckCircleOutlineIcon sx={{ fontSize: 76, color: "success.main" }} />
          <Typography sx={{ mt: 1, fontWeight: 950, color: "success.main", fontSize: 16 }}>
            ¡Recarga exitosa!
          </Typography>
          <Typography sx={{ mt: 0.6, color: "text.secondary", fontWeight: 800 }}>
            Preparando tu comprobante.
          </Typography>
        </motion.div>
      )}
    </Box>
  );
};

export default RecargaStatus;
