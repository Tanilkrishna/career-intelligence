const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { z } = require('zod');
const { details, importJob, analyzePosting } = require('./posting');
const { identities, research, normalize } = require('./research');
const { prepare } = require('./preparation');
const AppError = require('../../core/AppError');

const router = Router();
const { listings } = require('./listings');
const text = z.string().trim().min(3).max(15000);
const company = z.string().trim().min(1).max(85).regex(/^[\p{L}\p{N} .,'’&()+-]+$/u)
  .refine(s => normalize(s).length > 0);
const publicField = z.string().trim().max(110).regex(/^[^\r\n@<>]*$/).default('');
const form = z.object({ company, role: publicField, location: publicField, text,
  title: publicField, org: z.string().regex(/^[a-z\d-]{0,39}$/i).default('') });
router.use(rateLimit({ windowMs: 60000, limit: 24, standardHeaders: true, legacyHeaders: false }));
router.use((req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });

function valid(schema, data) {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new AppError('Check the company name, public role fields and job description (3–15,000 characters).', 400);
  return parsed.data;
}

router.get('/listings', async (req, res) => res.json(await listings()));

router.post('/extract', async (req, res) => {
  const input = valid(text, req.body?.text);
  if (/^https?:\/\/\S+$/i.test(input)) {
    try {
      const job = await importJob(input);
      res.json({ ...details(job.text), ...job });
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError('Could not read this public listing. Paste the job text instead.', 422);
    }
  } else res.json({ text: input, ...details(input) });
});

router.post('/resolve', async (req, res) => {
  const name = valid(company, req.body?.company);
  const choices = await identities(name).catch(() => []);
  res.json({ choices });
});

router.post('/report', async (req, res) => {
  const input = valid(form, req.body);
  if (input.title && req.body.postingOnly !== true) {
    const choices = await identities(input.company).catch(() => []);
    if (!choices.some(c => c.title === input.title)) throw new AppError('Confirm the company again or use posting only.', 400);
  }
  const posting = analyzePosting(input.text);
  // Never forward the posting, private evidence or quiz answers to search providers.
  const { company, role, location, title, org } = input;
  const data = req.body.postingOnly === true ? { sources: {}, searchEnabled: false }
    : await research({ company, role, location, title, org });
  const preparation = await prepare({ ...input, posting, projects: data.sources.projects?.records || [] });
  res.json({ company, role, location, title, posting, preparation, ...data });
});
module.exports = router;
