const test = require('node:test');
const assert = require('node:assert/strict');
const { listings, normalize } = require('../src/modules/intelligence/listings');
test('greenhouse keeps custom employer links and constructs the supported research URL', () => {
  const [job] = normalize(['Greenhouse', 'Stripe', 'stripe'], {
    jobs: [
      {
        id: 123,
        title: 'Engineer',
        location: { name: 'India' },
        absolute_url: 'https://stripe.com/jobs/search?gh_jid=123',
      },
    ],
  });
  assert.equal(job.url, 'https://stripe.com/jobs/search?gh_jid=123');
  assert.equal(job.researchUrl, 'https://job-boards.greenhouse.io/stripe/jobs/123');
  assert.equal(job.location, 'India');
});
test('Ashby only lists public postings and rejects non-HTTPS links', () => {
  const entry = { title: 'Analyst', jobUrl: 'https://jobs.ashbyhq.com/example/3', isListed: true };
  const jobs = normalize(['Ashby', 'Example', 'example'], {
    jobs: [entry, { ...entry, isListed: false }, { ...entry, jobUrl: 'javascript:alert(1)' }],
  });
  assert.equal(jobs.length, 1);
});
test('outages are isolated, duplicates merged and Lever categories searchable', async () => {
  const get = async (url) => {
    if (!url.startsWith('https://api.lever.co/')) throw Error('offline');
    return [
      {
        text: 'Designer',
        hostedUrl: 'https://jobs.lever.co/test/1',
        categories: { location: 'Delhi', department: 'UX' },
      },
    ];
  };
  const result = await listings(get, async (k, h, load) => ({ data: await load(), checked: 'now' }));
  assert.equal(result.jobs.length, 1);
  assert.equal(result.jobs[0].department, 'UX');
  assert.equal(result.sources.filter((s) => !s.available).length, 5);
});
