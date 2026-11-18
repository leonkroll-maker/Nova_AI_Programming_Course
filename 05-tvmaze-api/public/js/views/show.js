import { getShow, getWikipedia, getConfig, getOmdb, getTmdb } from "../api.js";
import * as store from "../store.js";
import { episodeCode, groupBySeason } from "../mappers.mjs";
import { escapeHtml, stripHtml, statusClass, safeUrl, skeletons, shownShows } from "../render.js";

let onWatchChange = null;
const fact = (label, value) => (value ? `<div class="fact"><b>${escapeHtml(label)}</b>${escapeHtml(String(value))}</div>` : "");

export async function render(el, [id], signal) {
  if (!/^\d+$/.test(id || "")) {
    el.innerHTML = `<p class="message error">Invalid show id.</p>`;
    return;
  }
  el.innerHTML = skeletons(2);
  const show = await getShow(id, { signal });
  shownShows.set(show.id, show);
  const episodes = show._embedded?.episodes || [];
  const cast = show._embedded?.cast || [];
  const image = safeUrl(show.image?.medium);
  const network = show.network?.name || show.webChannel?.name;
  const runtime = show.runtime || show.averageRuntime;
  const watched = store.has(show.id);
  const imdb = show.externals?.imdb;

  el.innerHTML = `
    <section class="hero">
      <div class="poster">${image ? `<img src="${image}" alt="Poster of ${escapeHtml(show.name)}">` : `<div class="no-image">${escapeHtml(show.name)}</div>`}</div>
      <div>
        <h1>${escapeHtml(show.name)}</h1>
        <div class="genres">
          <span class="badge status ${statusClass(show.status)}" style="position:static">${escapeHtml(show.status || "Unknown")}</span>
          ${(show.genres || []).map((g) => `<span>${escapeHtml(g)}</span>`).join("")}
        </div>
        <div class="actions">
          <button class="fav${watched ? " on" : ""}" style="position:static;width:auto;border-radius:8px;padding:6px 14px;font-size:.9rem" data-fav="${show.id}" data-full="1" aria-pressed="${watched}">${watched ? "♥ In watchlist" : "♡ Add to watchlist"}</button>
          ${safeUrl(show.url) ? `<a href="${safeUrl(show.url)}" target="_blank" rel="noopener">TVmaze ↗</a>` : ""}
          ${safeUrl(show.officialSite) ? `<a href="${safeUrl(show.officialSite)}" target="_blank" rel="noopener">Official site ↗</a>` : ""}
          ${imdb ? `<a href="https://www.imdb.com/title/${escapeHtml(imdb)}/" target="_blank" rel="noopener">IMDb ↗</a>` : ""}
          <a href="#/stats/${show.id}">Ratings chart</a>
        </div>
        <div class="facts">
          ${fact("Rating (TVmaze)", show.rating?.average ? `★ ${show.rating.average}` : "")}
          ${fact("Premiered", show.premiered)}
          ${fact("Ended", show.ended)}
          ${fact("Network", network)}
          ${fact("Runtime", runtime ? `${runtime} min` : "")}
          ${fact("Language", show.language)}
          ${fact("Country", show.network?.country?.name)}
          ${fact("Schedule", [(show.schedule?.days || []).join(", "), show.schedule?.time].filter(Boolean).join(" · "))}
          ${fact("Episodes", episodes.length || "")}
        </div>
        <p class="long-summary">${escapeHtml(stripHtml(show.summary)) || "No summary available."}</p>
      </div>
    </section>

    <h2 class="section">More about this show</h2>
    <div class="panels">
      <div class="panel" id="p-wiki"><h3>Wikipedia</h3><p class="muted">Loading…</p></div>
      <div class="panel" id="p-omdb"><h3>OMDb ratings</h3><p class="muted">Loading…</p></div>
      <div class="panel" id="p-tmdb"><h3>TMDB · trailer &amp; streaming</h3><p class="muted">Loading…</p></div>
    </div>

    <h2 class="section">Episodes</h2>
    <div id="episodes"></div>

    <h2 class="section">Cast</h2>
    <div class="cast" id="cast"></div>`;

  // Re-draw episodes when the watchlist changes (checkboxes are enabled only for tracked shows).
  if (onWatchChange) store.offChange(onWatchChange);
  const redraw = renderEpisodes(el.querySelector("#episodes"), show.id, episodes);
  onWatchChange = redraw;
  store.onChange(onWatchChange);
  renderCast(el.querySelector("#cast"), cast);
  loadExternal(el, show, imdb, signal);
}

function renderEpisodes(box, showId, episodes) {
  if (!episodes.length) {
    box.innerHTML = `<p class="message">No episodes listed yet.</p>`;
    return () => {};
  }
  const groups = groupBySeason(episodes);
  const seasons = Object.keys(groups).map(Number).sort((a, b) => a - b);
  let current = seasons[seasons.length - 1];
  const seen = store.seenSet(showId);

  const draw = () => {
    const eps = groups[current];
    const done = eps.filter((e) => seen.has(e.id)).length;
    box.innerHTML = `
      <div class="tabs" role="tablist">${seasons.map((s) => `<button role="tab" class="${s === current ? "active" : ""}" data-season="${s}">Season ${s}</button>`).join("")}</div>
      <p class="meta">${done} / ${eps.length} watched${store.has(showId) ? "" : " — add the show to your watchlist to keep track"}</p>
      <ul class="episodes">${eps.map((e) => `
        <li class="episode${seen.has(e.id) ? " seen" : ""}">
          <input type="checkbox" data-ep="${e.id}" ${seen.has(e.id) ? "checked" : ""} ${store.has(showId) ? "" : "disabled"} aria-label="Mark ${escapeHtml(episodeCode(e))} as watched">
          <span class="code">${escapeHtml(episodeCode(e))}</span>
          <span><span class="name">${escapeHtml(e.name)}</span><br><span class="sub">${escapeHtml([e.airdate, e.runtime ? `${e.runtime} min` : ""].filter(Boolean).join(" · "))}</span></span>
          <span class="ep-rating">${e.rating?.average ? `★ ${e.rating.average}` : ""}</span>
        </li>`).join("")}</ul>`;
  };
  draw();

  box.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-season]");
    if (tab) { current = Number(tab.dataset.season); draw(); }
  });
  box.addEventListener("change", (event) => {
    const cb = event.target.closest("[data-ep]");
    if (!cb) return;
    const epId = Number(cb.dataset.ep);
    if (cb.checked) seen.add(epId); else seen.delete(epId);
    store.setSeen(showId, epId, cb.checked); // triggers redraw through onChange
  });
  return draw;
}

function renderCast(box, cast) {
  if (!cast.length) {
    box.innerHTML = `<p class="message">No cast information available.</p>`;
    return;
  }
  box.innerHTML = cast.slice(0, 30).map(({ person, character }) => {
    const img = safeUrl(person.image?.medium);
    return `<div class="cast-item">
      ${img ? `<img src="${img}" alt="${escapeHtml(person.name)}" loading="lazy">` : `<div class="no-image">?</div>`}
      <strong>${escapeHtml(person.name)}</strong><small>as ${escapeHtml(character?.name || "—")}</small></div>`;
  }).join("");
}

// Each external panel is independent: a failure only affects its own panel.
function loadExternal(el, show, imdb, signal) {
  const set = (id, html) => {
    const panel = el.querySelector(id);
    if (!panel) return;
    panel.querySelector("p.muted")?.remove(); // the "Loading…" placeholder
    panel.insertAdjacentHTML("beforeend", html);
  };
  const fail = (id, text) => set(id, `<p class="muted">${escapeHtml(text)}</p>`);

  getWikipedia(show.name, { signal })
    .then((w) => set("#p-wiki", w
      ? `<p>${escapeHtml(w.extract)}</p><p><a href="${safeUrl(w.content_urls?.desktop?.page)}" target="_blank" rel="noopener">Read on Wikipedia ↗</a></p>`
      : `<p class="muted">No Wikipedia article found.</p>`))
    .catch((e) => e.name !== "AbortError" && fail("#p-wiki", "Wikipedia is not reachable right now."));

  if (!imdb) {
    fail("#p-omdb", "No IMDb id known for this show.");
    fail("#p-tmdb", "No IMDb id known for this show.");
    return;
  }
  getConfig().catch(() => ({ omdb: false, tmdb: false })).then((cfg) => {
    const note = "Not configured — add the key to .env (see README).";
    if (!cfg.omdb) fail("#p-omdb", note);
    else getOmdb(imdb, { signal }).then((o) => set("#p-omdb", `
      <p>IMDb: <strong>${escapeHtml(o.imdbRating)}</strong> (${escapeHtml(o.imdbVotes)} votes)</p>
      ${o.metascore && o.metascore !== "N/A" ? `<p>Metascore: <strong>${escapeHtml(o.metascore)}</strong></p>` : ""}
      ${(o.ratings || []).map((r) => `<p>${escapeHtml(r.Source)}: ${escapeHtml(r.Value)}</p>`).join("")}
      ${o.awards && o.awards !== "N/A" ? `<p>🏆 ${escapeHtml(o.awards)}</p>` : ""}`))
      .catch((e) => e.name !== "AbortError" && fail("#p-omdb", "OMDb data unavailable."));

    if (!cfg.tmdb) fail("#p-tmdb", note);
    else getTmdb(imdb, { signal }).then((t) => {
      const providers = Object.entries(t.providers || {}).filter(([, v]) => v.length)
        .map(([region, v]) => `<p>Streaming (${escapeHtml(region)}): ${escapeHtml(v.join(", "))}</p>`).join("");
      set("#p-tmdb", `
        <p>TMDB score: <strong>${escapeHtml(t.voteAverage?.toFixed?.(1) ?? "n/a")}</strong> (${escapeHtml(String(t.voteCount ?? 0))} votes)</p>
        ${providers || `<p class="muted">No streaming info for US/DE.</p>`}
        ${t.trailerKey ? `<p><a href="https://www.youtube.com/watch?v=${encodeURIComponent(t.trailerKey)}" target="_blank" rel="noopener">▶ Watch trailer on YouTube ↗</a></p>` : ""}`);
    }).catch((e) => e.name !== "AbortError" && fail("#p-tmdb", "TMDB data unavailable."));
  });
}
