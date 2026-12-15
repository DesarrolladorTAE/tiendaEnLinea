import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  CircularProgress,
  Stack,
  Chip,
  Divider,
} from "@mui/material";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import { NumericFormat } from "react-number-format";
import { horarioSaldo } from "../../utils/horarioSaldo.mjs";
import { motion } from "framer-motion";

const RecargaForm = ({ submitting, onSubmit, receiptFile, setReceiptFile, cerrado, mostrarCierre }) => {
  const { control, handleSubmit, reset, watch } = useForm({
    defaultValues: { amount: "" },
  });

  const amountVal = watch("amount");
  const [{ abierto, proxima }, setHorario] = useState(horarioSaldo);
  useEffect(() => {
    const actualizar = () => setHorario(horarioSaldo());
    const timer = setInterval(actualizar, 10000);
    window.addEventListener("focus", actualizar);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", actualizar);
    };
  }, []);

  const handleFormSubmit = (data) => onSubmit(data, reset);

  if (cerrado) return (
    <Paper component="section" variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Typography component="h2" variant="subtitle1" fontWeight={800}>Solicitud de recarga</Typography>
        <Typography color="text.secondary">Las solicitudes de saldo están en pausa hasta el 28 de diciembre.</Typography>
        <Button variant="contained" onClick={mostrarCierre}>Enviar solicitud</Button>
      </Stack>
    </Paper>
  );

  return (
    <Paper component="section" variant="outlined" sx={{ minWidth: 0, p: { xs: 1.5, sm: 2 } }}>
      <Box>
        <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={1}>
          <Typography component="h2" variant="subtitle1" fontWeight={800}>
            Solicitud de recarga
          </Typography>

          <Chip
            icon={abierto ? <CheckCircleRoundedIcon /> : <WarningAmberRoundedIcon />}
            label={abierto ? "En horario" : "Fuera de horario"}
            sx={{
              fontWeight: 800,
              background: abierto
                ? "rgba(46, 204, 113, 0.12)"
                : "rgba(255, 193, 7, 0.16)",
              border: 1, borderColor: "divider",
              "& .MuiChip-icon": { color: "text.primary" },
            }}
          />
        </Stack>

        {/* Horario */}
        <Box
          sx={{
            p: 1.6,
            borderRadius: 2.4,
            bgcolor: "background.default",
            border: 1, borderColor: "divider",
            mb: 2,
          }}
        >
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <AccessTimeRoundedIcon sx={{ color: "primary.main", mt: "2px" }} />
            <Box>
              <Typography sx={{ color: "text.primary", fontWeight: 800 }}>
                Horarios de atención (Ciudad de México)
              </Typography>
              <Typography sx={{ color: "text.primary" }}>
                • Lunes a viernes: <b>8:00 am – 5:00 pm</b>
                <br />
                • Sábado: <b>8:30 am – 2:00 pm</b>
                <br />
                • Domingo: <b>descanso</b>
              </Typography>
              <Typography sx={{ color: "text.secondary", mt: 0.8 }}>
                Las solicitudes enviadas fuera de horario quedan pendientes de validación.
                {!cerrado && proxima && <><br />Próxima atención estimada: <b>{proxima}</b></>}
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Divider sx={{ borderColor: "divider", mb: 2 }} />

        <Box
          component="form"
          onSubmit={handleSubmit(handleFormSubmit)}
          encType="multipart/form-data"
          sx={{ display: "flex", flexDirection: "column", gap: 2 }}
        >
          {/* Monto */}
          <Controller
            name="amount"
            control={control}
            rules={{ required: "Ingresa un monto" }}
            render={({ field: { onChange, onBlur, value }, fieldState }) => (
              <NumericFormat
                value={value}
                onValueChange={({ value: v }) => onChange(v)}
                thousandSeparator=","
                prefix="$"
                suffix=" MXN"
                customInput={TextField}
                label="Monto a recargar"
                onBlur={onBlur}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                fullWidth
                size="small"
              />
            )}
          />

          {/* Upload PRO */}
          <Box
            sx={{
              p: 1.6,
              borderRadius: 2.4,
              bgcolor: "action.hover",
              border: 1, borderStyle: "dashed", borderColor: "divider",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "stretch", sm: "center" }}
              justifyContent="space-between"
              gap={1.2}
            >
              <Box>
                <Typography sx={{ color: "text.primary", fontWeight: 800 }}>
                  Comprobante (opcional)
                </Typography>
                <Typography sx={{ color: "text.secondary" }}>
                  Acepta imagen o PDF.
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
                <Button
                  component="label"
                  variant="contained"
                  startIcon={<UploadFileRoundedIcon />}
                  sx={{
                    textTransform: "none",
                    fontWeight: 800,
                    borderRadius: 2.2,
                    py: 1.1,
                    px: 2.2,
                  }}
                >
                  Subir archivo
                  <input
                    hidden
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  />
                </Button>

                {receiptFile && (
                  <Button
                    variant="outlined"
                    startIcon={<DeleteOutlineRoundedIcon />}
                    onClick={() => setReceiptFile(null)}
                    sx={{
                      textTransform: "none",
                      fontWeight: 800,
                      borderRadius: 2.2,
                      py: 1.1,
                      px: 2.2,
                      color: "text.primary",
                      borderColor: "divider",
                      bgcolor: "action.hover",
                      "&:hover": { bgcolor: "action.hover" },
                    }}
                  >
                    Quitar
                  </Button>
                )}
              </Stack>
            </Stack>

            {receiptFile && (
              <Box mt={1.6}>
                <Typography sx={{ color: "text.primary" }}>
                  Archivo seleccionado: <b>{receiptFile.name}</b>
                </Typography>

                {receiptFile.type?.startsWith("image/") && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Box
                      sx={{
                        mt: 1.2,
                        borderRadius: 2.2,
                        overflow: "hidden",
                        border: 1, borderColor: "divider",
                        bgcolor: "action.hover",
                      }}
                    >
                      <img
                        src={URL.createObjectURL(receiptFile)}
                        alt="Vista previa"
                        style={{
                          width: "100%",
                          display: "block",
                          maxHeight: 240,
                          objectFit: "cover",
                        }}
                      />
                    </Box>
                  </motion.div>
                )}
              </Box>
            )}
          </Box>

          {/* Botón enviar */}
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || !amountVal}
            sx={{
              mt: 0.5,
              textTransform: "none",
              fontWeight: 800,
              borderRadius: 2.4,
              py: 1.4,
            }}
          >
            {submitting ? <CircularProgress size={24} /> : "🚀 Enviar solicitud"}
          </Button>
        </Box>
      </Box>
    </Paper>
  );
};

export default RecargaForm;
