import Tutorials from "../../components/Tutorials";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  alpha,
} from "@mui/material";

import {
  AddRounded,
  ArrowBackRounded,
  HistoryRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  ReceiptLongRounded,
} from "@mui/icons-material";

import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";

import axiosClient from "../../config/axiosClient";
import { useAdminUi } from "../../context/AdminUiContext";

import SupplierModal from "../../components/restocks/SupplierModal";
import RestockEntryModal from "../../components/restocks/RestockEntryModal";
import ProductRestockHistory from "../../components/restocks/ProductRestockHistory";
import LowStockProductsPanel from "../../components/restocks/LowStockProductsPanel";
import RestockHistoryTable from "../../components/restocks/RestockHistoryTable";
import SupplierRestockHistory from "../../components/restocks/SupplierRestockHistory";
import InventoryDetailModal from "../../components/inventory/InventoryDetailModal";
import { subscribeInventoryChanges } from "../../utils/inventoryEvents";

const COLORS = {
  accent: "#f9b233",
  black: "#000000",
};

const MemoRestockHistoryTable = React.memo(RestockHistoryTable);
const MemoLowStockProductsPanel = React.memo(LowStockProductsPanel);

const money = (n) =>
  Number(n || 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });

export default function StockEntryForm() {
  const location = useLocation();
  const navigate = useNavigate();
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

  const [supplierOpen, setSupplierOpen] = useState(false);
  const [restockOpen, setRestockOpen] = useState(false);

  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [products, setProducts] = useState([]);

  const [stockHistory, setStockHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [loadingProducts, setLoadingProducts] = useState(false);

  const [lowStock, setLowStock] = useState(null);
  const [loadingLowStock, setLoadingLowStock] = useState(true);
  const [minStock, setMinStock] = useState(20);

  const [productHistoryOpen, setProductHistoryOpen] = useState(false);

  const [movementDetailOpen, setMovementDetailOpen] = useState(false);
  const [movementDetail, setMovementDetail] = useState(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [detailScope, setDetailScope] = useState("global");
  const [detailWarehouseId, setDetailWarehouseId] = useState(null);

  const [supplierHistoryOpen, setSupplierHistoryOpen] = useState(false);

  useEffect(() => {
    setHideLayout(false);
  }, [setHideLayout]);

  useEffect(() => {
    if (branchFromNav?.id) {
      setSelectedBranch(branchFromNav);
    }
  }, [branchFromNav, setSelectedBranch]);

  useEffect(() => {
    if (!activeBranch?.id) {
      navigate("/admin/sucursales");
    }
  }, [activeBranch?.id, navigate]);

  const fetchProducts = useCallback(async () => {
    if (!activeBranch?.id) return;

    try {
      setLoadingProducts(true);

      const { data } = await axiosClient.get(
        `/admin/branches/${activeBranch.id}/products-with-variants`
      );

      const list = Array.isArray(data)
        ? data
        : data?.products || data?.data || [];

      setProducts(list);
    } catch {
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, [activeBranch?.id]);

  const fetchSuppliers = useCallback(async (throwOnError = false) => {
    if (!activeBranch?.id) return;

    try {
      setLoadingSuppliers(true);
      const { data } = await axiosClient.get("/restocks/suppliers", {
        params: {
          branch_id: activeBranch.id,
        },
      });

      const list = Array.isArray(data)
        ? data
        : data?.suppliers || data?.data || [];

      setSuppliers(list);
    } catch (error) {
      setSuppliers([]);
      if (throwOnError === true) throw error;
      toast.error("No se pudieron cargar los proveedores.");
    } finally {
      setLoadingSuppliers(false);
    }
  }, [activeBranch?.id]);

  const fetchStockHistory = useCallback(async () => {
    if (!activeBranch?.id) return;

    try {
      setLoadingHistory(true);

      const { data } = await axiosClient.get("/restocks", {
        params: {
          branch_id: activeBranch.id,
          per_page: 1000,
        },
      });

      const list = Array.isArray(data?.data) ? data.data : [];

      const normalized = list.map((item) => {
        const movementType =
          item.movement_type ||
          item.restock_invoice?.movement_type ||
          item.invoice?.movement_type ||
          "entrada";

        return {
          ...item,

          movement_type: movementType,

          movement_label:
            item.movement_label ||
            (movementType === "salida" ? "Salida" : "Entrada"),

          restock_invoice_id:
            item.restock_invoice_id ||
            item.invoice_id ||
            item.restock_invoice?.id ||
            item.invoice?.id ||
            null,

          invoice_notes:
            item.invoice_notes ||
            item.restock_invoice?.notes ||
            item.invoice?.notes ||
            "",

          line_notes:
            item.line_notes ||
            item.restock_notes ||
            item.description ||
            item.notes ||
            "",

          invoice_date:
            item.invoice_date ||
            item.restock_invoice?.invoice_date ||
            item.invoice?.invoice_date ||
            item.created_at ||
            "",
        };
      });

      setStockHistory(normalized);
    } catch {
      toast.error("Error al cargar historial.");
      setStockHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [activeBranch?.id]);

  const fetchLowStock = useCallback(async () => {
    if (!activeBranch?.id) return;

    try {
      setLoadingLowStock(true);

      const { data } = await axiosClient.get("/restocks/low-stock", {
        params: {
          branch_id: activeBranch.id,
          min_stock: minStock || 20,
        },
      });

      setLowStock(data);
    } catch {
      setLowStock(null);
    } finally {
      setLoadingLowStock(false);
    }
  }, [activeBranch?.id, minStock]);

  useEffect(() => {
    if (!activeBranch?.id) return;

    fetchProducts();
    fetchSuppliers();
    fetchStockHistory();
  }, [
    activeBranch?.id,
    fetchProducts,
    fetchSuppliers,
    fetchStockHistory,
  ]);

  useEffect(() => {
    if (activeBranch?.id) fetchLowStock();
  }, [activeBranch?.id, fetchLowStock]);

  useEffect(() => subscribeInventoryChanges(() => {
    fetchProducts();
    fetchStockHistory();
    fetchLowStock();
  }), [fetchProducts, fetchStockHistory, fetchLowStock]);

  const downloadLowStockReport = useCallback((type) => {
    if (!activeBranch?.id) return;

    const url = `/restocks/low-stock/report/${type}?branch_id=${
      activeBranch.id
    }&min_stock=${minStock || 20}`;

    window.open(url, "_blank");
  }, [activeBranch?.id, minStock]);

  const openDetail = useCallback((item) => {
    setDetailItem({
      item_type: item.item_type,
      product_id: item.product_id,
      variant_id: item.variant_id,
    });

    setDetailScope(item.scope || "global");
    setDetailWarehouseId(item.warehouse_id || null);
    setDetailOpen(true);
  }, []);

  const refreshAll = () => {
    fetchProducts();
    fetchSuppliers();
    fetchStockHistory();
    fetchLowStock();
  };

  const openMovementDetail = (entry) => {
    setMovementDetail(entry);
    setMovementDetailOpen(true);
  };

  const renderHistoryCard = (entry) => {
    const movementType = entry.movement_type || "entrada";
    const isSalida = movementType === "salida";

    return (
      <Card
        key={entry.id}
        elevation={0}
        sx={{
          borderRadius: 2.5,
          border: `1px solid ${alpha("#000", 0.08)}`,
        }}
      >
        <CardContent
          sx={{
            p: 1.5,
            display: "flex",
            gap: 1.5,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 2,
              bgcolor: isSalida
                ? alpha("#d32f2f", 0.12)
                : alpha(COLORS.accent, 0.22),
              display: "grid",
              placeItems: "center",
            }}
          >
            <ReceiptLongRounded color={isSalida ? "error" : "inherit"} />
          </Box>

          <Box sx={{ flex: "1 1 160px", minWidth: 0, overflowWrap: "anywhere" }}>
            <Stack direction="row" gap={1} flexWrap="wrap" sx={{ "& .MuiChip-root": { maxWidth: "100%" } }}>
              <Typography sx={{ fontWeight: 900 }}>
                {entry.product?.name || "Producto"}
              </Typography>

              <Chip
                size="small"
                label={isSalida ? "Salida" : "Entrada"}
                color={isSalida ? "error" : "success"}
              />

              <Chip size="small" label={entry.created_at || "-"} />

              <Chip
                size="small"
                label={entry.uuid_invoice || entry.folio || "Sin documento"}
              />
            </Stack>

            <Typography variant="body2" color="text.secondary">
              {isSalida ? "Motivo" : "Proveedor"}:{" "}
              {entry.supplier || entry.invoice_notes || "No asignado"} •
              Cantidad: <b>{entry.quantity}</b> • Costo:{" "}
              <b>{money(entry.unit_price)}</b>
            </Typography>

            <Typography variant="caption" color="text.secondary">
              Stock anterior: {entry.previous_stock ?? "-"} • Stock nuevo:{" "}
              {entry.new_stock ?? "-"} • Subtotal: {money(entry.subtotal)}
            </Typography>
          </Box>

          <Button
            size="small"
            variant="outlined"
            onClick={() => openMovementDetail(entry)}
            sx={{
              borderRadius: 2,
              fontWeight: 800,
              textTransform: "none",
            }}
          >
            Detalle
          </Button>
        </CardContent>
      </Card>
    );
  };

  return (
    <Box
      sx={{
        bgcolor: "#fff",
        minHeight: "100vh",
        py: { xs: 2, md: 3 },
        minWidth: 0,
      }}
    >
      <Container maxWidth="xl" sx={{ px: { xs: 1, sm: 2, md: 3 } }}>
        <Stack spacing={1.5} sx={{ mb: 2.25 }}>
          <Stack direction="row" spacing={1.2} alignItems="center">
            <Box
              sx={{
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: 2,
                bgcolor: alpha(COLORS.accent, 0.22),
                border: `1px solid ${alpha(COLORS.accent, 0.35)}`,
                display: "grid",
                placeItems: "center",
              }}
            >
              <Inventory2Rounded sx={{ color: COLORS.black }} />
            </Box>

            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
              <Typography
                variant="h5" component="h1"
                sx={{
                  fontSize: { xs: 20, sm: 24 },
                  fontWeight: 900,
                  color: COLORS.black,
                }}
              >
                Movimientos de Inventario
              </Typography>

              <Typography variant="caption" color="text.secondary">
                {activeBranch?.name
                  ? `Sucursal activa: ${activeBranch.name}`
                  : activeBranch?.id
                    ? `Sucursal activa: #${activeBranch.id}`
                    : "Seleccione una sucursal"}
              </Typography>
            </Box>

            <Tooltip title="Cambiar sucursal">
              <IconButton
                onClick={() => navigate("/admin/sucursales")}
                aria-label="Cambiar sucursal"
                sx={{
                  borderRadius: 2,
                  border: `1px solid ${alpha("#000", 0.08)}`,
                }}
              >
                <ArrowBackRounded />
              </IconButton>
            </Tooltip>
            <Tutorials section="compra" />
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} useFlexGap flexWrap="wrap" gap={1.25} sx={{ "& .MuiButton-root": { minHeight: 44 } }}>
            <Button
              onClick={() => setRestockOpen(true)}
              variant="contained"
              startIcon={<AddRounded />}
              sx={{
                bgcolor: COLORS.black,
                borderRadius: 2,
                fontWeight: 900,
                textTransform: "none",
              }}
            >
              Registrar Movimiento
            </Button>

            <Button
              onClick={() => setSupplierOpen(true)}
              variant="outlined"
              startIcon={<LocalShippingRounded />}
              sx={{
                borderRadius: 2,
                fontWeight: 900,
                textTransform: "none",
              }}
            >
              Nuevo Proveedor
            </Button>

            <Button
              variant="outlined"
              startIcon={<HistoryRounded />}
              onClick={() => setProductHistoryOpen(true)}
              sx={{
                borderRadius: 2,
                fontWeight: 900,
                textTransform: "none",
              }}
            >
              Historial por Producto
            </Button>

            <Button
              variant="outlined"
              startIcon={<LocalShippingRounded />}
              onClick={() => setSupplierHistoryOpen(true)}
              sx={{
                borderRadius: 2,
                fontWeight: 900,
                textTransform: "none",
              }}
            >
              Historial por Proveedor
            </Button>

            <Chip
              icon={<HistoryRounded />}
              label={`${stockHistory.length} movimiento(s)`}
              sx={{
                height: 40,
                fontWeight: 900,
                bgcolor: alpha(COLORS.accent, 0.22),
              }}
            />
          </Stack>
        </Stack>

        <Stack
          direction={{ xs: "column", xl: "row" }}
          spacing={2}
          alignItems="flex-start"
        >
          <Stack spacing={2} sx={{ flex: 1, width: "100%", minWidth: 0 }}>
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: `1px solid ${alpha("#000", 0.08)}`,
              }}
            >
              <CardContent sx={{ p: { xs: 1.5, md: 2.5 } }}>
                <Stack
                  direction={{
                    xs: "column",
                    md: "row",
                  }}
                  spacing={1}
                  justifyContent="space-between"
                  alignItems={{
                    xs: "stretch",
                    md: "center",
                  }}
                  sx={{ mb: 1.5 }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontWeight: 900,
                        color: COLORS.black,
                      }}
                    >
                      Historial General de Movimientos
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      Se muestran entradas y salidas registradas.
                    </Typography>
                  </Box>
                </Stack>

                <MemoRestockHistoryTable
                  rows={stockHistory}
                  loading={loadingHistory}
                />
              </CardContent>
            </Card>
          </Stack>

          <MemoLowStockProductsPanel
            lowStock={lowStock}
            loadingLowStock={loadingLowStock}
            minStock={minStock}
            setMinStock={setMinStock}
            onSearch={fetchLowStock}
            onDownloadReport={downloadLowStockReport}
            onOpenDetail={openDetail}
          />
        </Stack>

        {supplierOpen && <SupplierModal
          key={activeBranch?.id}
          open={supplierOpen}
          onClose={() => setSupplierOpen(false)}
          branchId={activeBranch?.id}
          suppliers={suppliers}
          loading={loadingSuppliers}
          onReload={() => fetchSuppliers(true)}
        />}

        {restockOpen && <RestockEntryModal
          key={activeBranch?.id}
          open={restockOpen}
          onClose={() => setRestockOpen(false)}
          branchId={activeBranch?.id}
          suppliers={suppliers}
          sharedProducts={products}
          sharedLoadingProducts={loadingProducts}
          onSaved={() => {
            setRestockOpen(false);
            refreshAll();
          }}
        />}

        {supplierHistoryOpen && <SupplierRestockHistory
          open={supplierHistoryOpen}
          onClose={() => setSupplierHistoryOpen(false)}
          branchId={activeBranch?.id}
          suppliers={suppliers}
          renderHistoryCard={renderHistoryCard}
        />}

        {movementDetailOpen && <RestockEntryModal
          open={movementDetailOpen}
          onClose={() => {
            setMovementDetailOpen(false);
            setMovementDetail(null);
          }}
          branchId={activeBranch?.id}
          suppliers={suppliers}
          readOnly
          movement={movementDetail}
        />}

        {productHistoryOpen && <ProductRestockHistory
          open={productHistoryOpen}
          onClose={() => setProductHistoryOpen(false)}
          branchId={activeBranch?.id}
          products={products}
          loadingProducts={loadingProducts}
          renderHistoryCard={renderHistoryCard}
        />}

        {detailOpen && <InventoryDetailModal
          open={detailOpen}
          onClose={() => setDetailOpen(false)}
          item={detailItem}
          scope={detailScope}
          warehouseId={detailWarehouseId}
        />}
      </Container>
    </Box>
  );
}
