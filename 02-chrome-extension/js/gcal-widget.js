import { getTodayEvents, blockDeepWork } from "./gcal.js";

const TL_START_MIN = 6 * 60;  // 06:00
const TL_END_MIN = 22 * 60;   // 22:00
const TL_SPAN = TL_END_MIN - TL_START_MIN;

function minutesOfDay(date) {
  return date.getHours() * 60 + date.getMinutes();
}

function pct(minutes) {
  const clipped = Math.min(TL_END_MIN, Math.max(TL_START_MIN, minutes));
  return ((clipped - TL_START_MIN) / TL_SPAN) * 100;
}

export function formatCountdown(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function init(container) {
  container.hidden = false;
  container.innerHTML = `
    <p id="calendar-status" class="calendar-status"></p>
    <div id="calendar-timeline" class="calendar-timeline"></div>
    <p id="calendar-next" class="calendar-next"></p>
    <button id="calendar-block" type="button" hidden>Block 90 min</button>`;

  const statusEl = container.querySelector("#calendar-status");
  const timelineEl = container.querySelector("#calendar-timeline");
  const nextEl = container.querySelector("#calendar-next");
  const blockBtn = container.querySelector("#calendar-block");

  function clearBody() {
    timelineEl.innerHTML = "";
    nextEl.textContent = "";
    blockBtn.hidden = true;
  }

  function renderTimeline(events, now) {
    timelineEl.innerHTML = "";
    const nowEl = document.createElement("div");
    nowEl.className = "timeline-now";
    nowEl.style.top = `${pct(minutesOfDay(now))}%`;
    timelineEl.appendChild(nowEl);

    for (const ev of events) {
      if (ev.allDay) continue;
      const start = pct(minutesOfDay(new Date(ev.start)));
      const end = pct(minutesOfDay(new Date(ev.end)));
      if (end <= start) continue;
      const el = document.createElement("div");
      el.className = "timeline-event";
      el.style.top = `${start}%`;
      el.style.height = `${end - start}%`;
      el.title = ev.summary;
      timelineEl.appendChild(el);
    }
  }

  function renderNext(events, now) {
    const next = events
      .filter((e) => !e.allDay && new Date(e.start) > now)
      .sort((a, b) => new Date(a.start) - new Date(b.start))[0];
    if (!next) {
      nextEl.textContent = "No more events today.";
      return;
    }
    const minutes = Math.ceil((new Date(next.start) - now) / 60000);
    nextEl.textContent = `Next: ${next.summary} in ${formatCountdown(minutes)}`;
  }

  async function render() {
    const result = await getTodayEvents();
    if (result.notConnected) {
      statusEl.textContent = "Not connected. Connect Google Calendar in Settings.";
      clearBody();
      return;
    }
    if (result.error) {
      statusEl.textContent = result.error;
      clearBody();
      return;
    }
    const now = new Date();
    statusEl.textContent = "Today";
    renderTimeline(result.events, now);
    renderNext(result.events, now);
    blockBtn.hidden = false;
  }

  blockBtn.addEventListener("click", async () => {
    blockBtn.disabled = true;
    blockBtn.textContent = "Blocking…";
    const result = await blockDeepWork(90);
    blockBtn.disabled = false;
    blockBtn.textContent = "Block 90 min";
    if (result.ok) await render();
    else nextEl.textContent = result.error;
  });

  render();
  setInterval(render, 60 * 1000);
}
