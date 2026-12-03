import React, { useState } from "react";
import { Alert, Box, Button, Stack, TextField } from "@mui/material";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import axios from "../../axiosConfig";
import { useDispatch, useStore } from "react-redux";
import { setUser } from "../../store/slices/userSlice";
import { moneyMXN } from "../../layouts/panelTheme";
import ProfileFieldList from "./ProfileFieldList";
import AccountSection from "./AccountSection";

function profileFields(user) {
  return { name: user?.name || user?.nombre || "", apellidos: user?.apellidos || "", email: user?.email || "" };
}

const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Mexico_City" });

function AccountInfoPanel({ expanded, handleChange, user }) {
  const [values, setValues] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const dispatch = useDispatch();
  const store = useStore();
  const profile = profileFields(user);
  const balance = user?.saldo ?? user?.saldo_asignado;
  const created = user?.created_at ? new Date(user.created_at) : null;
  const rows = [
    { label: "Nombre", field: "name", value: profile.name, autoComplete: "given-name" },
    { label: "Apellidos", field: "apellidos", value: profile.apellidos, autoComplete: "family-name" },
    { label: "Correo electrónico", field: "email", value: profile.email, autoComplete: "email" },
    { label: "Teléfono", value: user?.phone },
    { label: "Saldo", value: balance != null ? moneyMXN(balance) : null },
    { label: "Ganancias", value: user?.ganancias != null ? Number(user.ganancias).toFixed(2) + "%" : null },
    { label: "Fecha de registro", value: created && !Number.isNaN(created.getTime()) ? dateFormat.format(created) : null },
  ];

  async function handleSave(event) {
    event.preventDefault();
    if (loading || !values) return;
    const token = store.getState().user.token;
    const payload = {
      name: values.name.trim(),
      apellidos: values.apellidos.trim(),
      email: values.email.trim(),
    };
    setLoading(true);
    setNotice(null);
    try {
      const { data } = await axios.put("/users/profile", payload);
      const session = store.getState().user;
      if (session.token === token && session.user) {
        dispatch(setUser({
          user: { ...session.user, ...payload, ...data, avatar_url: session.user.avatar_url, saldo: session.user.saldo, ganancias: session.user.ganancias },
          token,
        }));
        setValues(null);
        setNotice({ severity: "success", text: "Datos guardados." });
      }
    } catch (error) {
      setNotice({ severity: "error", text: error.response?.data?.message || "No se pudieron actualizar tus datos. Intenta de nuevo." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AccountSection id="personal-info" title="Información personal" icon={AccountCircleIcon} expanded={expanded === "panel1"} onChange={handleChange("panel1")}>
        {notice && <Alert severity={notice.severity} sx={{ mb: 1.5 }}>{notice.text}</Alert>}
        <Box component="form" onSubmit={handleSave}>
          <ProfileFieldList rows={rows.map(({ label, field, value, autoComplete }) => ({
            label, value, id: `personal-${field}`,
            editor: values && field ? (
              <TextField id={`personal-${field}`} name={field} type={field === "email" ? "email" : "text"}
                autoComplete={autoComplete} size="small" fullWidth disabled={loading} value={values[field]}
                onChange={(event) => setValues({ ...values, [field]: event.target.value })} />
            ) : null,
          }))} />
          {values && (
            <Stack direction="row" gap={1} sx={{ mt: 1.25 }}>
              <Button type="submit" variant="contained" disabled={loading}>{loading ? "Guardando…" : "Guardar cambios"}</Button>
              <Button type="button" disabled={loading} onClick={() => setValues(null)}>Cancelar</Button>
            </Stack>
          )}
        </Box>
        {!values && (
          <Button type="button" variant="outlined" startIcon={<EditOutlinedIcon />}
            onClick={() => { setNotice(null); setValues(profile); }} sx={{ mt: 1.25 }}>
            Editar datos
          </Button>
        )}
    </AccountSection>
  );
}

export default AccountInfoPanel;
