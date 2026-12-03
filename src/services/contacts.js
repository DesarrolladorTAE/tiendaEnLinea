import axios from "../axiosConfig";

const integer = (value, fallback) => {
  const parsed = Number(value);
  return value != null && Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
};

export function readContactPage(payload, page, perPage) {
  const body = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
  const items = Array.isArray(body) ? body : body?.data ?? body?.contacts ?? body?.items;
  if (!Array.isArray(items)) throw new Error("No se recibió la lista de contactos.");
  const meta = body?.meta ?? body?.pagination ?? payload?.meta ?? payload?.pagination ?? body;
  const total = integer(meta?.total, null);
  const last = integer(meta?.last_page ?? meta?.total_pages, null);
  const current = integer(meta?.current_page ?? meta?.page, page) || page;
  const size = integer(meta?.per_page, perPage) || perPage;
  const paginated = total != null || last != null;
  const lastPage = Math.max(1, last ?? (total != null ? Math.ceil(total / size) : 1));
  return {
    items, paginated, current, lastPage, total,
    from: integer(meta?.from, (current - 1) * size + 1),
    to: integer(meta?.to, (current - 1) * size + items.length),
  };
}

async function fetchContacts({ page, perPage, query, signal }) {
  const { data } = await axios.get("/contacts", {
    params: { page, per_page: perPage, ...(query ? { q: query } : {}) },
    signal,
    viewLoading: false,
  });
  return readContactPage(data, page, perPage);
}

function matchingContacts(items, query) {
  const term = query.toLocaleLowerCase("es-MX");
  return items.filter(({ name, phone }) => String(name ?? "").toLocaleLowerCase("es-MX").includes(term) || String(phone ?? "").includes(term));
}

export async function getContactsPage({ page = 1, perPage = 10, query = "", signal } = {}) {
  const response = await fetchContacts({ page, perPage, query, signal });
  if (response.paginated) return response;

  const filtered = matchingContacts(response.items, query);
  const lastPage = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(page, lastPage);
  const offset = (current - 1) * perPage;
  return {
    items: filtered.slice(offset, offset + perPage),
    current, lastPage, total: filtered.length,
    from: offset + 1, to: Math.min(offset + perPage, filtered.length),
  };
}

export async function getAllContacts({ query = "", signal } = {}) {
  const perPage = 100;
  const first = await fetchContacts({ page: 1, perPage, query, signal });
  if (!first.paginated) return matchingContacts(first.items, query);
  const items = [...first.items];
  for (let page = 2; page <= first.lastPage; page += 1) {
    const result = await fetchContacts({ page, perPage, query, signal });
    if (result.current !== page || result.items.length === 0) break;
    items.push(...result.items);
  }
  return items;
}
