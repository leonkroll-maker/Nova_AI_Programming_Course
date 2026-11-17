// Transparent keyword matching: no remote services or inferred qualifications.
const SKILLS = {
  JavaScript: ['javascript', 'js'], TypeScript: ['typescript'], Python: ['python'],
  Java: ['java'], 'C++': ['c++'], 'C#': ['c#'], SQL: ['sql', 'postgresql', 'mysql', 'sqlite'],
  React: ['react', 'reactjs', 'react.js'], Vue: ['vue', 'vue.js'], Angular: ['angular'],
  'Node.js': ['node.js', 'nodejs'], HTML: ['html', 'html5'], CSS: ['css', 'css3'],
  Git: ['git', 'github', 'gitlab'], Docker: ['docker'], Kubernetes: ['kubernetes', 'k8s'],
  AWS: ['aws', 'amazon web services'], Azure: ['azure'], 'Google Cloud': ['gcp', 'google cloud'],
  Linux: ['linux'], Excel: ['excel'], 'Power BI': ['power bi'], Tableau: ['tableau'],
  'Machine learning': ['machine learning'], 'Data analysis': ['data analysis', 'data analytics'],
  'Project management': ['project management'], Agile: ['agile', 'scrum'],
  Communication: ['communication'], Leadership: ['leadership', 'team lead'],
  'Customer service': ['customer service', 'customer support'], Sales: ['sales'],
  Marketing: ['marketing'], Figma: ['figma'], 'UX design': ['ux', 'user experience'],
  Accounting: ['accounting'], Nursing: ['nursing'], Teaching: ['teaching'],
};
function occurrences(text, alias) {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9+#])`, 'i').test(text);
}
export function profile(text) {
  const skills = Object.entries(SKILLS).filter(([, aliases]) => aliases.some(a => occurrences(text, a))).map(([name]) => name);
  const lines = text.split(/\n/).map(s => s.trim()).filter(Boolean);
  const experience = lines.filter(s => /\b(19|20)\d{2}\b|\b\d+\+?\s+years?\b/i.test(s)).slice(0, 12);
  return { skills, experience };
}
export function match(cv, job) {
  const candidate = profile(cv), required = profile(job);
  const matched = required.skills.filter(s => candidate.skills.includes(s));
  const missing = required.skills.filter(s => !candidate.skills.includes(s));
  return { candidate, required: required.skills, matched, missing,
    score: required.skills.length ? Math.round(100 * matched.length / required.skills.length) : null };
}
