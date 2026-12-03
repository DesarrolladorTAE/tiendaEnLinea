import React, { useSyncExternalStore } from "react";
import { IconButton, ListItemIcon, MenuItem, Tooltip } from "@mui/material";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";

function subscribe(listener) {
  window.addEventListener("tlr-theme-change", listener);
  return () => window.removeEventListener("tlr-theme-change", listener);
}

const readMode = () => document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export const useColorMode = () => useSyncExternalStore(subscribe, readMode, () => "light");

const toggleTheme = () => window.dispatchEvent(new Event("tlr-toggle-theme"));

export const ThemeMenuItem = React.forwardRef(function ThemeMenuItem(props, ref) {
  const dark = useColorMode() === "dark";
  const Icon = dark ? LightModeOutlinedIcon : DarkModeOutlinedIcon;
  return (
    <MenuItem {...props} ref={ref} onClick={toggleTheme}>
      <ListItemIcon><Icon fontSize="small" /></ListItemIcon>
      {dark ? "Activar tema claro" : "Activar tema oscuro"}
    </MenuItem>
  );
});

export default function ThemeToggle({ floating = false }) {
  const dark = useColorMode() === "dark";
  const title = dark ? "Activar tema claro" : "Activar tema oscuro";
  const Icon = dark ? LightModeOutlinedIcon : DarkModeOutlinedIcon;
  return (
    <Tooltip title={title}>
      <IconButton
        className={floating ? "tlr-theme-toggle tlr-theme-floating tlr-theme-spa-toggle" : undefined}
        color="inherit"
        aria-label={title}
        onClick={toggleTheme}
      >
        <Icon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}
