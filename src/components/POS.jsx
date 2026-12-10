import { documentPhone } from "../utils/saleDocument";
// src/components/POS.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import axiosClient from "../config/axiosClientPOS";
import {
  Alert,
  Box,
  Typography,
  Button,
  Stack,
  CircularProgress,
  useMediaQuery,
  Drawer,
  IconButton,
  Badge,
  Chip,
  Paper,
  TextField,
  alpha,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";

import VehicleProductSearch from "./POS/VehicleProductSearch";
import usePOSOrderLink from "../hooks/POS/usePOSOrderLink";
import { posVehicleEnabled } from "../utils/posVehicle";
import { posControlledEnabled } from "../utils/posServices";
import { lockSaleRecovery, readSaleRecovery, recoverPOSSale, reserveSaleRecovery, updateSaleRecovery } from "../utils/posSaleRecovery";
import ProductsGrid from "./POS/ProductsGrid";
import ProductCard from "./POS/ProductCard";
import WeightProductDialog from "./POS/WeightProductDialog";
import QuickSale, { useQuickSale } from "./POS/QuickSale";
import { quickSalePath } from "../utils/posQuickSale";
import { notifyInventoryChanged } from "../utils/inventoryEvents";
import { isSoldByWeight } from "../utils/posWeight";
import Cart from "./POS/Cart";
import { usePOSLogic } from "../hooks/POS/usePOSLogic";
import TicketDialog from "./POS/TicketDialog";
import CategoriesRail from "./POS/CategoriesRail";
import FloatingCategories from "./POS/FloatingCategories";
import { classicProductAction, classicProductGrid } from "./POS/ClassicProductCard";
import { posHeaderButton } from "./POS/posSectionStyles";
import ProductSearchBar from "./products-list/ProductSearchBar";
import { FiPackage } from "react-icons/fi";

import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import PointOfSaleRoundedIcon from "@mui/icons-material/PointOfSaleRounded";
import { showError, showSuccess } from "../utils/alerts";

export default function POS({ cash, cart, setCart, posName, branchId, branchName, modules, operationalServices, orderAuthorized, idempotencyEnabled, serviceOrderId, onDetachOrder,
  checkoutPending, startCheckout, finishCheckout, onRecoveryReceipt, classic = false }) {
  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up("md"));
  const mobileCategories = !isMdUp;

  const [ticketData, setTicketData] = useState(null);
  const [showTicket, setShowTicket] = useState(false);
  const [ticketBlobUrl, setTicketBlobUrl] = useState("");

  const inputRef = useRef(null);
  const [barcode, setBarcode] = useState("");
  const [modalDescuentoActivo, setModalDescuentoActivo] = useState(false);

  // ✅ Drawer carrito
  const [cartOpen, setCartOpen] = useState(false);
  const mobileCartOpen = (classic || !isMdUp) && cartOpen;

  useEffect(() => {
    if (isMdUp && !classic) setCartOpen(false);
  }, [isMdUp, classic]);

  // ✅ Categorías
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [refreshingStock, setRefreshingStock] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // ✅ Detectar touch device
  const isTouchDevice =
    typeof window !== "undefined" &&
    ("ontouchstart" in window || navigator.maxTouchPoints > 0);

  // ✅ En móvil/tablet: NO activar auto-scanner
  const [scannerEnabled, setScannerEnabled] = useState(() => !isTouchDevice);

  // ✅ POS LOCATION ID como STATE
  const [posLocationId, setPosLocationId] = useState(
    Number(localStorage.getItem("POS_LOCATION_ID")) || null,
  );
  const quickConfig = useQuickSale(posLocationId);
  const [catalogPosId, setCatalogPosId] = useState(null);
  const [quickCharging, setQuickCharging] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = Number(localStorage.getItem("POS_LOCATION_ID")) || null;
      setPosLocationId(next);
    };

    window.addEventListener("storage", sync);
    window.addEventListener("pos:changed", sync);

    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pos:changed", sync);
    };
  }, []);

  const {
    search,
    setSearch,
    searchField,
    setSearchField,
    products,
    meta,
    page,
    setPage,

    setSelectedVariation,
    setSelectedSize,

    handleAdd: addToCart,
    handleRemove,
    handleCheckout,
    refetchProducts,

    getAvailableStock,
    getQuantityInCart,
    getProductImage,
  } = usePOSLogic({
    setTicketData,
    setShowTicket,
    cart,
    setCart,
    verifyCheckout: cash.verifyCheckout,
    refreshCash: cash.refresh,
  });

  const cartCount = useMemo(
    () => cart.reduce((acc, it) => acc + (isSoldByWeight(it) ? 1 : Number(it.quantity) || 0), 0) || 0,
    [cart],
  );

  // ✅ Descargar PDF del ticket
  useEffect(() => {
    if (isTouchDevice) return;

    let focusTimeout;
    const tryFocus = () => {
      if (
        scannerEnabled &&
        !showTicket &&
        !modalDescuentoActivo &&
        !mobileCartOpen &&
        inputRef.current &&
        document.activeElement !== inputRef.current &&
        document.activeElement?.tagName === "BODY"
      ) {
        inputRef.current.focus({ preventScroll: true });
      }
      focusTimeout = setTimeout(tryFocus, 1000);
    };

    tryFocus();
    return () => clearTimeout(focusTimeout);
  }, [
    scannerEnabled,
    showTicket,
    modalDescuentoActivo,
    isTouchDevice,
    mobileCartOpen,
  ]);

  // ✅ cuando cambia search o categoría: reset a page 1 y pedir al backend
  useEffect(() => {
    const next = 1;
    setPage(next);
    const timer = setTimeout(() => refetchProducts({ nextPage: next, categoryId: selectedCategoryId }), search ? 250 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, searchField, selectedCategoryId]);

  // ✅ Traer categorías por POS
  useEffect(() => {
    let alive = true;

    const fetchCategories = async () => {
      try {
        if (!posLocationId) {
          if (alive) setCategories([]);
          return;
        }

        setLoadingCategories(true);

        const resp = await axiosClient.get("categories/by-pos", {
          params: { mode: "flat", pos_location_id: posLocationId },
        });

        const cats = Array.isArray(resp?.data?.categories)
          ? resp.data.categories
          : [];
        if (alive) setCategories(cats);
      } catch (e) {
        console.error("Error cargando categorías:", e);
        if (alive) setCategories([]);
        showError("❌ No se pudieron cargar las categorías de la sucursal.");
      } finally {
        if (alive) setLoadingCategories(false);
      }
    };

    fetchCategories();
    return () => {
      alive = false;
    };
  }, [posLocationId]);

  const handlePrint = () => {
    if (ticketBlobUrl) window.open(ticketBlobUrl, "_blank");
  };

  const handleSendTicket = async (phone) => {
    await axiosClient.post(`/sales/${ticketData.id}/documents/default/send-whatsapp`, { phone: documentPhone(phone) });
  };

  const handleCloseTicket = () => {
    if (ticketData?.recovered) onRecoveryReceipt?.(false);
    setShowTicket(false);
    setTicketData(null);

    setTicketBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });

    if (!isTouchDevice) {
      requestAnimationFrame(() =>
        inputRef.current?.focus({ preventScroll: true }),
      );
    }
  };

  const [, refreshRecovery] = useState(0);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const recovery = posControlledEnabled ? readSaleRecovery(posLocationId) : null;
  const [scannedWeightProduct, setScannedWeightProduct] = useState(null);
  const handleAdd = (...args) => {
    if (!posControlledEnabled || !readSaleRecovery(posLocationId)) return addToCart(...args);
  };
  useEffect(() => {
    if (!posControlledEnabled) return undefined;
    const refresh = () => refreshRecovery((value) => value + 1);
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  const orderEnabled = Boolean(orderAuthorized && (posVehicleEnabled || operationalServices || recovery?.orderId));
  const orderId = orderEnabled ? recovery?.orderId ?? serviceOrderId : undefined;
  const orderFlow = usePOSOrderLink(posVehicleEnabled || orderEnabled, posLocationId, branchId, modules, orderId, {
    specialistEnabled: posVehicleEnabled, orderEnabled,
  });
  const order = orderFlow.order.data;
  const [vehicleMode, setVehicleMode] = useState(false);
  const uncertainKey = posLocationId ? `pos-sale-uncertain:${posLocationId}` : null;
  const [uncertainTerminal, setUncertainTerminal] = useState(null);
  const uncertain = Boolean(uncertainKey && (uncertainTerminal === uncertainKey || sessionStorage.getItem(uncertainKey)));
  const setUncertain = (value) => {
    setUncertainTerminal(value ? uncertainKey : null);
    try {
      if (uncertainKey && value) sessionStorage.setItem(uncertainKey, "1");
      else if (uncertainKey) sessionStorage.removeItem(uncertainKey);
    } catch { /* Keep the in-memory lock. */ }
  };
  const specialist = Boolean(orderFlow.terminal && orderFlow.catalog.data);
  const hasQuickSale = !orderId && Boolean(quickConfig.error || quickConfig.ids?.length);
  const browsingCatalog = hasQuickSale && catalogPosId === posLocationId;
  const quickSale = !orderId && !browsingCatalog && (hasQuickSale || quickConfig.loading);
  const showSaleCart = !quickSale || cart.length > 0 || Boolean(recovery) || showTicket;
  const searchVehicle = !quickSale && specialist && vehicleMode;
  const [scannedSku, setScannedSku] = useState("");
  const linkState = orderFlow.link?.state;
  const orderBlocked = Boolean(orderId && (!order || order.sale_id || (linkState && (linkState !== "linked" || orderFlow.link.reference.order === Number(orderId)))));
  const settleRecovery = (reference, conflict) => {
    if (!reference) return;
    try {
      updateSaleRecovery(posLocationId, reference, conflict);
      if (conflict) setRecoveryMessage("El servidor detectó otro contenido para esta clave. Solicita revisión antes de continuar.");
    } catch {
      setRecoveryMessage("No se pudo actualizar el registro local de recuperación. Revisa el estado de la venta.");
    }
    refreshRecovery((value) => value + 1);
  };
  const recoverSale = async () => {
    if (!recovery?.key || recovery.conflict || checkoutPending || (startCheckout && !startCheckout())) return;
    const token = localStorage.getItem("POS_TOKEN");
    setRecoveryMessage("");
    try {
      const result = await recoverPOSSale(axiosClient, posLocationId, recovery);
      if (token !== localStorage.getItem("POS_TOKEN")) return;
      const { sale } = result;
      setTicketData({ ...sale, document_settings: result.document_settings ?? sale.document_settings,
        document_action: result.document_action ?? sale.document_action, receiptPosName: posName, recovered: true });
      setShowTicket(true);
      onRecoveryReceipt?.(true);
      setCart([]);
      if (recovery.orderId && (!order || Number(order.id) !== Number(recovery.orderId) || !orderFlow.terminal)) {
        setRecoveryMessage(`Venta #${sale.id} recuperada. Falta verificar la orden para continuar con la vinculación.`);
        return;
      }
      if (recovery.orderId) orderFlow.confirmed(sale);
      settleRecovery(recovery);
      void refetchProducts({ nextPage: 1 });
    } catch (error) {
      const status = error.response?.status;
      setRecoveryMessage(status === 404
        ? "La venta aún no está confirmada para esta terminal. Consulta de nuevo o solicita revisión antes de cobrar."
        : [401, 403].includes(status) ? "Inicia sesión con la misma terminal para recuperar la venta."
        : "No se pudo verificar la venta. El cobro sigue bloqueado.");
    } finally {
      finishCheckout?.();
    }
  };
  const onCheckout = async (payload, receiptContext) => {
    if (orderBlocked || uncertain || recovery) return;
    if (order && Number(payload.client_id) !== Number(order.customer_id)) {
      showError("Selecciona en el carrito el cliente de la orden antes de cobrar."); return;
    }
    const receiptItems = cart.map(item => ({ ...item }));
    if (startCheckout && !startCheckout()) return;
    const token = localStorage.getItem("POS_TOKEN");
    let sale;
    try {
      sale = await handleCheckout(payload, {
        terminal: orderFlow.terminal, confirmed: orderFlow.confirmed,
        reserve: idempotencyEnabled ? () => lockSaleRecovery(posLocationId, () => {
          if (!token || token !== localStorage.getItem("POS_TOKEN") ||
              Number(localStorage.getItem("POS_LOCATION_ID")) !== Number(posLocationId)) {
            throw new Error("La sesión de la terminal cambió antes del cobro.");
          }
          const reference = reserveSaleRecovery(posLocationId, order?.id);
          refreshRecovery((value) => value + 1);
          return reference;
        }) : undefined,
        settle: settleRecovery,
        uncertain: () => idempotencyEnabled ? refreshRecovery((value) => value + 1) : setUncertain(true),
      });
    } finally {
      finishCheckout?.();
    }
    if (!sale) return;

    setTicketData(previous => ({ ...previous, receiptItems, receiptPayload: payload, receiptContext, receiptPosName: posName }));
    setSearch("");
    setSelectedCategoryId(null);
    setSelectedVariation({});
    setSelectedSize({});
    setBarcode("");

    setPage(1);
    try { await refetchProducts({ nextPage: 1, categoryId: null }); } catch { /* La venta sigue confirmada. */ }

    if (!isMdUp || classic) setCartOpen(true);

    if (!isTouchDevice) {
      requestAnimationFrame(() =>
        inputRef.current?.focus({ preventScroll: true }),
      );
    }
    return sale;
  };

  const onQuickCharge = async (capture, payment) => {
    const paymentError = message => Object.assign(new Error(message), { publicMessage: message });
    if (orderId || cart.length || uncertain || recovery || !cash.canSell || checkoutPending || (startCheckout && !startCheckout())) {
      throw paymentError("Resuelve el cobro pendiente antes de continuar.");
    }
    setQuickCharging(true);
    const token = localStorage.getItem("POS_TOKEN");
    let reference;
    let submitted = false;
    const checkTerminal = () => {
      if (token !== localStorage.getItem("POS_TOKEN") || Number(localStorage.getItem("POS_LOCATION_ID")) !== Number(posLocationId)) {
        throw paymentError("La sesión de la terminal cambió antes del cobro.");
      }
    };
    try {
      const { data } = await axiosClient.post(`${quickSalePath(posLocationId)}/preview`, capture);
      const preview = data?.data ?? data;
      if (Number(preview?.sale_item?.product_id) !== capture.product_id || !(Number(preview?.total_amount) > 0) ||
          !Number.isFinite(Number(preview?.total_amount))) {
        throw paymentError("La vista previa no confirmó el producto o el importe.");
      }
      checkTerminal();
      if (idempotencyEnabled) {
        reference = await lockSaleRecovery(posLocationId, () => {
          checkTerminal();
          return reserveSaleRecovery(posLocationId);
        });
        refreshRecovery(value => value + 1);
      }
      checkTerminal();
      const payload = {
        items: [preview.sale_item],
        total_amount: preview.total_amount,
        payments: [{ ...payment, amount: preview.total_amount }],
      };
      submitted = true;
      const response = reference
        ? await axiosClient.post("/v2/sales", payload, { headers: { "Idempotency-Key": reference.key } })
        : await axiosClient.post("/v2/sales", payload);
      const sale = response.data?.sale;
      if (!sale?.id) throw paymentError("El servidor no confirmó la venta.");
      settleRecovery(reference);
      notifyInventoryChanged();
      return { id: sale.id, total_amount: preview.total_amount };
    } catch (error) {
      const status = error.response?.status;
      if (submitted && (!status || status === 408 || status >= 500)) {
        if (reference) refreshRecovery(value => value + 1);
        else setUncertain(true);
        throw paymentError("No se pudo confirmar el cobro. Revisa el historial antes de cobrar de nuevo.");
      }
      if (reference) settleRecovery(reference, submitted && status === 409);
      throw error;
    } finally {
      setQuickCharging(false);
      finishCheckout?.();
    }
  };

  const loading = !Array.isArray(products);
  if (loading) {
    return (
      <Box mt={4} textAlign="center">
        <CircularProgress />
      </Box>
    );
  }

  const totalPages = meta?.last_page || 1;

  const weightProduct = quickSale ? null : products.find(product => product.id === scannedWeightProduct);
  const handleScan = (e) => {
    if (weightProduct || document.activeElement?.closest('[role="dialog"]')) return;
    const tag = document.activeElement?.tagName;
    if ((tag === "INPUT" && document.activeElement !== inputRef.current) || tag === "TEXTAREA") return;

    if (e.key === "Enter") {
      const code = barcode.trim();
      if (searchVehicle) { setScannedSku(code ? { code } : null); setBarcode(""); return; }
      const matches = products.filter((p) => p.sku === code);
      if (matches.length === 1) {
        if (isSoldByWeight(matches[0])) setScannedWeightProduct(matches[0].id);
        else handleAdd(matches[0]);
      }
      else if (matches.length === 0 && specialist && code) { setSearchField("sku", { persist: false }); setSearch(code); }
      else showError(`❌ Producto no encontrado: ${code}`);

      setBarcode("");
    } else {
      if (e.key && e.key.length === 1) setBarcode((prev) => prev + e.key);
    }
  };

  const toggleCart = () => setCartOpen((v) => !v);
  const toggleCatalog = () => {
    if (checkoutPending || quickCharging) return;
    setCatalogPosId(browsingCatalog ? null : posLocationId);
    setVehicleMode(false);
    setScannedWeightProduct(null);
  };
  const refreshStock = async () => {
    setRefreshingStock(true);
    try {
      const updated = await refetchProducts({ nextPage: page, categoryId: selectedCategoryId, refreshCart: true });
      if (updated === true) showSuccess("Stock actualizado");
      if (updated === false) showError("No se pudo actualizar el stock. Intenta de nuevo.");
    } finally {
      setRefreshingStock(false);
    }
  };

  const cartContent = showTicket ? (
    <TicketDialog open onClose={handleCloseTicket} sale={ticketData} posLocationId={posLocationId} branchId={branchId} onSend={handleSendTicket} />
  ) : recovery ? (
    <Alert severity="info">El carrito sigue reservado mientras se verifica la venta.</Alert>
  ) : (
    <Cart
      cart={cart}
      setCart={setCart}
      onRemove={handleRemove}
      onCheckout={onCheckout}
      checkoutBlocked={!cash.canSell || orderBlocked || uncertain || Boolean(recovery) || checkoutPending}
      setScannerEnabled={setScannerEnabled}
      setModalDescuentoActivo={setModalDescuentoActivo}
      classic={classic}
      variant={isMdUp && !classic ? "desktop" : "mobile"}
      posLocationId={posLocationId}
    />
  );

  return (
    <Box
      sx={{
        pb: { xs: 12, md: 4 },
        bgcolor: classic ? { md: "#fff" } : undefined,
      }}
    >
      {weightProduct && <WeightProductDialog key={weightProduct.id} product={weightProduct} cart={cart} onAdd={handleAdd} onClose={() => setScannedWeightProduct(null)} />}
      {hasQuickSale && (browsingCatalog || quickConfig.error) && (
        <Stack alignItems={{ xs: "stretch", sm: "flex-end" }} sx={{ mb: 1.5 }}>
          <Button variant="contained" disabled={checkoutPending || quickCharging}
            startIcon={browsingCatalog ? <PointOfSaleRoundedIcon /> : <SearchRoundedIcon />}
            sx={{ ...(classic ? classicProductAction : posHeaderButton), minHeight: 44 }}
            onClick={toggleCatalog}>
            {browsingCatalog ? "Volver a cobro rápido" : "Buscar otros productos"}
          </Button>
        </Stack>
      )}
      {specialist && !quickSale && <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
        <Button variant={!searchVehicle ? "contained" : "outlined"} onClick={() => { setVehicleMode(false); setScannedSku(""); }}>Tradicional</Button>
        <Button variant={searchVehicle ? "contained" : "outlined"} onClick={() => setVehicleMode(true)}>Por vehículo</Button>
      </Stack>}
      {orderId && <Alert severity={order ? "info" : "warning"} sx={{ mb: 1 }} action={!recovery && <Button onClick={() => {
          if (!cart.length || window.confirm("Quitar la orden conserva el carrito y desactiva la vinculación para esta venta. ¿Continuar?")) onDetachOrder?.();
        }}>Quitar orden</Button>}>
        {order ? `Orden ${order.order_code ?? order.id}. Selecciona el cliente #${order.customer_id} desde el carrito.`
          : orderFlow.order.loading || orderFlow.identity.loading ? "Validando terminal y orden…" : "La orden no está autorizada o no pudo verificarse con esta terminal."}
      </Alert>}
      {uncertain && <Alert severity="warning" sx={{ mb: 1 }} action={<Button onClick={() => {
        if (window.confirm("Confirma solo después de revisar el historial de la terminal y reconciliar la operación.")) setUncertain(false);
      }}>Ya revisé el historial</Button>}>Resultado de venta incierto. Revisa el historial de esta terminal antes de volver a cobrar.</Alert>}
      {recovery && <Alert severity={recovery.conflict || recovery.unavailable ? "error" : "warning"} sx={{ mb: 1 }}
        action={recovery.key && !recovery.conflict && <Button disabled={checkoutPending} onClick={recoverSale}>Consultar venta</Button>}>
        {recoveryMessage || (recovery.conflict ? "La clave se usó con otro contenido. Solicita revisión de la operación." :
          recovery.unavailable ? "El registro local de recuperación no está disponible. Solicita revisión antes de cobrar." :
          "Hay una venta pendiente de verificar. Consulta su estado antes de volver a cobrar.")}
      </Alert>}
      {orderFlow.link && <Alert severity={linkState === "linked" ? "success" : "warning"} sx={{ mb: 1 }} action={<>
        <Button onClick={() => navigator.clipboard?.writeText(String(orderFlow.link.reference.sale)).catch(() => {})}>Copiar ID</Button>
        {linkState === "pending" && <Button onClick={() => orderFlow.retry()}>Verificar y reintentar vínculo</Button>}
        {linkState === "conflict" && <Button onClick={() => orderFlow.retry(true)}>Consultar estado de la orden</Button>}
      </>}>Venta #{orderFlow.link.reference.sale} registrada · {({ linked: "Vinculada", checking: "Verificando vínculo", pending: "Vinculación pendiente", conflict: "Conflicto de vinculación", denied: "Vinculación sin autorización" })[linkState]}</Alert>}
      {!quickSale && !searchVehicle && (classic ? <Paper variant="outlined" sx={{ p: 1.5, mb: 2, borderRadius: 2, "& .mb-3": { mb: "0 !important" } }}><ProductSearchBar classic autoFocus={browsingCatalog} searchTerm={search} setSearchTerm={setSearch} searchField={searchField} setSearchField={setSearchField} showOeNumber onFocus={() => setScannerEnabled(false)} onBlur={() => { if (!isTouchDevice) setScannerEnabled(true); }} /></Paper> : <Box component="section" aria-labelledby="pos-product-list-title" className="bg-dark text-white shadow rounded" sx={{ p: { xs: 1.5, sm: 1.75 }, mb: 1.5, "& .mb-3": { mb: "0 !important" }, "& .MuiOutlinedInput-root": { borderRadius: "6px" }, "& .MuiInputBase-input": { py: 1 } }}>
        <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", md: "center" }} gap={1} mb={1}>
          <Box sx={{ minWidth: 0 }}>
            <Typography id="pos-product-list-title" component="h2" sx={{ color: "#fff !important", fontSize: { xs: 20, sm: 24 }, fontWeight: 800, lineHeight: 1.2, mb: 0.4 }}>
              <span aria-hidden="true">🛒 </span>Productos
            </Typography>
            {(branchName || branchId || posName) && (
              <Box component="span" className="badge bg-warning text-dark" sx={{ maxWidth: "100%", whiteSpace: { xs: "normal", md: "nowrap" }, overflowWrap: { xs: "anywhere", md: "normal" }, textAlign: "left" }}>
                <span aria-hidden="true">📍 </span>
                {branchName ? `Sucursal: ${branchName}` : branchId ? `Sucursal #${branchId}` : posName}
              </Box>
            )}
          </Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{
            px: 1, py: 0.75, minWidth: 0, borderRadius: "8px",
            border: "1px solid rgba(255,255,255,.1)", background: "linear-gradient(120deg, #292c30, #202226)",
          }}>
            <Box sx={{ width: 32, height: 32, borderRadius: "6px", display: "grid", placeItems: "center", flexShrink: 0, color: "#f6ce73", bgcolor: "rgba(246,206,115,.1)", border: "1px solid rgba(246,206,115,.12)" }}>
              <FiPackage size={18} aria-hidden="true" />
            </Box>
            <Box role="status" sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ color: "#a8adb5 !important", fontSize: 11 }}>{search.trim() || selectedCategoryId != null ? "Resultados" : "En este punto de venta"}</Typography>
              <Stack direction="row" useFlexGap spacing={0.75} alignItems="baseline" sx={{ flexWrap: { xs: "wrap", md: "nowrap" } }}>
                <Typography sx={{ color: "#fff !important", fontSize: 19, fontWeight: 700, lineHeight: 1.2 }}>{Number(meta?.total ?? products.length).toLocaleString("es-MX")}</Typography>
                <Typography sx={{ color: "#d0d3d8 !important", fontSize: 12 }}>productos</Typography>
              </Stack>
            </Box>
            <IconButton
              type="button"
              onClick={refreshStock}
              disabled={refreshingStock}
              aria-label={refreshingStock ? "Actualizando stock" : "Actualizar stock"}
              title="Actualizar stock"
              sx={{
                width: { xs: 44, md: 36 }, height: { xs: 44, md: 36 }, flexShrink: 0, borderRadius: 1,
                bgcolor: "#1d4ed8", color: "#fff",
                "&:hover": { bgcolor: "#2563eb" },
                "&.Mui-disabled": { bgcolor: "#1e3a8a", color: "#bfdbfe" },
              }}
            >
              {refreshingStock ? <CircularProgress size={19} color="inherit" /> : <RefreshRoundedIcon />}
            </IconButton>
          </Stack>
        </Stack>
        <ProductSearchBar
          autoFocus={browsingCatalog}
          searchTerm={search}
          setSearchTerm={setSearch}
          searchField={searchField}
          setSearchField={setSearchField}
          showOeNumber
          onFocus={() => setScannerEnabled(false)}
          onBlur={() => {
            if (!isTouchDevice) setScannerEnabled(true);
          }}
        />
      </Box>)}

      {!quickSale && <input
        ref={inputRef}
        type="text"
        value={barcode}
        onKeyDown={handleScan}
        onChange={() => {}}
        style={{
          position: "fixed",
          top: "-1000px",
          left: "-1000px",
          opacity: 0,
          pointerEvents: "none",
        }}
      />}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: quickSale ? { xs: "minmax(0, 1fr)", md: classic || !showSaleCart ? "minmax(0, 1fr)" : "minmax(0, 1fr) minmax(290px, 0.95fr)" }
            : classic ? { xs: "minmax(0, 1fr)", md: "minmax(200px, 260px) minmax(0, 1fr)" } : {
            xs: "minmax(0, 1fr)",
            md: "minmax(0, 1fr) minmax(290px, 0.95fr)",
            lg: "minmax(145px, 175px) minmax(0, 1fr) minmax(320px, 1fr)",
          },
          gridTemplateAreas: quickSale ? { xs: '"products"', md: classic || !showSaleCart ? '"products"' : '"products cart"' }
            : classic ? { xs: '"products" "pagination"', md: '"categories products" "categories pagination"' } : {
            xs: '"products" "pagination"',
            md: '"categories categories" "products cart" "pagination cart"',
            lg: '"categories products cart" "categories pagination cart"',
          },
          gridTemplateRows: quickSale ? "auto" : mobileCategories ? "auto min-content" : "auto auto min-content",
          gap: 2,
          alignItems: "stretch",
        }}
      >
        {!quickSale && !mobileCategories && <Box sx={{ gridArea: "categories", minWidth: 0, display: searchVehicle ? "none" : "grid" }}>
          <CategoriesRail
            classic={classic}
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelect={setSelectedCategoryId}
            loading={loadingCategories}
          />
        </Box>}

        {quickSale ? (
          <Box sx={{ gridArea: "products", minWidth: 0, alignSelf: "start", width: "100%", maxWidth: 960, mx: "auto" }}>
            {cart.length > 0 && <Alert severity="info" sx={{ mb: 1.5 }}>Termina la venta del carrito para volver a cobrar rápido.</Alert>}
            {quickConfig.loading ? <CircularProgress aria-label="Consultando cobro rápido" /> :
              quickConfig.error ? <Alert severity="error" action={<Button onClick={quickConfig.retry}>Reintentar</Button>}>{quickConfig.error}</Alert> :
                <QuickSale key={posLocationId} posId={posLocationId} products={quickConfig.products} catalogProducts={products}
                  classic={classic} onCharge={onQuickCharge}
                  onBrowse={toggleCatalog} browseDisabled={checkoutPending || quickCharging}
                  blocked={!cash.canSell || Boolean(recovery) || uncertain || checkoutPending || showTicket || cart.length > 0} />}
          </Box>
        ) : <Box aria-busy={refreshingStock} sx={{
          gridArea: "products", position: "relative", minWidth: 0,
          minHeight: { xs: refreshingStock || !products.length ? 250 : 0, lg: 360 },
        }}>
          {searchVehicle && <VehicleProductSearch key={JSON.stringify([orderFlow.terminal.id, orderFlow.terminal.branch_id, order?.id])}
            terminal={orderFlow.terminal} records={orderFlow.catalog.data.records} order={order} scannedSku={scannedSku} categories={categories}
            cardProps={{ classic, cart, onAdd: handleAdd, getQuantityInCart, getAvailableStock, getProductImage }} />}
          {!searchVehicle && !refreshingStock && !products.length && (
            <Stack
              component={Paper}
              variant="outlined"
              alignItems="center"
              justifyContent="center"
              spacing={1.25}
              sx={{ height: "100%", minHeight: "inherit", p: { xs: 2.5, sm: 4 }, borderRadius: 3, textAlign: "center", bgcolor: "#fff" }}
            >
              <Box sx={{ width: 76, height: 76, display: "grid", placeItems: "center", borderRadius: "50%", bgcolor: "#fff8e0", border: "1px solid #ffe6a1" }}>
                <Box component="img" src="/assets/logo1.png" alt="" sx={{ width: "76%", height: "76%", objectFit: "contain" }} />
              </Box>
              <Typography component="h3" variant="h6" fontWeight={800}>
                {search.trim() || selectedCategoryId != null ? "No encontramos productos" : "Todavía no hay productos disponibles"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {search.trim() || selectedCategoryId != null
                  ? "Prueba con otra búsqueda o selecciona una categoría diferente."
                  : "Los productos disponibles para este punto de venta aparecerán aquí."}
              </Typography>
              {(search.trim() || selectedCategoryId != null) && (
                <Button variant="outlined" onClick={() => { setSearch(""); setSelectedCategoryId(null); }} sx={{ textTransform: "none" }}>
                  Ver todos los productos
                </Button>
              )}
            </Stack>
          )}
          {!searchVehicle && !refreshingStock && products.length > 0 && (classic ? (
            <>
              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} sx={{ mb: 1.25 }}>
                <Box>
                  <Typography component="h2" sx={{ fontWeight: 900, fontSize: 22 }}>Productos</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {Number(meta?.total ?? products.length).toLocaleString("es-MX")} encontrados
                  </Typography>
                </Box>
                <Stack direction="row" alignItems="center" spacing={0.5} minWidth={0}>
                  <Chip size="small" variant="outlined" sx={{ fontWeight: 800, minWidth: 0 }}
                    label={selectedCategoryId == null ? "Todas las categorías" : categories.find(item => String(item.id) === String(selectedCategoryId))?.name ?? "Categoría seleccionada"} />
                  <IconButton onClick={refreshStock} aria-label="Actualizar stock" size="small"><RefreshRoundedIcon /></IconButton>
                </Stack>
              </Stack>
              <Box sx={classicProductGrid}>
                {products.map(product => (
                  <ProductCard key={product.id} classic product={product} cart={cart} onAdd={handleAdd}
                    getQuantityInCart={getQuantityInCart} getAvailableStock={getAvailableStock} getProductImage={getProductImage} />
                ))}
              </Box>
            </>
          ) : <ProductsGrid
              products={products}
              cart={cart}
              onAdd={handleAdd}
              getQuantityInCart={getQuantityInCart}
              getAvailableStock={getAvailableStock}
              getProductImage={getProductImage}
            />) }
          {!searchVehicle && refreshingStock && (
            <Stack role="status" alignItems="center" spacing={2} sx={{
              position: "absolute", inset: 0, pt: { xs: 3, sm: 4 }, px: 2,
              border: "1px solid", borderColor: "divider", borderRadius: 3, bgcolor: "#fff",
            }}>
              <Box sx={{ width: 124, height: 124, position: "relative" }}>
                <CircularProgress variant="determinate" value={100} size={124} thickness={2.5} aria-hidden="true" sx={{ position: "absolute", inset: 0, color: "#dbeafe" }} />
                <CircularProgress size={124} thickness={2.5} aria-hidden="true" sx={{
                  position: "absolute", inset: 0, color: "#2563eb",
                  "& .MuiCircularProgress-circle": { strokeLinecap: "round" },
                  "@media (prefers-reduced-motion: reduce)": { animation: "none", "& circle": { animation: "none" } },
                }} />
                <Box sx={{ position: "absolute", inset: 12, borderRadius: "50%", display: "grid", placeItems: "center", boxShadow: "0 8px 30px #17203312" }}>
                  <Box component="img" src="/assets/logo1.png" alt="" sx={{ width: "80%", height: "80%", objectFit: "contain" }} />
                </Box>
              </Box>
              <Typography sx={{ color: "#1d4ed8", fontWeight: 800, textAlign: "center" }}>Actualizando existencias…</Typography>
            </Stack>
          )}
        </Box>}

        {/* Paginación real (backend) */}
        {!quickSale && !searchVehicle && totalPages > 1 && <Paper
          sx={{
            gridArea: "pagination",
            p: 1.25,
            borderRadius: 3,
            background: "#fff",
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <Box
            display="flex"
            justifyContent="center"
            gap={2}
            alignItems="center"
          >
            <Button
              variant="outlined"
              disabled={page === 1}
              onClick={() => {
                const np = Math.max(1, page - 1);
                setPage(np);
                refetchProducts({
                  nextPage: np,
                  categoryId: selectedCategoryId,
                });
              }}
            >
              Anterior
            </Button>

            <Typography fontWeight={900}>
              Página {page} de {totalPages}
            </Typography>

            <Button
              variant="outlined"
              disabled={page >= totalPages}
              onClick={() => {
                const np = Math.min(totalPages, page + 1);
                setPage(np);
                refetchProducts({
                  nextPage: np,
                  categoryId: selectedCategoryId,
                });
              }}
            >
              Siguiente
            </Button>
          </Box>
        </Paper>}

        {showSaleCart && isMdUp && !classic && (
          <Box component="section" aria-labelledby="pos-order-title" sx={{ gridArea: "cart", minWidth: 0 }}>
            <Typography id="pos-order-title" component="h2" variant="h6" sx={{ mb: 0, px: 2, py: 1.25, fontWeight: 900, bgcolor: "#1c1f24", color: "#fff", borderTop: "3px solid #ffba08", borderRadius: "12px 12px 0 0" }}>
              {showTicket ? "Ticket de venta" : "Tu orden"}
            </Typography>
            {cartContent}
          </Box>
        )}


      </Box>

      {!quickSale && mobileCategories && !searchVehicle && <FloatingCategories classic={classic} categories={categories} selectedCategoryId={selectedCategoryId}
        onSelect={setSelectedCategoryId} loading={loadingCategories} />}

      {showSaleCart && (!isMdUp || classic) && (
        <>
          <Box sx={{ position: "fixed", right: 20, bottom: 96, zIndex: 1500 }}>
            <Badge badgeContent={cartCount} color="error">
              <IconButton
                aria-label={cartOpen ? "Cerrar carrito" : "Abrir carrito"}
                onClick={toggleCart}
                sx={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background: cartOpen
                    ? "linear-gradient(135deg, #111827, #374151)"
                    : "linear-gradient(135deg, #f59e0b, #fbbf24)",
                  color: cartOpen ? "#fff" : "#111827",
                  boxShadow: "0 18px 40px rgba(0,0,0,0.18)",
                  border: `1px solid ${alpha("#000", 0.12)}`,
                  "&:active": { transform: "scale(0.98)" },
                }}
              >
                {cartOpen ? <CloseRoundedIcon /> : <ShoppingCartRoundedIcon />}
              </IconButton>
            </Badge>
          </Box>

          {/* Drawer carrito */}
          <Drawer
            anchor={classic && isMdUp ? "right" : "bottom"}
            open={mobileCartOpen}
            onClose={() => setCartOpen(false)}
            disableScrollLock
            ModalProps={{
              keepMounted: true,
              disableEnforceFocus: true,
            }}
            PaperProps={{
              sx: {
                height: "100svh",
                maxHeight: "100svh",
                width: classic && isMdUp ? 416 : "100%",
                borderTopLeftRadius: 0,
                borderTopRightRadius: 0,
                background: "#fff",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                touchAction: "pan-y",
              },
            }}
          >
            {/* Header */}
            <Box
              sx={{
                p: 1.25,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid",
                borderColor: "divider",
                position: "sticky",
                top: 0,
                zIndex: 10,
                background: classic ? "#fff" : "#1c1f24",
                color: classic ? "#111" : "#fff",
                flexShrink: 0,
              }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 900, color: classic ? undefined : "#fff !important" }}>
                  {showTicket ? "Ticket de venta" : "Tu orden"}
                </Typography>

                <Typography
                  sx={{
                    fontSize: 12,
                    color: classic ? "text.secondary" : "#d1d5db",
                  }}
                >
                  {cartCount} producto(s)
                </Typography>
              </Box>

              <IconButton aria-label="Cerrar carrito" onClick={() => setCartOpen(false)} sx={{ color: classic ? "text.secondary" : "#fff" }}>
                <CloseRoundedIcon />
              </IconButton>
            </Box>

            {/* Contenido scrollable */}
            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                overflowX: "hidden",
                WebkitOverflowScrolling: "touch",
                overscrollBehaviorY: "contain",
                touchAction: "pan-y",
                p: 1.25,
                pb: "calc(32px + env(safe-area-inset-bottom))",
              }}
            >
              {cartContent}
            </Box>
          </Drawer>
        </>
      )}
    </Box>
  );
}
