import { get, set } from "./js/storage.js";
import { validateToken, clearGithubData } from "./js/github.js";
import { connect as connectGcal, disconnect as disconnectGcal } from "./js/gcal.js";

const tokenInput = document.getElementById("github-token-input");
const githubStatus = document.getElementById("github-status");
const gcalStatus = document.getElementById("gcal-status");

async function refreshStatus() {
  const stored = await get("github.token");
  const hasToken = !!stored["github.token"];
  githubStatus.textContent = hasToken ? "Connected (token saved)." : "Not connected.";
  tokenInput.value = "";
  tokenInput.placeholder = hasToken
    ? "•••• saved — paste a new token to replace it"
    : "GitHub token";
}

document.getElementById("github-save").addEventListener("click", async () => {
  const token = tokenInput.value.trim();
  if (!token) return;
  await set({ "github.token": token });
  githubStatus.textContent = "Checking token…";
  const ok = await validateToken(token);
  await refreshStatus();
  githubStatus.textContent = ok
    ? "Connected (token saved)."
    : "Couldn't verify this token (fine-grained tokens need at least read access to Issues). Saved anyway — the widget will show an error until it's fixed.";
});

document.getElementById("github-clear").addEventListener("click", async () => {
  await clearGithubData();
  await refreshStatus();
});

document.getElementById("gcal-connect").addEventListener("click", async () => {
  gcalStatus.textContent = "Connecting…";
  const ok = await connectGcal();
  gcalStatus.textContent = ok
    ? "Connected."
    : "Couldn't connect. Make sure a real Google OAuth Client ID is set in manifest.json (see README) and try again.";
});

document.getElementById("gcal-disconnect").addEventListener("click", async () => {
  await disconnectGcal();
  gcalStatus.textContent = "Not connected.";
});

refreshStatus();
