import { saveAs } from "file-saver";

function readCollection(body, key) {
  const payload = body?.data ?? body;
  const collection = payload?.[key] ?? payload;
  const rows = Array.isArray(collection) ? collection : collection?.data;
  if (!Array.isArray(rows)) throw new Error("La API devolvió una lista de cotizaciones o productos inválida.");
  const meta = collection?.meta ?? payload?.meta ?? body?.meta ?? collection;
  return { rows, lastPage: Number(meta?.last_page ?? payload?.last_page ?? body?.last_page) || 1 };
}

const readRecord = (body, key) => {
  const data = body?.data ?? body;
  return data?.[key] ?? data;
};

export function productQuotes(client, branchId) {
  const path = `/branches/${branchId}/product-quotes`;
  return {
    async products(search, page, signal) {
      const { data } = await client.get(path + "/products", { params: { search, page }, signal });
      return readCollection(data, "products");
    },
    async list(page, signal) {
      const { data } = await client.get(path, { params: { page }, signal });
      return readCollection(data, "quotes");
    },
    async issue(payload, signal) {
      const { data } = await client.post(path, payload, { signal });
      return readRecord(data, "quote");
    },
    async detail(id, signal) {
      const { data } = await client.get(`${path}/${id}`, { signal });
      return readRecord(data, "quote");
    },
    async download(id, signal) {
      const { data } = await client.get(`${path}/${id}/pdf`, { signal, responseType: "blob" });
      saveAs(data, `cotizacion-${id}.pdf`);
    },
    async settings(signal) {
      const { data } = await client.get(path + "/settings", { signal });
      return readRecord(data, "settings");
    },
    async saveSettings(payload, signal) {
      const { data } = await client.put(path + "/settings", payload, { signal });
      return readRecord(data, "settings");
    },
  };
}

export function quoteError(error, message) {
  const failure = error.response?.data;
  const fields = Object.values(failure?.errors ?? {}).flat().filter(value => typeof value === "string");
  return fields.join(" ") || failure?.message || message;
}

export const quoteMoney = value => value == null || value === "" || !Number.isFinite(Number(value))
  ? "—"
  : Number(value).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

export const quoteTotal = quote => quote?.total_amount ?? quote?.total;
export const quoteLabel = quote => quote?.folio ?? quote?.number ?? `#${quote?.id}`;
