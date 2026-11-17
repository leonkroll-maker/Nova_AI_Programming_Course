// Local-date helpers shared by the new tab page and the daily goal widget.

export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function startOfDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Whole local days since 1970-01-01 (used to rotate the daily quote).
export function localDayNumber(date = new Date()) {
  return Math.floor(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000
  );
}

// Hours since the epoch in local time (changes at every full local hour).
export function localHourNumber(date = new Date()) {
  return localDayNumber(date) * 24 + date.getHours();
}

// Deterministic quote rotation: the same hour always yields the same quote.
export function quoteIndex(date, length) {
  return localHourNumber(date) % length;
}
