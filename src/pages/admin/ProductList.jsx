import Tutorials from "../../components/Tutorials";
import React, {
  lazy,
  useEffect,
  useState,
  Suspense,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import axiosClient from "../../config/axiosClient";
import useLimiteProductos from "../../hooks/useLimiteProductos";
import useProductSearchPreference from "../../hooks/useProductSearchPreference";
import ProductSearchBar from "../../components/products-list/ProductSearchBar";
import VehicleDetailsDialog from "../../components/vehicles/VehicleDetailsDialog";
import useBranchCatalogSettings from "../../hooks/useBranchCatalogSettings";
import { vehicleCatalogAccess } from "../../utils/branchCatalogAccess";
import ProductTable from "../../components/products-list/ProductTable";
import ProductBatchesDialog from "../../components/admin/ProductBatchesDialog";
import BatchExpirationsDialog from "../../components/admin/BatchExpirationsDialog";
import EventBusyOutlinedIcon from "@mui/icons-material/EventBusyOutlined";
import ProductPagination from "../../components/products-list/ProductPagination";
import useComplementosActivos from "../../hooks/useComplementosActivos";
import Taebanner from "../../components/admin/promociones/Taebanner";
import LabelModal from "./modals/LabelModal";
import { useTienda } from "../../context/TiendaContext";
import CategoryModal from "../../components/products-list/CategoryModal";
import ImportProductsModal from "../../components/products-list/ImportProductsModal";
import AdvancedProductsModal from "../../components/products-list/AdvancedProductsModal";
import { Box, Typography, IconButton, Tooltip } from "@mui/material";
import { FiPackage, FiTrash2, FiUploadCloud } from "react-icons/fi";
import {
  notifyInventoryChanged,
  subscribeInventoryChanges,
} from "../../utils/inventoryEvents";
import { usesDetailInventory, isStockFree } from "../../utils/productInventory";
import { hasConfiguredProfitFactor } from "../../utils/productProfitFactor";

// Confirm missing factor fields and ambiguous stock against the product editor endpoint.
async function confirmUnassignedStock(rows) {
  return Promise.all(
    rows.map(async (product) => {
      const missingFactor = product.profit_factor === undefined;
      const confirmStock =
        !isStockFree(product) &&
        !usesDetailInventory(product) &&
        Number(product.stock ?? 0) === 0 &&
        !product.warehouse_stocks?.some((row) => Number(row.qty) !== 0);
      if (!missingFactor && !confirmStock) return product;
      try {
        const { data } = await axiosClient.get(
          `/admin/productos/${product.id}`,
        );
        const detail = data?.data ?? data;
        if (String(detail?.id) !== String(product.id)) return product;
        return {
          ...product,
          ...(product.sell_without_stock == null && detail.sell_without_stock != null
            ? { sell_without_stock: detail.sell_without_stock }
            : {}),
          ...(missingFactor && detail.profit_factor !== undefined
            ? { profit_factor: detail.profit_factor }
            : {}),
          ...(confirmStock &&
          !isStockFree(detail) &&
          !usesDetailInventory(detail) &&
          detail.stock != null &&
          Number.isFinite(Number(detail.stock))
            ? { stock: detail.stock }
            : {}),
        };
      } catch {
        return product;
      }
    }),
  );
}

// ✅ sucursal seleccionada + layout
import { useAdminUi } from "../../context/AdminUiContext";

const ProductImages = lazy(() => import("./ProductImages"));

const ProductList = () => {
  const [batchProduct, setBatchProduct] = useState(null);
  const [showBatchExpirations, setShowBatchExpirations] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const { selectedBranch, setSelectedBranch, setHideLayout } = useAdminUi();

  const branchFromNav = location.state?.branch ?? null;
  const branchIdFromUrl = params.get("branch_id");

  const [products, setProducts] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [oeAvailability, setOeAvailability] = useState({
    branchId: null,
    available: false,
  });
  const [factorAvailability, setFactorAvailability] = useState({
    branchId: null,
    count: 0,
  });
  const factorSummaryBranch = useRef(null);
  const requestId = useRef(0);
  const publishingInventoryChange = useRef(false);
  const [vehicleProduct, setVehicleProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [pagination, setPagination] = useState({ key: "", page: 1 });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [openImport, setOpenImport] = useState(false);
  const [advancedMode, setAdvancedMode] = useState(null);
  const [error, setError] = useState(null);

  // categorías
  const [categoriesFlat, setCategoriesFlat] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  // modal etiquetas
  const [openLabels, setOpenLabels] = useState(false);
  const [labelProduct, setLabelProduct] = useState(null);

  // ✅ modal categorías multi
  const [openCats, setOpenCats] = useState(false);
  const [catProduct, setCatProduct] = useState(null);
  const [savingCats, setSavingCats] = useState(false);

  const productsPerPage = 10;
  const { tieneComplemento } = useComplementosActivos();

  const { tienda, tiendaLoading } = useTienda();
  const [selectedSearchField, setSearchField] = useProductSearchPreference(
    tienda?.id,
  );
  const planId = Number(tienda?.plan_id || 0);

  // ✅ permitir por plan 1 o 4
  const permitidoPorPlan = planId === 1 || planId === 4;
  // ✅ permitir por complemento 6 (lo que ya usas)
  const permitidoPorComplemento = tieneComplemento(6);
  // ✅ regla final
  const puedeImportarMasivo = permitidoPorPlan || permitidoPorComplemento;

  // ✅ Branch activo (state > context > query)
  const activeBranch = useMemo(() => {
    if (branchFromNav?.id) return branchFromNav;
    if (selectedBranch?.id) return selectedBranch;
    if (branchIdFromUrl) return { id: Number(branchIdFromUrl) };
    return null;
  }, [branchFromNav, selectedBranch, branchIdFromUrl]);
  const { settings: catalogSettings } = useBranchCatalogSettings(
    activeBranch?.id,
  );
  const { read: canViewVehicleCompatibilities } = vehicleCatalogAccess(
    catalogSettings,
    tienda?.id,
  );

  const {
    puedeCrear,
    cargando,
    totalProductos,
    limitePermitido,
    actualizarLimite,
    errorLimite,
  } = useLimiteProductos(activeBranch?.id ?? null);

  // ✅ en productos siempre se muestra layout
  useEffect(() => {
    setHideLayout(false);
  }, [setHideLayout]);

  // ✅ si vienes desde navegación con state, lo guardamos en contexto
  useEffect(() => {
    if (branchFromNav?.id) {
      setSelectedBranch(branchFromNav);
    }
  }, [branchFromNav, setSelectedBranch]);

  // ✅ si no hay sucursal, regresamos a sucursales
  useEffect(() => {
    if (!activeBranch?.id) {
      navigate("/admin/sucursales");
    }
  }, [activeBranch?.id, navigate]);

  const handleOpenLabels = (product) => {
    setLabelProduct(product);
    setOpenLabels(true);
  };
  const handleCloseLabels = () => setOpenLabels(false);

  const handleOpenCats = (product) => {
    setCatProduct(product);
    setOpenCats(true);
  };
  const handleCloseCats = () => {
    if (savingCats) return;
    setOpenCats(false);
    setCatProduct(null);
  };

  const showOeNumber =
    oeAvailability.branchId === activeBranch?.id && oeAvailability.available;
  const showProfitFactor =
    factorAvailability.branchId === activeBranch?.id &&
    factorAvailability.count > 100;
  const searchField =
    selectedSearchField === "oe_number" && !showOeNumber
      ? "all"
      : selectedSearchField;
  const searchKey = JSON.stringify([activeBranch?.id, searchTerm, searchField]);
  const currentPage = pagination.key === searchKey ? pagination.page : 1;
  const setCurrentPage = (page) => setPagination({ key: searchKey, page });

  useEffect(() => {
    setPagination((previous) =>
      previous.key === searchKey ? previous : { key: searchKey, page: 1 },
    );
  }, [searchKey]);

  const fetchProductos = useCallback(async () => {
    const id = ++requestId.current;
    if (!activeBranch?.id) return;
    setLoadingProducts(true);
    setError(null);
    try {
      const rememberFactorCount = (rows) => {
        factorSummaryBranch.current = activeBranch.id;
        setFactorAvailability({
          branchId: activeBranch.id,
          count: rows.filter(hasConfiguredProfitFactor).length,
        });
      };
      const term = searchTerm.trim();
      if (!term) {
        // Keep the existing branch listing without sending an empty search.
        const { data } = await axiosClient.get(
          `/admin/branches/${activeBranch.id}/products`,
        );
        if (id !== requestId.current) return;
        if (!Array.isArray(data))
          throw new Error("Respuesta de productos invalida");
        rememberFactorCount(data);
        setOeAvailability({
          branchId: activeBranch.id,
          available: data.some(
            (product) => String(product.oe_number ?? "").trim() !== "",
          ),
        });
        const lastPage = Math.ceil(data.length / productsPerPage);
        if (currentPage > Math.max(1, lastPage)) {
          setPagination({ key: searchKey, page: Math.max(1, lastPage) });
          return;
        }
        const visibleRows = await confirmUnassignedStock(
          data.slice(
            (currentPage - 1) * productsPerPage,
            currentPage * productsPerPage,
          ),
        );
        if (id !== requestId.current) return;
        setProducts(visibleRows);
        setTotalPages(lastPage);
        return;
      }
      const [searchResult, summaryResult] = await Promise.allSettled([
        axiosClient.get("/products/search", {
          params: {
            q: term,
            field: searchField,
            branch_id: activeBranch.id,
            per_page: productsPerPage,
            page: currentPage,
          },
        }),
        factorSummaryBranch.current !== activeBranch.id
          ? axiosClient.get(`/admin/branches/${activeBranch.id}/products`)
          : Promise.resolve(null),
      ]);
      if (id !== requestId.current) return;
      if (
        summaryResult.status === "fulfilled" &&
        Array.isArray(summaryResult.value?.data)
      )
        rememberFactorCount(summaryResult.value.data);
      else if (summaryResult.status === "rejected")
        setFactorAvailability({ branchId: activeBranch.id, count: 0 });
      if (searchResult.status === "rejected") throw searchResult.reason;
      if (id !== requestId.current) return;
      const { data } = searchResult.value;
      const collection = data?.products ?? data;
      const rows = Array.isArray(collection)
        ? collection
        : Array.isArray(collection?.data)
          ? collection.data
          : collection?.data?.data;
      if (!Array.isArray(rows))
        throw new Error("Respuesta de productos invalida");
      if (
        rows.some((product) => String(product.oe_number ?? "").trim() !== "")
      ) {
        setOeAvailability({ branchId: activeBranch.id, available: true });
      }
      const meta =
        collection?.meta ?? data?.meta ?? collection?.data?.meta ?? collection;
      const lastPage = Number(
        meta?.last_page ??
          collection?.data?.last_page ??
          Math.ceil(Number(meta?.total ?? rows.length) / productsPerPage),
      );
      if (currentPage > Math.max(1, lastPage)) {
        setPagination({ key: searchKey, page: Math.max(1, lastPage) });
        return;
      }
      const visibleRows = await confirmUnassignedStock(rows);
      if (id !== requestId.current) return;
      setProducts(visibleRows);
      setTotalPages(lastPage);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err.response?.data?.message || "Error al obtener productos.");
      setProducts([]);
      setTotalPages(0);
    } finally {
      if (id === requestId.current) setLoadingProducts(false);
    }
  }, [activeBranch?.id, searchTerm, searchField, currentPage, searchKey]);

  useEffect(() => {
    ++requestId.current;
    setProducts([]);
    setTotalPages(0);
    setError(null);
    setLoadingProducts(Boolean(activeBranch?.id));
    const timer = setTimeout(fetchProductos, 300);
    return () => {
      clearTimeout(timer);
      ++requestId.current;
    };
  }, [fetchProductos, activeBranch?.id]);

  const fetchCategorias = useCallback(async () => {
    try {
      setCategoriesLoading(true);
      const res = await axiosClient.get("/admin/categories");
      const cats = res?.data?.categories ?? res?.data ?? [];
      setCategoriesFlat(Array.isArray(cats) ? cats : []);
    } catch (e) {
      console.error("Error al obtener categorías:", e);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  // ✅ cargar categorías cuando hay branch activo
  useEffect(() => {
    if (!activeBranch?.id) return;
    fetchCategorias();
  }, [activeBranch?.id, fetchCategorias]);

  useEffect(
    () =>
      subscribeInventoryChanges(
        () => {
          if (!publishingInventoryChange.current) {
            factorSummaryBranch.current = null;
            fetchProductos();
            fetchCategorias();
          }
        },
        { refreshOnFocus: false },
      ),
    [fetchProductos, fetchCategorias],
  );

  const refreshAfterImport = async () => {
    factorSummaryBranch.current = null;
    publishingInventoryChange.current = true;
    try {
      notifyInventoryChanged();
    } finally {
      publishingInventoryChange.current = false;
    }
    await Promise.all([
      fetchProductos(),
      fetchCategorias(),
      actualizarLimite(),
    ]);
  };

  // Construir árbol padre->hijas (sin backend extra)
  const categoriesTree = useMemo(() => {
    const flat = categoriesFlat || [];
    const parents = flat.filter((c) => c.parent_id == null);
    const childrenByParent = new Map();

    for (const c of flat) {
      if (c.parent_id != null) {
        const arr = childrenByParent.get(c.parent_id) ?? [];
        arr.push(c);
        childrenByParent.set(c.parent_id, arr);
      }
    }

    return parents
      .map((p) => ({
        ...p,
        children: (childrenByParent.get(p.id) ?? []).sort((a, b) =>
          String(a.name).localeCompare(String(b.name)),
        ),
      }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [categoriesFlat]);

  const handleDelete = async (id) => {
    if (!window.confirm("¿Eliminar este producto?")) return;
    try {
      await axiosClient.delete(`/admin/products/${id}`);
      factorSummaryBranch.current = null;
      await fetchProductos();
      await actualizarLimite();
    } catch (error) {
      console.error("Error al eliminar producto:", error);
      alert("Error al eliminar.");
    }
  };

  const handleFactorSaved = (productId, updated) => {
    const previouslyConfigured = products.some(
      (product) =>
        String(product.id) === String(productId) &&
        hasConfiguredProfitFactor(product),
    );
    const delta =
      Number(hasConfiguredProfitFactor(updated)) - Number(previouslyConfigured);
    if (delta)
      setFactorAvailability((previous) =>
        previous.branchId === activeBranch?.id
          ? { ...previous, count: previous.count + delta }
          : previous,
      );
    const priceFields = {
      profit_factor: updated.profit_factor,
      price: updated.price,
      base_price: updated.base_price,
    };
    setProducts((previous) =>
      previous.map((product) =>
        String(product.id) === String(productId)
          ? { ...product, ...priceFields }
          : product,
      ),
    );
    publishingInventoryChange.current = true;
    try {
      notifyInventoryChanged();
    } finally {
      publishingInventoryChange.current = false;
    }
  };

  // ✅ Guardar múltiples categorías (sync pivot)
  const handleSaveCategories = async (productId, categoryIds) => {
    setSavingCats(true);

    // ✅ Optimista: actualiza UI primero
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              category_ids: categoryIds,
            }
          : p,
      ),
    );

    try {
      await axiosClient.post(`/admin/products/${productId}/categories`, {
        _method: "PATCH",
        category_ids: categoryIds,
      });

      await fetchProductos();
    } catch (e) {
      console.error("Error al guardar categorías:", e);
      await fetchProductos();
      alert("Error al guardar categorías.");
    } finally {
      setSavingCats(false);
    }
  };

  if (selectedProduct) {
    return (
      <div className="bg-dark text-white p-4">
        <Suspense fallback={<p className="text-white">Cargando imágenes...</p>}>
          <ProductImages
            productId={selectedProduct.id}
            onClose={() => setSelectedProduct(null)}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <>
      <div className="bg-dark text-white p-4 shadow rounded border border-light mb-4">
        <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
          <div>
            <h2 className="text-white mb-1">🛒 Lista de Productos</h2>

            {/* ✅ sucursal activa */}
            {activeBranch?.id ? (
              <div className="small">
                <span className="badge bg-warning text-dark">
                  📍 Sucursal:{" "}
                  {activeBranch?.name
                    ? activeBranch.name
                    : `#${activeBranch.id}`}
                </span>
                <Link
                  to="/admin/sucursales"
                  className="ms-2 text-decoration-underline text-info"
                >
                  Cambiar sucursal
                </Link>
              </div>
            ) : null}
          </div>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              width: { xs: "100%", sm: "auto" },
              p: 0.75,
              borderRadius: "18px",
              border: "1px solid rgba(255,255,255,0.1)",
              background: "linear-gradient(120deg, #292c30, #202226)",
              boxShadow:
                "0 6px 20px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.035)",
            }}
          >
            <Box
              role="status"
              aria-live="polite"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 1.25,
                py: 0.75,
                flex: 1,
              }}
            >
              <Box
                sx={{
                  display: { xs: "none", sm: "flex" },
                  alignItems: "center",
                  justifyContent: "center",
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  borderRadius: "12px",
                  color: "#f6ce73",
                  background:
                    "linear-gradient(145deg, rgba(246,206,115,0.16), rgba(246,206,115,0.04))",
                  border: "1px solid rgba(246,206,115,0.12)",
                }}
              >
                <FiPackage size={21} aria-hidden="true" />
              </Box>
              <Box>
                <Typography
                  component="p"
                  sx={{
                    m: 0,
                    color: "#a8adb5",
                    fontSize: 11,
                    lineHeight: 1.4,
                    fontWeight: 500,
                  }}
                >
                  En esta sucursal
                </Typography>
                <Box
                  sx={{ display: "flex", alignItems: "baseline", gap: 0.75 }}
                >
                  <Typography
                    component="span"
                    sx={{
                      color: errorLimite ? "#f6ce73" : "#fff",
                      fontSize: cargando || errorLimite ? 13 : 26,
                      fontWeight: 700,
                      letterSpacing: "-0.04em",
                      lineHeight: 1.2,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {cargando
                      ? "Consultando..."
                      : errorLimite
                        ? "Total no disponible"
                        : totalProductos == null
                          ? "—"
                          : Number(totalProductos).toLocaleString("es-MX")}
                  </Typography>
                  {!cargando && !errorLimite && (
                    <Typography
                      component="span"
                      sx={{ color: "#d0d3d8", fontSize: 12 }}
                    >
                      productos
                    </Typography>
                  )}
                </Box>
              </Box>
              {!cargando && !errorLimite && (
                <Box
                  sx={{
                    ml: "auto",
                    pl: { xs: 1, sm: 2 },
                    textAlign: "right",
                    flexShrink: 0,
                  }}
                >
                  <Typography
                    component="span"
                    sx={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 0.6,
                      px: 1,
                      py: 0.45,
                      borderRadius: "7px",
                      color:
                        limitePermitido === Infinity ? "#9ae2bc" : "#e8ca88",
                      bgcolor:
                        limitePermitido === Infinity
                          ? "rgba(110,215,157,0.08)"
                          : "rgba(246,206,115,0.08)",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {limitePermitido === Infinity && (
                      <span
                        aria-hidden="true"
                        style={{ fontSize: 17, lineHeight: 1 }}
                      >
                        ∞
                      </span>
                    )}
                    {limitePermitido === Infinity
                      ? "Sin límite"
                      : `Límite: ${Number(limitePermitido).toLocaleString("es-MX")}`}
                  </Typography>
                </Box>
              )}
            </Box>
            <Box
              sx={{
                borderLeft: "1px solid rgba(255,255,255,0.09)",
                ml: 1,
                pl: 0.75,
                display: "flex",
              }}
            >
              <Tooltip title="Eliminar todos los productos" arrow>
                <IconButton
                  aria-label="Eliminar todos los productos"
                  onClick={() => setAdvancedMode("delete")}
                  sx={{
                    width: 40,
                    height: 44,
                    color: "#b7a2a4",
                    borderRadius: "11px",
                    transition: "background-color 160ms, color 160ms",
                    "&:hover": {
                      color: "#fda4af",
                      bgcolor: "rgba(244,63,94,0.12)",
                    },
                    "&.Mui-focusVisible": {
                      outline: "2px solid #fca5a5",
                      outlineOffset: 2,
                    },
                  }}
                >
                  <FiTrash2 size={18} />
                </IconButton>
              </Tooltip>
            </Box>
            <Box sx={{ ml: "auto", pl: 1 }}><Tutorials section="products" /></Box>
          </Box>
        </div>

        {vehicleProduct &&
          canViewVehicleCompatibilities &&
          vehicleProduct.branchId === activeBranch?.id && (
            <VehicleDetailsDialog
              key={`${activeBranch?.id}-${vehicleProduct.product.id}`}
              product={vehicleProduct.product}
              branchId={activeBranch?.id}
              onClose={() => setVehicleProduct(null)}
            />
          )}
        <ProductSearchBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          searchField={searchField}
          setSearchField={setSearchField}
          showOeNumber={showOeNumber}
        />

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          {!tiendaLoading && puedeImportarMasivo && (
            <button
              className="btn btn-warning d-inline-flex align-items-center gap-2"
              onClick={() => setOpenImport(true)}
            >
              <FiUploadCloud size={20} /> Importar productos
            </button>
          )}

          {activeBranch?.id && (
            <Box
              sx={{
                order: { xs: 1, md: 0 },
                flexBasis: { xs: "100%", md: "auto" },
                flexGrow: { md: 1 },
              }}
            >
              <button
                type="button"
                className="btn btn-outline-warning d-inline-flex align-items-center gap-2"
                onClick={() => setShowBatchExpirations(true)}
              >
                <EventBusyOutlinedIcon fontSize="small" /> Caducidades
              </button>
            </Box>
          )}

          {puedeCrear ? (
            <Link
              to="new"
              className="btn btn-outline-light d-flex align-items-center gap-2"
            >
              <span className="fs-5">➕</span> Crear Producto
            </Link>
          ) : cargando ? (
            <span className="text-light small">
              Consultando disponibilidad...
            </span>
          ) : errorLimite ? (
            <button
              className="btn btn-outline-warning"
              onClick={actualizarLimite}
            >
              Reintentar consulta de límite
            </button>
          ) : (
            <div className="text-warning text-end">
              Límite alcanzado (
              {limitePermitido === Infinity ? "∞" : limitePermitido})
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-danger text-center">
            {error}{" "}
            <button
              className="btn btn-sm btn-outline-warning"
              onClick={fetchProductos}
            >
              Reintentar
            </button>
          </p>
        )}

        {activeBranch?.id && showBatchExpirations && (
          <BatchExpirationsDialog
            key={activeBranch.id}
            branchId={activeBranch.id}
            onClose={() => setShowBatchExpirations(false)}
          />
        )}
        {batchProduct &&
          String(batchProduct.branchId) === String(activeBranch?.id) && (
            <ProductBatchesDialog
              product={batchProduct.product}
              branchId={batchProduct.branchId}
              onClose={() => setBatchProduct(null)}
              onChanged={refreshAfterImport}
            />
          )}

        <ProductTable
          onOpenBatches={
            activeBranch?.id
              ? (product) =>
                  setBatchProduct({ product, branchId: activeBranch.id })
              : undefined
          }
          showVehicleCompatibilities={canViewVehicleCompatibilities}
          onOpenVehicles={(product) =>
            setVehicleProduct({ product, branchId: activeBranch?.id })
          }
          products={products}
          loading={loadingProducts}
          error={error}
          showOeNumber={showOeNumber}
          showProfitFactor={showProfitFactor}
          onProfitFactorSaved={handleFactorSaved}
          currentPage={currentPage}
          productsPerPage={productsPerPage}
          onDelete={handleDelete}
          onOpenImages={setSelectedProduct}
          onOpenLabels={handleOpenLabels}
          categoriesTree={categoriesTree}
          categoriesFlat={categoriesFlat}
          categoriesLoading={categoriesLoading}
          onOpenCategories={handleOpenCats}
        />

        {advancedMode && (
          <AdvancedProductsModal
            mode={advancedMode}
            branch={activeBranch}
            onClose={() => setAdvancedMode(null)}
            onChanged={refreshAfterImport}
          />
        )}

        {openImport && (
          <ImportProductsModal
            open={openImport}
            onClose={() => setOpenImport(false)}
            branch={activeBranch}
            onImported={refreshAfterImport}
          />
        )}

        <LabelModal
          open={openLabels}
          onClose={handleCloseLabels}
          product={labelProduct}
        />

        <CategoryModal
          open={openCats}
          onClose={handleCloseCats}
          product={catProduct}
          categoriesFlat={categoriesFlat}
          categoriesTree={categoriesTree}
          loading={categoriesLoading}
          saving={savingCats}
          onSave={handleSaveCategories}
        />

        <ProductPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>

      <div className="bg-white text-dark rounded shadow mb-4">
        <Taebanner />
      </div>
    </>
  );
};

export default ProductList;
