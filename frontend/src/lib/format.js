const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function toDate(value) {
  if (value instanceof Date) return value;
  if (!value) return null;
  const parsed = new Date(String(value).length <= 10 ? `${value}T00:00:00` : String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value) {
  const date = toDate(value);
  return date ? DATE_FORMAT.format(date) : asText(value);
}

export function formatDateTime(value) {
  const date = toDate(value);
  return date ? DATE_TIME_FORMAT.format(date) : asText(value);
}

export function today() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function daysUntil(value) {
  const date = toDate(value);
  if (!date) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - start.getTime()) / 86400000);
}

/** "Today", "In 3 days", "5 days ago" — used for examination schedules. */
export function relativeLabel(value) {
  const days = daysUntil(value);
  if (days === null) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1) return `In ${days} days`;
  if (days === -1) return 'Yesterday';
  return `${Math.abs(days)} days ago`;
}

export function initials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '—';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

export function asText(value) {
  return value === undefined || value === null || value === '' ? '—' : String(value);
}

export function percent(part, total) {
  const p = Number(part) || 0;
  const t = Number(total) || 0;
  if (!t) return 0;
  return Math.min(100, Math.max(0, Math.round((p / t) * 100)));
}

export function plural(count, single, many) {
  const n = Number(count) || 0;
  return `${n} ${n === 1 ? single : many || `${single}s`}`;
}