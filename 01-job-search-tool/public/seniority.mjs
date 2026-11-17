export const SENIORITY_LABELS = {
  internship: "Internship",
  entry: "Entry-level",
  senior: "Senior",
  lead: "Lead/Principal",
  unknown: "Unspecified",
};

const RULES = [
  { level: "internship", pattern: /\b(praktikum|praktikant(?:in)?|intern(?:ship)?|werkstudent(?:in)?|working student)\b/i },
  { level: "entry", pattern: /\b(junior|entry.?level|graduate|trainee|associate)\b/i },
  { level: "lead", pattern: /\b(lead|head of|principal|director|staff)\b/i },
  { level: "senior", pattern: /\b(senior|sr\.)\b/i },
];

export function deriveSeniority(title) {
  const text = String(title || "");
  for (const { level, pattern } of RULES) {
    if (pattern.test(text)) return level;
  }
  return "unknown";
}
