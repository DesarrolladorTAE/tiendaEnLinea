import React from "react";
import { Box, ButtonBase, Stack, Typography } from "@mui/material";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import AccountBalanceOutlined from "@mui/icons-material/AccountBalanceOutlined";
import CreditCardOutlined from "@mui/icons-material/CreditCardOutlined";
import PaymentOutlined from "@mui/icons-material/PaymentOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import { posMoney } from "../../utils/posSaleInfo";
import { paymentForms } from "./globalInvoiceUtils";

const icons = { "": ReceiptLongOutlined, "01": PaymentsOutlined, "03": AccountBalanceOutlined, "04": CreditCardOutlined, "28": PaymentOutlined };

export default function PaymentFilter({ preview, value, onChange, disabled, groups }) {
  const options = [
    { payment_form: "", sales: preview.eligible_sales, total_amount: preview.total_amount },
    ...(preview.payment_groups || []),
  ];
  return <Box role="group" aria-label="Filtrar por método de pago">
    <Box sx={{ display: "grid", gap: 0.75, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(auto-fit, minmax(155px, 1fr))" } }}>
      {options.map(({ payment_form: code, sales, total_amount }) => {
        const active = value === code;
        const Icon = icons[code] || PaymentOutlined;
        const label = code ? paymentForms.get(code) || code : "Todos";
        const group = groups.get(code);
        return <ButtonBase key={code} aria-pressed={active} aria-label={label} disabled={disabled}
          onClick={() => onChange(code)} sx={{
            display: "block", px: 1, py: 0.75, textAlign: "left", borderRadius: 2,
            "&& .MuiTypography-root": { color: active ? "#fff !important" : "text.primary", lineHeight: 1.35 },
            gridColumn: { xs: !code && options.length % 2 ? "1 / -1" : "auto", md: "auto" },
            bgcolor: active ? "#1d2025" : "background.paper", color: active ? "#fff" : "text.primary",
            border: "1px solid", borderColor: active ? "#1d2025" : "divider",
            "&:hover": { borderColor: "#e5a900" }, "&.Mui-focusVisible": { outline: "3px solid #e5a900", outlineOffset: 2 },
          }}>
          <Stack direction="row" gap={0.75} alignItems="center">
            <Icon fontSize="small" sx={{ color: active ? "#ffc107" : "text.secondary" }} />
            <Typography fontSize={13} fontWeight={700}>{label}</Typography>
            {active && <CheckCircleRounded sx={{ ml: "auto", color: "#ffc107", fontSize: 17 }} />}
          </Stack>
          <Stack direction="row" alignItems="baseline" flexWrap="wrap" columnGap={1} justifyContent="space-between" mt={0.25}>
            <Typography fontWeight={800} sx={{ fontSize: 16, fontVariantNumeric: "tabular-nums" }}>
              {posMoney(Number(total_amount || 0))}
            </Typography>
            <Typography variant="caption">{sales} {sales === 1 ? "venta" : "ventas"}</Typography>
          </Stack>
          {group && <Typography variant="caption" display="block" fontWeight={700}>
            {group.ids.length} marcadas · {posMoney(group.cents / 100)}
          </Typography>}
        </ButtonBase>;
      })}
    </Box>
  </Box>;
}
