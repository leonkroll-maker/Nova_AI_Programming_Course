import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import yaml from "js-yaml";
import { matchesTitleFilter } from "./filter.mjs";
import { mergeJobs } from "./store.mjs";

const execFileAsync = promisify(execFile);

const MAX_BUDGET_USD = 2.0;
const TIMEOUT_MS = 4 * 60 * 1000; // hard kill safeguard, observed runs take ~1-3 min

const RESULT_SCHEMA = JSON.stringify({
  type: "object",
  properties: {
    found: { type: "boolean" },
    sourceUrl: { type: "string" },
    jobs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          location: { type: "string" },
          url: { type: "string" },
          postedAt: { type: ["string", "null"] },
        },
        required: ["title", "url"],
      },
    },
  },
  required: ["found", "jobs"],
});

function buildPrompt(name) {
  return (
    `Find current open job postings at the company "${name}". Search the web for their ` +
    `official careers page or public job board (do not use LinkedIn or Indeed - those are ` +
    `off limits). If you find a page listing open roles, extract up to 20 of them with title, ` +
    `location, and a direct URL to the posting. Respond with structured JSON only per the schema: ` +
    `found (true if you located a job listing page, even if 0 open roles matched), sourceUrl ` +
    `(the careers page you used), jobs (array of {title, location, url, postedAt}).`
  );
}

function titleCase(name) {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// Spawns the `claude` CLI in headless mode, authenticated via the machine's
// existing Claude Code login (no separate API key: it runs on the user's Claude
// subscription and counts against its usage limits). Uses execFile (not a
// shell) so the user-supplied company name can never be interpreted as shell
// syntax. Only web search/fetch are allowed. File, shell and sub-agent tools
// (Bash, Edit, Write, NotebookEdit, Read, Glob, Grep, Task) are explicitly
// denied, and the CLI runs in an empty temporary directory, so prompt-injected
// web content has no project files to work with. No permission bypass, and
// ANTHROPIC_API_KEY is removed from the child environment so the run can never
// be billed to an API key. User-level Claude settings still apply to the CLI.
async function runDeepSearch(name) {
  const args = [
    "-p",
    buildPrompt(name),
    "--output-format",
    "json",
    "--json-schema",
    RESULT_SCHEMA,
    "--allowedTools",
    "WebSearch,WebFetch",
    "--disallowedTools",
    "Bash,Edit,Write,NotebookEdit,Read,Glob,Grep,Task",
    "--max-budget-usd",
    String(MAX_BUDGET_USD),
  ];

  // Never fall back to (billed) API-key auth: the CLI must use the subscription login.
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;

  const cwd = await mkdtemp(path.join(tmpdir(), "deep-search-"));
  try {
    const { stdout } = await execFileAsync("claude", args, {
      cwd,
      env,
      timeout: TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024,
    });
    return JSON.parse(stdout);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

export async function deepSearchCompany(name) {
  const configRaw = await readFile(new URL("../config.yml", import.meta.url), "utf-8");
  const config = yaml.load(configRaw);
  const titleFilter = config.title_filter || {};

  let cliResult;
  try {
    cliResult = await runDeepSearch(name);
  } catch (err) {
    return {
      companyName: name,
      found: false,
      error: `Deep search failed: ${err.message}`,
      newCount: 0,
      totalMatched: 0,
    };
  }

  if (cliResult.is_error) {
    return {
      companyName: name,
      found: false,
      error: cliResult.errors?.join("; ") || "Deep search did not complete",
      newCount: 0,
      totalMatched: 0,
    };
  }

  const output = cliResult.structured_output || {};
  const rawJobs = output.jobs || [];
  const displayName = titleCase(name);

  const jobs = rawJobs
    .filter((job) => job.title && job.url)
    .map((job) => ({
      id: job.url,
      title: job.title,
      company: displayName,
      location: job.location || "",
      url: job.url,
      postedAt: job.postedAt || null,
    }));

  const filtered = jobs.filter((job) => matchesTitleFilter(job.title, titleFilter));

  const { newCount } = mergeJobs(filtered);

  return {
    companyName: name,
    found: Boolean(output.found),
    sourceUrl: output.sourceUrl || null,
    totalMatched: filtered.length,
    newCount,
    costUsd: cliResult.total_cost_usd || null,
  };
}
