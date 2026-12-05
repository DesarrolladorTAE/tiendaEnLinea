import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogTitle,
  Box,
  Stepper,
  Step,
  StepLabel,
  IconButton,
  Divider,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import RecargaForm from "./RecargaForm";
import RecargaStatus from "./RecargaStatus";
import RecargaResultado from "./RecargaResultado";
import RecargaStepIcon from "./RecargaStepIcon";

const ModalCarrier = ({ isOpen, onClose, carrier, productos }) => {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("md"));

  const [etapa, setEtapa] = useState(1);
  const [estadoRecarga, setEstadoRecarga] = useState({
    loading: false,
    error: null,
    data: null,
    errorMeta: null, // ✅ agrega esto
  });

  useEffect(() => {
    if (!isOpen) {
      setEtapa(1);
      setEstadoRecarga({ loading: false, error: null, data: null, errorMeta: null });
    }
  }, [isOpen]);

  const handleStartRecarga = (payload, hacerRecarga) => {
    setEtapa(2);
    setEstadoRecarga({ loading: true, error: null, data: null });

    hacerRecarga(payload)
      .then((res) => {
        const resultadoEstructurado = {
          transaccion: {
            ...res.transaccion,
            referencia: payload.numero,
          },
        };

        setEstadoRecarga({ loading: false, error: null, data: resultadoEstructurado, errorMeta: null });
        setEtapa(3);
      })
      .catch((err) => {
        const status = err?.response?.status;
        const data = err?.response?.data;

        const esBloqueoReciente =
          status === 429 || data?.error === "RECARGA_RECIENTE" || /espera/i.test(data?.message || "");

        setEstadoRecarga({
          loading: false,
          error:
            data?.message ||
            data?.error ||
            (typeof data === "string" ? data : null) ||
            err?.message ||
            "Error desconocido",
          data: null,
          errorMeta: esBloqueoReciente ? data : null, // ✅ AQUÍ SE MANDA a RecargaStatus
        });
      });
  };

  const reset = () => {
    setEtapa(1);
    setEstadoRecarga({ loading: false, error: null, data: null });
  };

  const pasos = ["Datos", "Procesando", "Comprobante"];
  const isPackage = carrier?.Categoria?.toLowerCase() === "paquetes";

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      fullScreen={fullScreen}
      maxWidth="md"
      fullWidth
      scroll="paper"
      aria-labelledby="recharge-dialog-title"
      slotProps={{
        paper: {
          sx: {
            borderRadius: fullScreen ? 0 : undefined,
            border: fullScreen ? 0 : undefined,
            maxHeight: fullScreen ? "100dvh" : "90vh",
            bgcolor: "background.paper",
          },
        },
      }}
    >
      {/* HEADER */}
      <DialogTitle sx={{ p: { xs: 2, md: 2.5 }, bgcolor: "background.paper" }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" gap={1.5} flexWrap="wrap">
          <Box sx={{ minWidth: 0 }}>
            <Box component="span" id="recharge-dialog-title" sx={{ display: "block", fontWeight: 800, color: "text.primary" }}>
              {isPackage ? "Comprar paquete de" : "Enviar recarga a"}{" "}
              <Box component="span" sx={{ color: "primary.main" }}>
                {carrier?.Nombre}
              </Box>
            </Box>
            <Box sx={{ mt: 0.4, color: "text.secondary", fontSize: 13 }}>
              {isPackage ? "Selecciona el paquete y confirma los datos." : "Confirma los datos y envía la recarga."}
            </Box>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {carrier?.Logotipo && <Box
              sx={{
                width: { xs: 88, sm: 110 },
                height: { xs: 44, sm: 50 },
                borderRadius: 2.2,
                border: 1,
                borderColor: "divider",
                bgcolor: "common.white",
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
                px: 1,
              }}
            >
              <Box
                component="img"
                src={carrier?.Logotipo}
                alt=""
                sx={{
                  maxWidth: "92%",
                  maxHeight: "80%",
                  objectFit: "contain",
                  objectPosition: "center",
                  display: "block",
                }}
              />
            </Box>}

            <IconButton
              aria-label="Cerrar recarga"
              onClick={onClose}
              sx={{
                borderRadius: 2,
                border: 1,
                borderColor: "divider",
              }}
            >
              <CloseRoundedIcon />
            </IconButton>
          </Box>
        </Box>

        <Divider sx={{ mt: 2 }} />

        <Box sx={{ pt: 1.8 }}>
          <Stepper
            activeStep={etapa - 1}
            alternativeLabel
            sx={{
              "& .MuiStepLabel-label": {
                fontWeight: 900,
                fontSize: 12.5,
                color: "text.secondary",
              },
              "& .MuiStepLabel-label.Mui-active": { color: "primary.main" },
              "& .MuiStepLabel-label.Mui-completed": { color: "text.primary" },
              "& .MuiStepConnector-line": { borderColor: "divider" },
            }}
          >
            {pasos.map((label, index) => (
              <Step key={index}>
                <StepLabel StepIconComponent={RecargaStepIcon}>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>
      </DialogTitle>

      {/* ✅ CONTENIDO scrolleable */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
          overscrollBehavior: "contain",
          touchAction: "pan-y",
          bgcolor: "background.paper",
        }}
      >
        {etapa === 1 && (
          <RecargaForm
            carrier={carrier}
            productos={productos}
            onNext={handleStartRecarga}
            onCancel={onClose}
          />
        )}

        {etapa === 2 && (
          <RecargaStatus estado={estadoRecarga} onRetry={() => setEtapa(1)} />
        )}

        {etapa === 3 && (
          <RecargaResultado
            resultado={estadoRecarga.data}
            onClose={onClose}
            onReiniciar={reset}
          />
        )}
      </Box>
    </Dialog>
  );
};

export default ModalCarrier;
