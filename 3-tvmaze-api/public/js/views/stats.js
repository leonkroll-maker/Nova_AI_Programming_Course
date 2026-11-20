import { getEpisodes } from "../api.js";
import * as store from "../store.js";
import { seasonAverages, episodeRatings, distribution } from "../mappers.mjs";
import { escapeHtml, message } from "../render.js";

const CHART_JS = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js";
const CHART_JS_SRI = "sha512-CQBWl4fJHWbryGE+Pc7UAxWMUMNMWzWxF4SQo9CgkJIN1kx6djDQZjh3Y8SZ1d+6I+1zze6Z7kHXO7q3UyZAWw=="; // Subresource Integrity: the browser rejects a modified file
const PALETTE = ["#3CE5B4", "#F5C518", "#FF4757", "#F5A623", "#6C8CFF", "#C77DFF", "#4CC9F0", "#9BA3B8"];
let chartLib;
let charts = [];

function loadChartJs() {
  chartLib ||= new Promise((resolve, reject) => {
    if (window.Chart) return resolve(window.Chart);
    const s = Object.assign(document.createElement("script"), { src: CHART_JS, integrity: CHART_JS_SRI, crossOrigin: "anonymous" });
    s.onload = () => resolve(window.Chart);
    s.onerror = () => { chartLib = null; reject(new Error("Could not load Chart.js (offline?)")); };
    document.head.appendChild(s);
  });
  return chartLib;
}

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export async function render(el, [showId], signal) {
  charts.forEach((c) => c.destroy());
  charts = [];
  const shows = store.list();
  const selected = showId && /^\d+$/.test(showId) ? Number(showId) : shows[0]?.id;

  const options = shows.map((s) => `<option value="${s.id}" ${s.id === selected ? "selected" : ""}>${escapeHtml(s.name)}</option>`).join("");
  el.innerHTML = `
    <h2 class="section" style="margin-top:0">Ratings &amp; statistics</h2>
    <div class="toolbar">${shows.length ? `<select id="st-show" aria-label="Show">${options}</select>` : ""}</div>
    <div class="charts">
      <div class="chart-box wide"><h3>Episode ratings</h3><div id="ep-wrap">${selected ? `<canvas id="c-ep"></canvas>` : message("Add shows to your watchlist, or open a show and click “Ratings chart”.")}</div></div>
      <div class="chart-box"><h3>Season averages</h3><div id="se-wrap"><canvas id="c-season"></canvas></div></div>
      <div class="chart-box"><h3>Watchlist: genres</h3><div id="g-wrap">${shows.length ? `<canvas id="c-genre"></canvas>` : message("Watchlist is empty.")}</div></div>
      <div class="chart-box"><h3>Watchlist: status</h3><div id="s-wrap">${shows.length ? `<canvas id="c-status"></canvas>` : message("Watchlist is empty.")}</div></div>
    </div>`;
  el.querySelector("#st-show")?.addEventListener("change", (e) => { location.hash = `#/stats/${e.target.value}`; });

  const Chart = await loadChartJs();
  if (signal.aborted) return;
  Chart.defaults.color = css("--text-secondary");
  Chart.defaults.borderColor = "rgba(255,255,255,0.08)";
  const make = (id, config) => {
    const canvas = el.querySelector(id);
    if (canvas) charts.push(new Chart(canvas, config));
  };

  if (selected) {
    const episodes = await getEpisodes(selected, { signal });
    if (signal.aborted) return;
    const eps = episodeRatings(episodes);
    const seasons = seasonAverages(episodes);
    if (!eps.some((e) => e.rating != null)) {
      el.querySelector("#ep-wrap").innerHTML = message("No episode ratings available for this show.");
      el.querySelector("#se-wrap").innerHTML = message("No episode ratings available for this show.");
    } else {
      make("#c-ep", {
        type: "bar",
        data: { labels: eps.map((e) => e.label), datasets: [{ label: "Rating", data: eps.map((e) => e.rating), backgroundColor: css("--accent-primary") }] },
        options: { scales: { y: { min: 0, max: 10 } }, plugins: { legend: { display: false } } },
      });
      make("#c-season", {
        type: "line",
        data: { labels: seasons.map((s) => `S${s.season}`), datasets: [{ label: "Average", data: seasons.map((s) => s.avg), borderColor: css("--accent-rating"), backgroundColor: css("--accent-rating"), tension: 0.25 }] },
        options: { scales: { y: { min: 0, max: 10 } }, plugins: { legend: { display: false } } },
      });
    }
  } else {
    el.querySelector("#se-wrap").innerHTML = message("Pick a show first.");
  }

  const pie = (id, rows) => make(id, {
    type: "doughnut",
    data: { labels: rows.map((r) => r.label), datasets: [{ data: rows.map((r) => r.count), backgroundColor: rows.map((_, i) => PALETTE[i % PALETTE.length]), borderWidth: 0 }] },
    options: { plugins: { legend: { position: "right" } } },
  });
  pie("#c-genre", distribution(shows, (s) => s.genres));
  pie("#c-status", distribution(shows, (s) => s.status || "Unknown"));
}
