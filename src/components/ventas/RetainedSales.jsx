import { useEffect, useState } from "react";
import posClient from "../../config/axiosClientPOS";
import { uniqueSales } from "../../utils/posSaleInfo";

export function useTerminalSales({ terminalId, branch, period, revision }) {
  const [sales, setSales] = useState(null);
  const scope = [terminalId, branch, period].join("-");
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    setSales(null);
    if (!terminalId || !branch || !period) return undefined;
    posClient.get("/pos/facturacion/ventas", {
      params: { pos_location_id: terminalId, month: period },
      signal: controller.signal,
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!Array.isArray(data?.data)) throw new Error();
      setSales({ scope, rows: uniqueSales(data.data).filter(sale =>
        (sale.branch_id == null || Number(sale.branch_id) === Number(branch)) &&
        (sale.pos_location_id == null || Number(sale.pos_location_id) === Number(terminalId))
      ) });
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [terminalId, branch, period, revision, scope]);
  return { rows: sales?.scope === scope ? sales.rows : null, error };
}
