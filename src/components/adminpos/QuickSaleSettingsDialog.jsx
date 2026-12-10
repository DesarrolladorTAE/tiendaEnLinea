import React, { useEffect, useState } from "react";
import { Alert, Autocomplete, Button, CircularProgress, IconButton, ListItemText, Stack, TextField, Typography } from "@mui/material";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CashDialog, { cashPanel } from "../cash/CashDialog";
import client from "../../config/axiosClient";
import { cashError, cashMoney, cashPath } from "../../utils/cashControl";
import { hasProductVariants, inventoryFlag, usesWarehouses } from "../../utils/productInventory";
import { quickSaleConfig, quickSaleName, quickSalePath, quickSalePrice, quickSaleProductId } from "../../utils/posQuickSale";

function eligible(product, maize) {
  const unit = product.unidad_medida?.simbolo ?? product.unit?.symbol ?? product.unidad_medida_texto;
  return !maize.has(quickSaleProductId(product)) && !hasProductVariants(product) && !usesWarehouses(product) &&
    !inventoryFlag(product.batch_tracking_enabled) && inventoryFlag(product.visible) &&
    inventoryFlag(product.sold_by_weight) && inventoryFlag(product.sell_without_stock) &&
    Number(quickSalePrice(product)) > 0 && (unit == null || unit === "" || /^kg(?:\s|-|$)/i.test(String(unit).trim()));
}

export default function QuickSaleSettingsDialog({ pos, branchId, onClose }) {
  const [options, setOptions] = useState(null);
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [revision, setRevision] = useState(0);
  const path = quickSalePath(pos.id);
  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([
      client.get(path, config),
      client.get(`/admin/branches/${branchId}/products`, config),
      client.get(cashPath(pos.id), config).catch(() => null),
    ]).then(([settings, catalog, cash]) => {
      if (controller.signal.aborted) return;
      const source = catalog.data?.data ?? catalog.data;
      if (!Array.isArray(source)) throw new Error("Catálogo de productos inválido.");
      const tortilla = cash?.data?.tortilla_config;
      const maize = new Set([Number(tortilla?.maize_product_id), Number(tortilla?.secondary_maize_product_id)]);
      const products = source.filter(product => eligible(product, maize));
      const saved = quickSaleConfig(settings.data, pos.id);
      setSelected(saved.products.map(product => source.find(row => quickSaleProductId(row) === quickSaleProductId(product)) ?? product));
      setOptions(products);
    }).catch(failure => {
      if (!controller.signal.aborted) setError(cashError(failure, "No se pudo cargar la configuración de cobro rápido."));
    });
    return () => controller.abort();
  }, [branchId, path, pos.id, revision]);

  const move = (index, delta) => setSelected(items => {
    const ordered = [...items];
    [ordered[index], ordered[index + delta]] = [ordered[index + delta], ordered[index]];
    return ordered;
  });
  async function save(event) {
    event.preventDefault();
    if (busy || !options) return;
    setBusy(true);
    setError("");
    try {
      await client.put(path, { product_ids: selected.map(quickSaleProductId) });
      onClose();
    } catch (failure) {
      setError(cashError(failure, "No se pudo guardar el cobro rápido."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <CashDialog titleId="admin-quick-sale-title" title="Cobro rápido" closeLabel="Cerrar cobro rápido" posName={pos.name}
      busy={busy} onClose={onClose}>
      <Stack component="form" onSubmit={save} spacing={1.5} sx={cashPanel}>
        <Typography variant="body2" color="text.secondary">
          Elige hasta tres productos por kilo sin control de existencias. El primero se selecciona al abrir Venta.
        </Typography>
        {error && <Alert severity="error" action={!options && <Button onClick={() => { setError(""); setRevision(value => value + 1); }}>Reintentar</Button>}>{error}</Alert>}
        {!options && !error && <CircularProgress size={24} aria-label="Cargando productos" />}
        {options && <>
          <Autocomplete value={null} options={options.filter(item => !selected.some(product => quickSaleProductId(product) === quickSaleProductId(item)))}
            getOptionLabel={product => `${quickSaleName(product)} · ${cashMoney(quickSalePrice(product))}/kg`}
            disabled={busy || selected.length >= 3} inputValue={query} onInputChange={(_, value) => setQuery(value)}
            onChange={(_, product) => {
              if (product && selected.length < 3) {
                setSelected(items => [...items, product]);
                setQuery("");
              }
            }}
            renderInput={params => <TextField {...params} label="Agregar producto" />} />
          {selected.map((product, index) => {
            const id = quickSaleProductId(product);
            const name = quickSaleName(product);
            return (
              <Stack key={id} direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ borderTop: "1px solid", borderColor: "divider" }}>
                <ListItemText sx={{ minWidth: 120, overflowWrap: "anywhere" }} primary={name}
                  secondary={`${cashMoney(quickSalePrice(product))}/kg${index === 0 ? " · Predeterminado" : ""}`} />
                <Stack direction="row">
                  <IconButton aria-label={`Subir ${name}`} disabled={busy || index === 0}
                    onClick={() => move(index, -1)}><ArrowUpwardRoundedIcon /></IconButton>
                  <IconButton aria-label={`Bajar ${name}`} disabled={busy || index === selected.length - 1}
                    onClick={() => move(index, 1)}><ArrowDownwardRoundedIcon /></IconButton>
                  <IconButton aria-label={`Quitar ${name}`} disabled={busy}
                    onClick={() => setSelected(items => items.filter(item => quickSaleProductId(item) !== id))}><CloseRoundedIcon /></IconButton>
                </Stack>
              </Stack>
            );
          })}
          {!selected.length && <Typography variant="body2" color="text.secondary">Sin favoritos, se muestra el catálogo de venta.</Typography>}
          <Button type="submit" variant="contained" disabled={busy} sx={{ alignSelf: "start" }}>Guardar favoritos</Button>
        </>}
      </Stack>
    </CashDialog>
  );
}
