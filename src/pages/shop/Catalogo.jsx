<<<<<<< HEAD
import React, { Fragment, useState, useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import Paginator from "react-hooks-paginator";
import { useLocation, useParams } from "react-router-dom";
import axios from "axios";

import VehicleCatalogSearch from "../../components/vehicles/VehicleCatalogSearch";
import { getPublicStorefront } from "../../services/public/storefrontService";
import SEO from "../../components/seo";
import StorefrontLoading from "../../components/storefront/StorefrontLoading";
import { rememberStorefrontBrand } from "../../utils/storefrontBranding";
import { getCatalogSearchField, hidesCatalogStock, matchesCatalogSearch } from "../../utils/catalogSearch";
import Breadcrumb from "../../wrappers/breadcrumb/Breadcrumb";
import ShopTopbar from "../../wrappers/product/ShopTopbar";
import ShopProducts from "../../wrappers/product/ShopProducts";
import { useStoreData } from "../../hooks/useStoreData";
import WhatsAppFloatingButton from "../../components/WhatsAppFloatingButton";

// Monkey-patch para quitar el warning en desarrollo
// de react-hooks-paginator con React 18.
if (Paginator && "defaultProps" in Paginator) {
  try {
    Paginator.defaultProps = undefined;
  } catch {
    // No es necesario realizar otra acción.
  }
}

const API_BASE = "https://mitiendaenlineamx.com.mx/api";

const DEFAULT_PAGE_LIMIT = 12;

const normalizeSettings = (value) => {
  if (value && typeof value === "object") return value;
  try { return value ? JSON.parse(value) : {}; } catch { return {}; }
};

const settingEnabled = (value, fallback = false) => {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "string") return !["0", "false", "off", "no"].includes(value.trim().toLowerCase());
  return Boolean(value);
};

const productStock = (product) => Array.isArray(product?.variants)
  ? product.variants.reduce((total, variant) => total + (Number(variant?.stock) || 0), 0)
  : Number(product?.stock ?? product?.qty) || 0;

/* =========================================================
 * Helpers de categorías
 * ======================================================= */

function getProductCategoryTokensFromProduct(product) {
  const tokens = new Set();

  const push = (value) => {
    if (value === null || value === undefined) {
      return;
    }

    tokens.add(String(value).trim().toLowerCase());
  };

  if (Array.isArray(product?.categories)) {
    product.categories.forEach((category) => {
      if (!category) return;

      if (typeof category === "string" || typeof category === "number") {
        push(category);
        return;
      }

      if (typeof category === "object") {
        push(category.id);
        push(category.name);
        push(category.slug);
        push(category.parent_id);
      }
    });
  }

  const category = product?.category;

  if (Array.isArray(category)) {
    category.forEach((item) => {
      if (typeof item === "object" && item !== null) {
        push(item.id);
        push(item.name);
        push(item.slug);
        push(item.parent_id);
      } else {
        push(item);
      }
    });
  } else if (typeof category === "string" || typeof category === "number") {
    push(category);
  } else if (category && typeof category === "object") {
    push(category.id);
    push(category.name);
    push(category.slug);
    push(category.parent_id);
  }

  push(product?.categoryId);
  push(product?.category_id);
  push(product?.catId);
  push(product?.categoria_id);
  push(product?.categoriaId);

  if (Array.isArray(product?.tags)) {
    product.tags.forEach((tag) => {
      if (typeof tag === "object" && tag !== null) {
        push(tag.id);
        push(tag.name);
        push(tag.slug);
      } else {
        push(tag);
      }
    });
  }

  return Array.from(tokens);
}

/* =========================================================
 * Helpers de búsqueda de variantes
 * ======================================================= */

/**
 * Formatos permitidos:
 *
 * CH9,M3,XL3
 * CH-9,M-3,XL-3
 * CH 9, M 3, XL 3
 */
function parseVariantSearch(value) {
  const input = String(value ?? "")
    .trim()
    .toUpperCase();

  if (!input) return [];

  return input
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^(.+?)[\s-]*(\d+)$/);

      if (!match) return null;

      const size = match[1]
        .trim()
        .replace(/[\s_-]+/g, "")
        .toUpperCase();

      const qty = Number(match[2]);

      if (!size || !Number.isInteger(qty) || qty <= 0) {
        return null;
      }

      return {
        size,
        qty,
      };
    })
    .filter(Boolean);
}

/**
 * Obtiene la talla desde los atributos de la variante.
 * Si no existen atributos, utiliza variant.name.
 */
function getVariantSize(variant) {
  const directName = String(variant?.name ?? "").trim();

  const attributes = Array.isArray(variant?.variant_attributes)
    ? variant.variant_attributes
    : Array.isArray(variant?.attributes)
      ? variant.attributes
      : [];

  const sizeAttribute = attributes.find((attribute) => {
    const name = String(attribute?.name ?? "")
      .trim()
      .toLowerCase();

    return (
      name === "talla" ||
      name === "size" ||
      name.includes("talla") ||
      name.includes("size")
    );
  });

  return String(sizeAttribute?.value ?? directName)
    .trim()
    .replace(/[\s_-]+/g, "")
    .toUpperCase();
}

/**
 * Obtiene la existencia total de una variante.
 */
function getVariantStock(variant, useWarehouseInventory) {
  if (useWarehouseInventory && Array.isArray(variant?.warehouse_stocks)) {
    return variant.warehouse_stocks.reduce(
      (total, row) => total + (Number(row?.stock ?? row?.qty) || 0),
      0,
    );
  }

  return Number(variant?.stock) || 0;
}

/* =========================================================
 * Componente
 * ======================================================= */

const Catalogo = ({ catalogBranch = null, branchId = null, storeId: storeIdProp, storeSlug: storeSlugProp, storefrontSettings = null, storefrontTemplate = "negocio", storefrontTheme = {}, storefrontColors = {}, storefrontBrand = null }) => {
  const params = useParams();
  const { pathname } = useLocation();

  const storeSlug = storeSlugProp ?? params.storeSlug;
  const [resolvedBranch, setResolvedBranch] = useState(null);
  const [searchPresentation, setSearchPresentation] = useState({ scope: null, value: "normal" });
  useEffect(() => {
    if (catalogBranch || !storeSlug) return;
    const controller = new AbortController();
    getPublicStorefront(storeSlug, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResolvedBranch({ scope: storeSlug, branch: (data?.data || data)?.branch });
    }).catch(() => {});
    return () => controller.abort();
  }, [catalogBranch, storeSlug]);
  const effectiveBranch = catalogBranch || (resolvedBranch?.scope === storeSlug ? resolvedBranch.branch : null);
  const vehicleMode = settingEnabled(effectiveBranch?.vehicle_feature_available) ? effectiveBranch?.catalog_search_mode : "normal";
  const vehicleScope = effectiveBranch?.slug || "";
  const showVehicleSearch = Boolean(vehicleScope && (vehicleMode === "vehicle" || (vehicleMode === "both" && searchPresentation.scope === vehicleScope && searchPresentation.value === "vehicle")));

  const { isStoreValid, products, storePhone, storeName, loadingProducts, productsError } =
    useStoreData(storeSlug);

  /*
   * El fallback por slug permite identificar la tienda
   * aunque el componente padre no mande storeId.
   */
  const storeId = Number(storeIdProp ?? 0) || null;
  const [siteSettings, setSiteSettings] = useState(() => normalizeSettings(storefrontSettings));
  const [catalogBrand, setCatalogBrand] = useState(null);
  const pageLimit = Number(siteSettings.products_per_page) || DEFAULT_PAGE_LIMIT;
  const hideStock = hidesCatalogStock(siteSettings);
  const showSearch = settingEnabled(siteSettings.show_search, true);
  const searchField = getCatalogSearchField(siteSettings.catalog_search_field);
  const variantSearchEnabled = !hideStock && settingEnabled(siteSettings.variant_search_enabled);
  const embeddedStorefront = storefrontSettings !== null;

  useEffect(() => {
    if (storefrontSettings) {
      setSiteSettings(normalizeSettings(storefrontSettings));
      return undefined;
    }
    let alive = true;
    axios.get(`${API_BASE}/public/tienda/${encodeURIComponent(storeSlug)}/sitio`)
      .then(({ data }) => { if (alive) {
        setSiteSettings(normalizeSettings(data?.sitio?.settings));
        setCatalogBrand({ slug: storeSlug, brand: rememberStorefrontBrand(storeSlug, "", data) });
      } })
      .catch(() => { if (alive) setSiteSettings({}); });
    return () => { alive = false; };
  }, [storeSlug, storefrontSettings]);

  // Diseño de productos.
  const [layout, setLayout] = useState("grid three-column");

  useEffect(() => {
    const columns = Number(siteSettings.catalog_columns) || 3;
    setLayout(columns === 2 ? "grid two-column" : columns === 4 ? "grid four-column" : "grid three-column");
  }, [siteSettings.catalog_columns]);

  // Filtros normales.
  const [searchQuery, setSearchQuery] = useState("");
  const savedSort = hideStock && siteSettings.product_sort === "stock_desc" ? "newest" : siteSettings.product_sort || "newest";
  const [selectedSort, setSelectedSort] = useState(savedSort);

  useEffect(() => {
    setSelectedSort(savedSort);
  }, [savedSort]);

  const [selectedCategory, setSelectedCategory] = useState(null);

  // Búsqueda especial de variantes.
  const [variantSearch, setVariantSearch] = useState("");

  // Paginación.
  const [offset, setOffset] = useState(0);

  const [currentPage, setCurrentPage] = useState(1);

  // Categorías.
  const [categories, setCategories] = useState([]);

  const [loadingCats, setLoadingCats] = useState(true);

  /* =======================================================
   * Carga de categorías
   * ===================================================== */

  useEffect(() => {
    let alive = true;

    setLoadingCats(true);

    axios
      .get(`${API_BASE}/public/stores/slug/${storeSlug}/categories?mode=tree`)
      .then(({ data }) => {
        if (!alive) return;

        setCategories(Array.isArray(data?.parents) ? data.parents : []);
      })
      .catch(() => {
        if (!alive) return;
        setCategories([]);
      })
      .finally(() => {
        if (alive) {
          setLoadingCats(false);
        }
      });

    return () => {
      alive = false;
    };
  }, [storeSlug]);

  /* =======================================================
   * Eventos de filtros
   * ===================================================== */

  const getLayout = (nextLayout) => {
    setLayout(nextLayout);
  };

  const getFilterSortParams = (type, value) => {
    if (type === "sortBy") {
      setSelectedSort(value || "newest");
      setCurrentPage(1);
      setOffset(0);
      return;
    }
    if (type === "searchQuery") {
      setSearchQuery(value ?? "");
      setCurrentPage(1);
      setOffset(0);
      return;
    }

    if (type === "variantSearch") {
      setVariantSearch(value ?? "");
      setCurrentPage(1);
      setOffset(0);
      return;
    }

    if (type === "category") {
      setSelectedCategory(value || null);
      setCurrentPage(1);
      setOffset(0);
    }
  };

  /* =======================================================
   * Filtrado normal de productos
   * ===================================================== */

  const filteredProducts = useMemo(() => {
    let result = Array.isArray(products) ? products : [];

    const query = showSearch ? searchQuery.trim().toLowerCase() : "";

    if (query) {
      result = result.filter((product) => matchesCatalogSearch(product, query, searchField));
    }

    if (!selectedCategory?.id) return result;

    const selectedId = String(selectedCategory.id).toLowerCase();

    const selectedName = String(selectedCategory.name ?? "").toLowerCase();

    const tokensMatchAny = (product, ids, names) => {
      const productTokens = getProductCategoryTokensFromProduct(product);

      return productTokens.some(
        (token) =>
          ids.has(String(token).toLowerCase()) ||
          names.has(String(token).toLowerCase()),
      );
    };

    if (selectedCategory.type === "parent") {
      const parent = categories.find(
        (category) => String(category.id) === String(selectedCategory.id),
      );

      const children =
        parent?.children ??
        categories.filter(
          (category) =>
            String(category.parent_id) === String(selectedCategory.id),
        );

      const ids = new Set([selectedId]);

      const names = new Set([selectedName]);

      children.forEach((category) => {
        ids.add(String(category.id).toLowerCase());

        names.add(String(category.name ?? "").toLowerCase());
      });

      return result.filter((product) => tokensMatchAny(product, ids, names));
    }

    const ids = new Set([selectedId]);

    const names = new Set([selectedName]);

    return result.filter((product) => tokensMatchAny(product, ids, names));
  }, [products, searchQuery, searchField, showSearch, selectedCategory, categories]);

  const configuredProducts = useMemo(() => {
    let result = [...filteredProducts];
    if (!hideStock && siteSettings.out_of_stock === "hide") result = result.filter((product) => productStock(product) > 0);
    const sort = selectedSort;
    const compare = {
      oldest: (a, b) => Number(a?.id || 0) - Number(b?.id || 0),
      newest: (a, b) => Number(b?.id || 0) - Number(a?.id || 0),
      name_asc: (a, b) => String(a?.name || "").localeCompare(String(b?.name || ""), "es", { numeric: true }),
      name_desc: (a, b) => String(b?.name || "").localeCompare(String(a?.name || ""), "es", { numeric: true }),
      price_asc: (a, b) => Number(a?.price || 0) - Number(b?.price || 0),
      price_desc: (a, b) => Number(b?.price || 0) - Number(a?.price || 0),
      stock_desc: (a, b) => productStock(b) - productStock(a),
    }[sort];
    if (compare) result.sort(compare);
    if (!hideStock && siteSettings.out_of_stock === "last") result.sort((a, b) => Number(productStock(b) > 0) - Number(productStock(a) > 0));
    return result;
  }, [filteredProducts, siteSettings, selectedSort, hideStock]);

  /* =======================================================
   * Interpretación de la búsqueda especial
   * ===================================================== */

  const variantRequests = useMemo(() => {
    if (!variantSearchEnabled) {
      return [];
    }

    return parseVariantSearch(variantSearch);
  }, [variantSearchEnabled, variantSearch]);

  /* =======================================================
   * Resultados de productos que cumplen búsqueda de variantes
   * ===================================================== */

  const variantResults = useMemo(() => {
    if (!variantSearchEnabled || variantRequests.length === 0) {
      return [];
    }

    const requestsBySize = new Map(
      variantRequests.map((request) => [request.size, request.qty]),
    );

    return configuredProducts
      .map((product) => {
        const variants = Array.isArray(product?.variants)
          ? product.variants
          : [];

        const matchingVariants = variants
          .filter((variant) => variant?.is_active !== false)
          .map((variant) => {
            const size = getVariantSize(variant);

            const requestedQty = requestsBySize.get(size);

            if (!requestedQty) {
              return null;
            }

            const stock = getVariantStock(
              variant,
              Boolean(product?.use_warehouse_inventory),
            );

            if (stock < requestedQty) {
              return null;
            }

            return {
              variant,
              size,
              stock,
              requestedQty,
            };
          })
          .filter(Boolean);

        // Debe cumplir TODAS las tallas solicitadas.
        if (matchingVariants.length !== variantRequests.length) {
          return null;
        }

        return {
          product,
          matchingVariants,
        };
      })
      .filter(Boolean);
  }, [variantSearchEnabled, configuredProducts, variantRequests]);

  /* =======================================================
   * Convertimos los resultados a productos normales
   * ===================================================== */

  const variantProducts = useMemo(() => {
    return variantResults.map((result) => result?.product).filter(Boolean);
  }, [variantResults]);

  const isVariantSearchActive = variantSearchEnabled && variantRequests.length > 0;

  /* =======================================================
   * Paginación
   * ===================================================== */

  const currentData = useMemo(
    () => configuredProducts.slice(offset, offset + pageLimit),
    [configuredProducts, offset, pageLimit],
  );

  const paginatedVariantResults = useMemo(
    () => variantResults.slice(offset, offset + pageLimit),
    [variantResults, offset, pageLimit],
  );

  const activeTotal = isVariantSearchActive
    ? variantResults.length
    : configuredProducts.length;
  /*
   * Regresa a la primera página si el filtro deja
   * el offset actual fuera del número de resultados.
   */
  useEffect(() => {
    if (offset > 0 && offset >= activeTotal) {
      setCurrentPage(1);
      setOffset(0);
    }
  }, [activeTotal, offset]);

  /*
   * Todos los hooks deben estar antes de este retorno.
   */
  if (!showVehicleSearch && (isStoreValid === null || loadingProducts)) {
    return <StorefrontLoading storeSlug={storeSlug} brand={storefrontBrand || (catalogBrand?.slug === storeSlug ? catalogBrand.brand : null)} label="Cargando productos…" compact />;
  }

  if (!showVehicleSearch && productsError) return <div role="alert" className="alert alert-warning my-4">{productsError}</div>;

  return (
    <Fragment>
      {!embeddedStorefront && <SEO
        title={` ${storeName}`}
        description={
          `Explora los productos disponibles en ${storeName}. ` +
          "Compra fácil y rápido."
        }
      />}

      {!embeddedStorefront && <Breadcrumb
        pages={[
          {
            label: "BIENVENIDO",
            path: pathname,
          },
          {
            label: "CATÁLOGO",
            path: pathname,
          },
        ]}
      />}

      <div className={`shop-area pt-50 pb-100 sf-catalog sf-catalog--${storefrontTemplate}`} data-card-style={storefrontTheme.product_card_style || "adaptive"} style={{ "--catalog-accent": storefrontColors.accent || "#2563eb" }}>
        <div className={embeddedStorefront ? "sf-catalog-container" : "container"} style={embeddedStorefront ? { maxWidth: storefrontTheme.widthValue || "1280px", margin: "0 auto", padding: "0 clamp(16px, 3vw, 36px)" } : undefined}>
          <div className="row">
            <div className="col-lg-12">
              {vehicleMode === "both" && vehicleScope && <div className="d-flex gap-2 mb-3" role="group" aria-label="Modo de búsqueda del catálogo"><button type="button" className={showVehicleSearch ? "btn btn-outline-primary" : "btn btn-primary"} aria-pressed={!showVehicleSearch} onClick={() => setSearchPresentation({ scope: vehicleScope, value: "normal" })}>Búsqueda normal</button><button type="button" className={showVehicleSearch ? "btn btn-primary" : "btn btn-outline-primary"} aria-pressed={showVehicleSearch} onClick={() => setSearchPresentation({ scope: vehicleScope, value: "vehicle" })}>Por vehículo</button></div>}
              {showVehicleSearch ? <VehicleCatalogSearch key={vehicleScope} branchSlug={vehicleScope} shopProps={{ layout, storeId, columns: Number(siteSettings.catalog_columns) || 3, template: storefrontTemplate, groupVariants: settingEnabled(siteSettings.group_variants, true), storefrontSettings: siteSettings, storefrontTheme, storefrontColors, storeSlug }} /> : <>
              <ShopTopbar
                getLayout={getLayout}
                getFilterSortParams={getFilterSortParams}
                productCount={Array.isArray(products) ? products.length : 0}
                sortedProductCount={activeTotal}
                categories={categories}
                loadingCats={loadingCats}
                isStore464={variantSearchEnabled}
                variantSearch={variantSearch}
                showSearch={showSearch}
                searchField={searchField}
                hideStock={hideStock}
                showSortSelector={settingEnabled(siteSettings.show_sort_selector)}
                currentSort={selectedSort}
                storefrontColors={storefrontColors}
                storefrontTheme={storefrontTheme}
              />

              <ShopProducts
                layout={layout}
                products={currentData}
                variantResults={paginatedVariantResults}
                variantSearchActive={isVariantSearchActive}
                storeId={storeId}
                columns={Number(siteSettings.catalog_columns) || 3}
                template={storefrontTemplate}
                groupVariants={settingEnabled(siteSettings.group_variants, true)}
                storefrontSettings={siteSettings}
                storefrontTheme={storefrontTheme}
                storefrontColors={storefrontColors}
                storeSlug={storeSlug}
              />

              {activeTotal > pageLimit && (
                <div className="pro-pagination-style text-center mt-30">
                  <Paginator
                    totalRecords={activeTotal}
=======
import React, { Fragment, useState, useEffect } from "react";
import Paginator from "react-hooks-paginator";
import { useLocation } from "react-router-dom";
import { getSortedProducts } from "../../helpers/product";
import SEO from "../../components/seo";
import LayoutOne from "../../layouts/LayoutOne";
import Breadcrumb from "../../wrappers/breadcrumb/Breadcrumb";
import ShopTopbar from "../../wrappers/product/ShopTopbar";
import ShopProducts from "../../wrappers/product/ShopProducts";

const Catalogo = () => {
  const [layout, setLayout] = useState("grid three-column");
  const sortType = "";
  const sortValue = "";
  const [filterSortType, setFilterSortType] = useState("");
  const [filterSortValue, setFilterSortValue] = useState("");
  const [offset, setOffset] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [currentData, setCurrentData] = useState([]);
  const [sortedProducts, setSortedProducts] = useState([]);
  const [products, setProducts] = useState([]); // ⬅️ Aquí se guardan los productos de la API
  const { pathname } = useLocation();

  const pageLimit = 15;

  const getLayout = layout => {
    setLayout(layout);
  };

  const getFilterSortParams = (sortType, sortValue) => {
    setFilterSortType(sortType);
    setFilterSortValue(sortValue);
  };

  // ✅ Hacemos fetch y guardamos en estado local (NO REDUX)
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch("https://mitiendaenlineamx.com.mx/api/products", {
          headers: {
            "X-Store-Name": "Tienda Zapatos MX",
            "Content-Type": "application/json"
          }
        });

        const data = await response.json();

        if (response.ok) {
          setProducts(data); // ✅ Guardamos en estado local
        } else {
          console.error("Error del servidor:", data.error || data);
        }
      } catch (error) {
        console.error("Error al cargar productos desde la API:", error);
      }
    };

    fetchProducts();
  }, []);

  // ✅ Cada vez que los productos cambian, los ordenamos y paginamos
  useEffect(() => {
    let sorted = getSortedProducts(products, sortType, sortValue);
    sorted = getSortedProducts(sorted, filterSortType, filterSortValue);
    setSortedProducts(sorted);
    setCurrentData(sorted.slice(offset, offset + pageLimit));
  }, [offset, products, sortType, sortValue, filterSortType, filterSortValue]);

  return (
    <Fragment>
      <SEO
        titleTemplate="Shop Page"
        description="Shop page of flone react minimalist eCommerce template."
      />

      <LayoutOne headerTop="">
        {/* breadcrumb */}
        <Breadcrumb
          pages={[
            { label: "Home", path: "/" },
            { label: "Shop", path: pathname }
          ]}
        />

        <div className="shop-area pt-95 pb-100">
          <div className="container">
            <div className="row">
              <div className="col-lg-12">
                <ShopTopbar
                  getLayout={getLayout}
                  getFilterSortParams={getFilterSortParams}
                  productCount={products.length}
                  sortedProductCount={currentData.length}
                />

                <ShopProducts layout={layout} products={currentData} />

                <div className="pro-pagination-style text-center mt-30">
                  <Paginator
                    totalRecords={sortedProducts.length}
>>>>>>> 227dd02b00f7b0a336962987c866f0b3f77aba4b
                    pageLimit={pageLimit}
                    pageNeighbours={2}
                    setOffset={setOffset}
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    pageContainerClass="mb-0 mt-0"
                    pagePrevText="«"
                    pageNextText="»"
                  />
                </div>
<<<<<<< HEAD
              )}
              </>}
            </div>
          </div>
        </div>
      </div>

      {settingEnabled(siteSettings.show_whatsapp, true) && <WhatsAppFloatingButton
        key={`${storeSlug}:${branchId || ""}`}
        storePhone={storePhone}
        storeId={storeId}
        storeSlug={storeSlug}
        branchId={branchId}
        storefrontTheme={storefrontTheme}
        storefrontColors={storefrontColors}
      />}
=======
              </div>
            </div>
          </div>
        </div>
      </LayoutOne>
>>>>>>> 227dd02b00f7b0a336962987c866f0b3f77aba4b
    </Fragment>
  );
};

<<<<<<< HEAD
Catalogo.propTypes = {
  catalogBranch: PropTypes.object,
  branchId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  storeId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  storeSlug: PropTypes.string,
  storefrontSettings: PropTypes.object,
  storefrontTemplate: PropTypes.string,
  storefrontTheme: PropTypes.object,
  storefrontColors: PropTypes.object,
  storefrontBrand: PropTypes.object,
};

=======
>>>>>>> 227dd02b00f7b0a336962987c866f0b3f77aba4b
export default Catalogo;
