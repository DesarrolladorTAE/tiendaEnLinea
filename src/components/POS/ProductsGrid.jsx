import React from "react";
import { Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import ProductCard from "./ProductCard";

export function POSProductsTable({ label, lastColumn, lastColumnWidth, children }) {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3, borderColor: "rgba(25,28,32,0.12)", overflow: "hidden", boxShadow: "0 10px 24px rgba(0,0,0,0.06)" }}>
      <Table size="small" aria-label={label} sx={{
        tableLayout: "fixed",
        "& .MuiTableCell-root": { px: { xs: 0.75, md: 2 }, py: { xs: 0.5, md: 1.25 }, borderColor: "rgba(0,0,0,0.06)" },
        "& tbody tr:last-child td": { borderBottom: 0 },
        "& tbody tr:hover": { bgcolor: "rgba(255,186,8,0.08)" },
      }}>
        <TableHead sx={{ bgcolor: "#1c1f24", "& th": { fontWeight: 900, color: "#ffba08", fontSize: { xs: "0.7rem", md: "0.8rem" }, borderColor: "#1c1f24" } }}>
          <TableRow>
            <TableCell aria-label="Imagen" sx={{ width: { xs: 48, md: 88 } }}>
              <ImageOutlinedIcon aria-hidden="true" sx={{ display: { xs: "block", md: "none" }, fontSize: 16 }} />
              <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>Imagen</Box>
            </TableCell>
            <TableCell>Producto</TableCell>
            <TableCell align="right" sx={{ width: lastColumnWidth }}>{lastColumn}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {children}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default function ProductsGrid({ products, ...rowProps }) {
  return (
    <POSProductsTable label="Productos del punto de venta" lastColumn="Físico" lastColumnWidth={{ xs: 54, md: 80 }}>
      {products.map(product => <ProductCard key={product.id} product={product} {...rowProps} />)}
    </POSProductsTable>
  );
}
