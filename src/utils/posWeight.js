import { hasUnlimitedPOSStock, inventoryFlag, inventoryKey } from "./productInventory";

export const isSoldByWeight = product => inventoryFlag(product?.sold_by_weight);

export function weightInGrams(value, unit = "kg") {
  const text = String(value ?? "").trim().replace(",", ".");
  if (!(unit === "g" ? /^\d+$/ : /^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/).test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const grams = unit === "g" ? Number(whole) : Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
  return Number.isSafeInteger(grams) && grams > 0 ? grams : null;
}

export function gramsForAmount(amount, pricePerKg) {
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(pricePerKg) || pricePerKg <= 0) return null;
  const grams = Math.round(amount / pricePerKg * 1000);
  return Number.isSafeInteger(grams) && grams > 0 ? grams : null;
}

export function availableWeight(item, cart, excludedKey) {
  if (hasUnlimitedPOSStock(item)) return Infinity;
  const used = cart.reduce((sum, line) =>
    inventoryKey(line) === inventoryKey(item) && (excludedKey == null || String(line.cart_key ?? line.id) !== excludedKey)
      ? sum + Math.round(Number(line.quantity) * 1000)
      : sum, 0);
  return Math.max(0, Math.round(Number(item.stock_available ?? 0) * 1000) - used);
}

export function weightError(grams, available) {
  if (grams == null) return "Captura un peso mayor a cero con hasta tres decimales en kg o gramos enteros.";
  if (grams > available) return "El peso supera la existencia disponible.";
  return "";
}

// Keep the POS's six-decimal amount precision using integer micro-pesos.
export function weightedSubtotal(price, grams) {
  return Math.round(Math.round(Number(price) * 1e6) * grams / 1000) / 1e6;
}
