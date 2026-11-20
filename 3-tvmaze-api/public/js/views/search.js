import { searchShows } from "../api.js";
import * as store from "../store.js";
import { renderCard, skeletons, message } from "../render.js";

export async function render(el, [query = ""], signal) {
  const input = document.getElementById("query");
  if (!query) {
    el.innerHTML = message("Type a show name to search (press / to focus the search box).");
    return;
  }
  if (document.activeElement !== input) input.value = query;
  el.innerHTML = skeletons();
  const shows = await searchShows(query, { signal });
  if (shows.length === 0) {
    el.innerHTML = message(`No shows found for "${query}".`);
    return;
  }
  el.innerHTML = `<div class="grid">${shows.map((s) => renderCard(s, { watched: store.has(s.id) })).join("")}</div>`;
}
