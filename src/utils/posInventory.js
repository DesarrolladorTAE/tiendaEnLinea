import { confirmedWarehouses } from "./posVehicle";
import { scopePOSProduct } from "./productInventory";

export function getPOSProductImage(product) {
  const { image, images, image_url: imageUrl } = product ?? {};
  const candidates = [imageUrl, ...(Array.isArray(image) ? image : [image]), ...(Array.isArray(images) ? images : [])];
  for (const candidate of candidates) {
    const url = typeof candidate === "string" ? candidate : candidate?.url ?? candidate?.image_url ?? candidate?.path;
    if (typeof url === "string" && url.trim()) return url.trim();
  }
  return null;
}

// my-products-by-pos1 is authenticated and scopes products to this POS.
// When the backend also supplies warehouse_ids, intersect both sources explicitly.
export async function fetchPOSScope(client) {
  const { data } = await client.post("/pos/me");
  return Array.isArray(data?.warehouse_ids) ? data.warehouse_ids : null;
}

export async function fetchPOSProductPage(client, posLocationId, params = {}, allowedIds = null, terminal = null) {
  const { data } = await client.get("my-products-by-pos1", {
    params: { pos_location_id: Number(posLocationId), ...params },
  });
  if (terminal && (Number(data.pos?.id) !== terminal.id || Number(data.branch_id) !== terminal.branch_id || Number(data.store_id) !== terminal.store_id)) {
    throw new Error("Inventario fuera del contexto de la terminal.");
  }
  const ids = Array.isArray(data?.warehouse_ids) ? data.warehouse_ids.filter(id => allowedIds == null || allowedIds.some(allowed => String(allowed) === String(id))) : allowedIds;
  return { products: (Array.isArray(data?.products) ? data.products : []).map(product => scopePOSProduct(product, terminal ? confirmedWarehouses({ ...terminal, warehouse_ids: ids ?? terminal.warehouse_ids }, data, product) : ids)), meta: data?.meta };
}

export async function searchPOSProductField(client, posLocationId, { page, per_page, q, category_id, field }, allowedIds, isCurrent) {
  const term = q.trim().toLocaleLowerCase("es-MX");
  const matches = [];
  for (let batch = 1; isCurrent(); batch++) {
    const result = await fetchPOSProductPage(client, posLocationId, {
      page: batch, per_page: 100, q: "", category_id,
    }, allowedIds);
    matches.push(...result.products.filter((product) =>
      String(product[field] ?? "").toLocaleLowerCase("es-MX").includes(term),
    ));
    const lastPage = Number(result.meta?.last_page);
    if (!result.products.length || (lastPage > 0 ? batch >= lastPage : result.products.length < 100)) break;
  }
  const last_page = Math.max(1, Math.ceil(matches.length / per_page));
  const currentPage = Math.min(page, last_page);
  const start = (currentPage - 1) * per_page;
  return {
    products: matches.slice(start, start + per_page),
    meta: { page: currentPage, per_page, total: matches.length, last_page },
  };
}

export async function loadCartInventory(client, posLocationId, items, terminal) {
  if (!posLocationId) throw new Error("Selecciona un punto de venta.");
  const allowedIds = await fetchPOSScope(client);
  const wanted = new Set(items.map(item => String(item.product_id)));
  const found = [];
  // Use the existing paginated endpoint, including items no longer on the current page.
  for (let page = 1; wanted.size; page++) {
    const result = await fetchPOSProductPage(client, posLocationId, { page, per_page: 100, q: "" }, allowedIds, terminal);
    result.products.forEach(product => {
      if (wanted.delete(String(product.id))) found.push(product);
    });
    const lastPage = Number(result.meta?.last_page);
    if (!result.products.length || (lastPage > 0 ? page >= lastPage : result.products.length < 100)) break;
  }
  return found;
}
