// Shared rendering helpers. Every API string goes through escapeHtml before innerHTML.

// TVmaze returns summaries as raw HTML (<p>, <b>, ...). Convert to plain text.
export function stripHtml(html) {
  if (!html) return "";
  return new DOMParser().parseFromString(html, "text/html").body.textContent.trim();
}

export function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value ?? "";
  return div.innerHTML;
}

export function statusClass(status) {
  if (status === "Running") return "running";
  if (status === "To Be Determined") return "tbd";
  return "ended";
}

// Only allow http(s) URLs coming from an API into href/src attributes.
export function safeUrl(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url) ? escapeHtml(url) : "";
}

// id -> show object of every rendered card, so the watchlist button can find its show.
export const shownShows = new Map();

// Works for full show objects and for watchlist snapshots (see store.snapshot).
export function renderCard(show, { watched = false } = {}) {
  shownShows.set(Number(show.id), show);
  const image = show.image?.medium ?? (typeof show.image === "string" ? show.image : null);
  const year = show.premiered ? show.premiered.slice(0, 4) : "";
  const network = typeof show.network === "string" ? show.network : show.network?.name || show.webChannel?.name || "";
  const meta = [year, network].filter(Boolean).join(" · ");
  const rating = show.rating?.average ?? (typeof show.rating === "number" ? show.rating : null) ?? "N/A";
  const summary = stripHtml(show.summary);
  const poster = safeUrl(image)
    ? `<img src="${safeUrl(image)}" alt="Poster of ${escapeHtml(show.name)}" loading="lazy">`
    : `<div class="no-image">${escapeHtml(show.name)}</div>`;
  const genres = (show.genres || []).map((g) => `<span>${escapeHtml(g)}</span>`).join("");

  return `
    <article class="card">
      <a class="card-link" href="#/show/${Number(show.id)}">
        <div class="poster">
          ${poster}
          <span class="badge status ${statusClass(show.status)}">${escapeHtml(show.status || "Unknown")}</span>
          <span class="badge rating">★ ${escapeHtml(String(rating))}</span>
        </div>
        <div class="body">
          <h2 class="title">${escapeHtml(show.name)}</h2>
          <div class="meta">${escapeHtml(meta) || "&nbsp;"}</div>
          <div class="genres">${genres}</div>
          ${summary ? `<p class="summary">${escapeHtml(summary)}</p>` : ""}
        </div>
      </a>
      <button class="fav${watched ? " on" : ""}" data-fav="${Number(show.id)}" aria-pressed="${watched}"
        aria-label="${watched ? "Remove from" : "Add to"} watchlist: ${escapeHtml(show.name)}">${watched ? "♥" : "♡"}</button>
    </article>`;
}

export function skeletons(n = 6) {
  const card = `<div class="card skeleton"><div class="poster"></div><div class="body"><div class="line"></div><div class="line" style="width:60%"></div></div></div>`;
  return `<div class="grid">${card.repeat(n)}</div>`;
}

export function message(text, isError = false) {
  return `<p class="message${isError ? " error" : ""}">${escapeHtml(text)}</p>`;
}

export const errorText = (err) => `Something went wrong: ${err.message}. Please try again.`;
