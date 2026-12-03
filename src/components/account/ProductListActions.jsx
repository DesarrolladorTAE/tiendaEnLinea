import React from "react";
import { Alert, Button, IconButton, Stack, Tooltip } from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import { Link } from "react-router-dom";
import { useAccountProducts } from "./AccountProducts";

function ListIconButton({ label, children, ...props }) {
  return (
    <Tooltip title={label} arrow>
      <span>
        <IconButton aria-label={label} sx={{ width: 44, height: 44 }} {...props}>
          {children}
        </IconButton>
      </span>
    </Tooltip>
  );
}

export default function ProductListActions({ productId, compact = false }) {
  const { enabled, favoritos, comparaciones, toggleFavorite, toggleComparison, reload } = useAccountProducts();
  if (!enabled || productId == null || productId === "") return null;

  const id = String(productId);
  const saved = favoritos.ids.includes(id);
  const comparing = comparaciones.ids.includes(id);
  const full = !comparing && comparaciones.ids.length >= comparaciones.limit;
  const favoriteLabel = saved ? "Quitar de favoritos" : "Agregar a favoritos";
  const comparisonLabel = comparing ? "Quitar de comparación" : "Agregar a comparación";
  const favoriteDisabled = !favoritos.loaded || favoritos.busy;
  const comparisonDisabled = !comparaciones.loaded || comparaciones.busy;

  return (
    <Stack spacing={1} sx={compact ? { flexShrink: 0, maxWidth: 160 } : { mt: 2 }}>
      <Stack direction="row" useFlexGap flexWrap={compact ? "nowrap" : "wrap"} spacing={compact ? 0 : 1}>
        {compact ? (
          <>
            <ListIconButton label={favoriteLabel} aria-pressed={saved} color={saved ? "error" : "default"} disabled={favoriteDisabled} onClick={() => toggleFavorite(id)}>
              {saved ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
            </ListIconButton>
            {full ? (
              <ListIconButton label={`Ver comparación (límite de ${comparaciones.limit})`} component={Link} to="/comparar">
                <CompareArrowsIcon fontSize="small" />
              </ListIconButton>
            ) : (
              <ListIconButton label={comparisonLabel} aria-pressed={comparing} color={comparing ? "primary" : "default"} disabled={comparisonDisabled} onClick={() => toggleComparison(id)}>
                <CompareArrowsIcon fontSize="small" />
              </ListIconButton>
            )}
          </>
        ) : (
          <>
            <Button variant="outlined" disabled={favoriteDisabled} onClick={() => toggleFavorite(id)}>{favoriteLabel}</Button>
            <Button variant="outlined" disabled={comparisonDisabled || full} onClick={() => toggleComparison(id)}>{comparisonLabel}</Button>
            {full && <Button component={Link} to="/comparar">Ver comparación ({comparaciones.limit})</Button>}
          </>
        )}
      </Stack>
      {[["favoritos", favoritos], ["comparaciones", comparaciones]].map(([name, list]) => list.error && (
        <Alert key={name} severity="error" action={<Button color="inherit" onClick={() => reload(name)}>Actualizar</Button>}>
          {list.error}
        </Alert>
      ))}
    </Stack>
  );
}
