import React from "react";
import {
  Stack,
  TextField,
  InputAdornment,
  IconButton,
  Paper,
  Typography,
  Box,
  alpha,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import FilterAltRoundedIcon from "@mui/icons-material/FilterAltRounded";

export default function FiltersBar({
  mes,
  folio,
  onChangeMes,
  onChangeFolio,
  onSearch,
  children,
  disabled = false,
  searchLabel = "Buscar por folio",
  searchPlaceholder = "Ej. 000123",
  compact = false,
}) {
  return (
    <Paper
      elevation={0}
      sx={(theme) => compact ? {
        bgcolor: "transparent", boxShadow: "none",
        "& .MuiOutlinedInput-root": { fontSize: 14, height: 36 },
        "& .MuiInputLabel-root": { fontSize: 14 },
      } : ({
        mb: 2,
        p: { xs: 1.5, sm: 2 },
        borderRadius: 4,
        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
        background:
          theme.palette.mode === "dark"
            ? `linear-gradient(180deg, ${alpha("#1f2937", 0.9)}, ${alpha(
                "#111827",
                0.96
              )})`
            : `linear-gradient(180deg, #fbfcff, #ffffff)`,
        boxShadow: `0 10px 30px ${
          theme.palette.mode === "dark"
            ? "rgba(0,0,0,.28)"
            : "rgba(15, 23, 42, .06)"
        }`,
      })}
    >
      <Stack spacing={1.5}>
        {!compact && <Box display="flex" alignItems="center" gap={1}>
          <FilterAltRoundedIcon color="primary" fontSize="small" />
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 800,
              letterSpacing: 0.2,
              color: "text.primary",
            }}
          >
            Filtros de búsqueda
          </Typography>
        </Box>}

        <Stack direction={{ xs: "column", md: "row" }} spacing={compact ? 0 : 1.5}
          sx={compact ? { display: "grid", columnGap: 1.5, rowGap: 2,
            gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1.3fr) minmax(195px, 1fr) minmax(0, 1fr)" },
            "& > *": { minWidth: 0 } } : undefined}>
          {children}
          <TextField
            disabled={disabled}
            label="Mes"
            type="month"
            value={mes}
            onChange={onChangeMes}
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
            sx={{
              maxWidth: compact ? "100%" : { xs: "100%", md: 220 },
              "& .MuiOutlinedInput-root": {
                borderRadius: 3,
                backgroundColor: "background.paper",
              },
            }}
          />

          <TextField
            label={searchLabel}
            value={folio}
            onChange={onChangeFolio}
            placeholder={searchPlaceholder}
            variant="outlined"
            size="small"
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={searchLabel}
                    type={onSearch ? "button" : "submit"}
                    onClick={onSearch}
                    sx={{
                      color: "primary.main",
                      borderRadius: 2,
                      "&:hover": {
                        bgcolor: "primary.main",
                        color: "#fff",
                      },
                    }}
                  >
                    <SearchIcon />
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 3,
                backgroundColor: "background.paper",
              },
            }}
          />
        </Stack>
      </Stack>
    </Paper>
  );
}
