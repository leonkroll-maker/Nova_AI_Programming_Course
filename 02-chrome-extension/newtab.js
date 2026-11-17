import { get } from "./js/storage.js";
import { localHourNumber, quoteIndex } from "./js/dates.js";
import { isSafeImageUrl } from "./js/background-image.js";
import * as intentions from "./js/intentions.js";
import * as pomodoro from "./js/pomodoro.js";
import * as githubWidget from "./js/github-widget.js";
import * as gcalWidget from "./js/gcal-widget.js";

// Indexed by Date#getDay(): 0 = Sunday.
const GRADIENTS = [
  "linear-gradient(135deg, #1e3c72, #2a5298)", // Sun
  "linear-gradient(135deg, #614385, #516395)", // Mon
  "linear-gradient(135deg, #134e5e, #71b280)", // Tue
  "linear-gradient(135deg, #ee9ca7, #ffdde1)", // Wed
  "linear-gradient(135deg, #2c3e50, #4ca1af)", // Thu
  "linear-gradient(135deg, #360033, #0b8793)", // Fri
  "linear-gradient(135deg, #ff512f, #dd2476)", // Sat
];

let quotes = [];
let shownHour = null;

async function renderBackground() {
  const el = document.getElementById("background");
  const { customBackgroundImage } = await get("customBackgroundImage");
  el.style.background = isSafeImageUrl(customBackgroundImage)
    ? `center / cover no-repeat url("${customBackgroundImage}")`
    : GRADIENTS[new Date().getDay()];
}

function greetingFor(date) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

// The quote changes at every full local hour, even in a tab that stays open.
function renderQuote(now) {
  if (!quotes.length) return;
  const hour = localHourNumber(now);
  if (hour === shownHour) return;
  shownHour = hour;
  const q = quotes[quoteIndex(now, quotes.length)];
  document.getElementById("quote").textContent = q.text;
  document.getElementById("quote-author").textContent = q.author ? `— ${q.author}` : "";
}

function tick() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  document.getElementById("clock").textContent = `${hh}:${mm}`;
  document.getElementById("greeting").textContent = greetingFor(now);
  renderQuote(now);
}

async function loadQuotes() {
  try {
    const res = await fetch(chrome.runtime.getURL("data/quotes.json"));
    quotes = await res.json();
  } catch {
    quotes = [];
  }
  tick();
}

renderBackground();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.customBackgroundImage) renderBackground();
});
tick();
setInterval(tick, 30 * 1000);
loadQuotes();

intentions.init(document.getElementById("intention-widget"));
pomodoro.init(document.getElementById("pomodoro-widget"));
githubWidget.init(document.getElementById("github-widget"));
gcalWidget.init(document.getElementById("calendar-widget"));
