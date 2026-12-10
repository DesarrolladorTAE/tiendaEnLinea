import React, { useEffect, useState } from "react";
import { Alert, Autocomplete, Box, Button, MenuItem, Stack, TextField, Typography } from "@mui/material";
import client from "../../config/axiosClient";
import { cashError } from "../../utils/cashControl";
import { hasProductVariants, usesWarehouses } from "../../utils/productInventory";
import { cashPanel } from "./CashDialog";

const productFields = [
  ["maize_product_id", "Bulto de maíz", true],
  ["secondary_maize_product_id", "Bulto de maíz secundario"],
  ["masa_product_id", "Masa", true],
  ["tortilla_product_id", "Tortillas", true],
  ["nixtamal_product_id", "Nixtamal para venta directa"],
];
const additionalFields = [
  ["additional_masa_product_ids", "Masas adicionales"],
  ["additional_tortilla_product_ids", "Tortillas adicionales"],
];
const productLabel = product => product.name ? `${product.name} (#${product.id})` : `Producto #${product.id}`;

function NixtamalGuide() {
  return (
    <Stack spacing={2}>
      <Box>
        <Typography component="h3" variant="subtitle1" fontWeight={800}>Para qué sirve</Typography>
        <Typography variant="body2" color="text.secondary">
          Registra el maíz consumido en bultos y estima los kilos de nixtamal y tortillas para planear el turno.
          La masa, las tortillas y el nixtamal de venta directa comparten la producción y se venden por kilo sin
          descontar existencias de esos productos. La estimación no limita las ventas.
        </Typography>
      </Box>
      <Box>
        <Typography component="h3" variant="subtitle1" fontWeight={800}>Cómo se usa</Typography>
        <Box component="ol" sx={{ m: 0, pl: 2.5, typography: "body2", color: "text.secondary", "& li + li": { mt: 0.5 } }}>
          <li>Con la caja cerrada, elige los bultos y los productos que quieres conciliar. Puedes incluir varias masas y tortillas de maíz.</li>
          <li>Al abrir caja, captura los bultos de cada tamaño y los kilos de nixtamal que sobraron del turno anterior. El sobrante no descuenta maíz.</li>
          <li>Durante el turno, registra los bultos de cada lote adicional. Consulta los lotes y sus totales en el reporte de caja.</li>
          <li>Antes de cerrar o al hacer el corte, captura el sobrante real. Si lo usas al día siguiente, vuelve a capturarlo al abrir caja.</li>
        </Box>
      </Box>
      <Stack spacing={0.75} sx={{ p: 1.5, bgcolor: "action.hover", borderRadius: 2 }}>
        <Typography component="h3" variant="subtitle1" fontWeight={800}>Cómo se calculan los kilos</Typography>
        <Typography variant="body2"><strong>Maíz (kg)</strong> = (bultos principales × kg por bulto principal) + (bultos secundarios × kg por bulto secundario)</Typography>
        <Typography variant="body2"><strong>Nixtamal (kg)</strong> = maíz (kg) × factor de nixtamal + sobrante (kg)</Typography>
        <Typography variant="body2"><strong>Tortillas estimadas (kg)</strong> = nixtamal (kg) × factor de tortillas</Typography>
        <Typography variant="body2"><strong>Nixtamal restante estimado (kg)</strong> = nixtamal total − (masa neta vendida + nixtamal neto vendido + tortillas netas vendidas ÷ factor de tortillas)</Typography>
        <Typography variant="body2" color="text.secondary">
          Con los factores predeterminados de 2 y 0.8, dos bultos de 25 kg, uno de 50 kg y 10 kg de sobrante dan
          100 kg de maíz, 210 kg de nixtamal y 168 kg de tortillas estimadas.
        </Typography>
      </Stack>
    </Stack>
  );
}

export default function TortillaSettings({ config, branchId, warehouses, closed, busy, onSave }) {
  const [editing, setEditing] = useState(false);
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(config ?? {});
  useEffect(() => {
    if (!editing || !closed) return;
    const controller = new AbortController();
    client.get(`/admin/branches/${branchId}/products-with-variants`, { signal: controller.signal })
      .then(({ data }) => {
        const rows = Array.isArray(data) ? data : data?.products ?? data?.data ?? [];
        if (!controller.signal.aborted) setProducts(rows.filter(product => !hasProductVariants(product)));
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(cashError(err, "No se pudo cargar el catálogo de productos."));
      });
    return () => controller.abort();
  }, [branchId, closed, editing]);

  const assigned = (warehouses ?? []).filter(warehouse =>
    warehouse.assigned_to_pos && ![false, 0, "0", "false"].includes(warehouse.is_active));
  const findProduct = id => products?.find(product => String(product.id) === String(id));
  const maize = findProduct(draft.maize_product_id);
  const secondary = findProduct(draft.secondary_maize_product_id);
  const needsWarehouse = usesWarehouses(maize) || usesWarehouses(secondary);
  const set = (key, value) => setDraft(current => ({ ...current, [key]: value }));
  const submit = async event => {
    event.preventDefault();
    if (!closed || busy || !products) return;
    const ids = productFields.map(([key]) => Number(draft[key]) || null);
    const additional = Object.fromEntries(additionalFields.map(([key]) => [key, (draft[key] ?? []).map(Number)]));
    const allIds = [...ids.filter(Boolean), ...Object.values(additional).flat()];
    if (productFields.some(([, , required], index) => required && !ids[index]) || allIds.some(id => !findProduct(id)) ||
        new Set(allIds).size !== allIds.length) {
      setError("Selecciona productos simples y distintos para cada opción.");
      return;
    }
    if (Number(draft.kg_per_bulto) <= 0 || (secondary && Number(draft.secondary_kg_per_bulto) <= 0)) {
      setError("Captura un peso mayor a cero para cada tamaño de bulto.");
      return;
    }
    const warehouse = assigned.find(row => String(row.id) === String(draft.warehouse_id));
    if (needsWarehouse && !warehouse) {
      setError("Selecciona un almacén activo asignado al POS.");
      return;
    }
    setError("");
    const saved = await onSave({
      ...Object.fromEntries(productFields.map(([key], index) => [key, ids[index]])),
      ...additional,
      kg_per_bulto: Number(draft.kg_per_bulto),
      secondary_kg_per_bulto: secondary ? Number(draft.secondary_kg_per_bulto) : null,
      nixtamal_factor: Number(draft.nixtamal_factor || 2),
      tortilla_factor: Number(draft.tortilla_factor || 0.8),
      warehouse_id: needsWarehouse ? Number(warehouse.id) : null,
    });
    if (saved) setEditing(false);
  };
  const numeric = (key, label, fallback = "", required = true) => (
    <TextField fullWidth label={label} type="number" inputProps={{ min: 0, step: "any" }}
      value={draft[key] ?? fallback} onChange={event => set(key, event.target.value)} required={required} disabled={busy} />
  );

  return (
    <Stack spacing={1.5} sx={cashPanel} component="form" onSubmit={submit}>
      <Typography variant="h6" fontWeight={800}>Producción de nixtamal</Typography>
      {!editing && <NixtamalGuide />}
      {!editing && config?.maize_product_id && (
        <Typography variant="body2">
          Bulto principal de {config.kg_per_bulto} kg
          {config.secondary_maize_product_id && ` · Bulto secundario de ${config.secondary_kg_per_bulto} kg`}
          {` · Factor de nixtamal ${config.nixtamal_factor ?? 2} · Factor de tortillas ${config.tortilla_factor ?? 0.8}`}
        </Typography>
      )}
      {!closed && <Alert severity="info">Cierra la caja para cambiar esta configuración.</Alert>}
      {error && <Alert severity="error">{error}</Alert>}
      {!editing && <Button variant="outlined" disabled={!closed || busy || !branchId} sx={{ alignSelf: "start" }}
        onClick={() => { setDraft(config ?? {}); setError(""); setEditing(true); }}>
        {config?.maize_product_id ? "Editar producción" : "Configurar producción"}
      </Button>}
      {editing && closed && (
        <>
          {!products && !error && <Typography variant="body2">Cargando productos…</Typography>}
          {products && (
            <>
              {productFields.map(([key, label, required]) => (
                <Autocomplete key={key} options={products} getOptionLabel={productLabel}
                  isOptionEqualToValue={(option, value) => String(option.id) === String(value.id)}
                  value={findProduct(draft[key]) ?? (draft[key] ? { id: draft[key] } : null)}
                  onChange={(_, product) => set(key, product?.id ?? null)} disabled={busy}
                  renderInput={params => <TextField {...params} label={label} required={required} />} />
              ))}
              {additionalFields.map(([key, label]) => (
                <Autocomplete key={key} multiple options={products} getOptionLabel={productLabel}
                  isOptionEqualToValue={(option, value) => String(option.id) === String(value.id)}
                  value={(draft[key] ?? []).map(id => findProduct(id) ?? { id })}
                  onChange={(_, selected) => set(key, selected.map(product => product.id))}
                  filterSelectedOptions disabled={busy}
                  renderInput={params => <TextField {...params} label={label} />} />
              ))}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                {numeric("kg_per_bulto", "Kg por bulto principal")}
                {draft.secondary_maize_product_id && numeric("secondary_kg_per_bulto", "Kg por bulto secundario")}
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                {numeric("nixtamal_factor", "Factor de nixtamal", 2, false)}
                {numeric("tortilla_factor", "Factor de tortillas", 0.8, false)}
              </Stack>
              {needsWarehouse && <TextField select label="Almacén de maíz" value={assigned.some(row => String(row.id) === String(draft.warehouse_id)) ? String(draft.warehouse_id) : ""}
                onChange={event => set("warehouse_id", event.target.value)} required disabled={busy}>
                <MenuItem value="" disabled>{assigned.length ? "Selecciona un almacén" : "Sin almacenes activos asignados"}</MenuItem>
                {assigned.map(row => <MenuItem key={row.id} value={String(row.id)}>{row.name}</MenuItem>)}
              </TextField>}
            </>
          )}
          <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
            <Button variant="contained" type="submit" disabled={busy || !products}>Guardar producción</Button>
            <Button variant="outlined" disabled={busy} onClick={() => { setEditing(false); setProducts(null); setError(""); }}>Cancelar</Button>
          </Stack>
        </>
      )}
    </Stack>
  );
}
