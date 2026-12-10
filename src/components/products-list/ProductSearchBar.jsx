// src/components/admin/ProductSearchBar.jsx
import React from "react";
import { Box, FormControl, InputAdornment, MenuItem, TextField } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";

const classicLabel = { color: "#334155", fontWeight: 600, "&.Mui-focused": { color: "#1d4ed8" } };
const classicInput = {
  "& .MuiOutlinedInput-root": {
    minHeight: 44, bgcolor: "#fff", color: "#172033", borderRadius: 2,
    "& fieldset": { borderColor: "#aab7c7" },
    "&:hover fieldset": { borderColor: "#64748b" },
    "&.Mui-focused fieldset": { borderColor: "#1d4ed8" },
  },
  "& .MuiSelect-icon, & .MuiInputAdornment-root": { color: "#475569" },
};

const ProductSearchBar = ({ searchTerm, setSearchTerm, searchField = "all", setSearchField, showOeNumber = false, onFocus, onBlur, classic = false, autoFocus = false }) => {
  return (
    <Box className={setSearchField ? "mb-3" : undefined} sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1.5 }}>
      {setSearchField && <TextField select label="Buscar en" size="small" value={searchField} onChange={e => setSearchField(e.target.value)}
        InputLabelProps={{ sx: classic ? classicLabel : { color: "#fdd835", fontWeight: 500, textShadow: "0px 0px 1px #000", "&.Mui-focused": { color: "#fdd835" } } }}
        sx={{ minWidth: { sm: 220 }, ...(classic ? classicInput : { "& .MuiOutlinedInput-root": { bgcolor: "#1a1a1a", color: "#fff", borderRadius: "12px", "& fieldset": { borderColor: "#fff" }, "&:hover fieldset, &.Mui-focused fieldset": { borderColor: "#fff" }, "&.Mui-focused": { boxShadow: "0 0 0 2px rgba(255,255,255,0.1)" } }, "& .MuiSelect-icon": { color: "#fff" } }) }}>
        <MenuItem value="all">Todos los campos</MenuItem>
        <MenuItem value="name">Nombre del producto</MenuItem>
        <MenuItem value="sku">SKU</MenuItem>
        {showOeNumber && <MenuItem value="oe_number">Número OE</MenuItem>}
      </TextField>}
    <FormControl fullWidth>
      <TextField
        variant="outlined"
        size="small"
        label="Buscar productos"
        autoFocus={autoFocus}
        value={searchTerm}
        onFocus={onFocus}
        onBlur={onBlur}
        inputProps={{ inputMode: "search" }}
        onChange={(e) => setSearchTerm(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: classic ? "inherit" : "#fff" }} />
            </InputAdornment>
          ),
          style: classic ? undefined : {
            backgroundColor: "#1a1a1a", // Fondo oscuro
            color: "#fff", // Texto blanco
            borderRadius: "12px",
          },
        }}
        InputLabelProps={classic ? { sx: classicLabel } : {
          style: {
            color: "#fdd835", // Amarillo suave
            fontWeight: 500,
            textShadow: "0px 0px 1px #000",
          },
        }}
        sx={classic ? classicInput : {
          "& .MuiOutlinedInput-root": {
            "& fieldset": {
              borderColor: "#fff", // borde blanco
            },
            "&:hover fieldset": {
              borderColor: "#fff",
            },
            "&.Mui-focused fieldset": {
              borderColor: "#fff",
              boxShadow: "0 0 0 2px rgba(255,255,255,0.1)",
            },
          },
          input: {
            color: "#fff", // texto dentro del input
          },
        }}
      />
    </FormControl>
    </Box>
  );
};

export default ProductSearchBar;
