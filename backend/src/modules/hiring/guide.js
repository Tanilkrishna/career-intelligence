const specialize = require('./topics');
const { randomInt, createHash } = require('node:crypto');
const { getModel } = require('../intelligence/preparation');
const UserSkill = require('../skills/userSkill.model');

// Only share scanner observations explicitly selected by the candidate.
async function projects(userId) {
  const records = await UserSkill.find({ userId, 'evidence.source': 'code_patterns' })
    .populate('skillId', 'name').sort({ _id: 1 }).lean();
  const groups = new Map();
  for (const record of records) {
    const skill = record.skillId?.name;
    const hit = record.evidence.find(e => e.source === 'code_patterns');
    if (!skill || !hit?.rawScore) continue;
    if (['React', 'Express', 'Mongoose'].includes(skill) && !hit.metadata?.bindingChecked) continue;
    for (const { url, file, pattern, line, sha } of hit.metadata?.locations || []) {
      const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\//.exec(url)?.[1];
      if (!repo || !file || !line) continue;
      if (!groups.has(repo)) groups.set(repo, []);
      groups.get(repo).push({ skill, file, pattern, line, sha, url, scanned: record.lastEvaluatedAt });
    }
  }
  return Array.from(groups, ([repo, sources]) => ({
    repo, sources, key: createHash('sha256').update(JSON.stringify(sources)).digest('hex')
  }));
}

const prompts = [
  ['Architecture', 'Trace a user action that reaches this file. Where does the result go?', 'A caller, data boundary and observable result.', 'What would break if this module moved?'],
  ['Implementation', 'Walk through the inputs, state changes and output at this line.', 'Concrete values and control flow in the sampled revision.', 'What happens with empty input?'],
  ['Contribution', 'Which part did you personally change? Explain how you checked any generated or reused code.', 'A specific change, collaborators or tools, and a verification step.', 'Can you show a related test or change history?'],
  ['Design', 'Why use this approach here? Describe a realistic alternative.', 'One constraint and a trade-off tied to this project.', 'When would the alternative be preferable?'],
  ['Debugging', 'Suppose this path starts returning unexpected results. How would you isolate the cause?', 'A reproduction, observations and a regression test.', 'How would you distinguish a bad input from a state issue?'],
  ['Reliability', 'What happens if this operation is repeated rapidly?', 'A plausible failure mode or reason it is safe, and a way to measure it.', 'What would you monitor first?'],
  ['Live change', 'Using a disposable copy, add a small test for a boundary case here. Explain the expected result before running it.', 'Clear boundary, concrete assertion and explanation of the outcome.', 'How would you make the test fail intentionally?']
];

async function buildGuide(job, project, loader = getModel) {
  const rows = job.skills.map(({ name, priority }) => ({ name, priority,
    found: project.sources.some(s => s.skill === name) }));
  const candidates = project.sources.slice(0, 40).map(source => {
    const match = rows.find(row => row.name === source.skill);
    return { source, score: match ? (match.priority === 'Required' ? 4 : 2) : 0, tie: randomInt(10000) };
  });
  let method = 'Requirement matching';
  try {
    const embed = await loader();
    if (embed) {
      const [query, ...vectors] = await embed([job.title + ' ' + job.description.slice(0, 900),
        ...candidates.map(({ source: s }) => [s.skill, s.pattern, s.file].join(' '))]);
      vectors.forEach((v, i) => { candidates[i].score += v.reduce((sum, x, j) => sum + x * query[j], 0); });
      method = 'Requirement matching + local MiniLM';
    }
  } catch { /* Offline deployments retain deterministic skill priorities. */ }
  candidates.sort((a,b) => b.score - a.score || b.tie - a.tie);
  const ordered = [], rest = [], seen = new Set();
  for (const { source } of candidates) {
    (seen.has(source.skill) ? rest : ordered).push(source);
    seen.add(source.skill);
  }
  const sources = ordered.concat(rest);
  const questions = prompts.map(([topic, task, rubric, follow], i) => {
    const source = sources[i % sources.length];
    [task, rubric, follow] = specialize(source, topic, [task, rubric, follow]);
    const context = source.skill + ' · ' + (source.pattern || 'code match') + ' in ' + source.file + ':' + source.line;
    return { topic, source, question: context + ' — ' + task, rubric, follow,
      probe: 'Show the exact step in ' + source.file + ' that supports your explanation. What would you check next?' };
  });
  return { method, rows, questions };
}
module.exports = { projects, buildGuide };
