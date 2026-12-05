import React from "react";
import { Box, Paper, Stack, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { moneyMXN } from "../../layouts/panelTheme";

const number = new Intl.NumberFormat("es-MX");

export function Panel({ title, children, action, description }) {
  return (
    <Paper component="section" variant="outlined" sx={{ minWidth: 0, p: { xs: 1.5, sm: 2 }, borderRadius: "14px" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
        <Box>
          <Typography component="h2" variant="subtitle1" fontWeight={800}>{title}</Typography>
          {description && <Typography variant="caption" color="text.secondary">{description}</Typography>}
        </Box>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}

export function ActivityPlot({ title, rows, measure, amountLabel = "Monto nominal", operationsLabel = "Operaciones exitosas" }) {
  const { palette } = useTheme();
  const tick = { fill: palette.text.secondary, fontSize: 11 };
  const axisLine = { stroke: palette.divider };
  const series = measure === "monto" ? palette.secondary.main : palette.primary.main;

  return (
    <Box role="img" aria-label={`${title} · ${measure === "monto" ? amountLabel : operationsLabel}`} sx={{ height: { xs: 158, sm: 188 } }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={palette.divider} strokeDasharray="4 4" />
          <XAxis dataKey="label" tick={tick} axisLine={axisLine} tickLine={false} minTickGap={22} />
          <YAxis width={measure === "monto" ? 60 : 38} allowDecimals={measure === "monto"}
            tick={tick} axisLine={axisLine} tickLine={false}
            tickFormatter={(value) => measure === "monto" ? `$${number.format(value)}` : number.format(value)} />
          <Tooltip labelFormatter={(label, entries) => entries[0]?.payload?.detail || label}
            contentStyle={{ background: palette.background.paper, color: palette.text.primary, borderColor: palette.divider, borderRadius: 10 }}
            labelStyle={{ color: palette.text.secondary }}
            itemStyle={{ color: palette.text.primary }}
            cursor={{ stroke: palette.text.secondary, strokeDasharray: "4 4" }}
            formatter={(value) => measure === "monto" ? [moneyMXN(value), amountLabel] : [number.format(value), operationsLabel]} />
          <Area type="monotone" dataKey={measure} stroke={series} strokeWidth={2} fill={series}
            fillOpacity={palette.mode === "dark" ? 0.22 : 0.12}
            dot={rows.length <= 10 ? { r: 2.5, fill: palette.background.paper } : false}
            activeDot={{ fill: series, stroke: palette.background.paper }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </Box>
  );
}
