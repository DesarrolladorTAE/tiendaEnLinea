import React, { useState } from "react";
import { Button, Stack, Typography } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import axios from "../../axiosConfig";
import ResetPasswordModal from "../../wrappers/AuthVerification/ResetPasswordModal";
import AccountSection from "./AccountSection";

export default function PasswordPanel({ expanded, handleChange, user }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <AccountSection id="account-security" title="Cambiar contraseña" icon={LockOutlinedIcon} expanded={expanded === "panel2"} onChange={handleChange("panel2")}>
          <Stack spacing={1.25} alignItems="start">
            <Typography variant="body2" color="text.secondary">Verifica tu número de teléfono para elegir una nueva contraseña.</Typography>
            <Button variant="outlined" startIcon={<LockOutlinedIcon />} onClick={() => setOpen(true)}>Cambiar contraseña</Button>
          </Stack>
      </AccountSection>

      <ResetPasswordModal
        title="Cambiar contraseña"
        isOpen={open}
        onClose={() => setOpen(false)}
        initialPhone={String(user?.phone ?? "")}
        onSendCode={async (phone) => {
          await axios.post("/auth/reset-password/send-code", { phone });
          return true;
        }}
        onResetPassword={async ({ phone, code, newPassword }) => {
          await axios.post("/auth/reset-password", { phone, code, password: newPassword, password_confirmation: newPassword });
          return true;
        }}
      />
    </>
  );
}
