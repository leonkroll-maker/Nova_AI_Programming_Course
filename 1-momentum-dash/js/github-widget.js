import { getTopTask, getStreak } from "./github.js";

export async function init(container) {
  const [task, streak] = await Promise.all([getTopTask(), getStreak()]);

  // No token: the widget leaves the DOM entirely and nothing was requested.
  if (task.notConnected) {
    container.remove();
    return;
  }

  container.innerHTML = `
    <a id="github-task-link" class="github-task-link" target="_blank" rel="noopener"></a>
    <p id="github-streak" class="github-streak"></p>`;
  const link = container.querySelector("#github-task-link");
  const streakEl = container.querySelector("#github-streak");

  if (task.error) {
    link.textContent = task.error;
    link.removeAttribute("href");
  } else if (task.data) {
    link.textContent = task.data.title;
    link.href = task.data.html_url;
  } else {
    link.textContent = "No open issues assigned to you.";
    link.removeAttribute("href");
  }

  if (streak.unsupported) streakEl.textContent = streak.error;
  else if (typeof streak.days === "number") streakEl.textContent = `🔥 ${streak.days} day streak`;
  else streakEl.textContent = "";

  container.hidden = false;
}
