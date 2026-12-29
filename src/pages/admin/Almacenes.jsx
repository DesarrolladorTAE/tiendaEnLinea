import { TutorialHeading } from "../../components/Tutorials";
import AdminSectionOption, { adminSectionHeader, adminSectionPanel, adminSectionScope, adminSectionTitle } from "../../components/admin/AdminSectionOption";
import InventoryTransfers from "../../components/warehouses/InventoryTransfers";
import { warehouseDialogStyles, warehouseStyles } from "../../components/warehouses/warehouseStyles";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Stack,
  Button,
  IconButton,
  Card,
  CardContent,
  Divider,
  TextField,
  InputAdornment,
  Skeleton,
  Chip,
  Tooltip,
  Alert,
  Grow,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { alpha, keyframes } from "@mui/material/styles";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import WarehouseRoundedIcon from "@mui/icons-material/WarehouseRounded";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import PointOfSaleRoundedIcon from "@mui/icons-material/PointOfSaleRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";

import axiosClient from "../../config/axiosClient";
import { showConfirm, showSuccess, alertFromAxiosError } from "../../utils/alerts";
import { useAdminUi } from "../../context/AdminUiContext";

import WarehouseFormModal from "../../components/warehouses/WarehouseFormModal";
import WarehouseAssignPosModal from "../../components/warehouses/WarehouseAssignPosModal";

const warehouseSections = [
  { id: "warehouses", label: "Mis almacenes", description: "Administra almacenes y puntos de venta.", icon: WarehouseRoundedIcon },
  { id: "transfers", label: "Traspasos entre sucursales", description: "Envía y recibe mercancía entre sucursales.", icon: LocalShippingOutlinedIcon },
  { id: "warehouse-transfers", label: "Traspasos entre almacenes", description: "Mueve existencias dentro de esta sucursal.", icon: SwapHorizRoundedIcon },
];

const COLORS = {
  accent: "#ffc107",
  black: "#000000",
  danger: "#e94e1b",
};

const floatIn = keyframes`
  from { transform: translateY(8px); opacity: 0; }
  to   { transform: translateY(0px); opacity: 1; }
`;

const buildAddress = (w) => {
  const parts = [
    w?.address_line1,
    w?.address_line2,
    w?.neighborhood,
    w?.city,
    w?.state,
    w?.postal_code,
    w?.country,
  ].filter(Boolean);
  return parts.join(", ");
};

const safeArr = (v) => (Array.isArray(v) ? v : []);

export default function Warehouses() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  const { selectedBranch, setSelectedBranch, setHideLayout } = useAdminUi();

  const branchFromNav = location.state?.branch ?? null;
  const branchIdFromUrl = params.get("branch_id");

  const activeBranch = useMemo(() => {
    if (branchFromNav?.id) return branchFromNav;
    if (selectedBranch?.id) return selectedBranch;
    if (branchIdFromUrl) return { id: Number(branchIdFromUrl) };
    return null;
  }, [branchFromNav, selectedBranch, branchIdFromUrl]);

  useEffect(() => {
    setHideLayout(false);
  }, [setHideLayout]);

  useEffect(() => {
    if (branchFromNav?.id) setSelectedBranch(branchFromNav);
  }, [branchFromNav, setSelectedBranch]);

  useEffect(() => {
    if (!activeBranch?.id) navigate("/admin/sucursales");
  }, [activeBranch?.id, navigate]);

  const [section, setSection] = useState("warehouses");
  const [tipOpen, setTipOpen] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  // ✅ Modal asignación POS
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignWarehouse, setAssignWarehouse] = useState(null);

  // ✅ UI: expandir lista de POS por almacén
  const [expanded, setExpanded] = useState({}); // { [warehouseId]: true/false }

  const toggleExpanded = (warehouseId) =>
    setExpanded((prev) => ({ ...prev, [warehouseId]: !prev[warehouseId] }));

  const filtered = useMemo(() => {
    const s = (q || "").trim().toLowerCase();
    if (!s) return rows;

    return rows.filter((w) => {
      const name = (w?.name || "").toLowerCase();
      const code = (w?.code || "").toLowerCase();
      const city = (w?.city || "").toLowerCase();

      const posNames = safeArr(w?.pos_locations)
        .map((p) => (p?.name || "").toLowerCase())
        .join(" ");

      return (
        name.includes(s) ||
        code.includes(s) ||
        city.includes(s) ||
        posNames.includes(s)
      );
    });
  }, [rows, q]);

  const fetchWarehouses = useCallback(async () => {
    if (!activeBranch?.id) return;

    setLoading(true);
    setLoadError("");
    try {
      // ✅ Debe venir con pos_locations_count y pos_locations (id, name)
      const { data } = await axiosClient.get(`/branches/${activeBranch.id}/warehouses`);
      setRows(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      alertFromAxiosError(err, "No se pudieron cargar los almacenes");
      setLoadError(err?.response?.data?.message || "No se pudieron cargar los almacenes.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [activeBranch?.id]);

  useEffect(() => {
    if (!activeBranch?.id) return;
    fetchWarehouses();
  }, [activeBranch?.id, fetchWarehouses]);

  const handleOpenCreate = () => {
    setSelected(null);
    setCreateOpen(true);
  };

  const handleOpenEdit = (w) => {
    setSelected(w);
    setEditOpen(true);
  };

  const handleDelete = async (w) => {
    const ok = await showConfirm(
      "¿Está seguro de eliminar este almacén? Se eliminará toda la información asociada.",
      "Sí, eliminar"
    );
    if (!ok) return;

    try {
      await axiosClient.delete(`/warehouses/${w.id}`);
      await showSuccess("Almacén eliminado");
      fetchWarehouses();
    } catch (err) {
      alertFromAxiosError(err, "No se pudo eliminar el almacén");
    }
  };

  const goInventoryGlobal = () =>
    navigate("/admin/inventario", {
      state: { branch: activeBranch, scope: "global" },
    });

  const goBranches = () => navigate("/admin/sucursales");

  // ✅ Helpers UI
  const posLabel = (w) => {
    const posCount = Number(w?.pos_locations_count ?? safeArr(w?.pos_locations).length ?? 0);
    if (!posCount) return "Sin POS";
    if (posCount === 1) return "1 POS";
    return `${posCount} POS`;
  };

  const posPreviewNames = (w, max = 3) => {
    const pos = safeArr(w?.pos_locations);
    const names = pos.map((p) => p?.name).filter(Boolean);
    return {
      names: names.slice(0, max),
      extra: Math.max(0, names.length - max),
      total: names.length,
    };
  };

  return (
    <Box sx={{ ...warehouseStyles, width: "100%", maxWidth: 1500, mx: "auto", pb: 3 }}>
        <Paper elevation={0} sx={adminSectionHeader}>
          <TutorialHeading section="almacenes">
            <Stack direction={{ xs: "column", sm: "row" }} gap={2} alignItems={{ sm: "center" }} justifyContent="space-between">
              <Box sx={{ minWidth: 0 }}>
                <Typography component="h1" sx={adminSectionTitle}>Almacenes y traspasos</Typography>
                <Typography sx={{ mt: 1, color: "#c7cbd1" }}>Administra existencias, almacenes y traspasos.</Typography>
              </Box>
              <Chip icon={<WarehouseRoundedIcon />} sx={adminSectionScope}
                label={activeBranch?.name || (activeBranch?.id ? `Sucursal #${activeBranch.id}` : "Sin sucursal seleccionada")} />
            </Stack>
          </TutorialHeading>
        </Paper>
        <Box role="group" aria-label="Secciones de almacenes" sx={{
          display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" }, gap: 1.5, mb: 2.5,
        }}>
          {warehouseSections.map(({ id, ...option }) => (
            <AdminSectionOption key={id} {...option} active={section === id} onClick={() => setSection(id)} />
          ))}
        </Box>
        {section !== "warehouses" ? activeBranch?.id && <InventoryTransfers key={`${activeBranch.id}-${section}`} branch={activeBranch} internal={section === "warehouse-transfers"} onChanged={fetchWarehouses} /> : <>
        <Stack spacing={1.5} sx={{ mb: 2.25 }}>
          {/* =======================
              2) ACCIONES
             ======================= */}
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={1}
            alignItems="stretch"
            sx={{ width: "100%", "& .MuiButton-root": { minHeight: 44 } }}
          >
            <TextField
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar almacén (nombre, código, ciudad o POS)…"
              size="small"
              fullWidth
              sx={{
                "& .MuiOutlinedInput-root": {
                  backgroundColor: "#fff",
                  borderRadius: 2,
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction={{ xs: "column", md: "row" }} spacing={1} alignItems="stretch">
              <Button
                onClick={goInventoryGlobal}
                variant="outlined"
                startIcon={<Inventory2RoundedIcon />}
                sx={{
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 900,
                  whiteSpace: "nowrap",
                }}
              >
                Inventario Sin Almacén
              </Button>

              <Button
                onClick={handleOpenCreate}
                variant="contained"
                startIcon={<AddRoundedIcon />}
                sx={{
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 900,
                  minWidth: { xs: 0, md: 190 },
                }}
              >
                Nuevo almacén
              </Button>
            </Stack>
          </Stack>
        </Stack>

        {/* =======================
            3) CONTENIDO
           ======================= */}
        <Card
          elevation={0}
          sx={{ ...adminSectionPanel, p: 0, overflow: "hidden" }}
        >
          <CardContent sx={{ p: { xs: 1.5, md: 2.5 } }}>
            {/* Resumen */}
            <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap">
              <Chip
                icon={<WarehouseRoundedIcon />}
                label={loading ? "Cargando…" : `${filtered.length} almacén(es)`}
                sx={{
                  fontWeight: 900,
                  bgcolor: alpha(COLORS.accent, 0.13),
                  border: `1px solid ${alpha(COLORS.accent, 0.28)}`,
                }}
              />

              {activeBranch?.id ? (
                <Chip
                  icon={<LocationOnRoundedIcon />}
                  label={activeBranch?.name ? activeBranch.name : `Sucursal #${activeBranch.id}`}
                  variant="outlined"
                  sx={{ fontWeight: 700 }}
                />
              ) : null}

              <Tooltip title="Ver tip sobre almacenes">
                <IconButton
                  aria-label="Ver tip sobre almacenes"
                  aria-haspopup="dialog"
                  onClick={() => setTipOpen(true)}
                  sx={{ ml: "auto", width: 44, height: 44, bgcolor: "#fff3cd", color: "#684c00",
                    border: "1px solid #ffe082", "&:hover": { bgcolor: "#ffe082" } }}
                >
                  <LightbulbOutlinedIcon />
                </IconButton>
              </Tooltip>
            </Stack>

            <Divider sx={{ my: 1.5 }} />

            {loadError && <Alert severity="error" action={<Button onClick={fetchWarehouses}>Reintentar</Button>}>{loadError}</Alert>}
            {!activeBranch?.id ? (
              <Alert
                severity="info"
                sx={{
                  borderRadius: 2,
                  bgcolor: alpha("#000", 0.03),
                  border: `1px solid ${alpha("#000", 0.08)}`,
                }}
              >
                Primero seleccione una sucursal para ver sus almacenes.
              </Alert>
            ) : loading ? (
              <Stack spacing={1.2}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <Box key={i} sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                    <Skeleton variant="rounded" width={48} height={48} />
                    <Box sx={{ flex: 1 }}>
                      <Skeleton width="45%" />
                      <Skeleton width="70%" />
                    </Box>
                    <Skeleton variant="rounded" width={120} height={36} />
                  </Box>
                ))}
              </Stack>
            ) : filtered.length === 0 ? (
              <Box sx={{ py: 6, textAlign: "center" }}>
                <Typography variant="h6" sx={{ fontWeight: 900, color: COLORS.black }}>
                  No hay almacenes
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  Cree su primer almacén para manejar stock por ubicación dentro de la sucursal.
                </Typography>

                <Button
                  onClick={handleOpenCreate}
                  variant="contained"
                  startIcon={<AddRoundedIcon />}
                  sx={{
                    mt: 2,
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 900,
                    bgcolor: COLORS.black,
                    "&:hover": { bgcolor: alpha(COLORS.black, 0.85) },
                  }}
                >
                  Crear almacén
                </Button>
              </Box>
            ) : (
              <Stack spacing={1.2}>
                {filtered.map((w, idx) => {
                  const addr = buildAddress(w);
                  const meta = [
                    w?.type ? `Tipo: ${w.type}` : "Tipo: (sin definir)",
                    w?.use_branch_address ? "Usa dirección de sucursal" : "Dirección propia",
                  ].join(" • ");

                  const pos = safeArr(w?.pos_locations);
                  const posCount = Number(w?.pos_locations_count ?? pos.length ?? 0);
                  const isOpen = !!expanded[w.id];

                  const preview = posPreviewNames(w, 3);

                  return (
                    <Grow in key={w.id} timeout={200 + idx * 40}>
                      <Card
                        elevation={0}
                        sx={{
                          borderRadius: 2.5,
                          border: `1px solid ${alpha("#000", 0.08)}`,
                          transition: "transform 150ms ease, box-shadow 150ms ease",
                          "&:hover": {
                            transform: "translateY(-1px)",
                            boxShadow: `0 8px 28px ${alpha("#000", 0.1)}`,
                          },
                          animation: `${floatIn} 250ms ease`,
                        }}
                      >
                        <CardContent
                          sx={{
                            p: { xs: 1.5, md: 2 },
                            display: "flex",
                            gap: 2,
                            alignItems: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <Box
                            sx={{
                              width: 52,
                              height: 52,
                              borderRadius: 2,
                              bgcolor: alpha(COLORS.accent, 0.13),
                              border: `1px solid ${alpha(COLORS.accent, 0.28)}`,
                              display: "grid",
                              placeItems: "center",
                              flexShrink: 0,
                            }}
                          >
                            <WarehouseRoundedIcon sx={{ color: COLORS.black }} />
                          </Box>

                          <Box sx={{ flex: 1, minWidth: { xs: 0, sm: 200 }, overflowWrap: "anywhere" }}>
                            {/* Título + chips */}
                            <Stack direction="row" gap={0.75} alignItems="center" flexWrap="wrap" sx={{ "& .MuiChip-root": { maxWidth: "100%" } }}>
                              <Typography sx={{ fontWeight: 900, color: COLORS.black, width: { xs: "100%", sm: "auto" } }}>
                                {w?.name || "Almacén sin nombre"}
                              </Typography>

                              {w?.is_default ? (
                                <Chip
                                  size="small"
                                  label="Default"
                                  sx={{ fontWeight: 900, bgcolor: alpha(COLORS.accent, 0.16) }}
                                />
                              ) : null}

                              {w?.code ? <Chip size="small" label={w.code} variant="outlined" /> : null}

                              {w?.is_active === false ? (
                                <Chip size="small" label="Inactivo" color="default" />
                              ) : (
                                <Chip size="small" label="Activo" sx={{ bgcolor: alpha("#2e7d32", 0.12) }} />
                              )}

                              {/* ✅ POS resumen */}
                              <Chip
                                size="small"
                                icon={<PointOfSaleRoundedIcon />}
                                label={posLabel(w)}
                                variant="outlined"
                                sx={{ fontWeight: 900 }}
                              />

                              {/* ✅ preview nombres */}
                              {posCount > 0 ? (
                                <>
                                  {preview.names.map((name, i) => (
                                    <Chip
                                      key={`${w.id}-pos-${i}`}
                                      size="small"
                                      label={name}
                                      sx={{ fontWeight: 800, bgcolor: alpha("#000", 0.03) }}
                                    />
                                  ))}

                                  {preview.extra > 0 ? (
                                    <Chip
                                      size="small"
                                      label={`+${preview.extra} más`}
                                      variant="outlined"
                                    />
                                  ) : null}
                                </>
                              ) : (
                                <Chip size="small" label="Sin asignación" variant="outlined" />
                              )}
                            </Stack>

                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>
                              {meta}
                            </Typography>

                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: "block", mt: 0.5 }}
                            >
                              {addr || "Sin dirección configurada"}
                            </Typography>

                            {/* ✅ expandible para mostrar TODOS los POS */}
                            <Collapse in={isOpen} timeout={200} unmountOnExit>
                              <Box sx={{ mt: 1 }}>
                                <Typography variant="caption" sx={{ fontWeight: 900, color: COLORS.black }}>
                                  Puntos de venta asignados:
                                </Typography>

                                <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 0.75, "& .MuiChip-root": { maxWidth: "100%" } }}>
                                  {pos.map((p) => (
                                    <Chip
                                      key={p.id}
                                      size="small"
                                      label={p.name}
                                      sx={{
                                        fontWeight: 800,
                                        bgcolor: alpha(COLORS.accent, 0.14),
                                        border: `1px solid ${alpha(COLORS.accent, 0.22)}`,
                                      }}
                                    />
                                  ))}
                                </Stack>
                              </Box>
                            </Collapse>
                          </Box>

                          {/* ✅ acciones */}
                          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ ml: { xs: 0, sm: "auto" }, width: { xs: "100%", sm: "auto" }, pt: { xs: 1.5, sm: 0 }, borderTop: { xs: "1px solid #e5e7eb", sm: "none" }, "& .MuiIconButton-root": { minWidth: 44, minHeight: 44 } }}>
                            {/* Expandir POS */}
                            <Tooltip title={isOpen ? "Ocultar POS" : "Ver POS asignados"}>
                              <IconButton
                                onClick={() => toggleExpanded(w.id)}
                                disabled={posCount === 0}
                                sx={{
                                  borderRadius: 2,
                                  border: `1px solid ${alpha("#000", 0.08)}`,
                                  opacity: posCount === 0 ? 0.4 : 1,
                                }}
                              >
                                {isOpen ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Asignar puntos de venta a este almacén">
                              <IconButton
                                onClick={() => {
                                  setAssignWarehouse(w);
                                  setAssignOpen(true);
                                }}
                                sx={{
                                  borderRadius: 2,
                                  border: `1px solid ${alpha("#000", 0.08)}`,
                                }}
                              >
                                <PointOfSaleRoundedIcon />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Ver inventario de este almacén">
                              <IconButton
                                onClick={() =>
                                  navigate("/admin/inventario", {
                                    state: { branch: activeBranch, warehouse: w },
                                  })
                                }
                                sx={{
                                  borderRadius: 2,
                                  border: `1px solid ${alpha("#000", 0.08)}`,
                                }}
                              >
                                <Inventory2RoundedIcon />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Editar">
                              <IconButton
                                onClick={() => handleOpenEdit(w)}
                                sx={{
                                  borderRadius: 2,
                                  border: `1px solid ${alpha("#000", 0.08)}`,
                                }}
                              >
                                <EditRoundedIcon />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Eliminar">
                              <IconButton
                                onClick={() => handleDelete(w)}
                                sx={{
                                  borderRadius: 2,
                                  border: `1px solid ${alpha(COLORS.danger, 0.35)}`,
                                  color: COLORS.danger,
                                  "&:hover": { bgcolor: alpha(COLORS.danger, 0.08) },
                                }}
                              >
                                <DeleteOutlineRoundedIcon />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Grow>
                  );
                })}
              </Stack>
            )}
          </CardContent>
        </Card>

        </>}
        {/* Modales */}
        <WarehouseFormModal
          open={createOpen}
          mode="create"
          branchId={activeBranch?.id}
          onClose={() => setCreateOpen(false)}
          onSaved={() => {
            setCreateOpen(false);
            fetchWarehouses();
          }}
        />

        <WarehouseFormModal
          open={editOpen}
          mode="edit"
          branchId={activeBranch?.id}
          warehouse={selected}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            fetchWarehouses();
          }}
        />

        <WarehouseAssignPosModal
          open={assignOpen}
          onClose={() => setAssignOpen(false)}
          branchId={activeBranch?.id}
          warehouse={assignWarehouse}
          onSaved={() => {
            setAssignOpen(false);
            // ✅ como ya viene pos_locations en /warehouses, recargamos almacenes y se ve el cambio inmediato
            fetchWarehouses();
          }}
        />
        <Dialog open={tipOpen} onClose={() => setTipOpen(false)} fullWidth maxWidth="xs"
          aria-labelledby="warehouse-tip-title" aria-describedby="warehouse-tip-description" sx={warehouseDialogStyles}>
          <DialogTitle id="warehouse-tip-title">Asignar puntos de venta</DialogTitle>
          <DialogContent>
            <Typography id="warehouse-tip-description">
              Asigna puntos de venta a un almacén para que el POS use su inventario. Abre la opción
              «Asignar puntos de venta» desde la tarjeta del almacén.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button autoFocus onClick={() => setTipOpen(false)} variant="contained">Entendido</Button>
          </DialogActions>
        </Dialog>
    </Box>
  );
}
