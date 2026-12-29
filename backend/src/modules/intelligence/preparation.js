const path = require('node:path');
const fs = require('node:fs');
const weeklyPlan = require('../skills/weeklyPlan');
const model = 'Xenova/all-MiniLM-L6-v2';
const directory = path.resolve(__dirname, '../../../scratch/models');

// These are practice scenarios, never claims about the employer.
const exercises = [
  ['payments finance banking transfers fintech transactions', 'Transfer ledger', 'Record transfers with idempotency keys and reconcile balances.', 'Retry the same transfer twice and verify one debit.', 'How would you prevent a double debit after a timeout?'],
  ['frontend user interface accessible web browser design components React', 'Accessible product explorer', 'Build searchable results with keyboard navigation and loading states.', 'Simulate slow requests and check keyboard focus.', 'How would you keep the interface usable on a slow connection?'],
  ['cloud infrastructure DevOps deployment monitoring reliability Kubernetes', 'Service health monitor', 'Track latency and error rates and implement a rollback trigger.', 'Simulate an outage and show how the service recovers.', 'When should a deployment roll back automatically?'],
  ['data science analytics machine learning AI models prediction', 'Data quality pipeline', 'Validate input records, train a baseline and report evaluation metrics.', 'Test missing fields and changes in the input distribution.', 'How would you detect data leakage before deployment?'],
  ['mobile Android iOS application offline sync', 'Offline task queue', 'Store edits locally and synchronize changes on reconnect.', 'Reconcile conflicting edits from two devices.', 'Which changes should win a synchronization conflict?'],
  ['backend software API server distributed systems database', 'Job processing API', 'Build a validated API with persistent jobs and status updates.', 'Restart a worker mid-job and verify safe recovery.', 'How would you handle delivery of the same job twice?'],
  ['testing quality assurance automation QA verification', 'Release test suite', 'Automate a critical workflow with fixtures and failure reporting.', 'Reproduce an intermittent failure with deterministic inputs.', 'How would you choose which cases to automate first?']
];

let ready;
async function getModel() {
  if (!fs.existsSync(path.join(directory, model, 'onnx/model_quantized.onnx'))) return null;
  if (!ready) ready = (async () => {
    const { pipeline, env } = await import('@huggingface/transformers');
    env.localModelPath = directory;
    const embed = await pipeline('feature-extraction', model, {
      local_files_only: true, dtype: 'q8', device: 'cpu',
      session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 }
    });
    return async texts => (await embed(texts, { pooling: 'mean', normalize: true })).tolist();
  })();
  return ready;
}

async function prepare({ company, role, text, posting, projects, gaps = [], minutes }, loader = getModel) {
  const focus = [...posting.skills].sort((a,b) => Number(b.priority === 'Required') - Number(a.priority === 'Required'));
  const missing = gaps.filter(r => !r.supported).sort((a,b) => Number(b.priority === 'Required') - Number(a.priority === 'Required'));
  const skills = (missing.length ? missing : focus).slice(0, 3).map(r => r.name);
  const input = [role, role, skills.join(' '), ...posting.responsibilities, text.slice(0, 600)].join(' ').slice(0, 1000);
  const candidates = [...exercises.map(e => e[0]), ...projects.map(p => p.text.slice(0, 180))];
  let scores, method = 'Keyword matching';
  try {
    const embed = await loader();
    if (embed) {
      const [query, ...vectors] = await embed([input, ...candidates]);
      scores = vectors.map(v => v.reduce((s, x, i) => s + x * query[i], 0));
      method = 'Local MiniLM semantic matching';
    }
  } catch { /* No external inference or invented company facts on model failure. */ }
  scores ??= candidates.map(c => c.toLowerCase().split(/\s+/).filter(w => input.toLowerCase().split(/\s+/).includes(w)).length);
  const ranking = scores.slice(0, exercises.length);
  const index = ranking.indexOf(Math.max(...ranking));
  const [, title, task, test, question] = exercises[ranking[index] > 0 ? index : 5];
  const ranked = projects.map((p, i) => ({ ...p, relevance: scores[i + exercises.length] }))
    .sort((a,b) => b.relevance - a.relevance).slice(0, 3);
  const plan = weeklyPlan(gaps.length ? gaps : focus, minutes);
  if (plan.length) {
    plan[1].task = task + (skills.length ? ' Use ' + skills[0] + ' where appropriate.' : '');
    plan[2].task = test;
    plan[4].task = ranked.length ? 'Read the ' + ranked[0].name + ' documentation and compare one design choice with your project.' : plan[4].task;
  }
  const backed = gaps.find(row => row.code && !row.mentioned);
  const claim = gaps.find(row => row.mentioned && !row.code);
  const resumePrompt = backed ? 'If you wrote the sampled ' + backed.name + ' code, describe the problem, your change and a measured outcome for ' + company + '.'
    : claim ? 'Prepare a concrete example behind your ' + claim.name + ' mention. Be precise about your own contribution.'
    : 'Choose one result relevant to ' + (role || 'this role') + ' and explain how you measured it.';
  return { method, title, task, test, skills, projects: ranked, plan, resumePrompt,
    questions: [question, ...(ranked.length ? ['What would you test first if you joined the team maintaining ' + ranked[0].name + '?'] : []), skills.length ? 'Which decision in your ' + skills[0] + ' work would you change today?' :
      'How did you validate a design decision?', 'Describe a disagreement with a teammate and how you resolved it.',
      'What would you ask the ' + company + ' team about success in the first 90 days?'] };
}
module.exports = { prepare, getModel };
