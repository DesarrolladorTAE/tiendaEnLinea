import React from "react";
import { Alert, Button, Stack } from "@mui/material";
import { Link } from "react-router-dom";
import { useAccountProducts } from "./AccountProducts";

export default function ProductListActions({ productId }) {
  const { enabled, favoritos, comparaciones, toggleFavorite, toggleComparison, reload } = useAccountProducts();
  if (!enabled || productId == null || productId === "") return null;

  const id = String(productId);
  const saved = favoritos.ids.includes(id);
  const comparing = comparaciones.ids.includes(id);
  const full = !comparing && comparaciones.ids.length >= comparaciones.limit;

  return (
    <Stack spacing={1} sx={{ mt: 2 }}>
      <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
        <Button variant="outlined" disabled={!favoritos.loaded || favoritos.busy} onClick={() => toggleFavorite(id)}>
          {saved ? "Quitar de favoritos" : "Agregar a favoritos"}
        </Button>
        <Button variant="outlined" disabled={!comparaciones.loaded || comparaciones.busy || full} onClick={() => toggleComparison(id)}>
          {comparing ? "Quitar de comparación" : "Agregar a comparación"}
        </Button>
        {full && <Button component={Link} to="/comparar">Ver comparación ({comparaciones.limit})</Button>}
      </Stack>
      {[["favoritos", favoritos], ["comparaciones", comparaciones]].map(([name, list]) => list.error && (
        <Alert key={name} severity="error" action={<Button color="inherit" onClick={() => reload(name)}>Actualizar</Button>}>
          {list.error}
        </Alert>
      ))}
    </Stack>
  );
}
