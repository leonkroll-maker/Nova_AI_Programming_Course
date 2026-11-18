import { getSchedule, getWebSchedule } from "../api.js";
import { groupByAirtime, episodeCode } from "../mappers.mjs";
import { escapeHtml, skeletons, message } from "../render.js";

const COUNTRIES = { US: "United States", GB: "United Kingdom", DE: "Germany", CA: "Canada", AU: "Australia", FR: "France", ES: "Spain", IT: "Italy", NL: "Netherlands", SE: "Sweden", JP: "Japan", BR: "Brazil" };
const pad = (n) => String(n).padStart(2, "0");
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export async function render(el, [country = "US", date = isoDate(new Date()), kind = "tv"], signal) {
  if (!COUNTRIES[country] || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    el.innerHTML = message("Invalid schedule parameters.", true);
    return;
  }
  const web = kind === "web";
  el.innerHTML = `
    <div class="toolbar">
      <select id="sc-country" aria-label="Country">${Object.entries(COUNTRIES).map(([c, n]) => `<option value="${c}" ${c === country ? "selected" : ""}>${n}</option>`).join("")}</select>
      <input type="date" id="sc-date" value="${date}" aria-label="Date">
      <select id="sc-kind" aria-label="Type"><option value="tv" ${web ? "" : "selected"}>TV broadcast</option><option value="web" ${web ? "selected" : ""}>Streaming</option></select>
      <input type="search" id="sc-filter" placeholder="Filter by show or network" aria-label="Filter">
    </div>
    <div id="sc-body">${skeletons(3)}</div>`;

  const go = () => {
    const c = el.querySelector("#sc-country").value;
    const d = el.querySelector("#sc-date").value;
    const k = el.querySelector("#sc-kind").value;
    if (d) location.hash = `#/schedule/${c}/${d}/${k}`;
  };
  ["#sc-country", "#sc-date", "#sc-kind"].forEach((s) => el.querySelector(s).addEventListener("change", go));

  const entries = await (web ? getWebSchedule : getSchedule)(country, date, { signal });
  const body = el.querySelector("#sc-body");
  const filter = el.querySelector("#sc-filter");

  const draw = () => {
    const q = filter.value.trim().toLowerCase();
    const shown = entries.filter((e) => {
      const s = e.show || e._embedded?.show;
      return s && (!q || `${s.name} ${s.network?.name || ""} ${s.webChannel?.name || ""}`.toLowerCase().includes(q));
    });
    if (!shown.length) {
      body.innerHTML = message(entries.length ? "No entries match the filter." : "Nothing scheduled for this day.");
      return;
    }
    const now = new Date();
    const nowTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const today = date === isoDate(now);
    let nowDrawn = !today;
    const rows = groupByAirtime(shown).map(({ time, items }) => {
      let marker = "";
      if (!nowDrawn && time && time > nowTime) {
        marker = `<div class="now-line">NOW ${nowTime}</div>`;
        nowDrawn = true;
      }
      const cards = items.map((e) => {
        const s = e.show || e._embedded.show;
        const channel = s.network?.name || s.webChannel?.name || "";
        return `<a class="epg-item" href="#/show/${Number(s.id)}">
          <strong>${escapeHtml(s.name)}</strong>
          <div class="sub">${escapeHtml(episodeCode(e))} · ${escapeHtml(e.name)}</div>
          <div class="sub">${escapeHtml([channel, e.runtime ? `${e.runtime} min` : ""].filter(Boolean).join(" · "))}</div>
        </a>`;
      }).join("");
      return `${marker}<div class="epg-row"><div class="epg-time">${escapeHtml(time || "TBA")}</div><div class="epg-items">${cards}</div></div>`;
    });
    body.innerHTML = `<p class="meta">${shown.length} episode${shown.length === 1 ? "" : "s"} · ${escapeHtml(COUNTRIES[country])} · ${escapeHtml(date)}</p><div class="epg">${rows.join("")}</div>`;
  };
  filter.addEventListener("input", draw);
  draw();
}
