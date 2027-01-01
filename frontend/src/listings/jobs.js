const columns = {
  title: [
    'title',
    'jobtitle',
    'job',
    'position',
    'positiontitle',
    'role',
    'rolename',
    'jobrole',
    'opportunityname',
  ],
  company: ['company', 'companyname', 'employer', 'organization', 'organisation', 'employername'],
  url: [
    'url',
    'joburl',
    'joblink',
    'link',
    'postingurl',
    'jobpostingurl',
    'jobposturl',
    'listingurl',
    'originalurl',
    'jobposting',
    'jobpostinglink',
    'applylink',
    'applyurl',
    'applicationlink',
    'sourceurl',
    'jobpostlink',
    'opportunitylink',
  ],
  location: ['location', 'joblocation', 'city', 'worklocation', 'locations'],
  source: ['source', 'jobsource', 'platform', 'jobboard', 'website'],
  description: ['description', 'jobdescription', 'jd', 'summary', 'skills', 'requirements'],
  type: ['jobtype', 'type', 'employmenttype', 'commitment'],
  mode: ['workmode', 'workplace', 'workplacetype', 'remotestatus'],
};
const text = (value) => String(value ?? '').trim();
export function importedJob(values) {
  const entry = Object.fromEntries(Object.keys(columns).map((key) => [key, text(values[key])]));
  if (!entry.title || !entry.company) throw Error('Title and company are required');
  if (!/^https?:\/\//i.test(entry.url) || !URL.canParse(entry.url))
    throw Error('Use an original http or https listing link');
  const link = new URL(entry.url);
  if (link.username || link.password || entry.url.length > 2048) throw Error('Invalid listing link');
  if (
    entry.description.length > 14000 ||
    ['title', 'company', 'location', 'source', 'mode', 'type'].some((k) => entry[k].length > 200)
  )
    throw Error('Text exceeds the import limit');
  entry.url = link.href;
  const host = link.hostname.toLowerCase();
  if (/(^|\.)unstop\.com$/.test(host)) entry.source = 'Unstop';
  else if (/(^|\.)tealhq\.com$/.test(host)) entry.source = 'Teal';
  else entry.source = entry.source || 'Spreadsheet';
  return { ...entry, imported: true };
}
export function parseRows(rows) {
  const [header, ...data] = rows;
  if (!header) throw Error('The sheet is empty.');
  const names = header.cells.map((v) =>
    text(v)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ''),
  );
  const index = Object.fromEntries(
    Object.entries(columns).map(([key, aliases]) => [key, names.findIndex((name) => aliases.includes(name))]),
  );
  if (['title', 'company', 'url'].some((k) => index[k] < 0))
    throw Error(
      'Include Title, Company and URL headers in the first row. Download the template for an example.',
    );
  if (data.length > 1000) throw Error('Import up to 1,000 rows at a time.');
  const valid = [],
    errors = [];
  for (const { number, cells } of data) {
    if (!cells.some((c) => text(c))) continue;
    try {
      valid.push(importedJob(Object.fromEntries(Object.entries(index).map(([k, i]) => [k, cells[i]]))));
    } catch (e) {
      errors.push('Row ' + number + ' · ' + e.message);
    }
  }
  if (!valid.length && !errors.length) throw Error('The sheet has headers but no job rows.');
  return { valid, errors };
}
export function keyFor(job) {
  const url = new URL(job.url);
  for (const name of [...url.searchParams.keys()])
    if (/^utm_|^(gclid|fbclid)$/i.test(name)) url.searchParams.delete(name);
  url.searchParams.sort();
  return url.href;
}
export function merge(first, second) {
  const map = new Map();
  for (const job of [...first, ...second]) {
    const key = keyFor(job);
    if (!map.has(key)) map.set(key, job);
  }
  return [...map.values()];
}
export function searchJobs(jobs, { q = '', where = '', source = '', only = false }) {
  const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const area = where.toLowerCase().trim();
  return jobs.filter((job) => {
    if ((only && !job.imported) || (source && source !== job.source)) return false;
    const places = [job.location, job.mode].join(' ').toLowerCase();
    if (!places.includes(area)) return false;
    const haystack = [job.title, job.company, job.source, job.type, job.department, job.description, places]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
