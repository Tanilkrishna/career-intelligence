const { load } = require('cheerio');
const { read, cached } = require('./http');
const { extract } = require('../skills/jobMatch');

const normalize = name => name.toLowerCase().replace(/\b(incorporated|inc|ltd|corporation|corp|plc|limited|llc)\b\.?/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const directory = {
  microsoft: ['Microsoft', 'microsoft', 'MSFT', 'https://careers.microsoft.com/'],
  google: ['Google', 'google', null, 'https://www.google.com/about/careers/'],
  apple: ['Apple Inc.', 'apple', 'AAPL', 'https://www.apple.com/careers/'],
  amazon: ['Amazon (company)', 'amzn', 'AMZN', 'https://www.amazon.jobs/'],
  stripe: ['Stripe, Inc.', 'stripe', null, 'https://stripe.com/jobs', 'stripe'],
  github: ['GitHub', 'github', null, 'https://www.github.careers/'],
  netflix: ['Netflix', 'netflix', 'NFLX', 'https://jobs.netflix.com/'],
  meta: ['Meta Platforms', 'facebook', 'META', 'https://www.metacareers.com/'],
  openai: ['OpenAI', 'openai', null, 'https://openai.com/careers/'],
  shopify: ['Shopify', 'shopify', 'SHOP', 'https://www.shopify.com/careers/'],
  cloudflare: ['Cloudflare', 'cloudflare', 'NET', 'https://www.cloudflare.com/careers/', 'cloudflare'],
  gitlab: ['GitLab', null, 'GTLB', 'https://about.gitlab.com/jobs/', 'gitlab'],
  infosys: ['Infosys', 'infosys', 'INFY', 'https://www.infosys.com/careers/'],
  tcs: ['Tata Consultancy Services', null, null, 'https://www.tcs.com/careers']
};

const wikiUrl = title => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'));
async function identities(company) {
  const known = directory[normalize(company)];
  const titles = known ? [known[0]] : (await cached('wiki:' + company, 24, async () =>
    (await read('https://en.wikipedia.org/w/api.php?action=opensearch&search=' + encodeURIComponent(company) + '&limit=5&format=json'))[1])).data;
  return titles.filter(t => typeof t === 'string' && t.length <= 110).map(title => ({ title, url: wikiUrl(title) }));
}
async function background(title) {
  const page = await read('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replaceAll(' ', '_')));
  if (page.type !== 'standard' || !page.extract) return [];
  return [{ name: page.title, text: page.extract.slice(0, 850), url: wikiUrl(page.title), date: page.timestamp,
    source: 'Wikipedia · CC BY-SA · last edited', confidence: 'Secondary reference' }];
}

async function projects(org, company, mapped) {
  const base = 'https://api.github.com/orgs/' + org;
  const info = await read(base);
  if (!mapped && normalize(info.name || '') !== normalize(company)) return [];
  const repos = await read(base + '/repos?type=public&per_page=30&sort=pushed');
  return repos.filter(r => !r.fork && !r.archived && !r.private && r.description &&
    r.owner?.login?.toLowerCase() === org && /^[\w.-]+$/.test(r.name)).map(r => ({
    name: r.name, text: r.description.slice(0, 270), language: r.language,
    technologies: [...new Set([r.language, ...extract((r.topics || []).join(' ') + ' ' + r.description)].filter(Boolean))],
    source: 'GitHub · ' + org + ' · last push', url: 'https://github.com/' + org + '/' + r.name,
    date: r.pushed_at, confidence: mapped ? 'Public repository' : 'Organization name match only'
  })).slice(0, 10);
}

async function filings(company, ticker) {
  const { data } = await cached('sec-index', 24, async () => Object.values(await read('https://www.sec.gov/files/company_tickers.json')));
  const matches = data.filter(row => ticker ? row.ticker === ticker : normalize(row.title) === normalize(company));
  if (matches.length !== 1) return [];
  const issuer = matches[0];
  const cik = String(issuer.cik_str).padStart(10, '0');
  const root = 'https://data.sec.gov/api/xbrl/companyconcept/CIK' + cik + '/us-gaap/';
  const series = await Promise.allSettled(['RevenueFromContractWithCustomerExcludingAssessedTax','Revenues','NetIncomeLoss']
    .map(tag => read(root + tag + '.json')));
  const result = [];
  for (const metric of ['Revenue','Net income']) {
    const entries = series.flatMap((r, i) => r.status === 'fulfilled' && (i === 2) === (metric === 'Net income') ?
      r.value.units?.USD || [] : []).filter(e => ['10-K','20-F'].includes(e.form) && e.fp === 'FY' &&
        (Date.parse(e.end) - Date.parse(e.start)) / 86400000 >= 350 &&
        (Date.parse(e.end) - Date.parse(e.start)) / 86400000 <= 380 && Number.isFinite(e.val))
      .sort((a,b) => b.end.localeCompare(a.end) || b.filed.localeCompare(a.filed));
    const seen = new Set();
    for (const row of entries) {
      if (seen.has(row.end) || seen.size === 2) continue;
      seen.add(row.end);
      result.push({ name: metric + ' · year ended ' + row.end, text: issuer.title + ' · USD ' + row.val.toLocaleString('en-US'),
        date: row.filed, source: 'SEC ' + row.form + ' · filed', confidence: 'Regulatory filing',
        url: 'https://www.sec.gov/Archives/edgar/data/' + issuer.cik_str + '/' + row.accn.replaceAll('-', '') + '/' + row.accn + '-index.htm' });
    }
  }
  return result;
}

function headlines(xml, company) {
  const $ = load(xml, { xml: true });
  const seen = new Set();
  return $('item').toArray().flatMap(item => {
    const field = name => $(item).find(name).first().text().trim();
    const text = field('title');
    const url = field('link');
    const date = Date.parse(field('pubDate'));
    if (!/^https:\/\/news\.google\.com\//.test(url) || !Number.isFinite(date) || seen.has(text) ||
      !normalize(text).includes(normalize(company))) return [];
    seen.add(text);
    const category = /layoff|lawsuit|breach|fraud|scam|job cuts?|fines?\b|restructur/i.test(text) ? 'risk'
      : /hiring|openings|recruit|new jobs/i.test(text) ? 'hiring' : 'news';
    return [{ category, text, date: new Date(date).toISOString(), url, source: field('source') || 'Google News',
      confidence: 'Reported headline · verify context' }];
  });
}

async function news(company) {
  const query = encodeURIComponent('"' + company + '" (business OR hiring OR layoffs OR products) when:90d');
  const xml = await read('https://news.google.com/rss/search?q=' + query + '&hl=en-US&gl=US&ceid=US:en', { raw: true });
  const items = headlines(xml, company);
  return ['news','hiring','risk'].flatMap(type => items.filter(i => i.category === type)
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0, 3));
}

const topics = {
  interviews: ['interview process', /interview|recruitment process|screening round/i],
  workplace: ['employee reviews culture', /culture|workplace|employee experience|staff morale|work.life balance/i],
  compensation: ['salary range', /salar(?:y|ies)|pay band|compensation|base pay/i],
  engineering: ['engineering blog technology stack', /engineering|technology stack|developer tools/i],
  careers: ['career paths training opportunities', /internship|apprenticeship|career development|training program/i]
};

async function workplaceNews(company) {
  const query = encodeURIComponent('"' + company + '" (interview OR salary OR workplace OR engineering OR internship) when:180d');
  const xml = await read('https://news.google.com/rss/search?q=' + query + '&hl=en-US&gl=US&ceid=US:en', {raw:true});
  return headlines(xml, company);
}

async function search(company, topic) {
  const q = encodeURIComponent('"' + company + '" ' + topic);
  const data = await read('https://api.search.brave.com/res/v1/web/search?q=' + q + '&count=5', {
    headers: { 'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY }
  });
  return (data.web?.results || []).flatMap(r => {
    if (!/^https:\/\//i.test(r.url)) return [];
    const text = load(r.title + ' — ' + (r.description || '')).text().slice(0, 430);
    if (!normalize(text).includes(normalize(company))) return [];
    return [{ text, url: r.url, source: new URL(r.url).hostname, date: r.page_age,
      confidence: 'Search excerpt · unverified' }];
  }).slice(0, 3);
}

async function openings(board) {
  const { jobs } = await read('https://boards-api.greenhouse.io/v1/boards/' + board + '/jobs', { limit: 5000000 });
  return jobs.filter(j => /^https:\/\//.test(j.absolute_url)).slice(0, 4).map(j => ({
    text: [j.title, j.location?.name].filter(Boolean).join(' · '), url: j.absolute_url,
    date: j.updated_at, source: 'Greenhouse · updated', confidence: 'Public listing'
  }));
}

async function research({ company, title, org, role, location }) {
  const id = normalize(company);
  const known = directory[id];
  const mapped = known && known[0] === title;
  const handle = org?.toLowerCase() || (mapped ? known[1] : null) || id;
  const tasks = [
    ['news', 6, company, () => news(company)],
    ['financials', 24, id, () => filings(company, mapped && known[2])]
  ];
  if (title) tasks.push(['overview', 168, title, () => background(title)]);
  if (/^[a-z\d][a-z\d-]{0,38}$/.test(handle)) {
    tasks.push(['projects', 24, [id, handle, title], () => projects(handle, company, mapped && known[1] === handle)]);
  }
  if (mapped && known[4]) tasks.push(['openings', 6, known[4], () => openings(known[4])]);
  if (process.env.BRAVE_SEARCH_API_KEY) {
    for (const [key, [query]] of Object.entries(topics)) {
      const scope = ['interviews','compensation'].includes(key) ? [role, location].filter(Boolean).join(' ') : '';
      tasks.push([key, 24, [company, scope], () => search(company, scope + ' ' + query)]);
    }
  } else {
    tasks.push(['workplaceNews', 12, company, () => workplaceNews(company)]);
  }
  const results = await Promise.all(tasks.map(async ([key, hours, identity, run]) => {
    try {
      const { data, checked } = await cached(JSON.stringify([key,identity]), hours, run);
      return [key, { checked, records: data, state: data.length ? 'available' : 'no match' }];
    } catch { return [key, { records: [], state: 'unavailable' }]; }
  }));
  const sources = Object.fromEntries(results);
  if (sources.workplaceNews) {
    const { records, checked, state } = sources.workplaceNews;
    for (const [key, [, pattern]] of Object.entries(topics)) {
      const matches = records.filter(item => pattern.test(item.text)).slice(0, 2);
      sources[key] = { checked, records: matches,
        state: state === 'unavailable' ? state : matches.length ? 'available' : 'no match' };
    }
    delete sources.workplaceNews;
  }
  return { sources, careersUrl: mapped ? known[3] : null,
    searchEnabled: Boolean(process.env.BRAVE_SEARCH_API_KEY) };
}
module.exports = { identities, research, headlines, filings, directory, normalize };
