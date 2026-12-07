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
  const lastPage = Number(meta?.last_page ?? payload?.last_page ?? body?.last_page) || 1;
  const rawTotal = meta?.total ?? collection?.total ?? payload?.total ?? body?.total;
  const total = rawTotal != null && rawTotal !== "" && Number.isSafeInteger(Number(rawTotal)) && Number(rawTotal) >= 0
    ? Number(rawTotal)
    : lastPage === 1 ? rows.length : null;
  return { rows, lastPage, total };
}

const quoteDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit",
});

export function quoteDateKey(value) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "";
  const parts = Object.fromEntries(quoteDateFormat.formatToParts(date).map(({ type, value }) => [type, value]));
  return parts.year + "-" + parts.month + "-" + parts.day;
}

const quoteStatuses = {
  converted: "converted", convertida: "converted", paid: "converted",
  canceled: "cancelled", cancelled: "cancelled", cancelada: "cancelled",
  expired: "expired", vencida: "expired",
  active: "active", valid: "active", vigente: "active",
  issued: "issued", emitida: "issued",
};

export function quoteStatus(row, now = new Date()) {
  if (row.sale_id || row.converted_at) return "converted";
  const explicit = quoteStatuses[String(row.status ?? "").toLowerCase()];
  if (explicit && explicit !== "issued" && explicit !== "active") return explicit;
  const expiry = row.valid_until ?? row.expires_at;
  const end = quoteDateKey(expiry);
  if (end) {
    const expired = /^\d{4}-\d{2}-\d{2}$/.test(expiry)
      ? end < quoteDateKey(now)
      : new Date(expiry) < now;
    return expired ? "expired" : "active";
  }
  return explicit ?? "issued";
}

const normalizedCustomer = text => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-MX");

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
      return { rows: matches.slice((page - 1) * 12, page * 12), lastPage: Math.max(1, Math.ceil(matches.length / 12)), total: matches.length };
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
    async list(page, customer, month, status, signal) {
      const readPage = async pageNumber => {
        const { data } = await client.get(path, { params: { page: pageNumber }, signal });
        return readCollection(data, "quotes");
      };
      if (!customer && !month && !status) return readPage(page);
      const filtered = [];
      const name = normalizedCustomer(customer);
      const now = new Date();
      for (let current = 1; !signal.aborted; current++) {
        const result = await readPage(current);
        filtered.push(...result.rows.filter(row => (!name || normalizedCustomer(row.customer_name).includes(name)) &&
          (!month || quoteDateKey(row.issued_at ?? row.created_at).slice(0, 7) === month) &&
          (!status || quoteStatus(row, now) === status)));
        if (current >= result.lastPage || !result.rows.length) break;
      }
      return { rows: filtered.slice((page - 1) * 12, page * 12), lastPage: Math.max(1, Math.ceil(filtered.length / 12)) };
    },
    async issue(payload, signal) {
      const { data } = await client.post(path, payload, { signal });
      return readRecord(data, "quote");
    },
    async detail(id, signal) {
      const { data } = await client.get(`${path}/${id}`, { signal });
      return readRecord(data, "quote");
    },
    async download(quote, signal) {
      const { data } = await client.get(`${path}/${quote.id}/pdf`, { signal, responseType: "blob" });
      const folio = String(quote.folio || quote.number || "").trim().replace(/[^\p{L}\p{N}_-]/gu, "-");
      saveAs(data, `${folio || `cotizacion-${quote.id}`}.pdf`);
    },
    async settings(signal) {
      const { data } = await client.get(path + "/settings", { signal });
      return readRecord(data, "settings");
    },
    async quota(signal) {
      const { data } = await client.get(path + "/quota", { signal });
      const quota = readRecord(data, "quota");
      if (typeof quota?.plan !== "string" || typeof quota.unlimited !== "boolean" ||
        (!quota.unlimited && ![quota.limit, quota.used, quota.remaining].every(value => Number.isSafeInteger(value) && value >= 0))) {
        throw new Error("La API devolvió una disponibilidad inválida.");
      }
      return quota;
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
