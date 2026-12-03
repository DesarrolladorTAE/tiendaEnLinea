import React, { useState } from "react";
import {
  Alert, Box, Button,
  MenuItem, Select, Stack, TextField, Typography,
} from "@mui/material";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { useDispatch, useStore } from "react-redux";
import axios from "../../axiosConfig";
import { setUser } from "../../store/slices/userSlice";
import { REGIMENES_SAT } from "../../utils/regimenesSat";
import ProfileFieldList from "./ProfileFieldList";
import AccountSection from "./AccountSection";

const fields = [
  { key: "rfc", label: "RFC", maxLength: 13, normalize: (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 13) },
  { key: "razon_social", label: "Razón social" },
  { key: "codigo_regimen", label: "Régimen fiscal" },
  { key: "domicilio_fac", label: "Código postal fiscal", maxLength: 5, inputMode: "numeric", pattern: "[0-9]{5}", normalize: (value) => value.replace(/\D/g, "").slice(0, 5) },
];
const asDraft = (user) => Object.fromEntries(fields.map(({ key }) => [key, String(user?.[key] ?? "")]));

export default function FiscalDataPanel({ expanded, handleChange, user }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const dispatch = useDispatch();
  const store = useStore();
  const current = asDraft(user);
  const regime = REGIMENES_SAT.find(({ codigo }) => codigo === current.codigo_regimen);

  async function handleSave(event) {
    event.preventDefault();
    if (!draft || saving) return;
    const token = store.getState().user.token;
    const payload = { ...Object.fromEntries(fields.map(({ key }) => [key, draft[key].trim()])), rfc: draft.rfc.trim().toUpperCase() };
    setSaving(true);
    setNotice(null);
    try {
      const { data } = await axios.put("/users/fiscal-data", payload);
      const session = store.getState().user;
      if (session.token === token && session.user) {
        dispatch(setUser({
          user: { ...session.user, ...payload, ...data, avatar_url: session.user.avatar_url, saldo: session.user.saldo, ganancias: session.user.ganancias },
          token,
        }));
        setDraft(null);
        setNotice({ severity: "success", text: "Datos fiscales guardados." });
      }
    } catch (error) {
      setNotice({ severity: "error", text: error.response?.data?.message || "No se pudieron guardar los datos fiscales." });
    } finally {
      setSaving(false);
    }
  }

  const rows = fields.map(({ key, label, inputMode, pattern, maxLength, normalize }) => {
    const id = "fiscal-" + key;
    const onChange = (event) => {
      const value = event.target.value;
      setDraft((previous) => ({ ...previous, [key]: normalize ? normalize(value) : value }));
    };
    const value = key === "codigo_regimen" && regime ? `${regime.codigo} · ${regime.nombre}` : current[key];
    const editor = !draft ? null : key === "codigo_regimen" ? (
      <Select id={id} labelId={id + "-label"} value={draft[key]} onChange={onChange} fullWidth size="small" disabled={saving}
        displayEmpty sx={{ maxWidth: 420, "& .MuiSelect-select": { overflow: "hidden", textOverflow: "ellipsis" } }}
        MenuProps={{ slotProps: { paper: { sx: { maxHeight: "min(280px, 50dvh)", maxWidth: "min(420px, calc(100vw - 32px))",
          "& .MuiMenuItem-root": { whiteSpace: "normal", fontSize: "0.875rem", lineHeight: 1.35, minHeight: 36, py: 0.75 },
        } } } }}>
        <MenuItem value="">Selecciona un régimen</MenuItem>
        {draft[key] && !REGIMENES_SAT.some(({ codigo }) => codigo === draft[key]) && <MenuItem value={draft[key]}>{draft[key]}</MenuItem>}
        {REGIMENES_SAT.map(({ codigo, nombre }) => <MenuItem key={codigo} value={codigo}>{codigo} · {nombre}</MenuItem>)}
      </Select>
    ) : (
      <TextField id={id} fullWidth size="small" value={draft[key]} onChange={onChange} disabled={saving}
        autoComplete="off" slotProps={{ htmlInput: { inputMode, pattern, maxLength } }} />
    );
    return { id, label, value, editor };
  });

  return (
    <AccountSection id="fiscal-info" title="Datos fiscales" icon={ReceiptLongIcon} expanded={expanded === "panelFiscal"} onChange={handleChange("panelFiscal")}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
          Usa los datos de tu constancia fiscal para emitir facturas.
        </Typography>
        {notice && <Alert severity={notice.severity} sx={{ mb: 1.5 }}>{notice.text}</Alert>}
        <Box component="form" onSubmit={handleSave}>
          <ProfileFieldList rows={rows} />
          {draft && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1.25 }}>
            <Button type="submit" variant="contained" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</Button>
            <Button type="button" onClick={() => setDraft(null)} disabled={saving}>Cancelar</Button>
          </Stack>}
        </Box>
        {!draft && <Button type="button" variant="outlined" startIcon={<EditOutlinedIcon />}
          onClick={() => { setNotice(null); setDraft(current); }} sx={{ mt: 1.25 }}>Editar datos fiscales</Button>}
    </AccountSection>
  );
}
