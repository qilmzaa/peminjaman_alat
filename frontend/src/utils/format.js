function pad(value) {
  return String(value).padStart(2, '0');
}

function parseDateParts(value) {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

export function toDateOnly(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function formatTanggal(value) {
  const parts = parseDateParts(value);
  if (!parts) return '-';
  return `${pad(parts.day)}/${pad(parts.month)}/${parts.year}`;
}

export function formatTanggalWaktu(value) {
  if (!value) return '-';
  const date = formatTanggal(value);
  const timeMatch = String(value).match(/[T ](\d{2}):(\d{2})/);
  if (!timeMatch) return date;
  return `${date} ${timeMatch[1]}:${timeMatch[2]}`;
}

export function formatRupiah(value) {
  const number = Number(value || 0);
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(number))}`;
}

export function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(Number(value || 0));
}

export function todayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDaysISO(value, days) {
  const parts = parseDateParts(value);
  if (!parts) return todayISO();
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  date.setUTCDate(date.getUTCDate() + Number(days || 0));
  return date.toISOString().slice(0, 10);
}

export function diffDays(from, to) {
  const a = parseDateParts(from);
  const b = parseDateParts(to);
  if (!a || !b) return 0;
  const first = Date.UTC(a.year, a.month - 1, a.day);
  const second = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((second - first) / 86400000);
}

export function isOverdue(rencana, status) {
  if (status !== 'disetujui') return false;
  const rencanaDate = toDateOnly(rencana);
  return Boolean(rencanaDate) && rencanaDate < todayISO();
}

export function getInitials(name) {
  if (!name) return '?';
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

// Barcode per unit dibuat di web: ALT-001 -> ALT-001-1, ALT-001-2, ...
export function unitBarcode(base, unit) {
  const prefix = base || 'UNIT';
  return `${prefix}-${Number(unit) || 1}`;
}

export function formatHari(value) {
  const days = Number(value || 0);
  if (days <= 0) return 'Tidak terlambat';
  return `${days} hari`;
}
