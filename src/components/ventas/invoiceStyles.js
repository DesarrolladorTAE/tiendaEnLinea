import { alpha } from "@mui/material";
  
  export const invoicePanel = theme => ({
  borderRadius: { xs: 3, md: 5 },
  overflow: "hidden",
  border: {
    xs: "none",
    md: `1px solid ${alpha(theme.palette.divider, 0.9)}`,
  },
  background:
    theme.palette.mode === "dark"
      ? alpha(theme.palette.background.paper, 0.88)
      : "#fff",
  boxShadow: {
    xs: "none",
    md: `0 16px 40px ${alpha(theme.palette.common.black, 0.06)}`,
  },
});

export const invoiceTable = theme => ({
  borderRadius: { xs: 0, md: 4 },
  overflow: "hidden",
  border: {
    xs: "none",
    md: `1px solid ${alpha(theme.palette.primary.main, 0.08)}`,
  },
  background:
    theme.palette.mode === "dark"
      ? alpha(theme.palette.background.default, 0.35)
      : alpha(theme.palette.primary.main, 0.015),
});
