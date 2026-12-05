import React, { useMemo, useState } from "react";
import { Alert, Box, Button, CircularProgress, IconButton, MenuItem, Pagination, Paper, Stack, TextField, Typography } from "@mui/material";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import { posHeaderButton, posHeaderInput, posMobileCard, posSectionHeader, posSectionIcon, posSectionTitle } from "../POS/posSectionStyles";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import posClient from "../../config/axiosClientPOS";
import { useDebounce } from "../../hooks/useDebounce";
import { activeVariant, hasProductVariants } from "../../utils/productInventory";
import { productQuotes, quoteError, quoteMoney } from "../../services/productQuotes";
import { useVehicleMutation } from "../vehicles/VehicleRecordFields";
import QuoteHistory from "./QuoteHistory";
import useQuoteQuery from "./useQuoteQuery";

const emptyCustomer = { customer_name: "", customer_phone: "", notes: "" };
const decimal = value => /^\d+(?:[.,]\d+)?$/.test(String(value ?? "").trim())
  ? Number(String(value).trim().replace(",", "."))
  : NaN;

function lineAmounts(line) {
  const quantity = decimal(line.quantity);
  const override = line.unit_price.trim() !== "";
  const price = decimal(override ? line.unit_price : line.catalogPrice);
  const valid = Number.isFinite(quantity) && quantity > 0 && (!override || (Number.isFinite(price) && price >= 0));
  return { quantity, price, override, valid, cents: valid && Number.isFinite(price) && price >= 0 ? Math.round(quantity * price * 100) : null };
}

export default function POSProductQuotes({ branchId, classic }) {
  const api = useMemo(() => productQuotes(posClient, branchId), [branchId]);
  const [search, setSearch] = useState("");
  const term = useDebounce(search.trim(), 300);
  const [page, setPage] = useState(1);
  const results = useQuoteQuery(api, "products", term, page);
  const [variantIds, setVariantIds] = useState({});
  const [lines, setLines] = useState([]);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [issued, setIssued] = useState(null);
  const [error, setError] = useState("");
  const mutation = useVehicleMutation();
  const amounts = lines.map(lineAmounts);
  const valid = amounts.length > 0 && amounts.every(line => line.valid);
  const estimate = valid && amounts.every(line => line.cents != null) ? amounts.reduce((sum, line) => sum + line.cents, 0) / 100 : null;
  const changeLine = (key, field, value) => setLines(previous => previous.map(line => line.key === key ? { ...line, [field]: value } : line));

  const addProduct = (product, variant) => {
    const key = `${product.id}:${variant?.id ?? ""}`;
    setLines(previous => previous.some(line => line.key === key) ? previous : [...previous, {
      key, product_id: product.id, variant_id: variant?.id, quantity: "1", unit_price: "",
      label: variant ? `${product.name} · ${variant.name || variant.sku || variant.id}` : product.name,
      catalogPrice: variant?.price ?? variant?.unit_price ?? product.price ?? product.unit_price,
    }]);
  };

  const submit = event => {
    event.preventDefault();
    if (!valid || mutation.busy) return;
    void mutation.run(async signal => {
      setError("");
      const fields = Object.fromEntries(Object.entries(customer).filter(([, value]) => value.trim()).map(([key, value]) => [key, value.trim()]));
      const items = lines.map((line, index) => {
        const { quantity, price, override } = amounts[index];
        return { product_id: line.product_id, ...(line.variant_id != null && { variant_id: line.variant_id }),
          quantity, ...(override && { unit_price: price }) };
      });
      try {
        const quote = await api.issue({ ...fields, items }, signal);
        if (signal.aborted) return;
        if (quote?.id == null) {
          setError("La API no identificó el documento emitido. Revisa el historial antes de volver a emitir.");
          return;
        }
        setIssued(quote);
        setLines([]);
        setCustomer(emptyCustomer);
      } catch (failure) {
        if (!signal.aborted) setError(quoteError(failure, "No se pudo confirmar la emisión. Revisa el historial antes de volver a emitir."));
      }
    });
  };

  return <Stack spacing={2}>
    <Paper component="header" elevation={0} sx={classic
      ? { ...posSectionHeader, bgcolor: "#fff", border: "1px solid #dce3ec", color: "#172033", mb: 0 }
      : { ...posSectionHeader, mb: 0 }}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box sx={classic ? { ...posSectionIcon, bgcolor: "transparent", color: "info.main" } : posSectionIcon}><RequestQuoteOutlinedIcon /></Box>
        <Typography component="h2" sx={classic ? { ...posSectionTitle, color: "#172033 !important", fontSize: 26 } : posSectionTitle}>Nueva cotización</Typography>
      </Stack>
    </Paper>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" }, gap: 2, alignItems: "start" }}>
      <Stack component={Paper} variant="outlined" spacing={2} sx={{ ...posMobileCard, ...(classic && { borderTop: "1px solid #dce3ec" }), p: 2 }}>
        <TextField label="Buscar productos para cotizar" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} size="small" sx={classic ? undefined : posHeaderInput} />
        {(term !== search.trim() || results.loading) && <CircularProgress size={24} aria-label="Consultando productos" />}
        {term === search.trim() && results.error && <Alert severity="error" action={<Button onClick={results.refresh}>Reintentar</Button>}>{quoteError(results.error, "No se pudo buscar productos.")}</Alert>}
        {term === search.trim() && results.data?.rows.length === 0 && <Typography color="text.secondary">No se encontraron productos.</Typography>}
        {term === search.trim() && results.data?.rows.map(product => {
          const variants = (Array.isArray(product.variants) ? product.variants : []).filter(activeVariant);
          const variant = variants.find(row => String(row.id) === variantIds[product.id]);
          const needsVariant = hasProductVariants(product);
          const price = variant?.price ?? variant?.unit_price ?? product.price ?? product.unit_price;
          const added = lines.some(line => line.key === `${product.id}:${variant?.id ?? ""}`);
          return <Stack key={product.id} spacing={1} sx={{ borderTop: 1, borderColor: "divider", pt: 1.5 }}>
            <Typography fontWeight={700}>{product.name}</Typography>
            <Typography variant="body2" color="text.secondary">{[product.sku, quoteMoney(price)].filter(Boolean).join(" · ")}</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              {variants.length > 0 && <TextField select label={`Variante de ${product.name}`} size="small" fullWidth value={variant ? String(variant.id) : ""}
                onChange={event => setVariantIds(previous => ({ ...previous, [product.id]: event.target.value }))}>
                {variants.map(row => <MenuItem key={row.id} value={String(row.id)}>{row.name || row.sku || row.id}</MenuItem>)}
              </TextField>}
              <Button variant="outlined" disabled={mutation.busy || added || (needsVariant && !variant)} onClick={() => addProduct(product, variant)}
                aria-label={`Agregar ${product.name} a la cotización`}>{added ? "Agregado" : "Agregar"}</Button>
            </Stack>
          </Stack>;
        })}
        {term === search.trim() && results.data?.lastPage > 1 && <Pagination count={results.data.lastPage} page={page} onChange={(_, value) => setPage(value)} />}
      </Stack>
      <Paper variant="outlined" sx={{ ...posMobileCard, ...(classic && { borderTop: "1px solid #dce3ec" }), p: 2 }}>
        <Box component="form" onSubmit={submit}>
          <Stack component="fieldset" spacing={2} disabled={mutation.busy} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
            <Typography component="legend" variant="h6">Partidas y cliente</Typography>
            {!lines.length && <Typography color="text.secondary">Agrega productos para emitir la cotización.</Typography>}
            {lines.map((line, index) => <Stack spacing={1} key={line.key} sx={{ borderBottom: 1, borderColor: "divider", pb: 2 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography fontWeight={700}>{line.label}</Typography>
                <IconButton aria-label={`Quitar ${line.label}`} onClick={() => setLines(previous => previous.filter(item => item.key !== line.key))}><DeleteOutlineIcon /></IconButton>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <TextField label="Cantidad" fullWidth size="small" value={line.quantity} error={!(amounts[index].quantity > 0)}
                  onChange={event => changeLine(line.key, "quantity", event.target.value)} inputProps={{ inputMode: "decimal", "aria-label": `Cantidad de ${line.label}` }} />
                <TextField label="Precio acordado" fullWidth size="small" value={line.unit_price}
                  error={amounts[index].override && !(amounts[index].price >= 0)}
                  helperText={`Precio de catálogo ${quoteMoney(line.catalogPrice)}`}
                  onChange={event => changeLine(line.key, "unit_price", event.target.value)} inputProps={{ inputMode: "decimal", "aria-label": `Precio acordado de ${line.label}` }} />
              </Stack>
              <Typography align="right" variant="body2">Importe estimado {quoteMoney(amounts[index].cents == null ? null : amounts[index].cents / 100)}</Typography>
            </Stack>)}
            <TextField label="Nombre del cliente" size="small" value={customer.customer_name} onChange={event => setCustomer({ ...customer, customer_name: event.target.value })} />
            <TextField label="Teléfono" type="tel" size="small" value={customer.customer_phone} onChange={event => setCustomer({ ...customer, customer_phone: event.target.value })} />
            <TextField label="Notas" multiline minRows={2} size="small" value={customer.notes} onChange={event => setCustomer({ ...customer, notes: event.target.value })} />
            <Typography fontWeight={800} aria-live="polite">Total estimado {quoteMoney(estimate)}</Typography>
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" variant="contained" disabled={!valid || mutation.busy}
              sx={classic ? { textTransform: "none", fontWeight: 800 } : posHeaderButton}>
              {mutation.busy ? "Emitiendo…" : "Emitir cotización"}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
    <QuoteHistory key={issued?.id ?? "initial"} api={api} issued={issued} posStyle={classic ? "classic" : "current"} />
  </Stack>;
}
