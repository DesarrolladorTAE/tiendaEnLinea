export const catalogSearchOptions = {
  name: "Nombre",
  sku: "SKU",
  oe_number: "Número OE",
  all: "Todos los campos",
};

export const getCatalogSearchField = (value) =>
  Object.prototype.hasOwnProperty.call(catalogSearchOptions, value) ? value : "name";

export const hidesCatalogStock = (settings) =>
  [true, 1, "1", "true"].includes(settings?.hide_stock);

export function matchesCatalogSearch(product, query, field) {
  const matches = (value) => String(value ?? "").toLowerCase().includes(query);
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if ((field === "name" || field === "all") && matches(product?.name)) return true;
  if ((field === "sku" || field === "all") &&
      (matches(product?.sku) || variants.some((variant) => matches(variant?.sku)))) return true;
  return (field === "oe_number" || field === "all") && matches(product?.oe_number);
}
