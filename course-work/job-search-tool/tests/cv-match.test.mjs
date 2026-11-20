import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profile, match } from '../public/cv-match.mjs';
test('matches aliases without treating JavaScript as Java or salesforce as sales', () => {
  assert.deepEqual(profile('JavaScript, nodejs, C++, C# and Salesforce').skills, ['JavaScript', 'C++', 'C#', 'Node.js']);
});
test('scores recognized job skills, deduplicating repeated aliases', () => {
  const result = match('Python and PostgreSQL', 'Python, SQL, MySQL and Docker');
  assert.equal(result.score, 67);
  assert.deepEqual(result.missing, ['Docker']);
});
test('no recognized requirements means no score rather than perfect match', () => {
  assert.equal(match('Python', 'An enthusiastic colleague').score, null);
});
test('experience remains dated excerpts rather than invented years', () => {
  assert.deepEqual(profile('Developer\n2020–2023 Example Inc\nEducation 2019').experience, ['2020–2023 Example Inc', 'Education 2019']);
});

import { rankSavedJobs } from '../public/saved-matches.mjs';
test('saved jobs rank by coverage with insufficient information last', () => {
  const jobs = [
    { id: 'missing', title: 'Python developer' },
    { id: 'partial', description: 'Python and Docker' },
    { id: 'unknown', description: 'An enthusiastic colleague' },
    { id: 'best', description: 'Python and SQL' },
    { id: 'zero', description: 'React' },
  ];
  const ranked = rankSavedJobs('Python PostgreSQL', jobs);
  assert.deepEqual(ranked.map(item => item.job.id), ['best', 'partial', 'zero', 'missing', 'unknown']);
  assert.equal(ranked[0].result.score, 100);
  assert.equal(ranked[1].result.score, 50);
  assert.equal(ranked[2].result.score, 0);
  assert.equal(ranked[3].result, null);
  assert.equal(ranked[4].result.score, null);
  assert.equal(jobs[0].description, undefined);
});
