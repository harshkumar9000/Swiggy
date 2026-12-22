const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatLocalTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return timeFormatter.format(date);
}

export function formatTimeWindow(startIso, endIso) {
  return `${formatLocalTime(startIso)} – ${formatLocalTime(endIso)}`;
}

export function formatDateTimeShort(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isSameDay) {
    return `Today, ${timeFormatter.format(date)}`;
  }
  return dateTimeFormatter.format(date);
}

export function getRemainingMs(endIso, nowMs = Date.now()) {
  if (!endIso) return 0;
  const endMs = new Date(endIso).getTime();
  if (Number.isNaN(endMs)) return 0;
  return Math.max(0, endMs - nowMs);
}

export function formatCountdown(endIso, nowMs = Date.now()) {
  const remaining = getRemainingMs(endIso, nowMs);
  if (remaining <= 0) return 'Ended';
  const totalSeconds = Math.floor(remaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

export function isEndingSoon(endIso, nowMs = Date.now(), thresholdMinutes = 45) {
  const remaining = getRemainingMs(endIso, nowMs);
  return remaining > 0 && remaining <= thresholdMinutes * 60 * 1000;
}

/**
 * Formats an ISO string into a local `YYYY-MM-DDTHH:mm` value for datetime-local inputs.
 */
export function toDateTimeLocalValue(dateOrIso) {
  const date = dateOrIso instanceof Date ? dateOrIso : new Date(dateOrIso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function minutesFromNowIso(minutes, baseMs = Date.now()) {
  return new Date(baseMs + minutes * 60 * 1000).toISOString();
}
