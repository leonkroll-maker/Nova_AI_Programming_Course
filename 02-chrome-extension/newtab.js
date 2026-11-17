import { get } from "./js/storage.js";
import { localDayNumber } from "./js/dates.js";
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

async function renderBackground() {
  const el = document.getElementById("background");
  const { customBackgroundImage } = await get("customBackgroundImage");
  el.style.background = customBackgroundImage
    ? `center / cover no-repeat url("${customBackgroundImage}")`
    : GRADIENTS[new Date().getDay()];
}

function greetingFor(date) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function renderClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  document.getElementById("clock").textContent = `${hh}:${mm}`;
  document.getElementById("greeting").textContent = greetingFor(now);
}

async function renderQuote() {
  try {
    const res = await fetch(chrome.runtime.getURL("data/quotes.json"));
    const quotes = await res.json();
    document.getElementById("quote").textContent =
      quotes[localDayNumber() % quotes.length];
  } catch {
    document.getElementById("quote").textContent = "";
  }
}

renderBackground();
renderClock();
setInterval(renderClock, 30 * 1000);
renderQuote();

intentions.init(document.getElementById("intention-widget"));
pomodoro.init(document.getElementById("pomodoro-widget"));
githubWidget.init(document.getElementById("github-widget"));
gcalWidget.init(document.getElementById("calendar-widget"));

