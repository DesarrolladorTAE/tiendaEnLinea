import { createTheme } from "@mui/material/styles";

export const panelColors = {
  canvas: "#f5faff",
  ink: "#08385f",
  muted: "#526f86",
  line: "#d7e5f1",
  accent: "#38b6ff",
  blue: "#005d9c",
  tint: "#e6f4ff",
};

const peso = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

export const moneyMXN = (amount) => `${peso.format(amount)} MXN`;

const options = {
  palette: {
    primary: { main: panelColors.blue },
    secondary: { main: panelColors.accent, contrastText: panelColors.ink },
    background: { default: panelColors.canvas, paper: "#fff" },
    text: { primary: panelColors.ink, secondary: panelColors.muted },
    divider: panelColors.line,
    success: { main: "#197044" },
    warning: { main: "#9c5c00" },
    error: { main: "#b42338" },
  },
  typography: {
    fontFamily: "Manrope, system-ui, sans-serif",
    h4: { fontSize: "1.625rem", fontWeight: 800 },
    h5: { fontSize: "1.375rem", fontWeight: 800 },
    h6: { fontSize: "1.125rem", fontWeight: 800 },
    button: { textTransform: "none", fontWeight: 750 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 44 } },
    },
    MuiIconButton: { styleOverrides: { root: { "&.Mui-focusVisible": { outline: "2px solid currentColor" } } } },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 14 } } },
    MuiDialog: {
      styleOverrides: {
        paper: ({ theme }) => ({
          border: `1px solid ${theme.palette.divider}`,
          color: theme.palette.text.primary,
          fontFamily: theme.typography.fontFamily,
          boxShadow: "0 18px 48px rgba(8, 56, 95, 0.16)",
        }),
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontWeight: 800, padding: "18px 20px", lineHeight: 1.35 } },
    },
    MuiDialogContent: {
      styleOverrides: { root: { paddingInline: 20 } },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: "12px 20px",
          borderTop: `1px solid ${theme.palette.divider}`,
          backgroundColor: theme.palette.background.default,
          flexWrap: "wrap",
        }),
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        notchedOutline: ({ theme }) => ({ borderColor: `var(--tlr-control-line, ${theme.palette.divider})` }),
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true, enterTouchDelay: 400 },
      styleOverrides: {
        tooltip: ({ theme }) => ({
          backgroundColor: theme.palette.mode === "dark" ? theme.palette.divider : panelColors.ink,
          color: "#fff",
          fontSize: "0.75rem",
        }),
        arrow: ({ theme }) => ({ color: theme.palette.mode === "dark" ? theme.palette.divider : panelColors.ink }),
      },
    },
    MuiTableCell: { styleOverrides: { head: ({ theme }) => ({ backgroundColor: theme.palette.action.hover, fontWeight: 800 }) } },
  },
};

export const panelTheme = createTheme(options);

const darkActionColors = {
  primary: "var(--tlr-solid-blue, #25619a)",
  secondary: "#255e74",
  success: "#236047",
  info: "#385382",
  warning: "#79520c",
  error: "var(--tlr-solid-red, #9d344a)",
};

export const darkPanelTheme = createTheme({
  ...options,
  components: {
    ...options.components,
    MuiButton: {
      ...options.components.MuiButton,
      styleOverrides: {
        ...options.components.MuiButton.styleOverrides,
        contained: ({ ownerState }) => {
          const backgroundColor = darkActionColors[ownerState.color];
          return backgroundColor ? {
            backgroundColor,
            color: "#fff",
            "&:hover": { backgroundColor, filter: "brightness(1.12)" },
          } : {};
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        filled: ({ ownerState }) => {
          const backgroundColor = darkActionColors[ownerState.color];
          return backgroundColor ? { backgroundColor, color: "#fff" } : {};
        },
      },
    },
  },
  palette: {
    mode: "dark",
    primary: { main: "#82caff", contrastText: "#09243a" },
    secondary: { main: "#64bdeb", contrastText: "#09243a" },
    background: { default: "#0e1926", paper: "#152536" },
    text: { primary: "#e9f4ff", secondary: "#afc5d8" },
    divider: "#344c61",
    success: { main: "#79dda8" },
    info: { main: "#b9b7ff" },
    warning: { main: "#ffcc80" },
    error: { main: "#ff9aa9" },
  },
});
