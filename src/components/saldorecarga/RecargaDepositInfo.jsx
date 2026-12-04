import React, { useMemo, useState } from "react";
import {
  Paper,
  Typography,
  Box,
  Button,
  Stack,
  Fade,
  Tabs,
  Tab,
  Chip,
  IconButton,
  Tooltip,
  Divider,
} from "@mui/material";
import {
  ChevronLeft,
  ChevronRight,
  ContentCopyRounded,
  InfoRounded,
} from "@mui/icons-material";
import Swal from "../../layouts/panelAlert";
import { motion } from "framer-motion";

const RecargaDepositInfo = ({ bancos, referencia }) => {
  const [selected, setSelected] = useState(0);
  const banco = bancos[selected];

  const textToCopy = useMemo(() => {
    return `
${banco.bank}
Número de Cuenta: ${banco.accountNumber}
CLABE: ${banco.clabe}
${banco.oxxo ? `Depósito OXXO: ${banco.oxxo}\n` : ""}Beneficiario: ${banco.beneficiary}
Referencia: ${referencia}`.trim();
  }, [banco, referencia]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(textToCopy);
    Swal.fire({
      icon: "success",
      title: "✅ Datos copiados",
      text: "Incluye cuenta, CLABE y referencia.",
      timer: 1600,
      showConfirmButton: false,
    });
  };

  const handlePrev = () => setSelected((s) => (s - 1 + bancos.length) % bancos.length);
  const handleNext = () => setSelected((s) => (s + 1) % bancos.length);
  const handleTab = (_e, val) => setSelected(val);

  return (
    <Paper component="section" variant="outlined" sx={{ minWidth: 0, p: { xs: 1.5, sm: 2 } }}>
      <Box>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.2}>
          <Typography component="h2" variant="subtitle1" fontWeight={800}>
            Datos de depósito / transferencia
          </Typography>

          {bancos.length > 1 ? (
            <Stack direction="row" gap={0.5}>
              <Tooltip title="Anterior">
                <IconButton onClick={handlePrev} size="small">
                  <ChevronLeft />
                </IconButton>
              </Tooltip>
              <Tooltip title="Siguiente">
                <IconButton onClick={handleNext} size="small">
                  <ChevronRight />
                </IconButton>
              </Tooltip>
            </Stack>
          ) : (
            <Chip
              label="1 banco"
              sx={{
                fontWeight: 800,
                bgcolor: "action.hover",
                border: 1, borderColor: "divider",
              }}
            />
          )}
        </Stack>

        <Tabs
          value={selected}
          onChange={handleTab}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            mb: 1.2,
            "& .MuiTabs-indicator": {
              height: 3,
              bgcolor: "primary.main",
              borderRadius: 999,
            },
            "& .MuiTab-root": {
              minHeight: 56,
              px: 1.25,
              opacity: 0.85,
            },
            "& .Mui-selected": { opacity: 1 },
          }}
        >
          {bancos.map((b, idx) => (
            <Tab
              key={b.bank}
              value={idx}
              icon={
                <img
                  src={b.logo}
                  alt={b.bank}
                  style={{
                    height: 46,
                    width: 120,
                    objectFit: "contain",
                    filter: selected === idx ? "none" : "grayscale(1) opacity(.60)",
                    transition: "filter .2s ease",
                  }}
                />
              }
              aria-label={b.bank}
            />
          ))}
        </Tabs>

        <Divider sx={{ borderColor: "divider", mb: 2 }} />

        <Fade in timeout={240} key={selected}>
          <Box>
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
            >
              <Box
                sx={{
                  p: { xs: 2, sm: 2.4 },
                  borderRadius: 3,
                  bgcolor: "background.default",
                  border: 1, borderColor: "divider",
                }}
              >
                <Stack direction="row" spacing={1} flexWrap="wrap" mb={1.2}>
                  <Chip
                    label={banco.bank}
                    sx={{
                      color: "text.primary",
                      fontWeight: 800,
                      bgcolor: "background.paper",
                      border: 1, borderColor: "divider",
                    }}
                  />
                  <Chip
                    label={`Referencia: ${referencia}`}
                    sx={{
                      color: "text.primary",
                      fontWeight: 800,
                      bgcolor: "background.paper",
                      border: 1, borderColor: "divider",
                    }}
                  />
                </Stack>

                <Stack spacing={0.85}>
                  <Typography sx={{ color: "text.primary" }}>
                    🆔 <b>Cuenta:</b> {banco.accountNumber}
                  </Typography>
                  <Typography sx={{ color: "text.primary" }}>
                    🔗 <b>CLABE:</b> {banco.clabe}
                  </Typography>
                  {banco.oxxo && (
                    <Typography sx={{ color: "text.primary" }}>
                      🏪 <b>Depósito OXXO:</b> {banco.oxxo}
                    </Typography>
                  )}
                  <Typography sx={{ color: "text.primary" }}>
                    👤 <b>Beneficiario:</b> {banco.beneficiary}
                  </Typography>

                  <Box
                    sx={{
                      mt: 1.3,
                      p: 1.2,
                      borderRadius: 2,
                      bgcolor: "background.paper",
                      border: 1, borderColor: "divider",
                      display: "flex",
                      gap: 1,
                      alignItems: "center",
                    }}
                  >
                    <InfoRounded sx={{ fontSize: 20, color: "primary.main" }} />
                    <Typography sx={{ color: "text.primary", fontWeight: 800 }}>
                      Usa la <b>referencia</b> como concepto al depositar/transferir.
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </motion.div>

            <Stack direction={{ xs: "column", sm: "row" }} gap={1.2} mt={2}>
              <Button
                variant="contained"
                onClick={handleCopy}
                startIcon={<ContentCopyRounded />}
                sx={{
                  textTransform: "none",
                  fontWeight: 800,
                  borderRadius: 2.2,
                  py: 1.2,
                  flex: 1,
                  "&:hover": {
                    filter: "brightness(1.03)",
                    transform: "translateY(-1px)",
                  },
                }}
              >
                Copiar datos (con referencia)
              </Button>

              <Button
                variant="outlined"
                onClick={() =>
                  Swal.fire({
                    icon: "info",
                    title: "Referencia",
                    text: referencia,
                    confirmButtonText: "Listo",
                  })
                }
                sx={{
                  textTransform: "none",
                  fontWeight: 800,
                  borderRadius: 2.2,
                  py: 1.2,
                  flex: 1,
                  color: "text.primary",
                  borderColor: "divider",
                  bgcolor: "action.hover",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                Ver referencia
              </Button>
            </Stack>
          </Box>
        </Fade>
      </Box>
    </Paper>
  );
};

export default RecargaDepositInfo;