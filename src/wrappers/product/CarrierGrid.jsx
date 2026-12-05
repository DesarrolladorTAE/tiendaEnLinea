import React, { useEffect, useRef, useState } from "react";
import {
  Box, Button, Card, CardActionArea, CircularProgress, Dialog, DialogActions,
  DialogContent, DialogContentText, DialogTitle, Stack, Typography,
} from "@mui/material";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import PhoneAndroidOutlined from "@mui/icons-material/PhoneAndroidOutlined";
import ModalCarrier from "./ModalCarrier";
import axios from "../../axiosConfig";

export default function CarrierGrid({ carriers = [] }) {
  const [catalog, setCatalog] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loadingCarrier, setLoadingCarrier] = useState(null);
  const [error, setError] = useState("");
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  async function openCarrier(carrier) {
    if (request.current) return;

    const controller = new AbortController();
    request.current = controller;
    setLoadingCarrier(carrier);
    try {
      const { data } = await axios.get(`/producto?carrier=${encodeURIComponent(carrier.Nombre)}`, {
        signal: controller.signal,
        viewLoading: false,
      });
      if (!controller.signal.aborted) {
        setCatalog({ carrier, products: Array.isArray(data) ? data : [] });
        setIsModalOpen(true);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        const data = err.response?.data;
        const message = [data?.message, data?.error, data, err.message]
          .find(value => typeof value === "string" && value.trim());
        setError(message || "No se pudieron cargar los productos.");
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setLoadingCarrier(null);
    }
  }

  return (
    <>
      <Box component="ul" aria-label="Compañías disponibles" sx={{
        display: "grid", gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: "repeat(3, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        },
        gap: { xs: 1, sm: 1.5 }, p: 0, m: 0, listStyle: "none",
      }}>
        {carriers.map((carrier, index) => {
          const loading = loadingCarrier === carrier;

          return (
            <Card component="li" variant="outlined" key={carrier.Nombre || index} sx={{
              minWidth: 0, display: "flex", bgcolor: "background.paper", color: "text.primary",
              "&:focus-within, &:hover": { borderColor: "primary.main" },
            }}>
              <CardActionArea
                onClick={() => openCarrier(carrier)}
                aria-busy={loading || undefined}
                aria-disabled={Boolean(loadingCarrier)}
                sx={{
                  p: 1.25, minWidth: 0, color: "inherit",
                  "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 },
                }}
              >
                <Stack spacing={1} alignItems="stretch">
                  <Box sx={{
                    display: "grid", placeItems: "center", height: 70, px: 1,
                    borderRadius: 2, bgcolor: carrier.Logotipo ? "common.white" : "action.selected",
                  }}>
                    {carrier.Logotipo ? (
                      <Box component="img" src={carrier.Logotipo} alt="" loading="lazy" draggable={false}
                        sx={{ width: "100%", height: 54, objectFit: "contain" }} />
                    ) : <PhoneAndroidOutlined color="primary" />}
                  </Box>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={0.5}>
                    <Typography component="span" variant="body2" color="text.primary"
                      sx={{ fontWeight: 800, overflowWrap: "anywhere" }}>
                      {carrier.Nombre}
                    </Typography>
                    {loading ? <CircularProgress size={16} aria-label="Cargando productos" /> :
                      <ArrowForwardRounded sx={{ flexShrink: 0, fontSize: 18, color: "primary.main" }} />}
                  </Stack>
                </Stack>
              </CardActionArea>
            </Card>
          );
        })}
      </Box>

      {catalog && (
        <ModalCarrier isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}
          carrier={catalog.carrier} productos={catalog.products} />
      )}

      <Dialog open={Boolean(error)} onClose={() => setError("")} fullWidth maxWidth="xs"
        aria-labelledby="carrier-error-title" aria-describedby="carrier-error-detail">
        <DialogTitle id="carrier-error-title">No se pudieron cargar los productos</DialogTitle>
        <DialogContent>
          <DialogContentText id="carrier-error-detail">{error}</DialogContentText>
        </DialogContent>
        <DialogActions><Button onClick={() => setError("")}>Cerrar</Button></DialogActions>
      </Dialog>
    </>
  );
}
