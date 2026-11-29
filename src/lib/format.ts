export function formatRupiah(amount: number): string {
  return (
    "Rp " +
    new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 0,
    }).format(amount)
  );
}

/**
 * Normalize Indonesian phone number to 628xxx format
 */
export function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1);
  }
  if (digits.startsWith("8")) {
    return "62" + digits;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  return digits;
}

export function isValidIndonesianPhone(raw: string): boolean {
  const normalized = normalizeIndonesianPhone(raw);
  return /^628\d{7,12}$/.test(normalized);
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  let local = digits;
  if (digits.startsWith("62")) {
    local = "0" + digits.slice(2);
  }
  if (local.length >= 10) {
    return `${local.slice(0, 4)}-${local.slice(4, 8)}-${local.slice(8)}`;
  }
  return local;
}

export function getWaMeUrl(phone: string, text?: string): string {
  const normalized = normalizeIndonesianPhone(phone);
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * Get YYYY-MM-DD date string in WITA (Asia/Makassar, UTC+8)
 */
export function getWitaDateString(offsetDays = 0): string {
  const now = new Date();
  const witaMs = now.getTime() + 8 * 60 * 60 * 1000;
  const wita = new Date(witaMs);
  wita.setUTCDate(wita.getUTCDate() + offsetDays);
  return wita.toISOString().slice(0, 10);
}

export function formatIndonesianDate(
  dateStr: string,
  includeWeekday = true
): string {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d, 4, 0, 0));
  return new Intl.DateTimeFormat("id-ID", {
    weekday: includeWeekday ? "long" : undefined,
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Makassar",
  }).format(date);
}

export function isTomorrowWita(dateStr: string): boolean {
  return dateStr === getWitaDateString(1);
}

export function isTodayWita(dateStr: string): boolean {
  return dateStr === getWitaDateString(0);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

