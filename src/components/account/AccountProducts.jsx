import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useSelector, useStore } from "react-redux";
import axios from "../../axiosConfig";
import useRealtimeUserData from "../../hooks/useRealtimeUserData";

const Context = createContext(null);
const empty = { ids: [], products: [], limit: 4, loaded: false, busy: false, error: "" };
const initial = { favoritos: empty, comparaciones: empty };
export const useAccountProducts = () => useContext(Context);

export function AccountProductsProvider({ children }) {
  const { user, token, sessionLoaded, isAuthenticated } = useSelector((state) => state.user);
  const store = useStore();
  const accountId = user?.id;
  const accountToken = sessionLoaded && isAuthenticated && accountId != null &&
    token !== localStorage.getItem("POS_TOKEN") ? token : null;
  const session = useMemo(() => ({ pending: new Set() }), [accountToken, accountId]);
  const [snapshot, setSnapshot] = useState(null);
  const lists = snapshot?.session === session ? snapshot.lists : initial;
  useRealtimeUserData(accountId, accountToken);

  async function request(list, ...requests) {
    const signal = session.controller?.signal;
    const active = () => signal && !signal.aborted && store.getState().user.token === accountToken &&
      store.getState().user.user?.id === accountId;
    if (!accountToken || !active() || session.pending.has(list)) return;

    const update = (changes) => {
      if (!active()) return;
      setSnapshot((previous) => {
        const current = previous?.session === session ? previous.lists : initial;
        return { session, lists: { ...current, [list]: { ...current[list], ...changes } } };
      });
    };

    session.pending.add(list);
    update({ busy: true, error: "" });
    try {
      for (const params of requests) {
        const { data } = await axios.request({ signal, viewLoading: false, ...params });
        if (!Array.isArray(data.product_ids) || !Array.isArray(data.productos)) {
          throw new Error("Respuesta de lista incompleta.");
        }
        const ids = data.product_ids.map(String);
        const byId = new Map(data.productos.map((product) => [String(product.id), product]));
        update({
          ids,
          products: ids.map((id) => byId.get(id) ?? { id, disponible: false }),
          limit: data.limite ?? empty.limit,
          loaded: true,
        });
      }
    } catch (error) {
      update({ error: error.response?.data?.message || "No se pudo actualizar la lista. Inténtalo de nuevo." });
    } finally {
      if (active()) session.pending.delete(list);
      update({ busy: false });
    }
  }

  const reload = (list) => request(list, { method: "get", url: "/" + list });

  useEffect(() => {
    if (!accountToken) return;
    const controller = new AbortController();
    session.controller = controller;
    session.pending.clear();
    reload("favoritos");
    reload("comparaciones");
    return () => controller.abort();
  }, [session]);

  function toggleFavorite(id) {
    const { loaded, ids } = lists.favoritos;
    if (!loaded) return;
    return request("favoritos", {
      method: ids.includes(id) ? "delete" : "put",
      url: "/favoritos/" + encodeURIComponent(id),
    });
  }

  function clearFavorites() {
    return request("favoritos", ...lists.favoritos.ids.map((id) => ({
      method: "delete",
      url: "/favoritos/" + encodeURIComponent(id),
    })));
  }

  function toggleComparison(id) {
    const { loaded, ids, limit } = lists.comparaciones;
    if (!loaded) return;
    const removing = ids.includes(id);
    if (!removing && ids.length >= limit) return;
    return request("comparaciones", {
      method: "put",
      url: "/comparaciones",
      data: { product_ids: removing ? ids.filter((item) => item !== id) : [...ids, id] },
    });
  }

  return (
    <Context.Provider value={{ ...lists, enabled: Boolean(accountToken), reload, toggleFavorite, toggleComparison, clearFavorites }}>
      {children}
    </Context.Provider>
  );
}
