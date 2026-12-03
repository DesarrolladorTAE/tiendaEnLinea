import React from "react";
import { Box, Button, Stack, TextField } from "@mui/material";
import PasswordOutlined from "@mui/icons-material/PasswordOutlined";

const fields = [
  { name: "name", label: "Nombre" },
  { name: "apellidos", label: "Apellidos" },
  { name: "phone", label: "Teléfono", type: "tel" },
  { name: "saldo", label: "Saldo inicial", type: "number", inputProps: { step: "0.01", min: "0" } },
];

export default function AgenteForm({ form, handleChange, handleSubmit, generarCodigo, loading }) {
  return (
    <Stack component="form" spacing={1.5} onSubmit={(event) => { event.preventDefault(); handleSubmit(); }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
        {fields.map(({ name, label, type, inputProps }) => (
          <TextField key={name} name={name} label={label} type={type} slotProps={{ htmlInput: inputProps }}
            value={form[name]} onChange={handleChange} size="small" fullWidth disabled={loading} />
        ))}
      </Box>
      <Stack direction="row" gap={1} alignItems="start">
        <TextField name="codigo" label="Código" value={form.codigo} onChange={handleChange} fullWidth size="small" disabled={loading} />
        <Button type="button" variant="outlined" disabled={loading} onClick={generarCodigo} startIcon={<PasswordOutlined />} sx={{ flexShrink: 0 }}>Generar</Button>
      </Stack>
      <Button type="submit" variant="contained" disabled={loading} sx={{ alignSelf: "start" }}>{loading ? "Guardando…" : "Registrar agente"}</Button>
    </Stack>
  );
}
