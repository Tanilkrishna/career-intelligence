// Only provider adapters construct request URLs. Never fetch a user supplied URL.
const origins = new Set(['en.wikipedia.org', 'api.github.com', 'www.sec.gov', 'data.sec.gov',
  'boards-api.greenhouse.io', 'api.lever.co', 'api.ashbyhq.com', 'news.google.com',
  'api.search.brave.com']);
async function read(url, { timeout = 8500, headers, limit = 2_500_000, raw = false } = {}) {
  const target = new URL(url);
  if (!origins.has(target.hostname) || target.protocol !== 'https:' || target.port) throw Error('Invalid source');
  const res = await fetch(target, {
    redirect: 'error', signal: AbortSignal.timeout(timeout),
    headers: { 'User-Agent': process.env.RESEARCH_USER_AGENT || 'CareerIntelligence/1.0 (company research)', ...headers }
  });
  if (!res.ok || !res.body) {
    await res.body?.cancel();
    throw Error('Source returned ' + res.status);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > limit) throw Error('Source too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return raw ? text : JSON.parse(text);
}

// Entries contain only public records. Failed lookups are never cached.
const cache = new Map();
const pending = new Map();
function cached(key, hours, load) {
  const entry = cache.get(key);
  if (entry?.until > Date.now()) return Promise.resolve(entry.value);
  if (pending.has(key)) return pending.get(key);
  if (pending.size >= 32) return Promise.reject(Error('Busy'));
  const task = Promise.resolve().then(load).then(data => {
    const value = { data, checked: new Date().toISOString() };
    if (cache.size >= 300) cache.delete(cache.keys().next().value);
    cache.set(key, { value, until: Date.now() + hours * 3600000 });
    return value;
  }).finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}

module.exports = { read, cached };
