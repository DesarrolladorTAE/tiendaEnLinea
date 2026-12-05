import React from "react";
import { Paper, Stack, Typography } from "@mui/material";
import CarrierGrid from "./CarrierGrid";

export default function PanelCarrierCatalog({ title, carriers, action }) {
  return (
    <Stack spacing={1.5}>
      <Typography component="h1" variant="h4" className="tlr-panel-page-title">{title}</Typography>
      <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, md: 2 } }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
          <Typography component="h2" variant="h6">Compañías disponibles</Typography>
          {action}
        </Stack>
        <CarrierGrid carriers={carriers} />
      </Paper>
    </Stack>
  );
}
