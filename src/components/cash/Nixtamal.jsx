import React, { useState, useEffect } from "react";
import { Box, Chip, Stack, TextField, Typography } from "@mui/material";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import GrainOutlinedIcon from "@mui/icons-material/GrainOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import RestaurantOutlinedIcon from "@mui/icons-material/RestaurantOutlined";
import WaterDropOutlinedIcon from "@mui/icons-material/WaterDropOutlined";
import WarehouseOutlinedIcon from "@mui/icons-material/WarehouseOutlined";
import { cashDateTime } from "../../utils/cashControl";
import {
  classicCashAccent,
  classicCashCard,
  classicCashInset,
} from "./classicCashStyles";

const kilos = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 });
const productionMetrics = [
  ["Maíz utilizado", "maize_kg", GrainOutlinedIcon],
  ["Sobrante anterior", "leftover_nixtamal_kg", WaterDropOutlinedIcon],
  ["Nixtamal", "nixtamal_kg", RestaurantOutlinedIcon],
  ["Tortillas estimadas", "estimated_tortilla_kg", Inventory2OutlinedIcon],
];

export function closingNixtamalKg(data) {
  const production = data?.nixtamal ?? data?.session?.nixtamal;
  return (
    data?.closing_nixtamal_kg ??
    production?.reconciliation?.closing_nixtamal_kg ??
    production?.totals?.closing_nixtamal_kg ??
    production?.closing_nixtamal_kg ??
    data?.session?.closing_nixtamal_kg ??
    null
  );
}

export function NixtamalFields({
  config,
  warehouses = [],
  opening = false,
  disabled,
  classic,
  onValidationChange,
}) {
  const [bultos, setBultos] = useState("");
  const [bultosSecondary, setBultosSecondary] = useState("");
  const [leftover, setLeftover] = useState("");

  const hasSecondary = Boolean(config.secondary_maize_product_id);

  const validBultos = (value) =>
    value.trim() !== "" &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) >= 0;

  const validKg = (value) =>
    value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;

  const validInitial =
    validBultos(bultos) &&
    (!hasSecondary || validBultos(bultosSecondary)) &&
    validKg(leftover);

  useEffect(() => {
    if (opening && onValidationChange) {
      onValidationChange(validInitial);
    }
  }, [opening, validInitial, onValidationChange]);

  useEffect(() => {
    if (opening && onValidationChange) {
      return () => onValidationChange(false);
    }
  }, [opening, onValidationChange]);

  const primary = warehouses.find(
    (warehouse) => Number(warehouse.id) === Number(config.warehouse_id),
  );

  const alternatives = warehouses.filter(
    (warehouse) => Number(warehouse.id) !== Number(config.warehouse_id),
  );

  return (
    <Stack spacing={classic ? 1 : 1.5}>
      {config.warehouse_id != null && alternatives.length > 0 && (
        <TextField
          select
          name="warehouse_id"
          label="Almacén del maíz"
          defaultValue=""
          disabled={disabled}
          SelectProps={{ native: true }}
          InputLabelProps={{ shrink: true }}
          size={classic ? "small" : "medium"}
          helperText="Ambos tamaños de bulto se descuentan de este almacén."
        >
          <option value="">
            {primary?.name
              ? `${primary.name} (predeterminado)`
              : "Almacén predeterminado"}
          </option>

          {alternatives.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name ?? `Almacén #${warehouse.id}`}
            </option>
          ))}
        </TextField>
      )}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={classic ? 0 : 1.5}
        sx={
          classic
            ? {
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 124px), 1fr))",
                gap: 1,
              }
            : undefined
        }
      >
        <TextField
          fullWidth
          size={classic ? "small" : "medium"}
          name="bultos"
          label={`Bultos de ${config.kg_per_bulto} kg`}
          type="number"
          inputProps={{ min: 0, step: 1 }}
          disabled={disabled}
          {...(opening
            ? {
                value: bultos,
                onChange: (event) => setBultos(event.target.value),
                error: bultos !== "" && !validBultos(bultos),
              }
            : {})}
        />

        {hasSecondary && (
          <TextField
            fullWidth
            size={classic ? "small" : "medium"}
            name="bultos_secondary"
            label={`Bultos de ${config.secondary_kg_per_bulto} kg`}
            type="number"
            inputProps={{ min: 0, step: 1 }}
            disabled={disabled}
            {...(opening
              ? {
                  value: bultosSecondary,
                  onChange: (event) => setBultosSecondary(event.target.value),
                  error:
                    bultosSecondary !== "" && !validBultos(bultosSecondary),
                }
              : {})}
          />
        )}

        {opening && (
          <TextField
            fullWidth
            size={classic ? "small" : "medium"}
            name="leftover_nixtamal_kg"
            label={classic ? "Sobrante (kg)" : "Sobrante de ayer (kg)"}
            type="number"
            inputProps={{ min: 0, step: "any" }}
            disabled={disabled}
            value={leftover}
            onChange={(event) => setLeftover(event.target.value)}
            error={leftover !== "" && !validKg(leftover)}
          />
        )}
      </Stack>
    </Stack>
  );
}
export function nixtamalPayload(form, opening) {
  const data = new FormData(form);
  const payload = {
    bultos: Number(data.get("bultos")),
    bultos_secondary: Number(data.get("bultos_secondary")),
  };
  const warehouseId = Number(data.get("warehouse_id"));
  if (
    (payload.bultos || payload.bultos_secondary) &&
    Number.isSafeInteger(warehouseId) &&
    warehouseId > 0
  )
    payload.warehouse_id = warehouseId;
  if (opening) {
    const leftover = Number(data.get("leftover_nixtamal_kg"));
    if (!payload.bultos && !payload.bultos_secondary)
      return leftover ? { leftover_nixtamal_kg: leftover } : {};
    payload.leftover_nixtamal_kg = leftover;
  }
  return payload;
}

function ProductionAmounts({ production, classic }) {
  const metrics = productionMetrics.filter(
    ([, key]) => production[key] != null,
  );
  if (!classic)
    return metrics.map(([label, key]) => (
      <Typography key={key} variant="body2">
        {label} · {kilos.format(production[key])} kg
      </Typography>
    ));
  if (!metrics.length) return null;
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          md: "repeat(4, minmax(0, 1fr))",
        },
        gap: 0.75,
      }}
    >
      {metrics.map(([label, key, Icon]) => (
        <Box key={key} sx={{ ...classicCashInset, p: 1 }}>
          <Stack
            component="dt"
            direction="row"
            alignItems="center"
            spacing={0.5}
          >
            <Icon
              sx={{ fontSize: 16, flexShrink: 0, color: classicCashAccent }}
            />
            <Typography
              component="span"
              variant="caption"
              sx={{ color: "#334d72", lineHeight: 1.2 }}
            >
              {label}
            </Typography>
          </Stack>
          <Typography
            component="dd"
            variant="body2"
            sx={{
              m: 0,
              mt: 0.25,
              color: "#172033",
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
              overflowWrap: "anywhere",
            }}
          >
            {kilos.format(production[key])} kg
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function ClassicLot({ batch, index, config }) {
  const primarySize = batch.kg_per_bulto ?? config?.kg_per_bulto;
  const secondarySize =
    batch.secondary_kg_per_bulto ?? config?.secondary_kg_per_bulto;
  const warehouse =
    batch.warehouse_name ??
    (batch.warehouse_id ? `#${batch.warehouse_id}` : null);
  return (
    <Box
      component="details"
      sx={{
        ...classicCashCard,
        borderRadius: 2,
        boxShadow: "none",
        "& summary::-webkit-details-marker": { display: "none" },
        "&[open] .lot-chevron": { transform: "rotate(180deg)" },
      }}
    >
      <Stack
        component="summary"
        direction="row"
        alignItems="center"
        gap={0.75}
        sx={{
          listStyle: "none",
          cursor: "pointer",
          p: 1,
          minWidth: 0,
          minHeight: 44,
          color: classicCashAccent,
          "&:hover": { bgcolor: "#f2f7ff" },
          "&:focus-visible": {
            outline: `2px solid ${classicCashAccent}`,
            outlineOffset: -2,
          },
        }}
      >
        <Inventory2OutlinedIcon sx={{ flexShrink: 0, fontSize: 18 }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="span"
            display="block"
            variant="body2"
            fontWeight={800}
          >
            Lote {index + 1}
          </Typography>
          {batch.created_at && (
            <Typography
              component="span"
              display="block"
              variant="caption"
              color="text.secondary"
            >
              {cashDateTime(batch.created_at)}
            </Typography>
          )}
        </Box>
        {batch.nixtamal_kg != null && (
          <Chip
            size="small"
            label={`${kilos.format(batch.nixtamal_kg)} kg`}
            sx={{
              maxWidth: "45%",
              bgcolor: "#e3edfd",
              color: classicCashAccent,
              fontWeight: 800,
            }}
          />
        )}
        <ExpandMoreRoundedIcon className="lot-chevron" sx={{ flexShrink: 0 }} />
      </Stack>
      <Stack
        spacing={0.75}
        sx={{ p: 1, borderTop: "1px solid", borderColor: "divider" }}
      >
        <Stack direction="row" useFlexGap flexWrap="wrap" gap={0.75}>
          {Number(batch.bultos) > 0 && (
            <Chip
              size="small"
              icon={<GrainOutlinedIcon />}
              label={`${batch.bultos} bulto(s)${primarySize != null ? ` de ${kilos.format(primarySize)} kg` : " principales"}`}
            />
          )}
          {Number(batch.bultos_secondary) > 0 && (
            <Chip
              size="small"
              icon={<GrainOutlinedIcon />}
              label={`${batch.bultos_secondary} bulto(s)${secondarySize != null ? ` de ${kilos.format(secondarySize)} kg` : " secundarios"}`}
            />
          )}
          {warehouse && (
            <Chip
              size="small"
              icon={<WarehouseOutlinedIcon />}
              label={warehouse}
              sx={{
                maxWidth: "100%",
                height: "auto",
                "& .MuiChip-label": {
                  whiteSpace: "normal",
                  overflowWrap: "anywhere",
                },
              }}
            />
          )}
        </Stack>
        <ProductionAmounts production={batch} classic />
      </Stack>
    </Box>
  );
}

export function NixtamalSummary({ production, config, classic }) {
  if (!production) return null;
  const batches = production.batches ?? production.lots;
  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={0.75} alignItems="center">
        {classic && (
          <RestaurantOutlinedIcon
            fontSize="small"
            sx={{ color: classicCashAccent }}
          />
        )}
        <Typography variant="subtitle1" fontWeight={800}>
          Producción de nixtamal del turno
        </Typography>
      </Stack>
      <ProductionAmounts
        production={production.totals ?? production}
        classic={classic}
      />
      {Array.isArray(batches) &&
        batches.map((batch, index) => {
          if (classic)
            return (
              <ClassicLot
                key={batch.id ?? index}
                batch={batch}
                index={index}
                config={config}
              />
            );
          const primarySize = batch.kg_per_bulto ?? config?.kg_per_bulto;
          const secondarySize =
            batch.secondary_kg_per_bulto ?? config?.secondary_kg_per_bulto;
          return (
            <Stack
              key={batch.id ?? index}
              sx={{ borderTop: "1px solid", borderColor: "divider", pt: 1 }}
            >
              <Typography variant="body2" fontWeight={700}>
                Lote {index + 1}
                {batch.created_at && ` · ${cashDateTime(batch.created_at)}`}
              </Typography>
              {batch.bultos != null && (
                <Typography variant="body2">
                  {primarySize != null
                    ? `Bultos de ${kilos.format(primarySize)} kg`
                    : "Bultos principales"}{" "}
                  · {batch.bultos}
                </Typography>
              )}
              {batch.bultos_secondary != null && (
                <Typography variant="body2">
                  {secondarySize != null
                    ? `Bultos de ${kilos.format(secondarySize)} kg`
                    : "Bultos secundarios"}{" "}
                  · {batch.bultos_secondary}
                </Typography>
              )}
              {(batch.warehouse_name || batch.warehouse_id) && (
                <Typography variant="body2">
                  Almacén · {batch.warehouse_name ?? `#${batch.warehouse_id}`}
                </Typography>
              )}
              <ProductionAmounts production={batch} />
            </Stack>
          );
        })}
    </Stack>
  );
}

export function NixtamalReconciliation({ report, production, classic }) {
  const summary = {
    ...report,
    ...production,
    ...production.totals,
    ...production.reconciliation,
  };
  const sold = summary.sold_kg ?? summary.net_sold_kg;
  const actual = Object.hasOwn(production, "closing_nixtamal_kg")
    ? production.closing_nixtamal_kg
    : closingNixtamalKg(report);
  const estimated =
    summary.estimated_nixtamal_remaining_kg ??
    report.session?.estimated_closing_nixtamal_kg ??
    summary.estimated_remaining_nixtamal_kg;
  const difference = Object.hasOwn(summary, "difference_nixtamal_kg")
    ? summary.difference_nixtamal_kg
    : (summary.nixtamal_difference_kg ??
      summary.leftover_difference_kg ??
      summary.difference_kg);
  const metrics = [
    ["Masa vendida neta", sold?.masa ?? summary.net_masa_sold_kg],
    [
      "Tortillas vendidas netas",
      sold?.tortilla ?? sold?.tortillas ?? summary.net_tortilla_sold_kg,
    ],
    ["Nixtamal vendido neto", sold?.nixtamal ?? summary.net_nixtamal_sold_kg],
    ["Sobrante estimado", estimated],
    ["Sobrante real", actual, "Sin capturar"],
    ["Diferencia", difference, "Sin capturar"],
  ];
  return (
    <Stack
      spacing={0.75}
      sx={{ borderTop: "1px solid", borderColor: "divider", pt: 1.5 }}
    >
      <Typography component="h3" variant="subtitle1" fontWeight={800}>
        Conciliación del nixtamal
      </Typography>
      <Box
        component="dl"
        sx={{
          m: 0,
          borderRadius: 2,
          bgcolor: classic ? "#f2f7ff" : "action.hover",
          px: 1.5,
        }}
      >
        {metrics.map(([label, value, empty]) => (
          <Stack
            key={label}
            direction="row"
            justifyContent="space-between"
            alignItems="baseline"
            gap={1}
            sx={{
              py: classic ? 0.5 : 0.75,
              "& + &": { borderTop: "1px solid", borderColor: "divider" },
            }}
          >
            <Typography component="dt" variant="body2">
              {label}
            </Typography>
            <Typography
              component="dd"
              variant="body2"
              fontWeight={700}
              sx={{ m: 0, textAlign: "right" }}
            >
              {value != null ? `${kilos.format(value)} kg` : (empty ?? "—")}
            </Typography>
          </Stack>
        ))}
      </Box>
    </Stack>
  );
}
