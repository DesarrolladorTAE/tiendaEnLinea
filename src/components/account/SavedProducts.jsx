import React, { useState } from "react";
import { Alert, Box, Button, Container, LinearProgress, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import RecargaModal from "../../wrappers/product/RecargaModal";
import SEO from "../seo";
import { useAccountProducts } from "./AccountProducts";

const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const price = (product) => product.precio == null ? "—" : money.format(product.precio);
const fields = [
  ["Compañía", (product) => product.compania],
  ["Tipo", (product) => product.tipo],
  ["Precio", price],
  ["Vigencia", (product) => product.vigencia],
  ["Beneficios", (product) => Array.isArray(product.beneficios) ? product.beneficios.join(" · ") : product.beneficios],
];

function ProductName({ product }) {
  return (
    <Box>
      {product.imagen && <Box component="img" src={product.imagen} alt="" sx={{ width: 52, height: 52, objectFit: "contain", mr: 1 }} />}
      {product.nombre || product.id}
      {product.disponible === false && <Typography variant="body2">No disponible</Typography>}
    </Box>
  );
}

export default function SavedProducts({ comparison = false }) {
  const account = useAccountProducts();
  const [selected, setSelected] = useState(null);
  const name = comparison ? "comparaciones" : "favoritos";
  const title = comparison ? "Comparar productos" : "Favoritos";
  const { products, limit, busy, error, loaded } = account[name];
  const remove = comparison ? account.toggleComparison : account.toggleFavorite;
  const actions = (product) => (
    <>
      {product.disponible !== false && product.precio != null && (
        <Button onClick={() => setSelected(product)}>Comprar</Button>
      )}
      <Button disabled={busy} onClick={() => remove(String(product.id))}>Quitar</Button>
    </>
  );

  return (
    <>
      <SEO titleTemplate={title} />
      <Container maxWidth={false} disableGutters>
        <Typography component="h1" variant="h4" gutterBottom className="tlr-panel-page-title">{title}</Typography>
        {!account.enabled ? (
          <Button component={Link} to="/iniciar-sesion">Iniciar sesión para ver tu lista</Button>
        ) : (
          <>
            {busy && <LinearProgress aria-label="Actualizando lista" />}
            {error && <Alert severity="error" action={
              <Button color="inherit" disabled={busy} onClick={() => account.reload(name)}>Actualizar</Button>
            }>{error}</Alert>}
            {loaded && !products.length && <Typography>
              {comparison ? "Aún no tienes productos para comparar." : "Aún no tienes favoritos."}
            </Typography>}
            {products.length > 0 && (
              <TableContainer component={Paper} variant="outlined" sx={{ my: 1.5 }}>
                {comparison ? (
                  <Table size="small" aria-label={title}>
                    <TableHead><TableRow>
                      <TableCell>Producto ({products.length}/{limit})</TableCell>
                      {products.map((product) => <TableCell key={product.id}><ProductName product={product} /></TableCell>)}
                    </TableRow></TableHead>
                    <TableBody>
                      {fields.map(([label, value]) => <TableRow key={label}>
                        <TableCell component="th" scope="row">{label}</TableCell>
                        {products.map((product) => <TableCell key={product.id}>{value(product) || "—"}</TableCell>)}
                      </TableRow>)}
                      <TableRow>
                        <TableCell>Acciones</TableCell>
                        {products.map((product) => <TableCell key={product.id}>{actions(product)}</TableCell>)}
                      </TableRow>
                    </TableBody>
                  </Table>
                ) : (
                  <Table size="small" aria-label={title}>
                    <TableHead><TableRow>
                      <TableCell>Producto</TableCell><TableCell>Precio</TableCell><TableCell>Acciones</TableCell>
                    </TableRow></TableHead>
                    <TableBody>
                      {products.map((product) => <TableRow key={product.id}>
                        <TableCell><ProductName product={product} /></TableCell>
                        <TableCell>{price(product)}</TableCell>
                        <TableCell>{actions(product)}</TableCell>
                      </TableRow>)}
                    </TableBody>
                  </Table>
                )}
              </TableContainer>
            )}
            {!comparison && products.length > 0 && (
              <Button color="error" disabled={busy} onClick={account.clearFavorites}>Vaciar lista</Button>
            )}
            <Button component={Link} to="/recargas">Ver recargas</Button>
            <Button component={Link} to="/ventas/paquetes">Ver paquetes</Button>
          </>
        )}
      </Container>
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
