import React, { useState } from "react";
import { Badge, Drawer, IconButton } from "@mui/material";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CategoriesRail from "./CategoriesRail";

export default function FloatingCategories({ categories, selectedCategoryId, loading, classic, onSelect }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return <>
    <IconButton aria-label="Abrir categorías" title="Categorías" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => setOpen(true)} sx={{
        position: "fixed", left: 20, bottom: 96, zIndex: theme => theme.zIndex.speedDial,
        width: 56, height: 56, bgcolor: "#273445", color: "#fff", boxShadow: "0 18px 40px #0003",
        "&:hover": { bgcolor: "#34465d" },
      }}>
      <Badge color="warning" variant="dot" invisible={selectedCategoryId == null}><CategoryOutlinedIcon /></Badge>
    </IconButton>
    <Drawer anchor="left" open={open} onClose={close}
      slotProps={{ paper: { role: "dialog", "aria-modal": "true", "aria-label": "Elegir categoría", sx: { width: "min(85vw, 320px)", p: 1.5 } } }}>
      <IconButton aria-label="Cerrar categorías" onClick={close} sx={{ alignSelf: "flex-end" }}><CloseRoundedIcon /></IconButton>
      <CategoriesRail classic={classic} vertical categories={categories} selectedCategoryId={selectedCategoryId} loading={loading}
        onSelect={id => { onSelect(id); close(); }} />
    </Drawer>
  </>;
}
