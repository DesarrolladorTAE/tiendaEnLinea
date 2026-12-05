import React, { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { activeVariant, hasProductVariants } from "../../utils/productInventory";
import { resolveSalePrice, salePriceAfterDiscount } from "../../utils/posSalePrice";
import { availableWeight, weightError, weightInGrams, weightedSubtotal } from "../../utils/posWeight";

export default function WeightProductDialog({ product, cart, onAdd, onClose }) {
  const variants = hasProductVariants(product) ? (product.variants ?? []).filter(activeVariant) : [];
  const [variantId, setVariantId] = useState(String(variants[0]?.id ?? ""));
  const variant = variants.find(row => String(row.id) === variantId);
  const [warehouseId, setWarehouseId] = useState("");
  const warehouses = (variant ? variant.warehouse_stocks : product.warehouse_inventories) ?? [];
  const warehouse = warehouses.find(row => String(row.warehouse_id) === warehouseId)
    ?? warehouses.find(row => Number(row.qty ?? row.stock) > 0) ?? warehouses[0];
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState("kg");
  const selectedWarehouseId = warehouse?.warehouse_id ?? null;
  const originalPrice = resolveSalePrice(product, variant?.id, selectedWarehouseId);
  const discount = Number(product.discount ?? 0);
  const price = salePriceAfterDiscount(originalPrice ?? 0, discount);
  const item = {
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
  const grams = weightInGrams(value, unit);
  const available = availableWeight(item, cart);
  const error = weightError(grams, available);
  const canAdd = !error && warehouse && originalPrice != null && (!item.has_variants || variant);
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
            <Stack direction="row" spacing={1}>
              <TextField label="Peso" autoFocus fullWidth value={value} onChange={event => setValue(event.target.value)}
                error={value !== "" && Boolean(error)} helperText={error || undefined}
                inputProps={{ inputMode: "decimal" }} />
              <TextField select label="Unidad" value={unit} onChange={event => setUnit(event.target.value)} sx={{ minWidth: 88 }}>
                <MenuItem value="kg">kg</MenuItem>
                <MenuItem value="g">g</MenuItem>
              </TextField>
            </Stack>
            <Typography variant="body2">Disponible: {(available / 1000).toFixed(3)} kg</Typography>
            {originalPrice != null && <Typography variant="body2">Precio: ${price.toFixed(2)} MXN/kg</Typography>}
            {grams != null && <Typography fontWeight={800}>{(grams / 1000).toFixed(3)} kg · Subtotal: ${weightedSubtotal(price, grams).toFixed(2)} MXN</Typography>}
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
