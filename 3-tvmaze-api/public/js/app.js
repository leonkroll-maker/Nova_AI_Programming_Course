// Entry point: hash router, search box, watchlist button handling.
import * as store from "./store.js";
import { shownShows, message, errorText } from "./render.js";
import * as search from "./views/search.js";
import * as show from "./views/show.js";
import * as schedule from "./views/schedule.js";
import * as watchlist from "./views/watchlist.js";
import * as stats from "./views/stats.js";

const view = document.getElementById("view");
const form = document.getElementById("search-form");
const input = document.getElementById("query");
const watchCount = document.getElementById("watch-count");

// Route table: first path segment -> view module. Params are the remaining segments.
const routes = { search, show, schedule, watchlist, stats };
let controller = null;

async function route() {
  controller?.abort();
  controller = new AbortController();
  const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
  const [name = "search", ...params] = location.hash.replace(/^#\/?/, "").split("/").map(safeDecode);
  const mod = routes[name] || search;
  const active = routes[name] ? name : "search";
  document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === active));
  try {
    await mod.render(view, params, controller.signal);
  } catch (err) {
    if (err.name === "AbortError") return; // a newer navigation replaced this one
    view.innerHTML = message(errorText(err), true);
  }
  window.scrollTo(0, 0);
}

function updateCount() {
  const n = store.count();
  watchCount.textContent = n ? `(${n})` : "";
}

function syncFavButtons(id) {
  const on = store.has(id);
  document.querySelectorAll(`[data-fav="${id}"]`).forEach((btn) => {
    btn.classList.toggle("on", on);
    if (btn.dataset.full) btn.textContent = on ? "♥ In watchlist" : "♡ Add to watchlist";
    else btn.textContent = on ? "♥" : "♡";
    btn.setAttribute("aria-pressed", String(on));
  });
}

// One delegated listener handles every heart button on every view.
document.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-fav]");
  if (!btn) return;
  const id = Number(btn.dataset.fav);
  const target = shownShows.get(id) || { id };
  store.toggle(target);
  syncFavButtons(id);
  if (location.hash.startsWith("#/watchlist")) route();
});

// Submit goes straight to the results; typing is debounced (TVmaze: 20 calls / 10 s).
let debounce;
form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(debounce);
  goSearch(input.value);
});
input.addEventListener("input", () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => goSearch(input.value), 300);
});

function goSearch(value) {
  const q = value.trim();
  if (q.length < 2) return;
  const target = `#/search/${encodeURIComponent(q)}`;
  if (location.hash === target) route(); else location.hash = target;
}

// Keyboard shortcut: "/" focuses the search box.
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !/input|select|textarea/i.test(event.target.tagName)) {
    event.preventDefault();
    input.focus();
  }
});

store.onChange(updateCount);
window.addEventListener("hashchange", route);
updateCount();
route();
