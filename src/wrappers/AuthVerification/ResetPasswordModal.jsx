import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, InputAdornment, LinearProgress, Stack, TextField, Typography,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import "../../pages/home/dashboard.css";

const stages = ["Teléfono", "Código de verificación", "Nueva contraseña", "Confirmación"];

function ResetPasswordModal({ isOpen, onClose, onSendCode, onResetPassword, initialPhone = "", title = "Recuperar contraseña" }) {
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    setStep(1);
    setPhone(isOpen ? String(initialPhone).replace(/\D/g, "").slice(-10) : "");
    setCode("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setShowPassword(false);
  }, [isOpen, initialPhone]);

  async function advance(event) {
    event.preventDefault();
    if (inFlight.current || step === 4) return;
    setError("");
    if (step === 1 && !/^\d{10}$/.test(phone)) return setError("Ingresa un número de 10 dígitos.");
    if (step === 2) {
      if (!/^\d{6}$/.test(code)) return setError("El código debe tener 6 dígitos.");
      setStep(3);
      return;
    }
    if (step === 3) {
      if (newPassword.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
      if (newPassword !== confirmPassword) return setError("Las contraseñas no coinciden.");
    }

    inFlight.current = true;
    setLoading(true);
    const fallback = step === 1 ? "No se pudo enviar el código. Intenta de nuevo." : "No se pudo actualizar la contraseña.";
    try {
      const success = step === 1 ? await onSendCode?.(phone) : await onResetPassword?.({ phone, code, newPassword });
      if (!success) {
        setError(fallback);
        return;
      }
      if (step === 3) {
        setNewPassword("");
        setConfirmPassword("");
        setCode("");
        setShowPassword(false);
      }
      setStep(step === 1 ? 2 : 4);
    } catch (requestError) {
      const data = requestError.response?.data;
      setError(data?.message || data?.error || fallback);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }

  const finish = () => {
    if (!inFlight.current) onClose?.();
  };
  const action = step === 1 ? "Enviar código" : step === 2 ? "Continuar" : "Cambiar contraseña";

  return (
    <Dialog open={isOpen} onClose={finish} fullWidth maxWidth="xs" aria-labelledby="reset-password-title">
      <Box component="form" onSubmit={advance} noValidate>
        <DialogTitle id="reset-password-title" className="tlr-dashboard-brand-card tlr-commission-hero"
          sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <LockOutlinedIcon fontSize="small" />
          <Typography component="span" fontWeight={800}>{title}</Typography>
        </DialogTitle>
        <DialogContent sx={{ ".MuiDialogTitle-root + &": { pt: 2 } }}>
          <Stack spacing={1.5}>
            <Box>
              <Stack direction="row" justifyContent="space-between" gap={1} sx={{ mb: 0.75 }}>
                <Typography variant="body2" fontWeight={800}>{stages[step - 1]}</Typography>
                <Typography variant="caption" color="text.secondary">Paso {step} de {stages.length}</Typography>
              </Stack>
              <LinearProgress variant="determinate" value={step / stages.length * 100} aria-label="Progreso del cambio de contraseña" sx={{ height: 5, borderRadius: 3 }} />
            </Box>
            {error && <Alert severity="error">{error}</Alert>}
            {step === 1 && (
              <TextField label="Teléfono" type="tel" autoFocus autoComplete="tel-national" value={phone} disabled={loading}
                onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
                slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 10 } }}
                onPaste={(event) => { event.preventDefault(); setPhone(event.clipboardData.getData("text").replace(/\D/g, "").slice(-10)); }}
                helperText="Enviaremos un código de verificación a este número." />
            )}
            {step === 2 && (
              <TextField label="Código de verificación" autoFocus autoComplete="one-time-code" value={code}
                helperText="Ingresa los seis dígitos que recibiste."
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 6 } }} />
            )}
            {step === 3 && (
              <>
                <TextField label="Nueva contraseña" type={showPassword ? "text" : "password"} autoFocus autoComplete="new-password"
                  value={newPassword} onChange={(event) => setNewPassword(event.target.value)} disabled={loading} helperText="Al menos 8 caracteres."
                  slotProps={{ input: { endAdornment: <InputAdornment position="end">
                    <IconButton type="button" aria-label={showPassword ? "Ocultar contraseñas" : "Mostrar contraseñas"}
                      onClick={() => setShowPassword(!showPassword)} edge="end">
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment> } }} />
                <TextField label="Confirmar contraseña" type={showPassword ? "text" : "password"} autoComplete="new-password"
                  value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} disabled={loading} />
              </>
            )}
            {step === 4 && <Alert severity="success">Tu contraseña se actualizó correctamente.</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={finish} disabled={loading}>{step === 4 ? "Cerrar" : "Cancelar"}</Button>
          {step < 4 && <Button type="submit" variant="contained" disabled={loading} startIcon={loading ? <CircularProgress size={16} /> : undefined}>
            {loading ? "Procesando…" : action}
          </Button>}
        </DialogActions>
      </Box>
    </Dialog>
  );
}

ResetPasswordModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSendCode: PropTypes.func.isRequired,
  onResetPassword: PropTypes.func.isRequired,
  initialPhone: PropTypes.string,
  title: PropTypes.string,
};

export default ResetPasswordModal;
