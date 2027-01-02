// Mounted under the candidate-only /users router. No account IDs from the client.
const router = require('express').Router();
const { z } = require('zod');
const { randomUUID } = require('node:crypto');
const User = require('./user.model');
const stage = z.enum(['Saved', 'Applied', 'Interview', 'Offer', 'Closed']);
const listing = z.object({
  title: z.string().trim().min(1).max(250),
  company: z.string().trim().min(1).max(250),
  location: z.string().trim().max(250).default(''),
  researchUrl: z.string().max(2048).url().refine(value => {
    if (!URL.canParse(value)) return false;
    const link = new URL(value);
    return link.protocol === 'https:' && !link.username && !link.password;
  }).optional(),
  url: z.string().max(2048).url().refine(value => {
    if (!URL.canParse(value)) return false;
    const link = new URL(value);
    return /^https?:$/.test(link.protocol) && !link.username && !link.password;
  }).transform(value => new URL(value).href),
}).strict();
const update = z.object({
  stage, followUp: z.union([z.literal(''), z.string().date()]),
}).strict();

async function load(req) {
  return User.findOne({ _id: req.user.id, accessRole: 'candidate' })
    .select('+opportunities +trackerRevision').lean();
}
router.get('/', async (req, res) => {
  const account = await load(req);
  if (!account) return res.sendStatus(403);
  res.json(account.opportunities || []);
});

async function change(req, res) {
  const add = req.method === 'POST';
  const remove = req.method === 'DELETE';
  const parsed = !remove && (add ? listing : update).safeParse(req.body);
  if (!remove && !parsed.success) return res.status(400).json({ message: 'Check the listing or follow-up date.' });
  const account = await load(req);
  if (!account) return res.sendStatus(403);
  const items = account.opportunities || [];
  const now = new Date().toISOString();
  if (add) {
    if (items.some(item => item.url === parsed.data.url)) return res.json(items);
    if (items.length >= 100) return res.status(409).json({ message: 'Remove an older job to save more than 100.' });
    items.unshift({ ...parsed.data, id: randomUUID(), stage: 'Saved', followUp: '', updated: now });
  } else {
    const index = items.findIndex(item => item.id === req.params.id);
    if (index < 0) return res.status(404).json({ message: 'Job no longer in your tracker.' });
    if (remove) items.splice(index, 1);
    else Object.assign(items[index], parsed.data, { updated: now });
  }
  // Compare and swap so simultaneous edits cannot silently discard a saved job.
  const result = await User.updateOne({
    _id: req.user.id, accessRole: 'candidate', sessionVersion: req.user.version,
    trackerRevision: account.trackerRevision ?? { $exists: false },
  }, { $set: { opportunities: items, trackerRevision: (account.trackerRevision || 0) + 1 } });
  if (!result.matchedCount) return res.status(409).json({ message: 'Tracker changed. Refresh and retry.' });
  res.status(add ? 201 : 200).json(items);
}
router.post('/', change);
router.patch('/:id', change);
router.delete('/:id', change);
module.exports = router;
