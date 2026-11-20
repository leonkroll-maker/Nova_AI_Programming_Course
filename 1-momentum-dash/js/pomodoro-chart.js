// Inline-SVG weekly charts: focus minutes per day and focus rating by time of day.

import { dateKey } from "./dates.js";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function barChart(sessions) {
  const W = 200, H = 60, LABEL_H = 14;
  const days = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    days.push({ key: dateKey(d), label: DAY_NAMES[d.getDay()], minutes: 0 });
  }
  for (const s of sessions) {
    const day = days.find((d) => d.key === dateKey(new Date(s.startedAt)));
    if (day) day.minutes += s.durationMs / 60000;
  }
  const max = Math.max(1, ...days.map((d) => d.minutes));
  const barWidth = W / 7 - 4;
  const parts = days.map((d, i) => {
    const x = i * (W / 7) + 2;
    const h = (d.minutes / max) * (H - LABEL_H);
    const y = H - h - LABEL_H;
    return (
      `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barWidth.toFixed(2)}" height="${h.toFixed(2)}" rx="2" fill="rgba(255,255,255,0.7)"></rect>` +
      `<text x="${(x + barWidth / 2).toFixed(2)}" y="58" font-size="7" text-anchor="middle" fill="rgba(255,255,255,0.6)">${d.label}</text>`
    );
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Focus minutes per day">${parts.join("")}</svg>`;
}

function ratingStrip(sessions) {
  const W = 200, H = 34;
  const buckets = [
    { label: "Morning", sum: 0, n: 0 },
    { label: "Afternoon", sum: 0, n: 0 },
    { label: "Evening", sum: 0, n: 0 },
  ];
  for (const s of sessions) {
    if (typeof s.rating !== "number") continue;
    const h = new Date(s.startedAt).getHours();
    const b = buckets[h < 12 ? 0 : h < 18 ? 1 : 2];
    b.sum += s.rating;
    b.n += 1;
  }
  const parts = buckets.map((b, i) => {
    const avg = b.n ? b.sum / b.n : 0;
    const cx = (W / 3) * i + W / 6;
    const r = avg ? 4 + avg * 1.6 : 3;
    const opacity = avg ? 0.4 + avg / 10 : 0.15;
    return (
      `<circle cx="${cx.toFixed(2)}" cy="14" r="${r.toFixed(2)}" fill="rgba(255,255,255,${opacity.toFixed(2)})"></circle>` +
      `<text x="${cx.toFixed(2)}" y="30" font-size="7" text-anchor="middle" fill="rgba(255,255,255,0.6)">${b.label}</text>`
    );
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average focus rating by time of day">${parts.join("")}</svg>`;
}

export function renderWeeklyChart(container, sessions) {
  const list = sessions || [];
  container.innerHTML = barChart(list) + ratingStrip(list);
}
