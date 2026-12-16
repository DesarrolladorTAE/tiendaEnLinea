// src/hooks/POS/usePOSLogic.js
import { useState, useEffect, useCallback, useRef } from "react";
import useProductSearchPreference from "../useProductSearchPreference";
import axiosClient from "../../config/axiosClientPOS";
import { showError, showSuccess } from "../../utils/alerts";
import { isSoldByWeight, weightInGrams } from "../../utils/posWeight";
import { inventoryKey, productStock, hasProductVariants, hasUnlimitedPOSStock, usesWarehouses, validateInventoryItems } from "../../utils/productInventory";
import { fetchPOSScope, fetchPOSProductPage, getPOSProductImage, loadCartInventory, searchPOSProductField } from "../../utils/posInventory";
import { resolveSalePrice, salePriceAfterDiscount } from "../../utils/posSalePrice";
import { notifyInventoryChanged, subscribeInventoryChanges } from "../../utils/inventoryEvents";

// Only use inventory already scoped to this POS. Never replace an explicit selection.
function restoreWarehouse(item, product) {
  if (item.warehouse_id != null || !usesWarehouses(product) || hasUnlimitedPOSStock(product)) return item;
  const rows = hasProductVariants(product)
    ? product.variants?.find(v => String(v.id) === String(item.variant_id))?.warehouse_stocks
    : product.warehouse_inventories;
  if (!Array.isArray(rows) || rows.length !== 1) return item;
  const row = rows[0];
  const id = Number(row?.warehouse_id);
  if (!Number.isSafeInteger(id) || id <= 0) return item;
  const original = Number(item.original_price ?? item.price_original ?? item.price);
  if (resolveSalePrice(product, item.variant_id, id) !== original) return item;
  return { ...item, warehouse_id: id, warehouse_name: row.warehouse_name || `Almacén ${id}` };
}

export function usePOSLogic({ setTicketData, setShowTicket, cart, setCart, verifyCheckout, refreshCash }) {
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);
  const inventoryCache = useRef(new Map());
  const checkoutBusy = useRef(false);
  const mounted = useRef(false);
  const requestSequence = useRef(0);
  const latestCart = useRef(cart);
  latestCart.current = cart;
  const currentQuery = useRef({ nextPage: 1, perPage: 12, categoryId: null });

  const [meta, setMeta] = useState({
    page: 1,
    per_page: 12,
    total: 0,
    last_page: 1,
  });
  const [page, setPage] = useState(1);

  const [selectedVariation, setSelectedVariation] = useState({});
  const [selectedSize, setSelectedSize] = useState({});

  const [posLocationId, setPosLocationId] = useState(
    Number(localStorage.getItem("POS_LOCATION_ID")) || null,
  );
  const [searchField, setSearchField] = useProductSearchPreference(posLocationId, "pos");
  const previousPosId = useRef(posLocationId);

  useEffect(() => {
    mounted.current = true;
    const sync = () => {
      setPosLocationId(Number(localStorage.getItem("POS_LOCATION_ID")) || null);
    };
    window.addEventListener("storage", sync);
    window.addEventListener("pos:changed", sync);
    return () => {
      mounted.current = false;
      requestSequence.current++;
      window.removeEventListener("storage", sync);
      window.removeEventListener("pos:changed", sync);
    };
  }, []);

  // ✅ paginado + search + category
  const refetchProducts = useCallback(
    async ({ nextPage = 1, perPage = 12, categoryId = null, refreshCart = false, soldItems = [] } = {}) => {
      if (!mounted.current) return;
      const request = ++requestSequence.current;
      currentQuery.current = { nextPage, perPage, categoryId };
      try {
        if (!posLocationId) {
          setProducts([]);
          setMeta({ page: 1, per_page: perPage, total: 0, last_page: 1 });
          setPage(1);
          return;
        }

        const allowedIds = await fetchPOSScope(axiosClient);
        if (request !== requestSequence.current) return;
        const query = {
          page: Number(nextPage) || 1,
          per_page: Number(perPage) || 12,
          q: search,
          category_id: categoryId != null ? Number(categoryId) : undefined,
        };
        const data = searchField !== "all" && search.trim()
          ? await searchPOSProductField(axiosClient, posLocationId, { ...query, field: searchField }, allowedIds, () => request === requestSequence.current)
          : await fetchPOSProductPage(axiosClient, posLocationId, query, allowedIds);
        if (request !== requestSequence.current) return;

        const itemsToRefresh = refreshCart ? latestCart.current : soldItems;
        const cartProducts = itemsToRefresh.length
          ? await loadCartInventory(axiosClient, posLocationId, itemsToRefresh)
          : [];
        if (request !== requestSequence.current) return;
        const inventoryProducts = [...new Map([...data.products, ...cartProducts].map(product => [String(product.id), product])).values()];
        inventoryProducts.forEach(product => inventoryCache.current.set(String(product.id), product));
        setCart(previous => previous.map(line => {
          const product = inventoryProducts.find(p => String(p.id) === String(line.product_id));
          const item = restoreWarehouse(line, product);
          if (!product) return refreshCart ? { ...item, stock_available: 0 } : item;
          const stock_available = productStock(product, { variantId: item.variant_id, warehouseId: item.warehouse_id, activeOnly: true }) ?? 0;
          const original = refreshCart ? resolveSalePrice(product, item.variant_id, item.warehouse_id) : null;
          const inventory = { stock_available, pos_inventory: product.pos_inventory, sell_without_stock: product.sell_without_stock };
          if (original == null) return { ...item, ...inventory };
          const discount = item.manual_discount ? Number(item.discount_percent ?? item.discount ?? 0) : Number(product.discount ?? 0);
          return { ...item, ...inventory, original_price: original, price_original: original, price: salePriceAfterDiscount(original, discount), discount, discount_percent: discount };
        }));

        setProducts(data.products.map(product => inventoryCache.current.get(String(product.id)) || product));
        setMeta(
          data?.meta || {
            page: nextPage,
            per_page: perPage,
            total: 0,
            last_page: 1,
          },
        );
        setPage(data.meta?.page ?? nextPage);
        return true;
      } catch (e) {
        if (request !== requestSequence.current) return;
        console.error("Error cargando productos POS:", e);
        if (refreshCart) return false;
        setProducts([]);
        setMeta({ page: 1, per_page: perPage, total: 0, last_page: 1 });
        setPage(1);
      }
    },
    [posLocationId, search, searchField, setCart],
  );

  useEffect(() => {
    inventoryCache.current.clear();
    if (previousPosId.current !== posLocationId) setCart([]);
    previousPosId.current = posLocationId;
    refetchProducts({ nextPage: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posLocationId]);

  useEffect(() => subscribeInventoryChanges(() => {
    inventoryCache.current.clear();
    refetchProducts({ ...currentQuery.current, refreshCart: true });
  }), [refetchProducts]);

  const isVariantProduct = hasProductVariants;

  const getAvailableStock = useCallback(product => productStock(product, { activeOnly: true }) ?? 0, []);

  const getQuantityInCart = (cartKey) =>
    cart.find((item) => String(item.cart_key ?? item.id) === String(cartKey))
      ?.quantity || 0;

  const handleAdd = (payload, resolvedProduct) => {
    const isCartItem =
      payload &&
      (payload.cart_key ||
        typeof payload.id === "string" ||
        payload.variant_id != null ||
        payload.warehouse_id != null) &&
      payload.product_id != null;

    // ✅ cuando viene un “cart item” armado desde ProductCard (con warehouse_id)
    if (isCartItem) {
      const product = Number(resolvedProduct?.id) === Number(payload.product_id) ? resolvedProduct : inventoryCache.current.get(String(payload.product_id));
      const item = restoreWarehouse(payload, product);
      const baseKey = String(item.cart_key ?? item.id);
      if (!baseKey) return;
      if (product && resolvedProduct) inventoryCache.current.set(String(product.id), product);
      const weighted = isSoldByWeight(product);
      const addedGrams = weighted ? weightInGrams(item.quantity) : null;
      if (weighted && addedGrams == null) { showError("Captura un peso válido en kg."); return; }
      const selectionError = validateInventoryItems([{ ...item, quantity: weighted ? item.quantity : 1 }], product ? [product] : []);
      if (selectionError) { showError(selectionError); return; }

      setCart((previous) => {
        const prev = previous.map(line => String(line.product_id) === String(product.id)
          ? restoreWarehouse(line, product) : line);
        const idx = prev.findIndex(line => weighted
          ? isSoldByWeight(line) && weightInGrams(line.inputValue ?? line.quantity) != null && inventoryKey(line) === inventoryKey(item) &&
            Number(line.price) === Number(item.price) && Number(line.original_price) === Number(item.original_price) &&
            Number(line.discount_percent ?? line.discount ?? 0) === Number(item.discount_percent ?? item.discount ?? 0)
          : String(line.cart_key ?? line.id) === baseKey && inventoryKey(line) === inventoryKey(item));
        let key = idx >= 0 ? String(prev[idx].cart_key ?? prev[idx].id) : baseKey;
        if (idx < 0) {
          for (let suffix = 2; prev.some(line => String(line.cart_key ?? line.id) === key); suffix++) {
            key = `${baseKey}-${suffix}`;
          }
        }
        const currentQty = idx >= 0 ? Number(prev[idx].quantity || 0) : 0;

        const stockDisponible = productStock(product, { variantId: item.variant_id, warehouseId: item.warehouse_id, activeOnly: true }) ?? 0;
        const nextQty = weighted
          ? (Math.round(currentQty * 1000) + addedGrams) / 1000
          : idx >= 0 ? currentQty + 1 : Number(item.quantity || 1);
        const inventoryError = validateInventoryItems([
          ...prev.filter((_, index) => index !== idx), { ...item, quantity: nextQty },
        ].filter(line => String(line.product_id) === String(product.id)), [product]);
        if (inventoryError) { showError(inventoryError); return prev; }

        if (!hasUnlimitedPOSStock(product) && Number.isFinite(stockDisponible) && nextQty > stockDisponible) {
          showError("⚠️ Stock insuficiente.");
          return prev;
        }

        if (idx === -1) {
          return [
            ...prev,
            {
              ...item,
              sold_by_weight: weighted,
              pos_inventory: product.pos_inventory,
              sell_without_stock: product.sell_without_stock,
              use_warehouse_inventory: usesWarehouses(product),
              stock_available: stockDisponible,
              id: key,
              cart_key: key,
              quantity: nextQty,
              display_name: item.display_name || item.name,
              original_price:
                item.original_price ??
                item.price_original ??
                item.original ??
                item.price,
              price: Number(item.price || 0),
            },
          ];
        }

        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          ...item,
          inputValue: weighted ? undefined : copy[idx].inputValue,
          pos_inventory: product.pos_inventory,
          sell_without_stock: product.sell_without_stock,
          stock_available: stockDisponible,
          use_warehouse_inventory: usesWarehouses(product),
          id: key,
          cart_key: key,
          quantity: nextQty,
          display_name:
            item.display_name ||
            item.name ||
            copy[idx].display_name ||
            copy[idx].name,
          original_price:
            item.original_price ??
            item.price_original ??
            copy[idx].original_price ??
            copy[idx].price_original ??
            copy[idx].price,
          price: Number(item.price ?? copy[idx].price ?? 0),
        };
        return copy;
      });

      return;
    }

    // ❗️si llega “product” directo (por escáner o click antiguo), mantenemos compatibilidad mínima
    // pero RECOMENDACIÓN: en multi-almacén siempre armar el item desde ProductCard.
    const product = payload;
    if (isSoldByWeight(product) || hasProductVariants(product) || usesWarehouses(product)) {
      showError("Selecciona la variante y el almacén desde el detalle del producto.");
      return;
    }
    const unlimited = hasUnlimitedPOSStock(product);
    if (!unlimited && getAvailableStock(product) < 1) { showError("Stock insuficiente."); return; }

    setCart((prevCart) => {
      const key = String(product?.id);
      if (!key) return prevCart;

      const stockDisponible = Number(getAvailableStock(product)) || 0;
      const unitPrice = Number(product?.price ?? 0);

      const existing = prevCart.find(
        (i) => String(i.cart_key ?? i.id) === String(key),
      );
      if (existing) {
        const nuevaCantidad = Number(
          (Number(existing.quantity || 0) + 1).toFixed(2),
        );
        if (!unlimited && nuevaCantidad > stockDisponible) {
          showError("⚠️ Stock insuficiente.");
          return prevCart;
        }
        return prevCart.map((i) =>
          String(i.cart_key ?? i.id) === String(key)
            ? { ...i, quantity: nuevaCantidad, sell_without_stock: product.sell_without_stock, pos_inventory: product.pos_inventory }
            : i,
        );
      }

      return [
        ...prevCart,
        {
          id: key,
          cart_key: key,
          product_id: Number(product.id),
          variant_id: null,
          name: product.name,
          display_name: product.name,
          price_original: Number(product.price ?? unitPrice),
          original_price: Number(product.price ?? unitPrice),
          discount: Number(product.discount ?? 0),
          price: Number(unitPrice),
          quantity: 1,
          has_variants: !!product.has_variants,
          warehouse_id: null,
          warehouse_name: null,
          stock_available: Number(stockDisponible) || 0,
          sell_without_stock: product.sell_without_stock,
          pos_inventory: product.pos_inventory,
        },
      ];
    });
  };

  const handleDecrease = (cartKey) => {
    const key = String(cartKey);
    setCart((prev) => {
      const index = prev.findIndex(
        (item) => String(item.cart_key ?? item.id) === key,
      );
      if (index === -1) return prev;

      const updated = [...prev];
      if (Number(updated[index].quantity) > 1) {
        updated[index].quantity = Number(
          (Number(updated[index].quantity) - 1).toFixed(2),
        );
        return updated;
      }
      return prev.filter((item) => String(item.cart_key ?? item.id) !== key);
    });
  };

  const handleRemove = (cartKey) => {
    const key = String(cartKey);
    setCart((prev) =>
      prev.filter((item) => String(item.cart_key ?? item.id) !== key),
    );
  };

  const handleCheckout = useCallback(
    async (checkoutPayloadFromCart, lifecycle) => {
      if (!cart || cart.length === 0 || checkoutBusy.current) return;

      const sourceItems = Array.isArray(checkoutPayloadFromCart?.items)
        ? checkoutPayloadFromCart.items
        : cart;

      if (sourceItems.some(item => isSoldByWeight(item) && weightInGrams(item.inputValue ?? item.quantity) == null)) {
        showError("Corrige el peso de los productos antes de cobrar.");
        return;
      }

      const items = sourceItems.map((item) => ({
        product_id: Number(
          item.product_id ?? String(item.cart_key ?? item.id).split("-v")[0],
        ),

        variant_id: item.variant_id != null ? Number(item.variant_id) : null,

        quantity: Number(item.quantity).toFixed(3),

        unit_price: Number(item.unit_price ?? item.price).toFixed(6),

        original_price: Number(
          item.original_price ?? item.price_original ?? item.price,
        ).toFixed(6),

        discount_percent: Number(
          item.discount_percent ?? item.discount ?? 0,
        ).toFixed(2),

        warehouse_id: item.warehouse_id ?? null,

        worker_id: item.worker_id ?? null,
      }));

      const payments = Array.isArray(checkoutPayloadFromCart?.payments)
        ? checkoutPayloadFromCart.payments
        : [];

      const eff = payments.find((p) => p?.method === "efectivo");

      const rawCashReceived =
        eff?.cash_received ?? eff?.efectivo_recibido ?? eff?.recibido ?? null;

      const totalAmount = Number(
        checkoutPayloadFromCart?.total_amount ?? 0,
      ).toFixed(6);

      const normalizedPayments = payments.map((payment) => ({
        ...payment,

        amount: Number(payment?.amount ?? 0).toFixed(6),
      }));

      const payload = {
        total_amount: totalAmount,
        client_id: checkoutPayloadFromCart?.client_id ?? null,

        items,
        payments: normalizedPayments,

        is_pending_sale: checkoutPayloadFromCart?.is_pending_sale ?? false,

        pending_has_advance:
          checkoutPayloadFromCart?.pending_has_advance ?? false,

        pending_due_at: checkoutPayloadFromCart?.pending_due_at ?? null,

        pending_note: checkoutPayloadFromCart?.pending_note ?? "",

        is_credit_sale: checkoutPayloadFromCart?.is_credit_sale ?? false,

        credit_due_at: checkoutPayloadFromCart?.credit_due_at ?? null,
      };

      let submitted = false;
      let confirmedSale;
      let reference;
      try {
        checkoutBusy.current = true;
        if (checkoutPayloadFromCart?.shipment) payload.shipment = checkoutPayloadFromCart.shipment;
        const freshProducts = await loadCartInventory(axiosClient, posLocationId, items, lifecycle?.terminal);
        freshProducts.forEach(product => inventoryCache.current.set(String(product.id), product));
        const byId = new Map(freshProducts.map(product => [String(product.id), product]));
        payload.items = items.map(item => restoreWarehouse(item, byId.get(String(item.product_id))));
        setCart(previous => previous.map(line => {
          const product = byId.get(String(line.product_id));
          const item = restoreWarehouse(line, product);
          return { ...item, pos_inventory: product?.pos_inventory, sell_without_stock: product?.sell_without_stock, stock_available: productStock(product, { variantId: item.variant_id, warehouseId: item.warehouse_id, activeOnly: true }) ?? 0 };
        }));
        const inventoryError = validateInventoryItems(payload.items, freshProducts);
        if (inventoryError) {
          showError(inventoryError);
          await refetchProducts(currentQuery.current);
          return;
        }
        const invalidWeight = payload.items.some((item, index) => {
          const product = byId.get(String(item.product_id));
          return isSoldByWeight(product) && ((!hasUnlimitedPOSStock(product) && !item.warehouse_id) || weightInGrams(sourceItems[index].quantity) == null);
        });
        if (invalidWeight) { showError("Selecciona un almacén y captura un peso válido en kg."); return; }
        const cashMessage = await verifyCheckout?.();
        if (cashMessage) {
          showError(cashMessage);
          return;
        }
        reference = await lifecycle?.reserve?.();
        submitted = true;
        const saleResponse = reference
          ? await axiosClient.post("/v2/sales", payload, { headers: { "Idempotency-Key": reference.key } })
          : await axiosClient.post("/v2/sales", payload);
        const { sale, message } = saleResponse.data;
        if (!sale?.id) { lifecycle?.uncertain?.(); return; }
        confirmedSale = sale;
        try { lifecycle?.confirmed?.(sale); } catch { /* The sale is already confirmed. */ }
        lifecycle?.settle?.(reference);

        setCart([]);
        setTicketData({ ...sale, document_settings: saleResponse.data.document_settings ?? sale.document_settings, document_action: saleResponse.data.document_action ?? sale.document_action, whatsapp: saleResponse.data.whatsapp ?? sale.whatsapp });
        showSuccess(`✅ ${message}`);
        setShowTicket(true);
        notifyInventoryChanged();
        try { await refetchProducts({ ...currentQuery.current, soldItems: freshProducts.filter(isSoldByWeight).map(product => ({ product_id: product.id })) }); } catch { /* La venta sigue confirmada. */ }
        return sale;
      } catch (err) {
        if (confirmedSale) return confirmedSale;
        if (reference && err?.response?.status === 409) {
          lifecycle?.settle?.(reference, true);
          return;
        }
        if (submitted && (!err.response || err.response.status >= 500 || err.response.status === 408)) {
          lifecycle?.uncertain?.(); return;
        }
        if (reference && [401, 403, 422].includes(err?.response?.status)) lifecycle?.settle?.(reference);
        const resp = err?.response?.data;
        if (err?.response?.status === 422 && resp?.errors?.cash_session) {
          await refreshCash?.();
          showError([resp.errors.cash_session].flat().join("\n"));
          return;
        }
        await refetchProducts({ ...currentQuery.current, refreshCart: true });
        if (resp?.errors) {
          const mensajes = Object.values(resp.errors).flat().join("\n");
          showError("⚠️ " + mensajes);
          return;
        }
        showError(err?.response?.status === 422 && resp?.message
          ? resp.message : "No se pudo cobrar. Revisa los productos y las existencias.");
      } finally {
        checkoutBusy.current = false;
      }
    },
    [cart, posLocationId, refetchProducts, refreshCash, setCart, setTicketData, setShowTicket, verifyCheckout],
  );

  return {
    search,
    setSearch,
    searchField,
    setSearchField,
    products,
    meta,
    page,
    setPage,

    cart,
    selectedVariation,
    selectedSize,
    setSelectedVariation,
    setSelectedSize,

    handleAdd,
    handleRemove,
    handleDecrease,
    handleCheckout,
    refetchProducts,

    getAvailableStock,
    getQuantityInCart,
    getProductImage: getPOSProductImage,
    isVariantProduct,
    posLocationId,
  };
}
