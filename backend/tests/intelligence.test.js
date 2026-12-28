const test = require('node:test');
const assert = require('node:assert/strict');
const { details, analyzePosting, importJob } = require('../src/modules/intelligence/posting');
const { compare } = require('../src/modules/skills/jobMatch');
const { prepare } = require('../src/modules/intelligence/preparation');
const { headlines, identities, research } = require('../src/modules/intelligence/research');
const { cached, read } = require('../src/modules/intelligence/http');

test('extracts editable metadata, preserves requirements and distinguishes hiring from practice', () => {
  const text = 'Developer at Acme\nLocation: Dublin\nAbout us\nWe use AWS.\nRequired: Java and Spring Boot\nPreferred: Kafka\nSalary €70,000\nTwo interview rounds';
  assert.deepEqual(details(text), { role: 'Developer', company: 'Acme', location: 'Dublin' });
  const post = analyzePosting(text);
  assert.deepEqual(post.skills.map(s => s.name), ['Java', 'Spring Boot', 'Kafka']);
  assert.equal(post.skills.at(-1).priority, 'Preferred');
  assert.equal(post.hiring.length, 1);
  assert.equal(post.pay[0], 'Salary €70,000');
  assert.deepEqual(compare(text, null, {}, []).rows.map(r => r.name), post.skills.map(s => s.name));
});

test('board links use fixed API routes, drop tracking and retain job metadata', async () => {
  const job = await importJob('https://job-boards.greenhouse.io/company/jobs/123?tracking=abc', async url => {
    assert.equal(url, 'https://boards-api.greenhouse.io/v1/boards/company/jobs/123');
    return { title: 'Engineer', location: { name: 'Remote' }, content: '&lt;p&gt;React &amp;amp; SQL&lt;/p&gt;' };
  });
  assert.equal(job.text, 'React & SQL');
  assert.equal(job.location, 'Remote');
  assert.equal(job.url.includes('?'), false);
  const lever = await importJob('https://jobs.lever.co/acme/abc', async () => ({
    text: 'Dev', descriptionPlain: 'Cloud', lists: [{text:'Required', content:'<li>Java</li>'}]
  }));
  assert.match(lever.text, /Required\nJava/);
  const ashby = await importJob('https://jobs.ashbyhq.com/acme/xyz', async () =>
    ({jobs:[{ id:'xyz', title:'QA', descriptionPlain:'SQL' }]}));
  assert.equal(ashby.role, 'QA');
});

test('unsupported URL inputs never trigger outbound reads', async () => {
  let calls = 0;
  for (const url of ['http://jobs.lever.co/a/b','https://other.example/jobs/1','https://jobs.lever.co/a/b/extra']) {
    await assert.rejects(importJob(url, async () => calls++), {statusCode:400});
  }
  await assert.rejects(read('https://example.org/'), /Invalid source/);
  assert.equal(calls, 0);
});

test('public cache coalesces concurrent requests, expires and retries failed lookups', async () => {
  let calls = 0;
  const run = () => cached('sample-cache',1, async () => ++calls);
  await Promise.all([run(),run(),run()]);
  assert.equal(calls,1);
  await assert.rejects(cached('retry',1,async () => { throw Error('offline'); }));
  assert.equal((await cached('retry',0,async () => 1)).data,1);
  assert.equal((await cached('retry',1,async () => 2)).data,2);
});

test('headline filtering keeps publisher and date and separates reported risks', () => {
  const item = name => '<item><title>' + name + ' layoffs reported</title><link>https://news.google.com/rss/articles/1</link><pubDate>2026-03-01</pubDate><source>Paper</source></item>';
  const news = headlines('<rss>' + item('Acme') + item('Acme') + item('Other') + '</rss>', 'Acme');
  assert.equal(news.length,1);
  assert.equal(news[0].source,'Paper');
  assert.equal(news[0].category,'risk');
});

test('missing sources degrade independently and no fabricated organization is substituted', async t => {
  t.mock.method(global, 'fetch', async () => { throw Error('offline'); });
  const result = await research({company:'UnlistedExample',title:'UnlistedExample'});
  assert.equal(result.careersUrl,null);
  for (const v of Object.values(result.sources)) assert.equal(v.state,'unavailable');
  assert.equal((await identities('Apple'))[0].title, 'Apple Inc.');
});

test('semantic recommendations and public technology never increase evidence coverage', async () => {
  const text = 'Required: React, SQL';
  const report = compare(text, null, {React:100}, []);
  const params = {text, company:'Acme', role:'Engineer',posting:analyzePosting(text),
    projects:[{name:'infra',text:'Docker'},{name:'ui',text:'React'}],gaps:report.rows, minutes:45};
  const model = async () => async texts => texts.map((v,i) => i === 0 || v === 'React' ? [1,0] : [0,1]);
  const advice = await prepare(params, model);
  assert.equal(advice.projects[0].name, 'ui');
  assert.deepEqual(advice.skills, ['SQL']);
  assert.equal(advice.plan.length,7);
  assert.equal(advice.plan[0].minutes,45);
  assert.equal(report.covered,1);
  assert.equal(report.rows.length,2);
  const fallback = await prepare(params, async () => { throw Error('No model'); });
  assert.equal(fallback.method,'Keyword matching');
});

test('public report needs no account, skips third parties on posting-only and rejects mismatched identities', async t => {
  const express = require('express');
  const app = express();
  app.use(express.json(), require('../src/modules/intelligence/routes'));
  app.use((err, req, res, next) => res.status(err.statusCode || 500).json({message:err.message}));
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  const client = global.fetch;
  const requests = [];
  t.mock.method(global,'fetch',async url => {
    requests.push(String(url));
    throw Error('source down');
  });
  const body = {company:'Microsoft', role:'Backend developer', text:'Private posting text. Required: React, SQL'};
  const send = options => client('http://127.0.0.1:' + server.address().port + '/report', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...body,...options})
  });
  assert.equal((await send({title:'Apple Inc.'})).status,400);
  const response = await send({postingOnly:true});
  assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const report = await response.json();
  assert.deepEqual(report.sources,{});
  assert.equal(requests.length,0);
  assert.equal(report.posting.skills.length,2);
  const partial = await (await send({title:'Microsoft'})).json();
  assert.equal(partial.sources.overview.state,'unavailable');
  assert.ok(requests.length);
  assert.ok(requests.every(url => !decodeURIComponent(url).includes('Private posting')));
  assert.deepEqual(partial.posting.skills,report.posting.skills);
});

test('optional web search scopes salary to the role and labels excerpts', async t => {
  const before = process.env.BRAVE_SEARCH_API_KEY;
  process.env.BRAVE_SEARCH_API_KEY = 'fixture';
  t.after(() => {
    if (before === undefined) delete process.env.BRAVE_SEARCH_API_KEY;
    else process.env.BRAVE_SEARCH_API_KEY = before;
  });
  const queries = [];
  t.mock.method(global, 'fetch', async (url, config) => {
    if (url.hostname !== 'api.search.brave.com') throw Error('offline');
    assert.equal(config.headers['X-Subscription-Token'], 'fixture');
    queries.push(url.searchParams.get('q'));
    return Response.json({ web: { results: [
      {title:'ExampleCo', description:'<b>Reported</b> experience', url:'https://example.org/review'},
      {title:'Another employer', description:'Unrelated', url:'https://example.org/other'}
    ] } });
  });
  const result = await research({ company:'ExampleCo', role:'Engineer', location:'Dublin' });
  assert.equal(queries.length,5);
  assert.ok(queries.includes('"ExampleCo" Engineer Dublin salary range'));
  const { records } = result.sources.compensation;
  assert.equal(records.length,1);
  assert.match(records[0].confidence,/unverified/);
  assert.equal(records[0].text,'ExampleCo — Reported experience');
});
