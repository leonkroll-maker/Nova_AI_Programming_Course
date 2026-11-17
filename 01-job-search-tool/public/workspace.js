// Tab navigation between the workspaces: Find jobs, Tracker, CV Matching.
// Each tab button has id "<name>-tab" and controls the panel "<name>-panel".
const NAMES = ['jobs', 'tracker', 'cv'];
const tabs = NAMES.map(name => document.getElementById(`${name}-tab`));
let cvModule;

async function activate(name) {
  NAMES.forEach((n, index) => {
    const selected = n === name;
    tabs[index].setAttribute('aria-selected', String(selected));
    tabs[index].tabIndex = selected ? 0 : -1;
    document.getElementById(`${n}-panel`).hidden = !selected;
  });
  if (name === 'tracker') window.dispatchEvent(new Event('tracker-tab-activated'));
  if (name === 'cv') {
    try {
      cvModule ??= import('./cv.js').catch(error => { cvModule = null; throw error; });
      await cvModule;
      window.dispatchEvent(new Event('cv-tab-activated'));
    } catch {
      document.getElementById('status').textContent = 'CV reader unavailable. Run npm run setup:cv and reload the page.';
    }
  }
}

const fromHash = () => (NAMES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'jobs');

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => { location.hash = NAMES[index]; activate(NAMES[index]); });
  tab.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const last = tabs.length - 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus(); tabs[next].click();
  });
});
window.addEventListener('hashchange', () => activate(fromHash()));
activate(fromHash());
