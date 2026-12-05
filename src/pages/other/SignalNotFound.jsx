import React from "react";
import { Box, Button, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AccountBalanceWalletOutlined from "@mui/icons-material/AccountBalanceWalletOutlined";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import HeadsetMicOutlined from "@mui/icons-material/HeadsetMicOutlined";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import LayersOutlined from "@mui/icons-material/LayersOutlined";
import PhoneAndroidOutlined from "@mui/icons-material/PhoneAndroidOutlined";
import { motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import SEO from "../../components/seo";

const title = "¡Ups! Perdimos la señal";
const description = "La página que buscas no existe o cambió de ubicación. Puedes volver al inicio o continuar desde uno de estos accesos.";
const particles = [
  [64, 92, 3], [87, 184, 2], [316, 61, 3], [349, 121, 2],
  [306, 213, 3], [123, 51, 2], [59, 148, 1.5], [365, 180, 1.5],
];

function SignalIllustration() {
  const reducedMotion = useReducedMotion();

  return (
    <Box aria-hidden="true" sx={{
      display: "grid", placeItems: "center", position: "relative", isolation: "isolate",
      color: "primary.main", minWidth: 0,
    }}>
      <Box component="svg" viewBox="0 0 420 268" focusable="false" sx={{
        position: "relative", width: "100%", maxWidth: 480, display: "block", overflow: "visible",
        "--signal-paper": (theme) => theme.palette.background.paper,
        "--signal-screen": (theme) => theme.palette.background.default,
        "--signal-glow": (theme) => alpha(theme.palette.secondary.main, 0.2),
      }}>
        <text x="205" y="194" textAnchor="middle" fill="currentColor" opacity=".1"
          fontSize="190" fontWeight="800" letterSpacing="-15">404</text>
        <ellipse cx="210" cy="239" rx="91" ry="12" fill="var(--signal-glow)" />
        <ellipse cx="210" cy="136" rx="161" ry="76" fill="none" stroke="currentColor"
          strokeOpacity=".19" strokeDasharray="3 7" transform="rotate(-16 210 136)" />
        {particles.map(([cx, cy, r], index) => (
          <motion.circle key={cx} cx={cx} cy={cy} r={r} fill="currentColor" opacity=".45"
            animate={reducedMotion ? undefined : { y: [0, -7, 0], opacity: [0.35, 0.7, 0.35] }}
            transition={{ duration: 4, delay: index * 0.23, repeat: Infinity, ease: "easeInOut" }} />
        ))}
        <motion.g animate={reducedMotion ? undefined : { y: [0, -9, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
          <g transform="rotate(-12 210 132)">
            <rect x="153" y="44" width="124" height="193" rx="27" fill="currentColor" opacity=".15" />
            <rect x="148" y="35" width="124" height="193" rx="27" fill="var(--signal-paper)" stroke="currentColor" strokeWidth="2.5" />
            <rect x="156" y="43" width="108" height="177" rx="21" fill="var(--signal-screen)" stroke="currentColor" strokeOpacity=".24" />
            <rect x="191" y="51" width="38" height="6" rx="3" fill="currentColor" opacity=".6" />
            <circle cx="210" cy="130" r="35" fill="var(--signal-glow)" />
            {[10, 16, 22, 29].map((height, index) => (
              <motion.rect key={height} x={191 + index * 10} y={143 - height} width="6"
                height={height} rx="2" fill="currentColor" opacity={index === 0 ? 1 : 0.24}
                animate={index === 0 || reducedMotion ? undefined : { opacity: [0.24, 0.6, 0.24, 0.24] }}
                transition={{ duration: 3.2, delay: index * 0.3, repeat: Infinity }} />
            ))}
            <path d="M193 204h34" stroke="currentColor" strokeOpacity=".48" strokeWidth="3" strokeLinecap="round" />
          </g>
        </motion.g>
      </Box>
    </Box>
  );
}

export default function SignalNotFound({ embedded = false, admin = false }) {
  const navigate = useNavigate();
  const home = admin ? "/admin/dashboard" : embedded ? "/inicio" : "/";
  const shortcuts = [
    { label: "Recargas", detail: embedded ? "Tiempo aire" : "Conoce el servicio", to: embedded ? "/recargas" : "/servicios", Icon: PhoneAndroidOutlined },
    { label: "Paquetes", detail: embedded ? "Datos y beneficios" : "Ver catálogo", to: embedded ? "/ventas/paquetes" : "/paquetes", Icon: LayersOutlined },
    { label: "Mi cartera", detail: embedded ? "Administra tu saldo" : "Inicia sesión", to: embedded ? "/recargar-saldo" : "/iniciar-sesion", Icon: AccountBalanceWalletOutlined },
  ];

  function goBack() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(home, { replace: true });
  }

  return (
    <Box component={embedded && !admin ? "section" : "main"} aria-labelledby="signal-not-found-title" sx={{
      minHeight: embedded ? undefined : "100dvh", display: "grid", alignItems: "center",
      color: "text.primary", bgcolor: "background.default",
      fontFamily: (theme) => theme.typography.fontFamily,
      px: { xs: 2.5, sm: 4, lg: 6 }, py: { xs: 3, sm: 4, lg: 6 },
      borderRadius: embedded ? 3 : 0,
      backgroundImage: (theme) => `radial-gradient(ellipse at 76% 32%, ${alpha(theme.palette.secondary.main, 0.15)}, transparent 60%)`,
    }}>
      <SEO titleTemplate="Error 404 | Página no encontrada" description={description} noindex />
      <Stack spacing={{ xs: 3, sm: 4 }} sx={{
        width: "100%", maxWidth: 1040, mx: "auto", minWidth: 0, containerType: "inline-size",
      }}>
        {(!embedded || admin) && (
          <Box component={Link} to={home} aria-label="TeLoRecargo, inicio" sx={{
            display: "grid", placeItems: "center", alignSelf: "center",
            "@container (min-width: 660px)": { alignSelf: "flex-start" },
            bgcolor: "common.white", border: 1, borderColor: "divider", borderRadius: 2, px: 1.5, py: 0.5,
          }}>
            <Box component="svg" viewBox="15 110 482 295" aria-hidden="true" focusable="false" sx={{ width: 100 }}>
              <image href="/assets/img/logo3.png" width="512" height="512" />
            </Box>
          </Box>
        )}
        <Box sx={{
          display: "grid", alignItems: "center", gap: { xs: 1, sm: 3 },
          gridTemplateColumns: "minmax(0, 1fr)", textAlign: "center",
          "@container (min-width: 660px)": {
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))", textAlign: "left",
          },
        }}>
          <Box sx={{ gridRow: 2, minWidth: 0, "@container (min-width: 660px)": { gridRow: 1 } }}>
            <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 800, letterSpacing: "0.16em" }}>
              Error 404
            </Typography>
            <Typography id="signal-not-found-title" component="h1" sx={{
              fontSize: "clamp(2.05rem, 6cqi, 4rem)", lineHeight: 1.05,
              letterSpacing: "-0.05em", fontWeight: 800, color: "text.primary", mt: 1,
            }}>{title}</Typography>
            <Typography color="text.secondary" sx={{
              maxWidth: "42ch", mx: "auto", mt: 2, lineHeight: 1.7,
              "@container (min-width: 660px)": { mx: 0 },
            }}>
              {description}
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}
              sx={{ mt: 3, justifyContent: "center", "@container (min-width: 660px)": { justifyContent: "flex-start" } }}>
              <Button component={Link} to={home} replace variant="contained" startIcon={<HomeOutlined />}>
                Volver al inicio
              </Button>
              <Button variant="outlined" startIcon={<ArrowBackRounded />} onClick={goBack}>
                Regresar
              </Button>
            </Stack>
          </Box>
          <SignalIllustration />
        </Box>
        <Box component="nav" aria-label="Accesos rápidos" sx={{
          display: "grid", gap: 1.25, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" },
        }}>
          {shortcuts.map(({ label, detail, to, Icon }) => (
            <Button key={label} component={Link} to={to} sx={{
              justifyContent: "flex-start", gap: { xs: 1.2, lg: 1.5 }, p: { xs: 1.4, lg: 1.75 },
              border: 1, borderColor: "divider", borderRadius: 2.5, bgcolor: "background.paper",
              color: "text.primary", textAlign: "left",
              "&:hover, &.Mui-focusVisible": { borderColor: "primary.main", bgcolor: "action.hover" },
            }}>
              <Box component="span" sx={{
                display: "grid", placeItems: "center", flex: "0 0 38px", height: 38,
                borderRadius: 2, bgcolor: "action.selected", color: "primary.main",
              }}><Icon fontSize="small" /></Box>
              <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                <Typography component="span" display="block" fontWeight={800} variant="body2">{label}</Typography>
                <Typography component="span" display="block" color="text.secondary" variant="caption">{detail}</Typography>
              </Box>
              <ArrowForwardRounded sx={{ fontSize: 17, color: "primary.main", display: { sm: "none", lg: "block" } }} />
            </Button>
          ))}
        </Box>
        <Stack component="footer" direction={{ xs: "column", sm: "row" }} spacing={0.5}
          justifyContent="space-between" alignItems="center" sx={{ pt: 1.25, borderTop: 1, borderColor: "divider" }}>
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center" }}>
            Tecnologías Administrativas Elad
          </Typography>
          <Button component={Link} to="/contacto" startIcon={<HeadsetMicOutlined />} size="small">
            Centro de soporte
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
