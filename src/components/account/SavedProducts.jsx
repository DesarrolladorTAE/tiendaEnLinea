import React, { useState } from "react";
import { Alert, Avatar, Box, Button, Checkbox, FormControlLabel, LinearProgress, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import { CompareArrows, DownloadOutlined, FavoriteBorder, DeleteOutline } from "@mui/icons-material";
import { Link } from "react-router-dom";
import RecargaModal from "../../wrappers/product/RecargaModal";
import SEO from "../seo";
import { useAccountProducts } from "./AccountProducts";
import { downloadComparisonImage } from "./comparisonImage";

const comparisonLimit = 3;
const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const price = (product) => product.precio == null ? "—" : money.format(product.precio);
const productName = (product) => String(product.nombre || product.id);
const fields = [
  ["Compañía", (product) => product.compania],
  ["Tipo", (product) => product.tipo],
  ["Precio", price],
  ["Vigencia", (product) => product.vigencia],
  ["Beneficios", (product) => Array.isArray(product.beneficios) ? product.beneficios.join(" · ") : product.beneficios],
];

function ProductName({ product }) {
  return (
    <Stack direction="row" alignItems="center" gap={1}>
      <Avatar variant="rounded" src={product.imagen || undefined} alt=""
        sx={{ width: 34, height: 34, bgcolor: "action.selected", color: "primary.main", fontSize: 14,
          "& img": { objectFit: "contain", p: 0.35, bgcolor: "#fff" } }}>
        {productName(product).slice(0, 1).toUpperCase()}
      </Avatar>
      <Box sx={{ overflowWrap: "anywhere" }}>
        <Typography variant="body2" fontWeight={800}>{productName(product)}</Typography>
        {product.disponible === false && <Typography variant="caption" color="text.secondary">No disponible</Typography>}
      </Box>
    </Stack>
  );
}

export default function SavedProducts({ comparison = false }) {
  const account = useAccountProducts();
  const [selected, setSelected] = useState(null);
  const [selection, setSelection] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const name = comparison ? "comparaciones" : "favoritos";
  const title = comparison ? "Comparar productos" : "Favoritos";
  const { products, busy, error, loaded } = account[name];
  const remove = comparison ? account.toggleComparison : account.toggleFavorite;
  const needsSelection = comparison && products.length > comparisonLimit;
  const compared = needsSelection && selection ? products.filter(({ id }) => selection.includes(String(id))) : products.slice(0, comparisonLimit);
  const comparisonRows = comparison ? fields.map(([label, value]) => [label, ...compared.map((product) => value(product) || "—")]) : [];
  const Icon = comparison ? CompareArrows : FavoriteBorder;

  function selectProduct(id, checked) {
    const visibleIds = compared.map((product) => String(product.id));
    if (checked && visibleIds.length >= comparisonLimit) return;
    setSelection(checked ? [...visibleIds, id] : visibleIds.filter((item) => item !== id));
  }

  async function exportImage() {
    setExportError("");
    setExporting(true);
    try {
      await downloadComparisonImage(compared.map((product) => ({
        title: product.disponible === false ? `${productName(product)} · No disponible` : productName(product),
        logo: product.imagen,
      })), comparisonRows);
    } catch {
      setExportError("No se pudo generar la imagen. Inténtalo de nuevo.");
    } finally {
      setExporting(false);
    }
  }

  const actions = (product) => (
    <Stack direction="row" flexWrap="wrap" gap={0.5}>
      {product.disponible !== false && product.precio != null && (
        <Button variant="outlined" size="small" onClick={() => setSelected(product)}>Comprar</Button>
      )}
      <Button size="small" disabled={busy} onClick={() => remove(String(product.id))}>Quitar</Button>
    </Stack>
  );

  return (
    <>
      <SEO titleTemplate={title} />
      <Stack spacing={1.5}>
        <Typography component="h1" variant="h4" className="tlr-panel-page-title">{title}</Typography>
        {!account.enabled ? (
          <Button component={Link} to="/iniciar-sesion">Iniciar sesión para ver tu lista</Button>
        ) : (
          <>
            {busy && <LinearProgress aria-label="Actualizando lista" />}
            {error && <Alert severity="error" action={
              <Button color="inherit" disabled={busy} onClick={() => account.reload(name)}>Actualizar</Button>
            }>{error}</Alert>}
            {loaded && (
              <Stack component="section" className="tlr-dashboard-brand-card tlr-commission-hero" spacing={0.5} sx={{ p: 2, borderRadius: "16px" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography component="h2" variant="body2" fontWeight={800}>Productos guardados</Typography>
                  <Box aria-hidden="true" sx={{ display: "grid", placeItems: "center", bgcolor: "#ffffff19", borderRadius: "8px", width: 30, height: 30 }}>
                    <Icon fontSize="small" />
                  </Box>
                </Stack>
                <Typography className="tlr-panel-number" fontSize={24} fontWeight={800}>{products.length}</Typography>
              </Stack>
            )}
            {loaded && !products.length && <Typography>
              {comparison ? "Aún no tienes productos para comparar." : "Aún no tienes favoritos."}
            </Typography>}
            {needsSelection && (
              <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, sm: 2 } }}>
                <Typography component="h2" variant="subtitle1" fontWeight={800}>Elige hasta 3 productos</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {compared.length} de 3 seleccionados. Desmarca uno para elegir otro.
                </Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1 }}>
                  {products.map((product) => {
                    const id = String(product.id);
                    const checked = compared.some((item) => String(item.id) === id);
                    return (
                      <Stack key={id} direction="row" alignItems="center" justifyContent="space-between" gap={1}
                        sx={{ minWidth: 0, border: 1, borderColor: checked ? "primary.main" : "divider", borderRadius: "10px", px: 1 }}>
                        <FormControlLabel sx={{ m: 0, minWidth: 0, overflowWrap: "anywhere" }} label={productName(product)}
                          control={<Checkbox checked={checked} disabled={!checked && compared.length >= comparisonLimit}
                            onChange={(_, value) => selectProduct(id, value)} />} />
                        <Button size="small" disabled={busy} aria-label={`Quitar ${productName(product)} de guardados`}
                          onClick={() => remove(id)} sx={{ minWidth: 44 }}><DeleteOutline fontSize="small" /></Button>
                      </Stack>
                    );
                  })}
                </Box>
              </Paper>
            )}
            {comparison && compared.length > 0 && (
              <Stack direction="row" justifyContent="flex-end">
                <Button variant="outlined" startIcon={<DownloadOutlined />} disabled={exporting} onClick={exportImage}>
                  {exporting ? "Generando imagen…" : "Descargar imagen"}
                </Button>
              </Stack>
            )}
            {exportError && <Alert severity="error">{exportError}</Alert>}
            {needsSelection && !compared.length && <Typography color="text.secondary">Selecciona productos para ver la tabla.</Typography>}
            {(comparison ? compared.length > 0 : products.length > 0) && (
              <TableContainer component={Paper} variant="outlined">
                {comparison ? (
                  <Table size="small" aria-label={title} sx={{ minWidth: 120 + compared.length * 170, tableLayout: "fixed", overflowWrap: "anywhere" }}>
                    <TableHead><TableRow>
                      <TableCell sx={{ width: 120 }}>Producto</TableCell>
                      {compared.map((product) => <TableCell key={product.id}><ProductName product={product} /></TableCell>)}
                    </TableRow></TableHead>
                    <TableBody>
                      {comparisonRows.map(([label, ...values]) => <TableRow key={label}>
                        <TableCell component="th" scope="row" sx={{ fontWeight: 800 }}>{label}</TableCell>
                        {values.map((value, index) => <TableCell key={compared[index].id}>{value}</TableCell>)}
                      </TableRow>)}
                      <TableRow>
                        <TableCell component="th" scope="row" sx={{ fontWeight: 800 }}>Acciones</TableCell>
                        {compared.map((product) => <TableCell key={product.id}>{actions(product)}</TableCell>)}
                      </TableRow>
                    </TableBody>
                  </Table>
                ) : (
                  <Table size="small" aria-label={title} sx={{ minWidth: 350 }}>
                    <TableHead><TableRow>
                      <TableCell>Producto</TableCell><TableCell>Precio</TableCell><TableCell>Acciones</TableCell>
                    </TableRow></TableHead>
                    <TableBody>
                      {products.map((product) => <TableRow key={product.id}>
                        <TableCell><ProductName product={product} /></TableCell>
                        <TableCell className="tlr-panel-number" sx={{ fontWeight: 800 }}>{price(product)}</TableCell>
                        <TableCell>{actions(product)}</TableCell>
                      </TableRow>)}
                    </TableBody>
                  </Table>
                )}
              </TableContainer>
            )}
            <Stack direction="row" flexWrap="wrap" gap={1}>
              <Button variant="outlined" component={Link} to="/recargas">Ver recargas</Button>
              <Button variant="outlined" component={Link} to="/ventas/paquetes">Ver paquetes</Button>
              {!comparison && products.length > 0 && (
                <Button color="error" disabled={busy} onClick={account.clearFavorites}>Vaciar lista</Button>
              )}
            </Stack>
          </>
        )}
      </Stack>
      {account.enabled && selected && (
        <RecargaModal
          open
          onClose={() => setSelected(null)}
          producto={{ id: selected.id, name: selected.nombre, price: Number(selected.precio) }}
          carrier={{ Nombre: selected.compania, Logotipo: selected.imagen, Categoria: selected.tipo }}
        />
      )}
    </>
  );
}
