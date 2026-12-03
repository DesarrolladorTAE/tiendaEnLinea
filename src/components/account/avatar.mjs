export const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
const formats = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxBytes = 5 * 1024 * 1024;

export function validateAvatar(file) {
  if (!file) return "Selecciona una imagen.";
  if (!(file.type ? formats.has(file.type) : /\.(jpe?g|png|webp)$/i.test(file.name))) {
    return "Selecciona una imagen JPG, PNG o WebP.";
  }
  if (file.size === 0 || file.size > maxBytes) return "La imagen debe pesar entre 1 byte y 5 MB.";
  return null;
}

// Undefined means the response omitted the field. Null means the avatar was removed.
export function readAvatar(payload) {
  const records = [payload, payload?.user, payload?.contact, payload?.profile, payload?.agent,
    payload?.data, payload?.data?.user, payload?.data?.contact, payload?.data?.profile, payload?.data?.agent];
  for (const item of records) {
    if (item?.avatar_url === null) return null;
    if (typeof item?.avatar_url === "string") return item.avatar_url.trim() || null;
  }
  return undefined;
}

export function avatarSrc(value, apiBase = import.meta.env?.VITE_API_URL || "https://telorecargo.com/api/") {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const origin = new URL("/", apiBase);
    const url = new URL(value, origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
