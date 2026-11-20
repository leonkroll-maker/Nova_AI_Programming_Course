import { apiFetch, jsonRequest } from "./api.mjs";
import { safeUrl } from "./util.mjs";

// Application tracker: shows the user's tracked jobs with an editable stage and notes.
export const STAGES = ["planned", "applied", "interview", "offer", "rejected"];
const STAGE_LABELS = { planned: "Planned", applied: "Applied", interview: "Interview", offer: "Offer", rejected: "Rejected" };

const body = document.getElementById("tracker-body");
const summary = document.getElementById("tracker-summary");
const empty = document.getElementById("tracker-empty");
const table = document.getElementById("tracker-table");
const message = document.getElementById("tracker-message");

function setMessage(text) {
  message.textContent = text;
}

function cell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

async function save(jobId, patch) {
  const res = await apiFetch(`/api/applications/${encodeURIComponent(jobId)}`, jsonRequest("PUT", patch));
  if (!res.ok) {
    setMessage(`Could not save: ${(await res.json().catch(() => ({}))).error || res.status}`);
    return false;
  }
  setMessage("Saved.");
  return true;
}

function renderRow({ job, stage, notes, updatedAt }) {
  const tr = document.createElement("tr");
  tr.append(cell(job.company), cell(job.title), cell(job.location || "—"));

  const stageTd = document.createElement("td");
  const select = document.createElement("select");
  select.setAttribute("aria-label", `Stage for ${job.title}`);
  for (const value of STAGES) {
    const option = new Option(STAGE_LABELS[value], value, false, value === stage);
    select.append(option);
  }
  select.addEventListener("change", async () => {
    if (await save(job.id, { stage: select.value })) await refresh();
  });
  stageTd.append(select);

  const notesTd = document.createElement("td");
  const input = document.createElement("input");
  input.type = "text";
  input.maxLength = 2000;
  input.value = notes;
  input.placeholder = "Notes (contact, next step, ...)";
  input.setAttribute("aria-label", `Notes for ${job.title}`);
  input.addEventListener("change", () => save(job.id, { notes: input.value }));
  notesTd.append(input);

  const linkTd = document.createElement("td");
  const link = document.createElement("a");
  link.href = safeUrl(job.url);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "View";
  linkTd.append(link);

  const updatedTd = cell(new Date(updatedAt).toLocaleDateString());

  const actionTd = document.createElement("td");
  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Remove";
  remove.addEventListener("click", async () => {
    const res = await apiFetch(`/api/applications/${encodeURIComponent(job.id)}`, { method: "DELETE" });
    if (res.ok || res.status === 404) await refresh();
  });
  actionTd.append(remove);

  tr.append(stageTd, notesTd, updatedTd, linkTd, actionTd);
  return tr;
}

export async function refresh() {
  const res = await apiFetch("/api/applications");
  if (!res.ok) {
    setMessage("Could not load your applications.");
    return;
  }
  const applications = await res.json();
  body.replaceChildren(...applications.map(renderRow));
  table.hidden = applications.length === 0;
  empty.hidden = applications.length > 0;

  const counts = Object.fromEntries(STAGES.map((s) => [s, 0]));
  for (const a of applications) counts[a.stage]++;
  summary.textContent = applications.length
    ? STAGES.map((s) => `${STAGE_LABELS[s]}: ${counts[s]}`).join(" · ")
    : "";
}

window.addEventListener("tracker-tab-activated", refresh);
window.addEventListener("applications-changed", refresh);
