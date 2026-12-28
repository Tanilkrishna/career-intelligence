const { load } = require('cheerio');
const AppError = require('../../core/AppError');
const { read } = require('./http');
const { requirements } = require('../skills/jobMatch');

function plain(html) {
  const $ = load(html || '');
  $('script,style,iframe').remove();
  $('li,p,h1,h2,h3,h4,br,div').each((_, el) => $(el).after('\n'));
  return $('body').text().replace(/\s*\n\s*/g, '\n').trim();
}

async function importJob(input, get = read) {
  const invalid = new AppError('Paste the job text or use a public Greenhouse, Lever or Ashby job link.', 400);
  let url;
  try { url = new URL(input); } catch { throw invalid; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw invalid;
  const match = url.pathname.match(/^\/([a-z0-9_-]{1,80})\/(?:jobs\/)?([a-z0-9-]{1,80})\/?$/i);
  if (!match) throw invalid;
  const [, board, id] = match;
  let company, role, location, text, date;
  if (['boards.greenhouse.io', 'job-boards.greenhouse.io'].includes(url.hostname) && /^\d+$/.test(id)) {
    const job = await get('https://boards-api.greenhouse.io/v1/boards/' + board + '/jobs/' + id);
    ({ company_name: company, title: role, updated_at: date } = job);
    location = job.location?.name;
    text = plain(plain(job.content).includes('<') ? plain(job.content) : job.content);
    for (const range of job.pay_input_ranges || []) {
      text += '\nSalary ' + [range.min_cents / 100, range.max_cents / 100, range.currency_type, range.title].join(' ');
    }
  } else if (url.hostname === 'jobs.lever.co') {
    const job = await get('https://api.lever.co/v0/postings/' + board + '/' + id + '?mode=json');
    role = job.text;
    location = job.categories?.location;
    date = job.createdAt ? new Date(job.createdAt).toISOString() : null;
    text = [job.descriptionPlain, ...(job.lists || []).map(i => i.text + '\n' + plain(i.content)), job.additionalPlain,
      job.salaryRange && 'Salary ' + [job.salaryRange.min, job.salaryRange.max, job.salaryRange.currency, job.salaryRange.interval].join(' ')].filter(Boolean).join('\n');
  } else if (url.hostname === 'jobs.ashbyhq.com') {
    const jobs = await get('https://api.ashbyhq.com/posting-api/job-board/' + board + '?includeCompensation=true', { limit: 6000000 });
    const job = jobs.jobs?.find(j => j.id === id);
    if (!job) throw invalid;
    ({ title: role, location, publishedAt: date, descriptionPlain: text } = job);
    if (job.compensation?.compensationTierSummary) text += '\nCompensation ' + job.compensation.compensationTierSummary;
  } else throw invalid;
  if (!text?.trim()) throw invalid;
  return { company: company || board, role, location, date, text: text.slice(0, 15000),
    truncated: text.length > 15000, url: url.origin + url.pathname };
}

function details(text) {
  const lines = text.split(/\n/).map(l => l.trim()).filter(Boolean);
  const header = lines[0] || '';
  const pair = header.match(/^(.{3,90})\s+at\s+(.{2,65})$/i);
  const company = text.match(/^(?:company|employer|organization)\s*[:–-]\s*(.+)$/im)?.[1] ||
    pair?.[2] || text.match(/^About\s+([A-Z][\w &.-]{1,50})$/m)?.[1] ||
    text.match(/^([A-Z][\w &.-]{1,50}) is (?:hiring|seeking|looking)/m)?.[1];
  const role = text.match(/^(?:position|job title|role|title)\s*[:–-]\s*(.+)$/im)?.[1] || pair?.[1] ||
    lines.find(l => l.length <= 90 && /engineer|developer|analyst|intern\b|scientist|designer|manager/i.test(l));
  const location = text.match(/^(?:location|based in)\s*[:–-]\s*(.+)$/im)?.[1];
  return { company: company?.trim() || '', role: role?.trim() || '', location: location?.trim() || '' };
}

function analyzePosting(text) {
  const lines = text.split(/\n/).map(l => l.trim()).filter(Boolean);
  const find = pattern => lines.filter(l => pattern.test(l)).map(l => l.slice(0, 440)).slice(0, 3);
  const skills = requirements(text).map(item => ({
    ...item, quote: lines.find(l => requirements(l).some(q => q.name === item.name))?.slice(0, 320)
  }));
  return {
    skills,
    pay: find(/(?:salary|compensation|base pay|pay range|remuneration|\$|₹|£|€|\bLPA\b).*\d|\d.*(?:LPA|per annum|per year)/i),
    hiring: find(/interview|hiring process|online assessment|selection process|coding round/i),
    expectations: find(/\b(?:years? of|years? experience|bachelor|master.s|degree|work authorization|visa|clearance|communication|teamwork|collaborat\w*)\b/i),
    responsibilities: find(/\b(?:build|design|develop|maintain|implement|deliver|support|operate|own)\b/i)
  };
}
module.exports = { importJob, analyzePosting, details };
