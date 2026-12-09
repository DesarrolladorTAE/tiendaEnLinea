import React, { useCallback, useEffect, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import { alpha } from "@mui/material/styles";
import { announcementDate, getActiveAnnouncements } from "../services/systemAnnouncements";

const defaultInterval = 10 * 60_000;
const maxTimeout = 2_147_483_647;
const severityColors = { info: "info", warning: "warning", error: "error" };
const acknowledgementsBySession = new Map();

function repeatInterval(announcement) {
  const minutes = Number(announcement.repeat_every_minutes);
  if (announcement.repeat_every_minutes === 0 || announcement.repeat_every_minutes === "0") return Infinity;
  return minutes > 0 && Number.isFinite(minutes) ? minutes * 60_000 : defaultInterval;
}

function AnnouncementDialog({ entry, dismiss }) {
  const { key, announcement, next } = entry;
  const color = severityColors[announcement.severity] || "info";

  return (
    <Dialog open fullWidth maxWidth="xs" disableEscapeKeyDown
      aria-labelledby="system-announcement-title"
      aria-describedby="system-announcement-message"
      slotProps={{
        backdrop: { sx: { bgcolor: "rgba(15, 23, 42, 0.66)", backdropFilter: "blur(4px)" } },
        paper: {
          sx: {
            m: 2, width: "calc(100% - 32px)", maxHeight: "calc(100% - 32px)",
            borderRadius: 4, borderTop: 5, borderColor: `${color}.main`,
          },
        },
      }}>
      <DialogTitle id="system-announcement-title" sx={{
        px: { xs: 2.5, sm: 4 }, pt: { xs: 3, sm: 4 }, pb: 1,
        textAlign: "center", fontWeight: 800, fontSize: { xs: "1.45rem", sm: "1.75rem" },
        lineHeight: 1.2, overflowWrap: "anywhere",
      }}>
        {announcement.title || "Aviso del sistema"}
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 2.5, sm: 4 }, pb: 2, textAlign: "center" }}>
        <Typography id="system-announcement-message" sx={{
          fontSize: { xs: "1.125rem", sm: "1.25rem" }, lineHeight: 1.5,
          whiteSpace: "pre-wrap", overflowWrap: "anywhere",
        }}>
          {announcement.message}
        </Typography>
        <Box aria-hidden="true" sx={{
          mx: "auto", mt: 2.5, width: { xs: 76, sm: 88 }, height: { xs: 76, sm: 88 },
          display: "grid", placeItems: "center", borderRadius: "50%",
          bgcolor: (theme) => alpha(theme.palette[color].main, 0.14),
          color: (theme) => theme.palette[color][theme.palette.mode === "dark" ? "light" : "dark"],
        }}>
          <CampaignRoundedIcon sx={{ fontSize: { xs: 46, sm: 54 } }} />
        </Box>
        {announcement.service_is_paused && (
          <Typography role="status" variant="body2" sx={{ mt: 1.5, fontWeight: 700 }}>
            Servicio en pausa según el horario anunciado
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2.5, sm: 4 }, pb: { xs: 2.5, sm: 3 }, pt: 0 }}>
        <Button autoFocus fullWidth variant="contained" size="large"
          onClick={() => dismiss(key, next)}
          sx={{ minHeight: 48, borderRadius: 2, fontWeight: 700, textTransform: "none" }}>
          Enterado
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function ActiveSystemAnnouncements({ client, tokenKey, storage = window.localStorage }) {
  const [announcements, setAnnouncements] = useState([]);
  const dismiss = useCallback((key, next) => {
    if (next === Infinity) {
      const session = acknowledgementsBySession.get(tokenKey);
      if (session?.token === storage.getItem(tokenKey)) session.acknowledged.add(key);
    }
    setAnnouncements((current) => current.map((entry) =>
      entry.key === key && entry.next === next ? { ...entry, dismissed: next } : entry
    ));
  }, [storage, tokenKey]);

  useEffect(() => {
    const token = storage.getItem(tokenKey);
    setAnnouncements([]);
    if (!token) return;
    let session = acknowledgementsBySession.get(tokenKey);
    if (session?.token !== token) {
      session = { token, acknowledged: new Set() };
      acknowledgementsBySession.set(tokenKey, session);
    }

    const controller = new AbortController();
    let refreshTimer;
    let expirationTimer;
    let schedule = new Map();

    const removeExpired = () => {
      const now = Date.now();
      for (const [key, entry] of schedule) {
        if (entry.expires <= now) schedule.delete(key);
      }
      const unexpired = new Set(schedule.keys());
      setAnnouncements((current) => current.filter(({ key }) => unexpired.has(key)));
      const nextExpiration = Math.min(...Array.from(schedule.values(), ({ expires }) => expires));
      if (Number.isFinite(nextExpiration)) {
        expirationTimer = window.setTimeout(removeExpired, Math.min(maxTimeout, Math.max(0, nextExpiration - now)));
      }
    };

    const stop = () => {
      controller.abort();
      window.clearTimeout(refreshTimer);
      window.clearTimeout(expirationTimer);
    };

    const checkSession = () => {
      if (storage.getItem(tokenKey) === token) return true;
      if (acknowledgementsBySession.get(tokenKey) === session) acknowledgementsBySession.delete(tokenKey);
      stop();
      setAnnouncements([]);
      return false;
    };

    const refresh = async () => {
      if (!checkSession()) return;
      let delay = defaultInterval;
      try {
        const active = await getActiveAnnouncements(client, controller.signal);
        if (controller.signal.aborted || !checkSession()) return;

        const now = Date.now();
        const nextSchedule = new Map();
        const visible = [];
        for (const announcement of active) {
          const key = announcement.id ?? JSON.stringify([
            announcement.message, announcement.starts_at, announcement.ends_at,
          ]);
          const expires = announcementDate(announcement.ends_at).valueOf() || Infinity;
          if (expires <= now) continue;
          const interval = repeatInterval(announcement);
          const previous = schedule.get(key);
          const next = previous?.interval === interval && previous.next > now
            ? previous.next : now + interval;
          nextSchedule.set(key, { interval, next, expires });
          visible.push({ key, announcement, next });
        }
        schedule = nextSchedule;
        setAnnouncements((current) => {
          const dismissed = new Map(current.map((entry) => [entry.key, entry.dismissed]));
          return visible.map((entry) => {
            const acknowledged = entry.next === Infinity
              ? session.acknowledged.has(entry.key)
              : dismissed.get(entry.key) === entry.next;
            return { ...entry, dismissed: acknowledged ? entry.next : null };
          });
        });
        window.clearTimeout(expirationTimer);
        removeExpired();
        const nextRefresh = Math.min(...visible.map(({ next }) => next - now));
        if (Number.isFinite(nextRefresh)) delay = nextRefresh;
      } catch (error) {
        if (controller.signal.aborted || !checkSession()) return;
        if ([401, 403].includes(error.response?.status)) {
          stop();
          setAnnouncements([]);
          return;
        }
        delay = Math.min(defaultInterval, ...Array.from(schedule.values(), ({ interval }) => interval));
      }
      refreshTimer = window.setTimeout(refresh, Math.min(maxTimeout, delay));
    };

    const onStorage = (event) => {
      if (event.storageArea === storage && (event.key === tokenKey || event.key === null)) checkSession();
    };
    window.addEventListener("storage", onStorage);
    void refresh();
    return () => {
      stop();
      window.removeEventListener("storage", onStorage);
    };
  }, [client, storage, tokenKey]);

  const visible = announcements.find(({ dismissed }) => !dismissed);
  return visible ? <AnnouncementDialog key={visible.key} entry={visible} dismiss={dismiss} /> : null;
}
