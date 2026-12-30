export function mexicoPeriod(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "numeric",
  }).formatToParts(date);
  const { year, month, day } = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const current = year + "-" + month;
  const previous = new Date(Date.UTC(+year, +month - 2, 1)).toISOString().slice(0, 7);
  return { current, valid: period => period === current || (+day <= 3 && period === previous) };
}

export const paymentForms = new Map([
  ["01", "Efectivo"], ["03", "Transferencia"], ["04", "Tarjeta de crédito"], ["28", "Tarjeta de débito"],
]);

export function paymentGroups(selected) {
  const groups = new Map();
  for (const [id, { form, cents }] of selected) {
    if (!groups.has(form)) groups.set(form, { form, ids: [], cents: 0 });
    const group = groups.get(form);
    group.ids.push(id);
    group.cents += cents;
  }
  return groups;
}

export function invoiceBatches(groups) {
  return groups.flatMap(({ form, ids }) => {
    const batches = [];
    for (let i = 0; i < ids.length; i += 500) {
      batches.push({ form, ids: ids.slice(i, i + 500) });
    }
    return batches;
  });
}

export function selectSales(selected, rows, checked) {
  const next = new Map(selected);
  for (const row of rows) {
    const form = row.payment_form;
    if (!checked) next.delete(row.sale_id);
    else if (paymentForms.has(form) && !next.has(row.sale_id)) {
      next.set(row.sale_id, { form, cents: Math.round(Number(row.total_amount) * 100) });
    }
  }
  return next;
}
