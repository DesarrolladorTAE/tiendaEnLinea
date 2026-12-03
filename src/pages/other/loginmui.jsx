import React, { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  useMediaQuery,
  Button,
  Fade,
  IconButton,
  Tooltip,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import { Home as HomeIcon } from "@mui/icons-material"; // ✅ Icono de casita
import LoginForm from "../../components/login/LoginForm";
import LoginAgentForm from "../../components/login/LoginAgentForm";
import LoginSelector from "../../components/login/LoginSelector";
import RegisterForm from "../../components/login/RegisterForm";

const LoginOverlayResponsiveMUI = () => {
  const [loginType, setLoginType] = useState(null);
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).get("modo") === "registro" ? "register" : "login");
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  useEffect(() => {
    const token =
      localStorage.getItem("TOKEN") || localStorage.getItem("POS_TOKEN");
    if (token) {
      navigate("/inicio", { replace: true });
    }
  }, [navigate]);

  const renderContent = () => {
    if (mode === "register") {
      return (
        <RegisterForm
          onSuccess={() => {
            setMode("login");
            setLoginType(null);
          }}
        />
      );
    }
    if (loginType === "usuario") {
      return <LoginForm onBack={() => setLoginType(null)} />;
    }
    if (loginType === "agente") {
      return <LoginAgentForm onBack={() => setLoginType(null)} />;
    }
    return <LoginSelector onSelect={setLoginType} />;
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100vw",
        backgroundImage: "linear-gradient(to bottom right, #0077B6, #0077B6)",
        backgroundColor: "#0077B6",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
      }}
    >
      <Fade in timeout={500}>
        <Paper
          elevation={6}
          sx={{
            width: "100%",
            maxWidth: isMobile ? 400 : 700,
            mx: "auto",
            p: isMobile ? 3 : 6,
            borderRadius: 4,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2,
            bgcolor: "var(--tlr-surface, #f4f6f9)",
            color: "var(--tlr-ink, #333)",
            position: "relative",
            transform: "translateY(20px)",
            animation: "riseIn 0.6s ease-out forwards",
          }}
        >
          {/* ✅ Icono de casita arriba a la derecha */}
          <Tooltip title="Volver al inicio">
            <IconButton
              onClick={() => navigate("/")}
              sx={{
                position: "absolute",
                top: 16,
                right: 16,
                color: "#0077B6",
                bgcolor: "rgba(0,0,0,0.04)",
                "&:hover": {
                  bgcolor: "rgba(0,0,0,0.08)",
                  transform: "scale(1.05)",
                },
                transition: "all 0.2s ease-in-out",
              }}
            >
              <HomeIcon fontSize="large" />
            </IconButton>
          </Tooltip>

          {/* Logo */}
          <Box
            component="img"
            src="/assets/img/logo3.png"
            alt="Logo TeLoRecargo"
            sx={{ width: 180, height: "auto", mb: 1, mt: 2 }}
          />

          <Typography variant="h5" fontWeight="bold" textAlign="center">
            Bienvenido a TeLoRecargo
          </Typography>
          <Typography
            color="text.secondary"
            fontSize={15}
            mb={2}
            textAlign="center"
          >
            {mode === "register"
              ? "Regístrate para comenzar a usar tu cuenta"
              : "Inicia sesión para acceder a tu cuenta"}
          </Typography>

          {renderContent()}

          <Box
            sx={{
              mt: 3,
              width: "100%",
              textAlign: "center",
              bgcolor: "#00b5e5",
              borderRadius: 2,
              py: 2,
              px: 2,
            }}
          >
            <Typography
              fontSize={14}
              fontWeight={650}
              color="text.primary"
              sx={{ display: "inline" }}
            >
              {mode === "login"
                ? "¿No tienes cuenta? "
                : "¿Ya tienes cuenta? "}
            </Typography>

            <Button
              variant="text"
              size="small"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
              sx={{
                fontSize: 14,
                fontWeight: "bold",
                textTransform: "none",
                textDecoration: "underline",
                color: "#ffffff",
                "&:hover": {
                  textDecoration: "underline",
                  color: "#023E8A",
                },
              }}
            >
              {mode === "login" ? "Regístrate" : "Inicia sesión"}
            </Button>
          </Box>
        </Paper>
      </Fade>

      <style>{`
        @keyframes riseIn {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </Box>
  );
};

export default LoginOverlayResponsiveMUI;
