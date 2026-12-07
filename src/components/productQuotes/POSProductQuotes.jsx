import React, { useMemo, useState } from "react";
import { Alert, Autocomplete, Badge, Box, Button, CircularProgress, Drawer, IconButton, MenuItem, Pagination, Paper, Stack, Tab, Tabs, TextField, Typography, useMediaQuery, useTheme } from "@mui/material";
import PointOfSaleOutlinedIcon from "@mui/icons-material/PointOfSaleOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import { FiPackage } from "react-icons/fi";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import AddShoppingCartOutlinedIcon from "@mui/icons-material/AddShoppingCartOutlined";
import { posHeaderButton, posMobileCard } from "../POS/posSectionStyles";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import posClient from "../../config/axiosClientPOS";
import useProductSearchPreference from "../../hooks/useProductSearchPreference";
import { useDebounce } from "../../hooks/useDebounce";
import { activeVariant, hasProductVariants } from "../../utils/productInventory";
import { productQuotes, quoteCategories, quoteError, quoteImage, quoteMoney } from "../../services/productQuotes";
import { useVehicleMutation } from "../vehicles/VehicleRecordFields";
import CategoriesRail from "../POS/CategoriesRail";
import ProductSearchBar from "../products-list/ProductSearchBar";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import QuoteHistory from "./QuoteHistory";
import useQuoteQuery from "./useQuoteQuery";

import { classicQuotePanel as classicPanel, classicQuoteButton as classicButton } from "./quoteStyles";

const emptyCustomer = { customer_name: "", customer_phone: "", customer_email: "", notes: "" };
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

export default function POSProductQuotes({ branchId, posName, posLocationId, classic, checkout }) {
  const api = useMemo(() => productQuotes(posClient, branchId), [branchId]);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useProductSearchPreference(posLocationId, "pos");
  const [category, setCategory] = useState(null);
  const term = useDebounce(search.trim(), 300);
  const [page, setPage] = useState(1);
  const results = useQuoteQuery(api, "products", term, page, searchField, category);
  const categoryQuery = useQuoteQuery(api, posLocationId ? "categories" : null, posLocationId);
  const categories = [...new Map([...(categoryQuery.data ?? []), ...(results.data?.rows ?? []).flatMap(quoteCategories)]
    .filter(row => row.id != null && row.name).map(row => [String(row.id), row])).values()];
  const [variantIds, setVariantIds] = useState({});
  const [lines, setLines] = useState([]);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [client, setClient] = useState(null);
  const [clientSearch, setClientSearch] = useState("");
  const clientTerm = useDebounce(clientSearch.trim(), 300);
  const clients = useQuoteQuery(api, !client && clientTerm && clientTerm === clientSearch.trim() ? "clients" : null, clientTerm);
  const canIssueForCustomer = Boolean(client?.id ?? client?.client_id) || Boolean(customer.customer_name.trim());
  const wideScreen = useMediaQuery(useTheme().breakpoints.up("md"));
  const [categoryOpen, setCategoryOpen] = useState(false);
  const mobileCategories = classic && !wideScreen;
  const selectCategory = id => {
    setCategory(id);
    setPage(1);
    setCategoryOpen(false);
  };
  const [cartOpen, setCartOpen] = useState(false);
  const [view, setView] = useState("new");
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
      image: quoteImage(variant) ?? quoteImage(product),
      catalogPrice: variant?.price ?? variant?.unit_price ?? product.price ?? product.unit_price,
    }]);
  };

  const submit = event => {
    event.preventDefault();
    if (!valid || !canIssueForCustomer || mutation.busy) return;
    void mutation.run(async signal => {
      setError("");
      const contact = client
        ? { client_id: client.id ?? client.client_id }
        : { customer_name: customer.customer_name.trim(),
            ...(customer.customer_phone.trim() && { customer_phone: customer.customer_phone.trim() }),
            ...(customer.customer_email.trim() && { customer_email: customer.customer_email.trim() }) };
      const notes = customer.notes.trim();
      const items = lines.map((line, index) => {
        const { quantity, price, override } = amounts[index];
        return { product_id: line.product_id, ...(line.variant_id != null && { variant_id: line.variant_id }),
          quantity, ...(override && { unit_price: price }) };
      });
      try {
        const quote = await api.issue({ ...contact, ...(notes && { notes }), items }, signal);
        if (signal.aborted) return;
        if (quote?.id == null) {
          setError("La API no identificó el documento emitido. Revisa el historial antes de volver a emitir.");
          return;
        }
        setIssued(quote);
        setCartOpen(false);
        setView("history");
        setLines([]);
        setCustomer(emptyCustomer);
        setClient(null);
        setClientSearch("");
      } catch (failure) {
        if (!signal.aborted) setError(quoteError(failure, "No se pudo confirmar la emisión. Revisa el historial antes de volver a emitir."));
      }
    });
  };

  const quoteCart = (
  <Paper variant="outlined" sx={{ ...posMobileCard, ...(classic ? classicPanel : { borderColor: "#d9d5cb", borderTop: "none" }), p: 2, alignSelf: "start" }}>
    {!classic && <Typography component="h3" fontWeight={900} sx={{ bgcolor: "#1c1f24", color: "#fff", borderTop: "3px solid #ffba08", mx: -2, mt: -2, mb: 2, px: 2, py: 1.25 }}>Tu cotización</Typography>}
    <Box component="form" onSubmit={submit}>
      <Stack component="fieldset" spacing={2} disabled={mutation.busy} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Typography component="legend" variant="h6">Partidas y cliente</Typography>
        {!lines.length && <Typography color="text.secondary">Agrega productos para emitir la cotización.</Typography>}
        {lines.map((line, index) => <Stack spacing={1} key={line.key} sx={{ borderBottom: 1, borderColor: "divider", pb: 2 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            {line.image && <Box component="img" src={line.image} alt="" sx={{ width: 42, height: 42, mr: 1, objectFit: "contain" }} />}
            <Typography fontWeight={700} sx={{ flex: 1 }}>{line.label}</Typography>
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
        <Autocomplete
          options={client ? [client] : clients.data ?? []} value={client} inputValue={clientSearch}
          onInputChange={(_, value) => setClientSearch(value)} onChange={(_, value) => setClient(value)}
          getOptionLabel={row => row.name || row.nombre_alias || row.nombre || row.email || `#${row.id ?? row.client_id}`}
          getOptionKey={row => row.id ?? row.client_id}
          filterOptions={options => options} loading={clients.loading || (!client && clientTerm !== clientSearch.trim())}
          noOptionsText={clientSearch.trim() ? "Sin clientes registrados" : "Escribe para buscar"}
          renderInput={params => <TextField {...params} label="Buscar cliente registrado" size="small" />}
        />
        {clients.error && <Alert severity="error" action={<Button onClick={clients.refresh}>Reintentar</Button>}>{quoteError(clients.error, "No se pudieron buscar clientes.")}</Alert>}
        {!client && <>
          <TextField label="Nombre del cliente" required size="small" value={customer.customer_name} onChange={event => setCustomer({ ...customer, customer_name: event.target.value })} />
          <TextField label="Teléfono" type="tel" size="small" value={customer.customer_phone} onChange={event => setCustomer({ ...customer, customer_phone: event.target.value })} />
          <TextField label="Correo electrónico" type="email" size="small" value={customer.customer_email} onChange={event => setCustomer({ ...customer, customer_email: event.target.value })} />
        </>}
        <TextField label="Notas" multiline minRows={2} size="small" value={customer.notes} onChange={event => setCustomer({ ...customer, notes: event.target.value })} />
        <Typography fontWeight={800} aria-live="polite" sx={classic ? { bgcolor: "#e2edf2", color: "#172033", borderRadius: 2, p: 1.5, textAlign: "right" } : undefined}>Total estimado {quoteMoney(estimate)}</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <Button type="submit" variant="contained" disabled={!valid || !canIssueForCustomer || mutation.busy}
          sx={classic ? classicButton : posHeaderButton}>
          {mutation.busy ? "Emitiendo…" : "Emitir cotización"}
        </Button>
      </Stack>
    </Box>
  </Paper>
  );

  return <Stack spacing={2}>
    <header className="bg-dark text-white p-4 shadow rounded border border-light" aria-labelledby="quote-section-heading">
      <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
        <div>
          <h2 id="quote-section-heading" className="text-white mb-1 d-flex align-items-center gap-2">
            <ShoppingCartRoundedIcon aria-hidden="true" /> Cotizaciones
          </h2>
          <div className="small"><span className="badge bg-warning text-dark d-inline-flex align-items-center gap-1">
            <PointOfSaleOutlinedIcon aria-hidden="true" sx={{ fontSize: 16 }} />
            {posName || (posLocationId ? `POS #${posLocationId}` : "Punto de venta")}
          </span></div>
        </div>
        {view === "new" && <Box sx={{ display: "flex", alignItems: "center", width: { xs: "100%", sm: "auto" }, p: 0.75, borderRadius: "18px", border: "1px solid rgba(255,255,255,0.1)", background: "linear-gradient(120deg, #292c30, #202226)", boxShadow: "0 6px 20px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.035)" }}>
          <Box role="status" aria-live="polite" sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 1.25, py: 0.75, flex: 1 }}>
            <Box sx={{ display: { xs: "none", sm: "grid" }, placeItems: "center", width: 40, height: 40, borderRadius: "12px", color: "#f6ce73", bgcolor: "rgba(246,206,115,0.10)", border: "1px solid rgba(246,206,115,0.12)" }}>
              <FiPackage size={21} aria-hidden="true" />
            </Box>
            <Box>
              <Typography sx={{ color: "#a8adb5", fontSize: 11 }}>{term || category != null ? "Resultados de la búsqueda" : "Total del catálogo"}</Typography>
              {results.loading || term !== search.trim() ? <Typography sx={{ color: "#fff", fontSize: 13 }}>Consultando…</Typography> :
                <Stack direction="row" alignItems="baseline" spacing={0.75}>
                  <Typography sx={{ color: "#fff", fontSize: 26, fontWeight: 700, lineHeight: 1.2 }}>{results.data?.total?.toLocaleString("es-MX") ?? "—"}</Typography>
                  <Typography sx={{ color: "#d0d3d8", fontSize: 12 }}>productos</Typography>
                </Stack>}
            </Box>
          </Box>
          <IconButton aria-label="Actualizar productos" disabled={results.loading} onClick={results.refresh}
            sx={{ width: 40, height: 44, color: "#f6ce73", borderRadius: "11px", "&:hover": { bgcolor: "rgba(246,206,115,0.12)" } }}>
            <RefreshRoundedIcon />
          </IconButton>
        </Box>}
      </div>
      {view === "new" && <ProductSearchBar searchTerm={search} setSearchTerm={value => { setSearch(value); setPage(1); }}
        searchField={searchField} setSearchField={value => { setSearchField(value); setPage(1); }} showOeNumber />}
      <Tabs value={view} onChange={(_, next) => setView(next)} aria-label="Vistas de Cotizaciones" sx={{
        "& .MuiTabs-indicator": { display: "none" },
        "& .MuiTabs-list, & .MuiTabs-flexContainer": { flexWrap: "wrap", gap: 1 },
        "& .MuiTab-root": { minHeight: 40, minWidth: 0, border: "1px solid #ffc107", borderRadius: 1.5, color: "#ffc107",
          fontWeight: 700, textTransform: "none", "&.Mui-selected": { bgcolor: "#ffc107", color: "#17191c" },
          "&:hover": { bgcolor: "#ffc107", color: "#17191c" } },
      }}>
        <Tab id="quote-new-tab" aria-controls="quote-new-panel" label="Nueva cotización" value="new" />
        <Tab id="quote-history-tab" aria-controls="quote-history-panel" label="Historial" value="history" />
      </Tabs>
    </header>
    <Box role="tabpanel" id="quote-new-panel" aria-labelledby="quote-new-tab" hidden={view !== "new"}>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: classic ? "210px minmax(0, 1fr)" : "minmax(0, 1fr)", lg: classic ? "210px minmax(0, 1fr)" : "210px minmax(0, 1fr) minmax(320px, 0.85fr)" }, gap: 2, alignItems: "stretch" }}>
      {!mobileCategories && <CategoriesRail classic={classic} categories={categories} selectedCategoryId={category} loading={categoryQuery.loading}
        onSelect={selectCategory} />}
      <Stack component={Paper} variant="outlined" spacing={2} sx={{ ...posMobileCard, ...(classic && classicPanel), p: classic ? { xs: 1, sm: 2 } : 2 }}>
        {!classic && <Typography variant="subtitle1" fontWeight={900} sx={{ bgcolor: "#1c1f24", color: "#ffba08", mx: -2, mt: -2, px: 2, py: 1 }}>Productos</Typography>}
        {(term !== search.trim() || results.loading) && <CircularProgress size={24} aria-label="Consultando productos" />}
        {term === search.trim() && results.error && <Alert severity="error" action={<Button onClick={results.refresh}>Reintentar</Button>}>{quoteError(results.error, "No se pudo buscar productos.")}</Alert>}
        {term === search.trim() && results.data?.rows.length === 0 && <Typography color="text.secondary">No se encontraron productos.</Typography>}
        <Box sx={{ display: "grid", gridTemplateColumns: classic ? { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } : "minmax(0, 1fr)", gap: classic ? { xs: 1, sm: 1.25 } : 2 }}>
        {term === search.trim() && results.data?.rows.map(product => {
          const variants = (Array.isArray(product.variants) ? product.variants : []).filter(activeVariant);
          const variant = variants.find(row => String(row.id) === variantIds[product.id]);
          const needsVariant = hasProductVariants(product);
          const price = variant?.price ?? variant?.unit_price ?? product.price ?? product.unit_price;
          const added = lines.some(line => line.key === `${product.id}:${variant?.id ?? ""}`);
          const image = quoteImage(variant) ?? quoteImage(product);
          return <Stack key={product.id} spacing={1} direction={classic ? "column" : { xs: "column", sm: "row" }} alignItems={classic ? "stretch" : { sm: "center" }} sx={classic ? { p: { xs: 1, sm: 1.5 }, border: "1px solid #cfe3fa", borderRadius: 3, minWidth: 0, background: "linear-gradient(#eef5fa, #fff)" }
             : { borderTop: 1, borderColor: "divider", pt: 1.5, justifyContent: "space-between" }}>
            <Stack direction={classic ? "column" : "row"} alignItems={classic ? "stretch" : "center"} spacing={1}>
              <Box sx={{ display: "grid", placeItems: "center", flexShrink: 0, borderRadius: 2, bgcolor: "#eef2f6", overflow: "hidden",
                ...(classic ? { position: "relative", width: "100%", aspectRatio: { xs: "1 / 1", sm: "4 / 3" }, maxHeight: 180 } : { width: 52, height: 52 }),
              }}>
                {image ? <Box component="img" src={image} alt={product.name} sx={{ display: "block", width: "100%", height: "100%", objectFit: "contain",
                  ...(classic && { position: "absolute", inset: 0, p: 0.75, boxSizing: "border-box" }),
                }} /> : <Inventory2OutlinedIcon color="disabled" />}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography fontWeight={classic ? 900 : 700} sx={{ overflowWrap: "anywhere" }}>{product.name}</Typography>
                <Typography variant="body2" color="text.secondary">{[variant?.sku ?? product.sku, (variant?.oe_number ?? product.oe_number) && `OE ${variant?.oe_number ?? product.oe_number}`, quoteMoney(price)].filter(Boolean).join(" · ")}</Typography>
                {quoteCategories(product).length > 0 && <Typography variant="caption" color="text.secondary">{quoteCategories(product).map(category => category.name).join(" · ")}</Typography>}
              </Box>
            </Stack>
            <Stack direction={classic ? "column" : { xs: "row", sm: "column", xl: "row" }} spacing={1} sx={classic ? { flex: 1, justifyContent: "flex-end" } : { minWidth: { sm: 115 }, maxWidth: { sm: "52%" } }}>
              {variants.length > 0 && <TextField select label={`Variante de ${product.name}`} size="small" fullWidth value={variant ? String(variant.id) : ""}
                onChange={event => setVariantIds(previous => ({ ...previous, [product.id]: event.target.value }))}>
                {variants.map(row => <MenuItem key={row.id} value={String(row.id)}>{row.name || row.sku || row.id}</MenuItem>)}
              </TextField>}
              <Button variant={classic ? "contained" : "outlined"} disableElevation={classic} sx={classic ? classicButton : undefined}
                startIcon={classic && !added ? <AddShoppingCartOutlinedIcon /> : undefined} disabled={mutation.busy || added || (needsVariant && !variant)} onClick={() => addProduct(product, variant)}
                aria-label={`Agregar ${product.name} a la cotización`}>{added ? "Agregado" : "Agregar"}</Button>
            </Stack>
          </Stack>;
        })}
        </Box>
        {term === search.trim() && results.data?.lastPage > 1 && <Pagination count={results.data.lastPage} page={page} onChange={(_, value) => setPage(value)} />}
      </Stack>
      {!classic && quoteCart}
    </Box>
    </Box>
    {mobileCategories && view === "new" && <>
      <IconButton aria-label="Abrir categorías" title="Categorías" aria-haspopup="dialog" aria-expanded={categoryOpen}
        onClick={() => setCategoryOpen(true)} sx={{
          position: "fixed", left: 20, bottom: 96, zIndex: theme => theme.zIndex.speedDial,
          width: 56, height: 56, bgcolor: "#273445", color: "#fff", boxShadow: "0 18px 40px #0003",
          "&:hover": { bgcolor: "#34465d" },
        }}>
        <Badge color="warning" variant="dot" invisible={category == null}><CategoryOutlinedIcon /></Badge>
      </IconButton>
      <Drawer anchor="left" open={categoryOpen} onClose={() => setCategoryOpen(false)}
        slotProps={{ paper: { role: "dialog", "aria-modal": "true", "aria-label": "Elegir categoría", sx: { width: "min(85vw, 320px)", p: 1.5 } } }}>
        <IconButton aria-label="Cerrar categorías" onClick={() => setCategoryOpen(false)} sx={{ alignSelf: "flex-end" }}><CloseRoundedIcon /></IconButton>
        <CategoriesRail classic vertical categories={categories} selectedCategoryId={category} loading={categoryQuery.loading}
          onSelect={selectCategory} />
      </Drawer>
    </>}
    {classic && view === "new" && <>
      <IconButton aria-label={cartOpen ? "Cerrar carrito de cotización" : "Abrir carrito de cotización"}
        aria-haspopup="dialog" aria-expanded={cartOpen} onClick={() => setCartOpen(open => !open)} sx={{
          position: "fixed", right: 20, bottom: 96, zIndex: theme => theme.zIndex.speedDial,
          width: 64, height: 64, borderRadius: "50%",
          background: "linear-gradient(135deg, #f59e0b, #fbbf24)", color: "#111827",
          border: "1px solid #0002", boxShadow: "0 18px 40px #0003",
        }}>
        <Badge badgeContent={lines.length} color="error"><RequestQuoteOutlinedIcon /></Badge>
      </IconButton>
      <Drawer anchor={wideScreen ? "right" : "bottom"} open={cartOpen}
        onClose={mutation.busy ? undefined : () => setCartOpen(false)}
        slotProps={{ paper: { role: "dialog", "aria-modal": "true", "aria-labelledby": "quote-cart-title",
          sx: { height: "100svh", maxHeight: "100svh", width: wideScreen ? 416 : "100%", bgcolor: "#fff" } } }}>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{
          position: "sticky", top: 0, zIndex: 1, bgcolor: "#fff", p: 1.5, borderBottom: 1, borderColor: "divider",
        }}>
          <ShoppingCartRoundedIcon color="primary" />
          <Box sx={{ flex: 1 }}>
            <Typography id="quote-cart-title" component="h2" variant="h6" fontWeight={900}>Carrito de cotización</Typography>
            <Typography variant="body2" color="text.secondary">{lines.length} producto(s)</Typography>
          </Box>
          <IconButton aria-label="Cerrar carrito" disabled={mutation.busy} onClick={() => setCartOpen(false)}><CloseRoundedIcon /></IconButton>
        </Stack>
        <Box sx={{ p: 1.5 }}>{quoteCart}</Box>
      </Drawer>
    </>}
    <Box role="tabpanel" id="quote-history-panel" aria-labelledby="quote-history-tab" hidden={view !== "history"}>
      {view === "history" && <QuoteHistory api={api} issued={issued} checkout={checkout} posStyle={classic ? "classic" : "current"} />}
    </Box>
  </Stack>;
}
