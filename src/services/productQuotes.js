import { saveAs } from "file-saver";

export function quoteCategories(product) {
  return (Array.isArray(product?.categories) ? product.categories : []).map(row => typeof row === "object" && row
    ? { ...row, id: row.id ?? row.category_id ?? row.name, name: row.name ?? row.category_name }
    : { id: row, name: row }).filter(row => row.id != null && row.name);
}

export function quoteImage(product) {
  const first = product?.images?.[0];
  const source = product?.image_url || (typeof first === "string" ? first : first?.url ?? first?.image_url);
  return typeof source === "string" && /^(https?:\/\/|\/(?!\/))/i.test(source) ? source : null;
}

function readCollection(body, key) {
  const payload = body?.data ?? body;
  const collection = payload?.[key] ?? payload;
  const rows = Array.isArray(collection) ? collection : collection?.data;
  if (!Array.isArray(rows)) throw new Error("La API devolvió una lista inválida.");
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
    async products(search, page, field, category, signal) {
      const readPage = async pageNumber => {
        const { data } = await client.get(path + "/products", { params: { search, page: pageNumber }, signal });
        return readCollection(data, "products");
      };
      if ((!search || field === "all") && category == null) return readPage(page);
      const matches = [];
      const normalize = value => String(value ?? "").toLocaleLowerCase("es-MX");
      const includes = value => normalize(value).includes(normalize(search));
      for (let current = 1; !signal.aborted; current++) {
        const result = await readPage(current);
        matches.push(...result.rows.filter(product => (category == null ||
          quoteCategories(product).some(row => String(row.id) === String(category))) &&
          (!search || field === "all" || includes(product[field]) || product.variants?.some(variant => includes(variant[field])))));
        if (current >= result.lastPage || !result.rows.length) break;
      }
      return { rows: matches.slice((page - 1) * 12, page * 12), lastPage: Math.max(1, Math.ceil(matches.length / 12)) };
    },
    async categories(posId, signal) {
      const { data } = await client.get("categories/by-pos", { params: { mode: "flat", pos_location_id: posId }, signal });
      return readCollection(data, "categories").rows;
    },
    async conversionPreview(id, signal) {
      const { data } = await client.get(`${path}/${id}/conversion-preview`, { signal });
      return readRecord(data, "preview");
    },
    async convert(id, payments, signal) {
      const { data } = await client.post(`${path}/${id}/convert`, { payments }, { signal });
      return readRecord(data);
    },
    async clients(search, signal) {
      const { data } = await client.get(path + "/clients", { params: { search }, signal });
      return readCollection(data, "clients").rows;
    },
    async sendWhatsApp(id, phone, signal) {
      const { data } = await client.post(`${path}/${id}/send-whatsapp`, phone ? { phone } : {}, { signal });
      return readRecord(data);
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
