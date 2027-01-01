const { read, cached } = require('./http');

// Public employer boards only. Request parameters never choose outbound URLs.
const boards = [
  ['Greenhouse', 'Stripe', 'stripe'],
  ['Greenhouse', 'Coinbase', 'coinbase'],
  ['Greenhouse', 'Razorpay', 'razorpaysoftwareprivatelimited'],
  ['Lever', 'Paytm', 'paytm'],
  ['Lever', 'Zoox', 'zoox'],
  ['Ashby', 'Linear', 'linear'],
  ['Ashby', 'Notion', 'Notion'],
];
function feed(source, slug) {
  if (source === 'Greenhouse') return 'https://boards-api.greenhouse.io/v1/boards/' + slug + '/jobs';
  if (source === 'Lever') return 'https://api.lever.co/v0/postings/' + slug + '?mode=json';
  return 'https://api.ashbyhq.com/posting-api/job-board/' + slug;
}
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 200) : '');
function normalize(board, payload) {
  const [source, company, slug] = board;
  const jobs = source === 'Lever' ? payload : payload?.jobs;
  if (!Array.isArray(jobs)) throw Error('Unexpected feed');
  const result = [];
  for (const item of jobs) {
    if (!item || (source === 'Ashby' && item.isListed !== true)) continue;
    const title = clean(item.title || item.text);
    const url = item.absolute_url || item.hostedUrl || item.jobUrl;
    if (!title || typeof url !== 'string' || url.length > 2048 || !URL.canParse(url)) continue;
    const link = new URL(url);
    if (link.protocol !== 'https:' || link.username || link.password) continue;
    const location = clean(item.location?.name || item.categories?.location || item.location);
    const department = clean(item.department || item.categories?.department);
    const mode = clean(item.workplaceType) || (item.isRemote ? 'Remote' : '');
    const type = clean(item.employmentType || item.categories?.commitment);
    const researchUrl =
      source === 'Greenhouse' && /^\d+$/.test(String(item.id))
        ? 'https://job-boards.greenhouse.io/' + slug + '/jobs/' + item.id
        : link.href;
    result.push({ source, company, title, location, department, mode, type, url: link.href, researchUrl });
  }
  if (jobs.length && !result.length && jobs.some((item) => item?.isListed !== false))
    throw Error('No valid listings');
  return result;
}
async function listings(get = read, cache = cached) {
  const results = await Promise.allSettled(
    boards.map((board) => {
      const url = feed(board[0], board[2]);
      return cache('jobs:' + url, 0.25, async () =>
        normalize(board, await get(url, { limit: 6500000, timeout: 10000 })),
      );
    }),
  );
  const jobs = new Map(),
    batches = [];
  const sources = results.map((result, i) => {
    const [source, company] = boards[i];
    if (result.status === 'rejected') return { source, company, available: false };
    const { data, checked } = result.value;
    batches.push(data);
    return { source, company, available: true, checked, count: data.length };
  });
  // Rotate through boards so large employers do not dominate the first page.
  for (let i = 0; i < Math.max(0, ...batches.map((batch) => batch.length)); i++) {
    for (const batch of batches) if (batch[i]) jobs.set(batch[i].url, batch[i]);
  }
  return { jobs: [...jobs.values()], sources };
}
module.exports = { listings, normalize };
