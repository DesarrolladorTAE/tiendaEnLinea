import { useEffect } from "react";
import { useDispatch, useStore } from "react-redux";
import axios from "../axiosConfig";
import { applyDashboardFinances, setNotificaciones } from "../store/slices/userSlice";

const { VITE_REVERB_HOST, VITE_REVERB_PORT, VITE_REVERB_SCHEME, VITE_REVERB_APP_KEY } = import.meta.env;

export default function useRealtimeUserData(accountId, token) {
  const dispatch = useDispatch();
  const store = useStore();

  useEffect(() => {
    if (!token || accountId == null) return;

    const controller = new AbortController();
    const { signal } = controller;
    const versions = { finanzas: -1, notificaciones: -1 };
    const channelName = `dashboard.user.${accountId}`;
    const options = { signal, viewLoading: false };
    let echo;
    let reading = false;
    let readAgain = false;

    const active = () => !signal.aborted && store.getState().user.token === token;

    function apply(flow, version, data, fromEvent = false) {
      if (!active() || !Number.isSafeInteger(version) || version < 0) return;
      const previous = versions[flow];
      if (version < previous || (fromEvent && version === previous)) return;
      if (flow === "notificaciones" && !Array.isArray(data.notificaciones)) return;
      if (flow === "finanzas" && (data.saldo === undefined || data.ganancias === undefined)) return;

      versions[flow] = version;
      if (flow === "finanzas") dispatch(applyDashboardFinances(data));
      else dispatch(setNotificaciones(data.notificaciones));
      if (fromEvent && previous >= 0 && version > previous + 1) void readDashboard();
    }

    async function readDashboard() {
      if (!active()) return;
      if (reading) {
        readAgain = true;
        return;
      }
      reading = true;
      try {
        const { data } = await axios.get("/dashboard/mini", options);
        apply("finanzas", data.version?.finanzas, data);
        apply("notificaciones", data.version?.notificaciones, data);
      } catch (error) {
        if (active()) console.warn("No se pudo actualizar el dashboard.", error.message);
      } finally {
        reading = false;
        if (readAgain) {
          readAgain = false;
          void readDashboard();
        }
      }
    }

    async function connect() {
      const [{ default: Echo }, { default: Pusher }] = await Promise.all([
        import("laravel-echo"),
        import("pusher-js"),
      ]);
      if (!active()) return;

      const secure = VITE_REVERB_SCHEME !== "http";
      const port = Number(VITE_REVERB_PORT || (secure ? 443 : 80));
      echo = new Echo({
        broadcaster: "reverb",
        Pusher,
        key: VITE_REVERB_APP_KEY,
        wsHost: VITE_REVERB_HOST,
        wsPort: port,
        wssPort: port,
        forceTLS: secure,
        enabledTransports: ["ws", "wss"],
        withoutInterceptors: true,
        authorizer: (channel) => ({
          authorize(socketId, callback) {
            axios.post("/broadcasting/auth", {
              socket_id: socketId,
              channel_name: channel.name,
            }, options).then(
              ({ data }) => callback(null, data),
              (error) => callback(error, null),
            );
          },
        }),
      });

      echo.private(channelName)
        .listen(".dashboard.finanzas.actualizadas", (data) => apply("finanzas", data.version, data, true))
        .listen(".dashboard.notificaciones.actualizadas", (data) => apply("notificaciones", data.version, data, true))
        .subscribed(readDashboard)
        .error(() => {
          if (active()) console.warn("No se pudo suscribir al canal privado del dashboard.");
        });
    }

    void readDashboard();
    if (VITE_REVERB_HOST && VITE_REVERB_APP_KEY) {
      connect().catch((error) => {
        if (active()) console.warn("No se pudo iniciar Reverb.", error.message);
      });
    }

    return () => {
      controller.abort();
      echo?.leave(channelName);
      echo?.disconnect();
    };
  }, [accountId, token, dispatch, store]);
}
