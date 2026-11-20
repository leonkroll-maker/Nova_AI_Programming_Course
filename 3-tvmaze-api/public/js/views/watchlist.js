import * as store from "../store.js";
import { renderCard, message } from "../render.js";

export async function render(el) {
  const shows = store.list();
  const tools = `
    <div class="toolbar">
      <button class="ghost small" id="wl-export" ${shows.length ? "" : "disabled"}>Export JSON</button>
      <button class="ghost small" id="wl-import">Import JSON</button>
      <input type="file" id="wl-file" accept="application/json" hidden>
      <span id="wl-msg" class="meta" role="status"></span>
    </div>`;
  const body = shows.length
    ? `<div class="grid">${shows.map((s) => renderCard(s, { watched: true })).join("")}</div>`
    : message("Your watchlist is empty. Press the heart on any show to add it.");
  el.innerHTML = `<h2 class="section" style="margin-top:0">Watchlist (${shows.length})</h2>${tools}${body}`;

  const note = (text, bad = false) => {
    const msg = el.querySelector("#wl-msg");
    msg.textContent = text;
    msg.style.color = bad ? "var(--accent-live)" : "var(--accent-primary)";
  };

  el.querySelector("#wl-export").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([store.exportJson()], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "tvmaze-watchlist.json" });
    a.click();
    URL.revokeObjectURL(url);
  });
  const file = el.querySelector("#wl-file");
  el.querySelector("#wl-import").addEventListener("click", () => file.click());
  file.addEventListener("change", async () => {
    try {
      store.importJson(await file.files[0].text());
      await render(el);
    } catch (err) {
      note(`Import failed: ${err.message}`, true);
    }
  });
}
