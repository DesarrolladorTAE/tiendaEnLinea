import { parseCashAmount } from "./cashControl";
import { weightInGrams } from "./posWeight";

export const quickSalePath = posId => `/pos/${posId}/quick-sale`;
export const quickSaleProductId = product => Number(product?.id ?? product?.product_id);
export const quickSalePrice = product => product?.price_per_kg ?? product?.catalog_price_per_kg ?? product?.price;
export const quickSaleName = product => product?.name ?? product?.product_name ?? `Producto #${quickSaleProductId(product)}`;

export function quickSaleConfig(response, posId) {
  const data = response?.data ?? response;
  if (!Array.isArray(data?.product_ids) || (data.pos_location_id != null && Number(data.pos_location_id) !== Number(posId))) {
    throw new Error("La configuración de cobro rápido no corresponde a esta terminal.");
  }
  const ids = [...new Set(data.product_ids.map(Number))];
  if (ids.length > 3 || ids.some(id => !Number.isSafeInteger(id) || id <= 0)) {
    throw new Error("La configuración de cobro rápido no es válida.");
  }
  const products = Array.isArray(data.products) ? data.products : [];
  return { ids, products: ids.map(id => products.find(product => quickSaleProductId(product) === id) ?? { id }) };
}

export function quickSaleInput(mode, value) {
  if (mode === "weight") {
    const grams = weightInGrams(value);
    return grams == null ? null : { weight_kg: (grams / 1000).toFixed(3) };
  }
  const amount = parseCashAmount(value);
  return amount > 0 && Number.isSafeInteger(Math.round(amount * 100)) ? { amount: amount.toFixed(2) } : null;
}
