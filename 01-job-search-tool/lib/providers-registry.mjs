import { fetchJobs as fetchGreenhouse } from "../providers/greenhouse.mjs";
import { fetchJobs as fetchAshby } from "../providers/ashby.mjs";
import { fetchJobs as fetchLever } from "../providers/lever.mjs";
import { fetchJobs as fetchSmartRecruiters } from "../providers/smartrecruiters.mjs";
import { fetchJobs as fetchWorkable } from "../providers/workable.mjs";
import { fetchJobs as fetchRecruitee } from "../providers/recruitee.mjs";
import { fetchJobs as fetchTeamtailor } from "../providers/teamtailor.mjs";

export const PROVIDERS = {
  greenhouse: fetchGreenhouse,
  ashby: fetchAshby,
  lever: fetchLever,
  smartrecruiters: fetchSmartRecruiters,
  workable: fetchWorkable,
  recruitee: fetchRecruitee,
  teamtailor: fetchTeamtailor,
};

export const PROVIDER_PROBE_ORDER = [
  "greenhouse",
  "ashby",
  "lever",
  "smartrecruiters",
  "workable",
  "recruitee",
  "teamtailor",
];
