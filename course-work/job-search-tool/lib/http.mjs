// Shared default User-Agent for provider fetches. Some ATS/job-board APIs
// silently block or return empty responses to requests with no User-Agent
// (RemoteOK is a confirmed case) — sending one everywhere avoids that failure
// mode looking identical to "this board has no jobs."
export const DEFAULT_HEADERS = {
  "User-Agent": "Nova_JobSearchTool (+https://github.com/leonkroll-maker/Nova_AI_Programming_Course)",
};
