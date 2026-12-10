import React, { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { parseCashAmount } from "../../utils/cashControl";
import { activeVariant, hasProductVariants, hasUnlimitedPOSStock, usesWarehouses } from "../../utils/productInventory";
import { resolveSalePrice, salePriceAfterDiscount } from "../../utils/posSalePrice";
import { availableWeight, gramsForAmount, weightError, weightInGrams, weightedSubtotal } from "../../utils/posWeight";

export default function WeightProductDialog({ product, cart, onAdd, onClose }) {
  const variants = hasProductVariants(product) ? (product.variants ?? []).filter(activeVariant) : [];
  const [variantId, setVariantId] = useState(String(variants[0]?.id ?? ""));
  const variant = variants.find(row => String(row.id) === variantId);
  const [warehouseId, setWarehouseId] = useState("");
  const warehouses = usesWarehouses(product)
    ? (variant ? variant.warehouse_stocks : product.warehouse_inventories) ?? [] : [];
  const warehouse = warehouses.find(row => String(row.warehouse_id) === warehouseId)
    ?? warehouses.find(row => Number(row.qty ?? row.stock) > 0) ?? warehouses[0];
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState("kg");
  const [mode, setMode] = useState("weight");
  const [amountInput, setAmountInput] = useState("");
  const selectedWarehouseId = warehouse?.warehouse_id ?? null;
  const originalPrice = resolveSalePrice(product, variant?.id, selectedWarehouseId);
  const discount = Number(product.discount ?? 0);
  const price = salePriceAfterDiscount(originalPrice ?? 0, discount);
  const item = {
    pos_inventory: product.pos_inventory,
    sell_without_stock: product.sell_without_stock,
    product_id: Number(product.id),
    variant_id: variant?.id ?? null,
    warehouse_id: selectedWarehouseId,
    warehouse_name: warehouse?.warehouse_name ?? (warehouse ? `Almacén ${selectedWarehouseId}` : null),
    stock_available: Number(warehouse?.qty ?? warehouse?.stock ?? 0),
    name: product.name,
    display_name: variant ? `${product.name} — ${variant.name || variant.sku || variant.id}` : product.name,
    has_variants: hasProductVariants(product),
    variant,
    sold_by_weight: true,
    original_price: originalPrice,
    price_original: originalPrice,
    price,
    discount,
  };
  const byAmount = mode === "amount";
  const amount = parseCashAmount(amountInput);
  const grams = byAmount ? gramsForAmount(amount, price) : weightInGrams(value, unit);
  const available = availableWeight(item, cart);
  let error = weightError(grams, available);
  if (byAmount) {
    if (price <= 0) error = "La captura por importe requiere un precio por kilo mayor a cero.";
    else if (amount == null || amount <= 0) error = "Ingresa un importe mayor a cero con hasta dos decimales.";
    else if (grams == null) error = "El importe debe corresponder a un peso válido de al menos un gramo.";
  }
  const subtotal = grams == null ? null : weightedSubtotal(price, grams).toFixed(2);
  const adjusted = byAmount && subtotal != null && subtotal !== amount?.toFixed(2);
  const canAdd = !error && (warehouse || hasUnlimitedPOSStock(product)) && originalPrice != null && (!item.has_variants || variant);
  const submit = event => {
    event.preventDefault();
    if (!canAdd) return;
    const cartKey = `${product.id}${variant ? `-v${variant.id}` : ""}-w${selectedWarehouseId}-kg-${price}`;
    onAdd({ ...item, cart_key: cartKey, id: cartKey, quantity: grams / 1000 }, product);
    onClose();
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit}>
        <DialogTitle>{product.name}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {variants.length > 0 && <TextField select label="Variante" value={variantId} onChange={event => {
              setVariantId(event.target.value);
              setWarehouseId("");
            }}>
              {variants.map(row => <MenuItem key={row.id} value={String(row.id)}>{row.name || row.sku || row.id}</MenuItem>)}
            </TextField>}
            {warehouse && <TextField select label="Almacén" value={String(selectedWarehouseId)} onChange={event => setWarehouseId(event.target.value)}>
              {warehouses.map(row => <MenuItem key={row.warehouse_id} value={String(row.warehouse_id)}>{row.warehouse_name || `Almacén ${row.warehouse_id}`}</MenuItem>)}
            </TextField>}
            <ToggleButtonGroup exclusive fullWidth size="small" value={mode} aria-label="Forma de captura"
              onChange={(_, next) => { if (next) setMode(next); }}
              sx={{ "& .MuiToggleButton-root": { textTransform: "none", minHeight: 44, fontWeight: 700 } }}>
              <ToggleButton value="weight">Por peso</ToggleButton>
              <ToggleButton value="amount">Por importe</ToggleButton>
            </ToggleButtonGroup>
            {byAmount ? (
              <TextField key="amount" label="Importe (MXN)" autoFocus fullWidth value={amountInput}
                onChange={event => setAmountInput(event.target.value)} inputProps={{ inputMode: "decimal" }}
                error={Boolean(amountInput) && Boolean(error)}
                helperText={amountInput || price <= 0 ? error || undefined : "Ingresa cuánto quiere pagar el cliente."} />
            ) : (
              <Stack direction="row" spacing={1}>
                <TextField label="Peso" autoFocus fullWidth value={value} onChange={event => setValue(event.target.value)}
                  error={value !== "" && Boolean(error)} helperText={error || undefined}
                  inputProps={{ inputMode: "decimal" }} />
                <TextField select label="Unidad" value={unit} onChange={event => setUnit(event.target.value)} sx={{ minWidth: 88 }}>
                  <MenuItem value="kg">kg</MenuItem>
                  <MenuItem value="g">g</MenuItem>
                </TextField>
              </Stack>
            )}
            <Typography variant="body2">{Number.isFinite(available) ? `Disponible: ${(available / 1000).toFixed(3)} kg` : "Stock ilimitado"}</Typography>
            {originalPrice != null && <Typography variant="body2">Precio: ${price.toFixed(2)} MXN/kg</Typography>}
            {grams != null && (
              <Stack spacing={0.5} aria-live="polite">
                <Typography fontWeight={800}>{(grams / 1000).toFixed(3)} kg · Subtotal: ${subtotal} MXN</Typography>
                {adjusted && <Typography variant="body2" color="text.secondary">Subtotal ajustado al gramo más cercano.</Typography>}
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="contained" type="submit" disabled={!canAdd}>Agregar al carrito</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
