import React from "react";
import { Button } from "@mui/material";
import CheckBoxRoundedIcon from "@mui/icons-material/CheckBoxRounded";
import CheckBoxOutlineBlankRoundedIcon from "@mui/icons-material/CheckBoxOutlineBlankRounded";

export const paymentMethods = [
  { key: "efectivo", label: "Efectivo" },
  { key: "td", label: "Tarjeta Débito" },
  { key: "tc", label: "Tarjeta Crédito" },
  { key: "transferencia", label: "Transferencia" },
];

export const paymentDetailsStyle = {
  p: 1.25, pt: 0.75, mb: 0.5, border: "1px solid #e5d6ab", borderTop: 0, borderRadius: "0 0 4px 4px", bgcolor: "#fffdf7",
};

export default function PaymentMethodButton({ label, selected, disabled, onClick }) {
  const Icon = selected ? CheckBoxRoundedIcon : CheckBoxOutlineBlankRoundedIcon;
  return <Button fullWidth type="button" variant="outlined" aria-pressed={selected} disabled={disabled} onClick={onClick}
    sx={{ minHeight: 48, justifyContent: "flex-start", textTransform: "none", fontWeight: 800, borderRadius: 1,
      borderColor: selected ? "#d49a00" : "#c8c8c8", color: "#1c1f24", bgcolor: selected ? "#fff4d0" : "#fff",
      "&:hover": { bgcolor: "#fff5d9", borderColor: "#d49a00" }, "&.Mui-disabled": { color: "#888", borderColor: "#dedede" },
    }}>
    <Icon aria-hidden="true" sx={{ mr: 1.25, color: selected ? "#b48100" : "#777" }} />
    {label}
  </Button>;
}
