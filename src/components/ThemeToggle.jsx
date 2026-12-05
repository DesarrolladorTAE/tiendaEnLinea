import React, { useLayoutEffect, useSyncExternalStore } from "react";
import { ListItemIcon, MenuItem } from "@mui/material";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";

function subscribe(listener) {
  window.addEventListener("tlr-theme-change", listener);
  return () => window.removeEventListener("tlr-theme-change", listener);
}

const readMode = () => document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export const useColorMode = () => useSyncExternalStore(subscribe, readMode, () => "light");

export function usePanelColorMode(active) {
  useLayoutEffect(() => {
    if (!active) return;
    window.dispatchEvent(new CustomEvent("tlr-panel-theme", { detail: true }));
    return () => window.dispatchEvent(new CustomEvent("tlr-panel-theme", { detail: false }));
  }, [active]);
}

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
