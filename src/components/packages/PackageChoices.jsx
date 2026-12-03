import React from "react";
import { Alert, Button, IconButton, Paper, Stack, Tooltip, Typography } from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import { useAccountProducts } from "../account/AccountProducts";

export default function PackageChoices({ products, selected, onSelect }) {
  const { enabled, favoritos, toggleFavorite, reload } = useAccountProducts();

  return (
    <Stack spacing={1}>
      <Typography fontWeight={700}>Selecciona un paquete</Typography>
      {products.length === 0 && <Typography>No hay paquetes disponibles.</Typography>}
      {products.map((product) => {
        const name = product.Nombre && product.Nombre !== "EMPTY" ? product.Nombre : "Paquete";
        const id = product.Codigo == null ? "" : String(product.Codigo);
        const saved = favoritos.ids.includes(id);
        const chosen = String(selected) === String(product.proID);
        const favoriteLabel = saved ? "Quitar de favoritos" : "Agregar a favoritos";

        return (
          <Paper key={product.proID} variant="outlined" sx={{ display: "flex", alignItems: "center", borderColor: chosen ? "primary.main" : undefined }}>
            <Button
              type="button"
              aria-pressed={chosen}
              onClick={() => onSelect(product.proID)}
              sx={{ flex: 1, minWidth: 0, justifyContent: "space-between", gap: 1, textAlign: "left", textTransform: "none", color: "text.primary" }}
            >
              <span>{name}</span>
              <strong>${product.Monto}</strong>
            </Button>
            {enabled && id && (
              <Tooltip title={favoriteLabel} arrow>
                <span>
                  <IconButton
                    type="button"
                    color={saved ? "error" : "default"}
                    aria-label={`${favoriteLabel}: ${name} ($${product.Monto})`}
                    aria-pressed={saved}
                    disabled={!favoritos.loaded || favoritos.busy}
                    onClick={() => toggleFavorite(id)}
                  >
                    {saved ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                  </IconButton>
                </span>
              </Tooltip>
            )}
          </Paper>
        );
      })}
      {enabled && favoritos.error && (
        <Alert severity="error" action={<Button color="inherit" onClick={() => reload("favoritos")}>Actualizar</Button>}>
          {favoritos.error}
        </Alert>
      )}
    </Stack>
  );
}
