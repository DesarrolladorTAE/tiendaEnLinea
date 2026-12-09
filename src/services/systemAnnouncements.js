import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import axiosSuperadmin from "../config/axiosSuperadmin";

dayjs.extend(utc);
dayjs.extend(timezone);

export const announcementZone = "America/Mexico_City";
const adminPath = "/admin/system-announcements";

export function announcementDate(value) {
  if (!value) return dayjs(NaN);
  try {
    return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
      ? dayjs(value).tz(announcementZone)
      : dayjs.tz(value, announcementZone);
  } catch {
    return dayjs(NaN);
  }
}

export async function getActiveAnnouncements(client, signal) {
  const { data } = await client.get("/system-announcements/active", {
    signal,
    __skipAuthRedirect: true,
    __skipSupportIncident: true,
    timeout: 15000,
  });
  return data.data;
}

export async function listAnnouncements(signal) {
  const { data } = await axiosSuperadmin.get(adminPath, { signal });
  const announcements = Array.isArray(data) ? data : data?.data;
  if (!Array.isArray(announcements)) throw new Error("La API no devolvió una lista de avisos.");
  return announcements;
}

export async function saveAnnouncement(id, announcement) {
  if (id == null) return axiosSuperadmin.post(adminPath, announcement);
  return axiosSuperadmin.put(`${adminPath}/${encodeURIComponent(id)}`, announcement);
}
