import React from "react";
import { Box, Paper, Stack, Typography } from "@mui/material";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";

export const classicProductGrid = {
  display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" }, gap: 2,
};

export const classicProductAction = {
  bgcolor: "#1976d2", textTransform: "none", fontWeight: 900, borderRadius: 2,
  minWidth: 0, whiteSpace: "normal", overflowWrap: "anywhere",
  "& .MuiButton-startIcon": { flexShrink: 0 },
  "&:hover": { bgcolor: "#135da5" },
};

export default function ClassicProductCard({ name, image, sku, metadata, price, promotion, stock, children }) {
  return (
    <Paper variant="outlined" sx={{
      p: 1.5, height: "100%", minWidth: 0, display: "flex", flexDirection: "column",
      borderRadius: 4, borderColor: "#cfe3fa", background: "linear-gradient(#eef5fa, #fff)",
    }}>
      <Box sx={{
        height: 120, flexShrink: 0, borderRadius: 3, overflow: "hidden",
        background: "linear-gradient(#e9eff4 45%, #c7cbcc)", display: "grid", placeItems: "center",
        gridTemplate: "minmax(0, 1fr) / minmax(0, 1fr)",
      }}>
        {image && <Box component="img" src={image} alt={name} sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          onError={event => { event.currentTarget.style.display = "none"; event.currentTarget.nextSibling.style.display = "grid"; }} />}
        <Box aria-label="Sin imagen" sx={{ display: image ? "none" : "grid", placeItems: "center", color: "#777f81" }}>
          <Inventory2RoundedIcon sx={{ fontSize: 30 }} />
        </Box>
      </Box>
      <Typography title={name} sx={{
        fontWeight: 900, fontSize: 17, mt: 1, lineHeight: 1.2, overflowWrap: "anywhere",
        minHeight: "2.4em", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
      }}>{name}</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, overflowWrap: "anywhere" }}>
        SKU: {sku || "-"}{metadata && ` · ${metadata}`}
      </Typography>
      <Stack direction={{ xs: "column", md: "row" }} alignItems={{ xs: "flex-start", md: "center" }}
        justifyContent="space-between" gap={0.5} sx={{ mt: 1, mb: 1.5, minWidth: 0 }}>
        <Box sx={{ minWidth: 0, maxWidth: "100%" }}>
          {promotion}
          <Typography sx={{ fontWeight: 900, fontSize: 20, lineHeight: 1.2, overflowWrap: "anywhere" }}>{price}</Typography>
        </Box>
        {stock}
      </Stack>
      {children}
    </Paper>
  );
}
