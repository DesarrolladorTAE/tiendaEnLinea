import React, { useState } from "react";
import { Box, Dialog, DialogContent, DialogTitle, IconButton, Link, List, ListItemButton, Tooltip, Typography } from "@mui/material";
import VideoLibraryOutlined from "@mui/icons-material/VideoLibraryOutlined";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import { adminSectionDialog, adminSectionPrimaryAction } from "./admin/AdminSectionOption";
import CloseRounded from "@mui/icons-material/CloseRounded";

const videos = {
  intro: ["oudLrhkIjxM", "Presentación", "0:42"],
  panel: ["H0UlU7RGmyI", "El mapa de tu panel", "0:56"],
  categories: ["5fFTgcSYuQA", "Tu árbol de categorías", "0:39"],
  product: ["je8lfxf36sI", "Tu primer producto", "1:13"],
  sizes: ["EFblwUdjvrM", "Un producto, todas sus tallas", "1:10"],
  excel: ["Vhtb931HLtA", "Carga tu catálogo desde Excel", "0:50"],
  incoming: ["tEU2P-llxPE", "Entrada de mercancía", "0:43"],
  outgoing: ["hdfOY-eKJOk", "Salidas y merma", "0:38"],
  stock: ["zODz3bzX_zc", "Cuánto tengo y cuánto vendí", "0:36"],
  cash: ["mTUcNR52mEE", "La caja donde cobras", "0:37"],
  cart: ["yICQV0z4glE", "El primer carrito", "0:40"],
  discount: ["IC5BLsq1x5c", "Descuento en la venta", "0:48"],
  payment: ["CpyYnOoazBA", "Cobra y cierra", "0:47"],
  credit: ["pGzXdkbG1J0", "Pendientes y fiado", "0:41"],
  logo: ["bGzSk9L-jSg", "Personaliza tu ticket y tu logo", "0:28"],
  ticket: ["uEctdRr1kzw", "El ticket de la venta", "0:38"],
  history: ["aGQ1FvrEk7w", "Después de la venta", "0:45"],
  recharge: ["71CWOsUiXb8", "Vender una recarga", "0:44"],
  report: ["GaHWwiTVIs0", "El reporte de recargas", "0:39"],
  plan: ["AFdGEGDD-ls", "Cómo pagar tu plan", "0:41"],
};

const sections = {
  sucursales: ["intro", "panel"],
  categorias: ["categories"],
  products: ["product", "sizes", "excel", "categories"],
  "products/new": ["product", "sizes"],
  "products/edit": ["sizes", "product"],
  almacenes: ["stock", "incoming", "outgoing"],
  inventario: ["stock", "incoming", "outgoing"],
  compra: ["incoming", "outgoing"],
  reportes: ["stock", "history", "report"],
  "reportes/inventario": ["stock", "outgoing"],
  "reportes/ventas": ["stock", "history"],
  "reportes/tipo-venta": ["stock", "credit"],
  ventas: ["history", "ticket"],
  ticket: ["logo", "ticket"],
  membresia: ["plan"],
  "integraciones/telorecargo": ["recharge", "report"],
  pos: ["cash", "cart", "discount", "payment", "credit", "ticket", "history"],
  caja: ["cash", "payment"],
  venta: ["cart", "discount", "payment", "credit", "ticket"],
  ventas_pendientes: ["credit", "payment"],
  credito_fiado: ["credit"],
  historial: ["history", "ticket"],
  configuracion_pos: ["logo", "ticket"],
  telorecargo: ["recharge", "report"],
};

export function TutorialHeading({ section, children }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", width: "100%", alignItems: "center", gap: 1.5, minWidth: 0, "& > :first-child": { minWidth: 0 } }}>
      {children}
      <Tutorials section={section} />
    </Box>
  );
}

export default function Tutorials({ section }) {
  const key = section.toLowerCase().replace(/^\/admin\//, "").replace(/\/$/, "");
  const topics = sections[key] || (key.startsWith("products/edit/") ? sections["products/edit"]
    : key.startsWith("products/") ? sections.products : null);
  return topics?.length ? <TutorialButton key={key} topics={topics} /> : null;
}

function TutorialButton({ topics }) {
  const [current, setCurrent] = useState(null);
  const [id, title] = videos[current ?? topics[0]];
  const close = () => setCurrent(null);
  return (
    <>
      <Tooltip title="Ver tutoriales">
        <IconButton aria-label="Ver tutoriales" aria-haspopup="dialog" onClick={() => setCurrent(topics[0])}
          sx={{ ...adminSectionPrimaryAction, borderRadius: 2.5, flexShrink: 0 }}>
          <VideoLibraryOutlined />
        </IconButton>
      </Tooltip>
      <Dialog open={!!current} onClose={close} fullWidth maxWidth="sm" aria-labelledby="tutorial-title"
        sx={{ ...adminSectionDialog, "& .MuiDialog-paper": {
          ...adminSectionDialog["& .MuiDialog-paper"], width: { xs: "calc(100% - 24px)", sm: "calc(100% - 64px)" },
        } }}>
        <DialogTitle id="tutorial-title" sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1.5 }}>
          <VideoLibraryOutlined sx={{ color: "#ffc107" }} />
          Tutoriales
          <IconButton aria-label="Cerrar tutoriales" color="inherit" onClick={close}
            sx={{ ml: "auto", "&:hover": { bgcolor: "#30343b" } }}><CloseRounded /></IconButton>
        </DialogTitle>
        <DialogContent>
          {current && <Box component="iframe" key={id} title={title}
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
            referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowFullScreen
            sx={{ display: "block", border: 0, borderRadius: 2, width: "100%", aspectRatio: "16/9", bgcolor: "#111" }} />}
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mt: 1.5 }}>
            <Typography fontWeight={800} sx={{ flex: "1 1 180px" }}>{title}</Typography>
            <Link href={`https://youtu.be/${id}`} target="_blank" rel="noopener noreferrer" variant="body2"
              color="text.primary" underline="hover" sx={{ display: "inline-flex", alignItems: "center", gap: .75, minHeight: 36, fontWeight: 700 }}>
              Abrir en YouTube <OpenInNewRounded sx={{ fontSize: 16 }} />
            </Link>
          </Box>
          {topics.length > 1 && (
            <List disablePadding aria-label="Videos de este apartado" sx={{ display: "grid", gap: 1, mt: 1.5 }}>
              {topics.map(topic => {
                const [, name, duration] = videos[topic];
                return (
                  <ListItemButton key={topic} selected={topic === current} aria-current={topic === current}
                    onClick={() => setCurrent(topic)} sx={{
                      borderRadius: 2.5, border: "1px solid", borderColor: "divider", gap: 1.5, px: 1.5, minHeight: 52,
                      "&.Mui-selected, &.Mui-selected:hover": {
                        bgcolor: "rgba(255,193,7,.09)", borderColor: "#ffc107", boxShadow: "inset 0 0 0 1px #ffc107",
                      },
                    }}>
                    <Box sx={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 2,
                      bgcolor: topic === current ? "#ffc107" : "action.hover", color: topic === current ? "#17191c" : "text.secondary" }}>
                      <PlayArrowRounded fontSize="small" />
                    </Box>
                    <Typography variant="body2" sx={{ flex: 1, fontWeight: topic === current ? 800 : 600 }}>{name}</Typography>
                    <Typography variant="caption" color="text.secondary">{duration}</Typography>
                  </ListItemButton>
                );
              })}
            </List>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
