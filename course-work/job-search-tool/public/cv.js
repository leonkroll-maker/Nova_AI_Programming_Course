import * as pdfjs from '/vendor/pdf/pdf.mjs';
import { profile } from './cv-match.mjs';
import { getSavedJobs, updateSavedJobDescription } from './saved-jobs.mjs';
import { rankSavedJobs } from './saved-matches.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf/pdf.worker.mjs';
const $ = id => document.getElementById(id);
let ocrScript;
function ensureOCR() {
  if (window.Tesseract) return Promise.resolve();
  return ocrScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script'); script.src = '/vendor/tesseract/tesseract.min.js';
    script.onload = resolve; script.onerror = () => { ocrScript = null; reject(new Error('Local OCR assets unavailable. Run npm run setup:cv.')); };
    document.head.append(script);
  });
}
let pdf = null, currentPage = 1, busy = false;
const status = (message, error = false) => { $('status').textContent = message; $('status').classList.toggle('error', error); };
function setBusy(value) {
  busy = value;
  for (const id of ['file', 'analyse', 'compare', 'clear', 'previous', 'next']) $(id).disabled = value;
}
function heading(container, title) { const h = document.createElement('h3'); h.textContent = title; container.append(h); }
function chips(container, items, empty) {
  const div = document.createElement('div'); div.className = 'chips';
  if (!items.length) div.textContent = empty;
  for (const item of items) { const span = document.createElement('span'); span.className = 'chip'; span.textContent = item; div.append(span); }
  container.append(div);
}
function showProfile() {
  const result = profile($('cv-text').value), root = $('profile'); root.replaceChildren();
  heading(root, 'Skills found'); chips(root, result.skills, 'No dictionary skills found. Review the text or add more detail.');
  heading(root, 'Experience & education excerpts');
  const list = document.createElement('ul');
  for (const line of result.experience) { const li = document.createElement('li'); li.textContent = line; list.append(li); }
  if (!result.experience.length) list.textContent = 'No dated excerpts found.';
  root.append(list);
}
async function renderPage(number, canvas, scale = 1.4) {
  const page = await pdf.getPage(number), viewport = page.getViewport({ scale });
  canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
}
async function preview(number) {
  await renderPage(number, $('preview'));
  currentPage = number; $('page-number').textContent = `${number} / ${pdf.numPages}`;
  $('previous').disabled = number === 1; $('next').disabled = number === pdf.numPages;
}
async function load(file) {
  if (busy || !file) return;
  if (!/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024) { status('Choose a PDF of 10 MB or less.', true); return; }
  setBusy(true); let worker = null, task = null;
  try {
    if (pdf) await pdf.destroy(); pdf = null;
    $('preview').hidden = true; $('preview-controls').hidden = true;
    $('cv-text').value = ''; renderSavedMatches(); $('profile').textContent = 'Reading CV…';
    status('Reading PDF…');
    task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), cMapUrl: '/vendor/cmaps/', cMapPacked: true, wasmUrl: '/vendor/pdf-wasm/', standardFontDataUrl: '/vendor/standard_fonts/', isEvalSupported: false });
    pdf = await task.promise;
    if (pdf.numPages > 20) throw new Error('Please use a CV with 20 pages or fewer.');
    const pages = []; let ocrPages = 0;
    for (let i = 1; i <= pdf.numPages; i++) {
      status(`Reading page ${i} of ${pdf.numPages}…`);
      const page = await pdf.getPage(i), content = await page.getTextContent();
      let text = content.items.map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('');
      if (text.replace(/\s/g, '').length < 30) {
        ocrPages++;
        await ensureOCR();
        if (!worker) worker = await Tesseract.createWorker('eng', 1, {
          workerPath: '/vendor/tesseract/worker.min.js', corePath: '/vendor/core', langPath: '/vendor/lang', workerBlobURL: false,
          logger: message => { if (message.status) status(`OCR page ${i}/${pdf.numPages}: ${message.status} ${Math.round((message.progress || 0) * 100)}%`); },
        });
        const canvas = document.createElement('canvas'); await renderPage(i, canvas, 2);
        text = (await worker.recognize(canvas)).data.text;
        canvas.width = 0; canvas.height = 0;
      }
      pages.push(text);
    }
    $('cv-text').value = pages.join('\n\n'); showProfile(); renderSavedMatches();
    await preview(1); $('preview').hidden = false; $('preview-controls').hidden = false;
    status(`Read ${pdf.numPages} page(s), ${ocrPages} using OCR. Review the extracted text before matching.`);
  } catch (error) {
    if (task) await task.destroy(); pdf = null;
    status(`Could not read this PDF. ${error.message} You can paste CV text instead.`, true);
  } finally {
    try { if (worker) await worker.terminate(); } finally { setBusy(false); }
    $('previous').disabled = !pdf || currentPage === 1; $('next').disabled = !pdf || currentPage === pdf.numPages;
  }
}
$('file').addEventListener('change', e => load(e.target.files[0]));
$('drop').addEventListener('keydown', e => { if (e.target === $('drop') && ['Enter', ' '].includes(e.key)) { e.preventDefault(); $('file').click(); } });
for (const event of ['dragenter', 'dragover']) $('drop').addEventListener(event, e => { e.preventDefault(); $('drop').classList.add('over'); });
$('drop').addEventListener('dragleave', () => $('drop').classList.remove('over'));
$('drop').addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('over'); load(e.dataTransfer.files[0]); });
function textElement(tag, text, className) {
  const el = document.createElement(tag); el.textContent = text;
  if (className) el.className = className;
  return el;
}
function plainDescription(html) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  doc.querySelectorAll('script,style').forEach(el => el.remove());
  return doc.body.textContent || '';
}
const descriptionDrafts = new Map();
async function renderSavedMatches() {
  const jobs = await getSavedJobs(), cv = $('cv-text').value.trim(), root = $('results');
  $('saved-count').textContent = `${jobs.length} saved`;
  root.replaceChildren();
  if (!jobs.length) {
    $('match-summary').textContent = '';
    const empty = document.createElement('div'); empty.className = 'empty-state';
    empty.append(textElement('h3', 'Build your shortlist first'), textElement('p', 'Save jobs in Find jobs, then return here to compare them with your CV.'));
    const link = textElement('a', 'Find jobs →'); link.href = '/#jobs'; empty.append(link); root.append(empty); return;
  }
  const ranked = rankSavedJobs(cv, jobs.map(job => ({ ...job, description: plainDescription(job.description || '') })));
  const scored = ranked.filter(item => item.state === 'scored').length;
  const pending = ranked.filter(item => item.state === 'needs-description').length;
  const unknown = ranked.filter(item => item.state === 'no-skills').length;
  $('match-summary').textContent = cv ? `${scored} scored · ${pending} need a description${unknown ? ` · ${unknown} without recognized skills` : ""} · sorted by skill coverage` : 'Add your CV to see matches. You can prepare job descriptions below.';
  for (const { job, result, state } of ranked) {
    const card = document.createElement('div'); card.className = 'match-card';
    const top = document.createElement('div'); top.className = 'card-top';
    const info = document.createElement('div');
    info.append(textElement('h3', job.title || 'Untitled role', 'job-title'), textElement('p', `${job.company || 'Company unspecified'} · ${job.location || 'Location unspecified'}`, 'job-meta'));
    top.append(info, textElement('span', !cv ? 'Awaiting CV' : state === 'scored' ? `${result.score}%` : state === 'needs-description' ? 'Add description' : 'No recognized skills', cv && state === 'scored' ? 'match-score' : 'pending'));
    card.append(top);
    if (cv && state === 'scored') {
      const bar = document.createElement('progress'); bar.max = 100; bar.value = result.score; bar.setAttribute('aria-label', `${job.title} skill coverage`); card.append(bar);
      card.append(textElement('p', `${result.matched.length} of ${result.required.length} recognized skills matched`, 'hint'));
      chips(card, result.matched, 'No matching skills found.');
    }
    const details = document.createElement('details'); details.open = state === 'needs-description' && jobs.length === 1;
    details.append(textElement('summary', state === 'needs-description' ? 'Add job description' : 'Review match & description'));
    if (cv && state === 'scored') { heading(details, 'Not found in your CV'); chips(details, result.missing, 'All recognized job skills were found.'); }
    if (state === 'no-skills') details.append(textElement('p', 'The description has no skills from our dictionary, so a score is unavailable.', 'hint'));
    const url = (() => { try { const parsed = new URL(job.url); return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : null; } catch { return null; } })();
    if (url) { const link = textElement('a', 'Open job posting ↗'); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; details.append(link); }
    const label = textElement('label', 'Job description');
    const input = document.createElement('textarea'); input.rows = 6; input.value = descriptionDrafts.get(job.id) ?? job.description ?? '';
    input.addEventListener('input', () => descriptionDrafts.set(job.id, input.value)); input.placeholder = 'Paste the skills and requirements from this job posting.';
    // A wrapping label associates every editor without relying on provider IDs.
    label.append(input); details.append(label);
    const save = textElement('button', 'Save description & rematch'); save.type = 'button'; save.disabled = busy;
    const feedback = textElement('p', 'Descriptions are saved in this browser. Your CV is kept only in memory.', 'hint description-status'); feedback.setAttribute('role', 'status');
    save.addEventListener('click', () => {
      if (busy) return;
      descriptionDrafts.delete(job.id);
      if (!updateSavedJobDescription(job.id, input.value.trim())) { descriptionDrafts.set(job.id, input.value); feedback.textContent = 'Could not save. Browser storage may be full or unavailable.'; return; }
      $('match-summary').textContent += ' · Description saved';
    });
    details.append(save, feedback); card.append(details); root.append(card);
  }
}
$('analyse').addEventListener('click', () => { showProfile(); renderSavedMatches(); });
$('cv-text').addEventListener('input', () => { showProfile(); renderSavedMatches(); });
$('compare').addEventListener('click', () => {
  showProfile(); renderSavedMatches();
  if (!$('cv-text').value.trim()) $('match-summary').textContent = 'Upload your CV or paste its text first.';
});
for (const event of ['saved-jobs-changed', 'cv-tab-activated', 'storage']) window.addEventListener(event, renderSavedMatches);
renderSavedMatches();
$('clear').addEventListener('click', async () => {
  if (pdf) await pdf.destroy(); pdf = null; $('file').value = ''; $('cv-text').value = '';
  $('preview').hidden = true; $('preview-controls').hidden = true; $('preview').width = 0;
  $('profile').textContent = 'Add a CV to see skills and dated experience excerpts.'; renderSavedMatches(); status('CV cleared from this page.');
});
for (const [id, delta] of [['previous', -1], ['next', 1]]) $(id).addEventListener('click', async () => {
  if (!pdf || busy) return; setBusy(true);
  try { await preview(currentPage + delta); } catch { status('Unable to preview this page.', true); }
  finally { setBusy(false); $('previous').disabled = currentPage === 1; $('next').disabled = currentPage === pdf.numPages; }
});
