import React, { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import PointOfSaleRoundedIcon from "@mui/icons-material/PointOfSaleRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import client from "../../config/axiosClientPOS";
import { cashError, cashMoney } from "../../utils/cashControl";
import { quickSaleConfig, quickSaleInput, quickSaleName, quickSalePath, quickSalePrice, quickSaleProductId } from "../../utils/posQuickSale";
import { gramsForAmount, weightedSubtotal } from "../../utils/posWeight";
import { getPOSProductImage } from "../../utils/posInventory";
import { paymentMethods } from "./PaymentMethodButton";
import QuickSalePhoto from "./QuickSalePhoto";
import { classicProductAction } from "./ClassicProductCard";
import { posClassicSectionHeader, posHeaderButton, posHeaderChip, posHeaderOutline, posSectionHeader, posSectionIcon } from "./posSectionStyles";

export function useQuickSale(posId) {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!posId) return;
    const controller = new AbortController();
    client.get(quickSalePath(posId), { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ posId, revision, ...quickSaleConfig(data, posId) });
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({
          posId, revision, error: cashError(error, "No se pudo consultar el cobro rápido."),
        });
      });
    return () => controller.abort();
  }, [posId, revision]);
  const current = result?.posId === posId && result?.revision === revision ? result : null;
  return { ...current, loading: Boolean(posId && !current), retry: () => setRevision(value => value + 1) };
}

const explicitlyDisabled = value => [false, 0, "0", "false"].includes(value);
const captureFields = [
  { type: "weight", name: "weight_kg", label: "Peso (kg)", placeholder: "0.000", error: "Ingresa kilos con hasta tres decimales." },
  { type: "amount", name: "amount", label: "Importe ($)", placeholder: "0.00", error: "Ingresa un importe con hasta dos decimales." },
];
const classicOutline = {
  ...classicProductAction,
  minHeight: 44, bgcolor: "#fff", color: "#135da5", borderColor: "#91b8e2",
  "&:hover": { bgcolor: "#e4f0ff", borderColor: "#1976d2" },
};
const actualOutline = {
  ...posHeaderOutline,
  bgcolor: "#fff8e2", color: "#654600", borderColor: "#e5c466",
  "&:hover": { bgcolor: "#fff0ba", borderColor: "#b88400" },
};

export default function QuickSale({ posId, products = [], catalogProducts = [], blocked, classic, onCharge, onBrowse, browseDisabled }) {
  const available = products.filter(product => product.name || product.product_name)
    .filter(product => !explicitlyDisabled(product.visible) && !explicitlyDisabled(product.available) &&
      !explicitlyDisabled(product.sold_by_weight) && !explicitlyDisabled(product.sell_without_stock) &&
      (quickSalePrice(product) == null || Number(quickSalePrice(product)) > 0));
  const [selection, setSelection] = useState(null);
  const [mode, setMode] = useState("weight");
  const [value, setValue] = useState("");
  const [method, setMethod] = useState("efectivo");
  const [reference, setReference] = useState("");
  const [digits, setDigits] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sale, setSale] = useState(null);
  const input = useRef(null);
  const locked = useRef(false);
  const refocus = useRef(false);
  const product = available.find(item => quickSaleProductId(item) === selection) ?? available[0];
  const productId = quickSaleProductId(product);
  const catalogImage = getPOSProductImage(catalogProducts.find(item => quickSaleProductId(item) === productId));
  const parsed = quickSaleInput(mode, value);
  const price = Number(quickSalePrice(product));
  let calculated = "";
  if (parsed && Number.isFinite(price) && price > 0) {
    if (mode === "weight") {
      const subtotal = weightedSubtotal(price, Math.round(Number(parsed.weight_kg) * 1000));
      if (Number.isFinite(subtotal)) calculated = subtotal.toFixed(2);
    } else {
      const grams = gramsForAmount(Number(parsed.amount), price);
      if (grams !== null) calculated = (grams / 1000).toFixed(3);
    }
  }
  const cash = method === "efectivo";
  const disabled = busy || blocked;
  const valid = Boolean(product && parsed && (cash || (reference.trim() && /^\d{4}$/.test(digits))));
  const outlineButton = classic ? classicOutline : actualOutline;
  const browseButton = onBrowse && (
    <Button variant="outlined" startIcon={<SearchRoundedIcon />} disabled={busy || browseDisabled} onClick={onBrowse}
      sx={product && !classic ? posHeaderOutline : outlineButton}>
      Buscar otros productos
    </Button>
  );

  useEffect(() => {
    if (!disabled && refocus.current) {
      refocus.current = false;
      input.current?.focus();
    }
  }, [disabled]);

  async function submit(event) {
    event.preventDefault();
    if (!valid || disabled || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setSale(null);
    try {
      const result = await onCharge({ product_id: productId, ...parsed }, {
        method,
        ...(!cash && { referencia: reference.trim(), ultimos_4: digits }),
      });
      if (result) {
        setSale(result);
        setSelection(null);
        setValue("");
        setMode("weight");
        setReference("");
        setDigits("");
        refocus.current = true;
      }
    } catch (failure) {
      setError(cashError(failure, failure.publicMessage ?? "No se pudo completar el cobro."));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  if (!product) return (
    <Stack spacing={1.5}>
      <Alert severity="warning">No hay favoritos disponibles para cobrar en esta terminal.</Alert>
      {browseButton}
    </Stack>
  );
  return (
    <Paper variant="outlined" aria-label="Cobro rápido" sx={{
      overflow: "hidden", minWidth: 0, borderRadius: classic ? 4 : 3, borderColor: classic ? "#cfe3fa" : "#e7dcc1",
      containerType: "inline-size", containerName: "quick-sale",
      background: classic ? "linear-gradient(#eef5fa, #fff 70%)" : "#fff",
      boxShadow: classic ? "0 8px 24px rgba(25,118,210,.10)" : "0 10px 30px rgba(25,28,32,.10)",
    }}>
      <Stack component="header" spacing={1.5} sx={{
        ...(classic ? posClassicSectionHeader : posSectionHeader),
        mb: 0, borderRadius: 0, borderInline: 0, p: { xs: 1.5, sm: 2.25 },
        ...(classic && { bgcolor: "#e5f0fc", borderTop: "3px solid #1976d2", borderBottomColor: "#cfe3fa" }),
      }}>
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "flex-start" }}
          justifyContent="space-between" useFlexGap flexWrap="wrap" gap={1.5}>
          <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0, flex: { sm: "1 1 240px" } }}>
            <Box sx={{ ...posSectionIcon, ...(classic && { bgcolor: "#1976d2", color: "#fff" }) }}><PointOfSaleRoundedIcon /></Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" display="block" sx={{ fontWeight: 800, color: classic ? "#135da5" : "#ffd454" }}>Cobro rápido</Typography>
              <Typography component="h2" variant="h6" sx={{ fontWeight: 900, color: "inherit", lineHeight: 1.2, overflowWrap: "anywhere" }}>
                {quickSaleName(product)}
              </Typography>
            </Box>
          </Stack>
          {browseButton}
        </Stack>
        {quickSalePrice(product) != null && <Chip size="small" label={`${cashMoney(quickSalePrice(product))} / kg`}
          sx={{ alignSelf: "flex-start", ...(classic ? { bgcolor: "#d4e7fb", color: "#135da5", fontWeight: 800 } : posHeaderChip) }} />}
      </Stack>
      <Box sx={{
        display: "grid", gridTemplateColumns: "minmax(0, 1fr)", alignItems: "start", gap: { xs: 1.5, sm: 2.25 },
        p: { xs: 1.5, sm: 2.25 },
        "@container quick-sale (min-width: 580px)": { gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.1fr)" },
      }}>
        <QuickSalePhoto key={productId} product={product} posId={posId} catalogImage={catalogImage} classic={classic} />
        <Stack component="form" spacing={1.75} onSubmit={submit} sx={{ minWidth: 0 }}>
          {available.length > 1 && (
            <Stack direction={{ xs: "column", sm: "row" }} useFlexGap flexWrap="wrap" gap={1}>
              {available.filter(item => quickSaleProductId(item) !== productId).map(item => (
                <Button key={quickSaleProductId(item)} variant="outlined" startIcon={<SwapHorizRoundedIcon />} disabled={disabled}
                  onClick={() => { setSelection(quickSaleProductId(item)); setError(""); setSale(null); input.current?.focus(); }}
                  sx={{ ...outlineButton, minWidth: 0, whiteSpace: "normal", overflowWrap: "anywhere" }}>
                  Cambiar a {quickSaleName(item)}
                </Button>
              ))}
            </Stack>
          )}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            {captureFields.map(field => {
              const editing = mode === field.type;
              const invalid = editing && Boolean(value.trim()) && !parsed;
              return (
                <TextField key={field.type} name={field.name} label={field.label} placeholder={field.placeholder}
                  autoFocus={field.type === "weight"} inputRef={field.type === "weight" ? input : undefined}
                  value={editing ? value : calculated} disabled={disabled} error={invalid} inputProps={{ inputMode: "decimal" }}
                  helperText={invalid ? field.error : undefined} fullWidth
                  onFocus={event => { if (!editing && calculated) event.target.select(); }}
                  onChange={event => { setMode(field.type); setValue(event.target.value); setError(""); setSale(null); }}
                  sx={{
                    minWidth: 0,
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      bgcolor: editing ? classic ? "#edf5ff" : "#fff8e2" : "#fff",
                      color: "#172033",
                      "&:not(.Mui-error) .MuiOutlinedInput-notchedOutline": {
                        borderColor: classic ? "#aabfd5" : "#d8cda9",
                      },
                    },
                    "& .MuiInputBase-input": { minWidth: 0, textAlign: "right", fontSize: { xs: 21, sm: 24 }, fontWeight: 800, fontVariantNumeric: "tabular-nums" },
                    "& .MuiOutlinedInput-root.Mui-focused:not(.Mui-error) .MuiOutlinedInput-notchedOutline": {
                      borderColor: classic ? "#1976d2" : "#a97400",
                    },
                    "& .MuiInputLabel-root:not(.Mui-error)": { color: classic ? "#31567b" : "#6c5624" },
                  }} />
              );
            })}
          </Stack>
          <Stack spacing={1.25} sx={{
            bgcolor: classic ? "#eef5fa" : "#fffdf7", p: { xs: 1.25, sm: 1.75 }, border: "1px solid",
            borderColor: classic ? "#d6e8fa" : "#eee0b7", borderRadius: 2,
            "& .MuiOutlinedInput-root": { bgcolor: "#fff", borderRadius: 2 },
          }}>
            <TextField select size="small" label="Método de pago" value={method} disabled={disabled} onChange={event => {
              setMethod(event.target.value); setReference(""); setDigits(""); setError("");
            }}>
              {paymentMethods.map(({ key, label }) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
            </TextField>
            {!cash && <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <TextField size="small" label="Referencia" value={reference} disabled={disabled} onChange={event => setReference(event.target.value)} fullWidth />
              <TextField size="small" label="Últimos 4 dígitos" value={digits} disabled={disabled}
                inputProps={{ inputMode: "numeric", maxLength: 4 }} onChange={event => setDigits(event.target.value)} fullWidth />
            </Stack>}
            {error && <Alert severity="error">{error}</Alert>}
            {sale && <Alert severity="success">Venta #{sale.id} cobrada · {cashMoney(sale.total_amount)}</Alert>}
            <Button type="submit" variant="contained" disabled={disabled || !valid}
              startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <PaymentsRoundedIcon />}
              sx={{ ...(classic ? classicProductAction : posHeaderButton), minHeight: 52, fontSize: "1rem", fontWeight: 900 }}>
              {busy ? "Cobrando…" : "Cobrar"}
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Paper>
  );
}
