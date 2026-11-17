import { deriveSeniority, SENIORITY_LABELS } from "./seniority.mjs";
import { scoreRelevance } from "./rank.mjs";
import { saveJob, unsaveJob, getSavedJobs, filterSavedJobs } from "./saved-jobs.mjs";
import { requireAuth } from "./auth.mjs";
import { apiFetch, jsonRequest } from "./api.mjs";
import { escapeHtml, safeUrl } from "./util.mjs";
import "./tracker.js";

const jobsBody = document.getElementById("jobs-body");
const scanBtn = document.getElementById("scan-btn");
const searchJobsBtn = document.getElementById("search-jobs-btn");
const scanStatus = document.getElementById("scan-status");
const filterTabs = document.getElementById("filter-tabs");
const companySearch = document.getElementById("company-search");
const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const searchStatus = document.getElementById("search-status");
const deepSearchBtn = document.getElementById("deep-search-btn");
const seniorityFilter = document.getElementById("seniority-filter");
const dateFilter = document.getElementById("date-filter");
const locationSearch = document.getElementById("location-search");
const sortSelect = document.getElementById("sort-select");

let allJobs = [];
let currentStatus = "";
let lastSearchQuery = "";
let sortMode = "relevance";
let savedJobsCache = [];
let savedIds = new Set();
let trackedIds = new Set();

async function refreshSavedJobs() {
  savedJobsCache = await getSavedJobs();
  savedIds = new Set(savedJobsCache.map((job) => job.id));
}

async function refreshTracked() {
  const res = await apiFetch("/api/applications");
  trackedIds = new Set(res.ok ? (await res.json()).map((a) => a.job.id) : []);
}

async function loadJobs() {
  try {
    const res = await apiFetch("/api/jobs");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allJobs = await res.json();
    await Promise.all([refreshSavedJobs(), refreshTracked()]);
    renderFiltered();
  } catch (err) {
    scanStatus.textContent = "Failed to load jobs — see console";
    console.error("loadJobs failed:", err);
  }
}

function renderFiltered() {
  const query = companySearch.value.trim().toLowerCase();
  const seniorityValue = seniorityFilter.value;
  const dateValue = dateFilter.value;
  const locationValue = locationSearch.value.trim().toLowerCase();

  let jobs;
  if (currentStatus === "saved") {
    jobs = filterSavedJobs(companySearch.value, savedJobsCache);
  } else {
    jobs = allJobs.filter((job) => job.status === currentStatus || !currentStatus);
    if (query) {
      jobs = jobs.filter(
        (job) =>
          (job.company || "").toLowerCase().includes(query) ||
          (job.title || "").toLowerCase().includes(query)
      );
    }
  }

  jobs = jobs.filter((job) => {
    if (seniorityValue && deriveSeniority(job.title) !== seniorityValue) return false;
    if (locationValue && !(job.location || "").toLowerCase().includes(locationValue)) return false;
    if (dateValue) {
      if (!job.postedAt) return false;
      const days = (Date.now() - new Date(job.postedAt).getTime()) / 86400000;
      if (days > Number(dateValue)) return false;
    }
    return true;
  });

  jobs = sortJobs(jobs);
  renderJobs(jobs);
}

function sortJobs(jobs) {
  const postedTime = (job) => (job.postedAt ? new Date(job.postedAt).getTime() : 0);
  if (sortMode === "newest") {
    return [...jobs].sort((a, b) => postedTime(b) - postedTime(a));
  }
  if (sortMode === "oldest") {
    return [...jobs].sort((a, b) => postedTime(a) - postedTime(b));
  }
  // relevance: falls back to recency when there's no active search query
  if (!lastSearchQuery) {
    return [...jobs].sort((a, b) => postedTime(b) - postedTime(a));
  }
  return [...jobs].sort((a, b) => {
    const scoreDiff = scoreRelevance(b, lastSearchQuery) - scoreRelevance(a, lastSearchQuery);
    if (scoreDiff !== 0) return scoreDiff;
    return postedTime(b) - postedTime(a);
  });
}

function renderJobs(jobs) {
  jobsBody.innerHTML = "";
  for (const job of jobs) {
    const tr = document.createElement("tr");
    const posted = job.postedAt ? new Date(job.postedAt).toLocaleDateString() : "—";
    const level = SENIORITY_LABELS[deriveSeniority(job.title)];
    const saved = savedIds.has(job.id);
    const tracked = trackedIds.has(job.id);
    tr.innerHTML = `
      <td>${escapeHtml(job.company)}</td>
      <td>${escapeHtml(job.title)}</td>
      <td>${escapeHtml(job.location || "—")}</td>
      <td>${escapeHtml(level)}</td>
      <td>${posted}</td>
      <td><span class="status-badge status-${escapeHtml(job.status)}">${escapeHtml(job.status)}</span></td>
      <td><a href="${escapeHtml(safeUrl(job.url))}" target="_blank" rel="noopener noreferrer">View</a></td>
      <td class="row-actions">
        <button data-action="interesting" data-id="${escapeHtml(job.id)}">Mark interesting</button>
        <button data-action="discarded" data-id="${escapeHtml(job.id)}">Discard</button>
        <button data-action="save" data-id="${escapeHtml(job.id)}" class="${saved ? "saved" : ""}">${saved ? "Unsave" : "Save"}</button>
        <button data-action="track" data-id="${escapeHtml(job.id)}" ${tracked ? "disabled" : ""} title="Add to the Tracker tab">${tracked ? "Tracked" : "Track"}</button>
        <button data-action="details" data-id="${escapeHtml(job.id)}">${job.hasDescription ? "Details" : "No description"}</button>
      </td>
    `;
    jobsBody.appendChild(tr);
  }
}

jobsBody.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === "save") {
    const job = allJobs.find((j) => j.id === id) || savedJobsCache.find((j) => j.id === id);
    if (savedIds.has(id)) {
      await unsaveJob(id);
      savedIds.delete(id);
      savedJobsCache = savedJobsCache.filter((j) => j.id !== id);
    } else if (job) {
      await saveJob(job);
      savedIds.add(id);
      savedJobsCache = [{ ...job, savedAt: new Date().toISOString() }, ...savedJobsCache];
    }
    renderFiltered();
    return;
  }

  if (action === "track") {
    const res = await apiFetch(`/api/applications/${encodeURIComponent(id)}`, jsonRequest("PUT", {}));
    if (res.ok) {
      trackedIds.add(id);
      window.dispatchEvent(new Event("applications-changed"));
      renderFiltered();
    }
    return;
  }

  if (action === "details") {
    await toggleDetails(btn, id);
    return;
  }

  await apiFetch(`/api/jobs/${encodeURIComponent(id)}/status`, jsonRequest("POST", { status: action }));
  await loadJobs();
});

// Shows the full job description (plain text from the provider) in a row below the job.
async function toggleDetails(btn, id) {
  const row = btn.closest("tr");
  const next = row.nextElementSibling;
  if (next?.classList.contains("details-row")) {
    next.remove();
    return;
  }
  const detailsRow = document.createElement("tr");
  detailsRow.className = "details-row";
  const cell = document.createElement("td");
  cell.colSpan = row.children.length;
  cell.textContent = "Loading...";
  detailsRow.append(cell);
  row.after(detailsRow);
  try {
    const res = await apiFetch(`/api/jobs/${encodeURIComponent(id)}`);
    const job = res.ok ? await res.json() : null;
    cell.textContent = job?.description || "This provider did not supply a description for this job. Open the link to read the posting.";
  } catch {
    cell.textContent = "Could not load the description.";
  }
}

filterTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-status]");
  if (!btn) return;
  currentStatus = btn.dataset.status;
  for (const b of filterTabs.querySelectorAll("button")) {
    b.classList.toggle("active", b === btn);
  }
  renderFiltered();
});

companySearch.addEventListener("input", renderFiltered);
seniorityFilter.addEventListener("change", renderFiltered);
dateFilter.addEventListener("change", renderFiltered);
locationSearch.addEventListener("input", renderFiltered);
sortSelect.addEventListener("change", (e) => {
  sortMode = e.target.value;
  renderFiltered();
});

const PROVIDER_LABELS = {
  greenhouse: "Greenhouse",
  ashby: "Ashby",
  lever: "Lever",
  smartrecruiters: "SmartRecruiters",
  workable: "Workable",
  recruitee: "Recruitee",
  teamtailor: "Teamtailor",
  arbeitnow: "Arbeitnow",
  remotive: "Remotive",
  remoteok: "RemoteOK",
  adzuna: "Adzuna",
  jooble: "Jooble",
  eures: "EURES",
  arbeitsagentur: "Bundesagentur für Arbeit",
};

function setSearchStatus(text, tone = "info") {
  searchStatus.hidden = !text;
  searchStatus.textContent = text;
  searchStatus.className = tone;
}

async function runSearch() {
  const query = searchInput.value.trim();
  if (!query) return;
  lastSearchQuery = query;
  sortMode = "relevance";
  sortSelect.value = "relevance";
  searchBtn.disabled = true;
  deepSearchBtn.hidden = true;
  setSearchStatus(`Searching for "${query}"...`);
  try {
    const res = await apiFetch("/api/search", jsonRequest("POST", { query }));
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || `HTTP ${res.status}`);
    const { company, jobBoards } = result;

    const parts = [];
    if (company.totalMatched > 0) {
      const via = company.providersFound.map((p) => PROVIDER_LABELS[p] || p).join(", ");
      parts.push(`${company.totalMatched} at "${query}" (via ${via})`);
    }
    if (jobBoards.providersRun.some((p) => p.matched > 0)) {
      const via = jobBoards.providersRun.filter((p) => p.matched > 0).map((p) => PROVIDER_LABELS[p.provider] || p.provider).join(", ");
      const jobBoardTotal = jobBoards.providersRun.reduce((sum, p) => sum + p.matched, 0);
      parts.push(`${jobBoardTotal} on job boards (via ${via})`);
    }
    const newCount = company.newCount + jobBoards.newCount;

    if (parts.length === 0) {
      setSearchStatus(`No results for "${query}" on any connected platform or job board.`, "empty");
      deepSearchBtn.hidden = false;
    } else {
      setSearchStatus(`Found ${parts.join(" · ")} — ${newCount} new.`, "success");
    }
    companySearch.value = query;
    currentStatus = "";
    for (const b of filterTabs.querySelectorAll("button")) {
      b.classList.toggle("active", b.dataset.status === "");
    }
    await loadJobs();
  } catch (err) {
    setSearchStatus(`Search failed: ${err.message}`, "empty");
  } finally {
    searchBtn.disabled = false;
  }
}

searchBtn.addEventListener("click", runSearch);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runSearch();
});

async function runDeepSearch() {
  const name = searchInput.value.trim();
  if (!name) return;
  deepSearchBtn.disabled = true;
  searchBtn.disabled = true;
  setSearchStatus(`Deep searching for "${name}" using AI web search — this can take 1-3 minutes...`);
  try {
    const res = await apiFetch("/api/deep-search", jsonRequest("POST", { name }));
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || `HTTP ${res.status}`);
    if (result.error) {
      setSearchStatus(`Deep search failed: ${result.error}`, "empty");
    } else if (!result.found) {
      setSearchStatus(`Deep search couldn't find a job listing page for "${name}".`, "empty");
    } else {
      setSearchStatus(`Deep search found ${result.totalMatched} matching posting(s) at "${name}" via ${result.sourceUrl} (${result.newCount} new).`, "success");
      companySearch.value = name;
      currentStatus = "";
      for (const b of filterTabs.querySelectorAll("button")) {
        b.classList.toggle("active", b.dataset.status === "");
      }
    }
    await loadJobs();
  } catch (err) {
    setSearchStatus(`Deep search failed: ${err.message}`, "empty");
  } finally {
    deepSearchBtn.disabled = false;
    searchBtn.disabled = false;
  }
}

deepSearchBtn.addEventListener("click", runDeepSearch);

scanBtn.addEventListener("click", async () => {
  scanBtn.disabled = true;
  scanStatus.textContent = "Scanning...";
  try {
    const res = await apiFetch("/api/scan", { method: "POST" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || `HTTP ${res.status}`);
    scanStatus.textContent = `${result.newCount} new jobs (total ${result.totalCount})`;
    await loadJobs();
  } catch (err) {
    scanStatus.textContent = `Scan failed: ${err.message}`;
  } finally {
    scanBtn.disabled = false;
  }
});

searchJobsBtn.addEventListener("click", async () => {
  searchJobsBtn.disabled = true;
  scanStatus.textContent = "Searching job boards...";
  try {
    const res = await apiFetch("/api/search-jobs", { method: "POST" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || `HTTP ${res.status}`);
    const ran = result.providersRun.map((p) => `${PROVIDER_LABELS[p.provider] || p.provider} (${p.matched})`).join(", ");
    const skipped = result.providersSkipped.length
      ? ` — skipped: ${result.providersSkipped.map((p) => PROVIDER_LABELS[p.provider] || p.provider).join(", ")}`
      : "";
    scanStatus.textContent = `${result.newCount} new jobs from ${ran}${skipped}`;
    await loadJobs();
  } catch (err) {
    scanStatus.textContent = `Job board search failed: ${err.message}`;
  } finally {
    searchJobsBtn.disabled = false;
  }
});

requireAuth().then(loadJobs);
window.addEventListener("saved-jobs-changed", renderFiltered);
