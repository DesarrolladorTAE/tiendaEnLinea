import React, { useMemo } from "react";
import { Alert, Button, CircularProgress, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import adminClient from "../../config/axiosClient";
import { useAdminUi } from "../../context/AdminUiContext";
import { useTienda } from "../../context/TiendaContext";
import { productQuotes } from "../../services/productQuotes";
import { canUseProductQuotes, storePlanId } from "../../utils/storePlan";
import QuoteHistory from "../../components/productQuotes/QuoteHistory";

function BranchQuotes({ branchId }) {
  const api = useMemo(() => productQuotes(adminClient, branchId), [branchId]);
  return <QuoteHistory api={api} />;
}

export default function ProductQuotesPage() {
  const { tienda, tiendaLoading } = useTienda();
  const { selectedBranch } = useAdminUi();
  if (tiendaLoading) return <CircularProgress aria-label="Cargando plan" />;
  if (!canUseProductQuotes(storePlanId(tienda))) return <Alert severity="info">Cotizaciones está disponible desde el plan Profesional.</Alert>;
  if (!(Number(selectedBranch?.id) > 0)) {
    return <Alert severity="info" action={<Button component={Link} to="/admin/sucursales">Elegir sucursal</Button>}>Selecciona una sucursal para consultar sus cotizaciones.</Alert>;
  }
  return <Stack spacing={2} sx={{ mx: "auto", maxWidth: 1000 }}>
    <div>
      <Typography component="h1" variant="h4" fontWeight={800}>Cotizaciones</Typography>
      <Typography color="text.secondary">{selectedBranch.name || `Sucursal #${selectedBranch.id}`}</Typography>
    </div>
    <BranchQuotes key={JSON.stringify([tienda?.id, selectedBranch.id])} branchId={Number(selectedBranch.id)} />
  </Stack>;
}
