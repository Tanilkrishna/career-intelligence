// Local, disposable accounts only. Does not require production credentials.
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');
const root = 'http://127.0.0.1:5000/api/v1';
let token;

async function request(path, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(root + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw Error(path + ' HTTP ' + response.status + ' ' + result.message);
  return result;
}

async function measure(name, run, limit) {
  await run();
  const timings = [];
  for (let batch = 0; batch < 10; batch++) {
    await Promise.all(Array.from({ length: 4 }, async () => {
      const time = performance.now();
      await run();
      timings.push(performance.now() - time);
    }));
  }
  const p95 = timings.sort((a,b) => a - b)[Math.ceil(0.95 * timings.length) - 1];
  console.log(name, timings.length, 'requests, p95', p95.toFixed(1), 'ms');
  assert.ok(p95 < limit);
}

async function main() {
  const registration = await request('/auth/register', { email: randomUUID() + '@example.org', password: randomUUID() });
  token = registration.data.accessToken;
  await request('/users/me/onboarding', { targetRole: 'Frontend Engineer', techStack: 'frontend',
    experienceLevel: 'Beginner', dailyTime: 30 }, 'PUT');
  const text = 'Skills\nReact, TypeScript\nExperience\n' +
    'Built accessible React dashboards with reusable components. Improved page speed by 15%.\n'.repeat(45);
  await measure('Dashboard', () => request('/career/state?recommendations=false'), 1000);
  await measure('Resume', () => request('/skills/assessments/resume', { text }), 5000);
  const posting = { text: 'Required: Node.js, React, TypeScript. Preferred: SQL' };
  const first = await request('/skills/assessments/match', posting);
  await measure('Job comparison', async () => {
    assert.deepEqual(await request('/skills/assessments/match', posting), first);
  }, 1000);
  if (process.argv.includes('--github')) {
    const time = performance.now();
    const job = await request('/analysis/run', { githubUrl: 'Tanilkrishna/career-intelligence' });
    while (performance.now() - time < 90000) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const { data } = await request('/analysis/status/' + job.data.id);
      if (data.status === 'failed') throw Error(data.error);
      if (data.status === 'completed') {
        console.log('One live scan, seconds', (performance.now() - time) / 1000, data.metadata);
        return;
      }
    }
    throw Error('Scan timed out');
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
