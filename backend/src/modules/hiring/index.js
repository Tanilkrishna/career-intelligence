const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
const { z } = require('zod');
const { authorize } = require('../../core/middleware/auth.middleware');
const AppError = require('../../core/AppError');
const User = require('../users/user.model');
const { requirements } = require('../skills/jobMatch');
const { projects, buildGuide } = require('./guide');
const { ObjectId, Mixed } = mongoose.Schema.Types;

const Job = mongoose.model('HiringJob', new mongoose.Schema({
  org: { type: String, index: true }, title: String, description: String, skills: [Mixed], createdBy: ObjectId
}, { timestamps: true }));
const schema = new mongoose.Schema({
  org: String, recruiter: ObjectId, version: Number, candidate: ObjectId, email: String,
  job: { type: ObjectId, ref: 'HiringJob' }, status: String, project: Mixed, guide: Mixed,
  notes: [Mixed], sharedAt: Date, expires: { type: Date, expires: 0 }
}, { timestamps: true });
schema.index({ recruiter: 1, version: 1, candidate: 1, job: 1 }, { unique: true });
schema.index({ candidate: 1, expires: 1 });
const Review = mongoose.model('HiringReview', schema);
const Audit = mongoose.model('HiringAudit', new mongoose.Schema({
  actor: ObjectId, org: String, action: String, item: ObjectId, at: { type: Date, default: Date.now, expires: '180d' }
}));
const audit = (req, action, item) => Audit.create({ actor: req.user.id, org: req.user.org, action, item });
const check = (value, message = 'Record unavailable', status = 404) => {
  if (!value) throw new AppError(message, status);
};
const candidate = authorize('candidate');
const admin = authorize('admin');
const recruiter = authorize('recruiter');
const id = z.string().regex(/^[a-f\d]{24}$/i);
const text = max => z.string().trim().min(2).max(max);
const limited = rateLimit({ windowMs: 60000, limit: 20, keyGenerator: req => req.user.id });
const owned = req => ({ recruiter: req.user.id, version: req.user.version, org: req.user.org, expires: { $gt: new Date() } });
const invited = req => ({ candidate: req.user.id, expires: { $gt: new Date() } });
const jobFields = 'title description skills org';
router.get('/session', authorize('candidate','admin','recruiter'), (req,res) => res.json(req.user));
router.post('/request', candidate, limited, async (req,res) => {
  const form = z.object({ company: text(90), website: z.string().url().max(200).regex(/^https:\/\//),
    evidence: text(500) }).strict().parse(req.body);
  const application = { ...form, status: 'pending', at: new Date() };
  const result = await User.updateOne({ _id: req.user.id, 'application.status': { $nin: ['pending','approved'] },
    accessRole: { $nin: ['admin','recruiter'] }, suspended: { $ne: true } },
  { $set: { application }, $push: { accessLog: { action: 'request', at: new Date(), actor: req.user.id } } });
  check(result.modifiedCount, 'Request already submitted', 409);
  res.status(201).json(application);
});

router.get('/admin', admin, async (req,res) => {
  const accounts = await User.find({ 'application.status': { $exists: true } })
    .select('email organization suspended accessRole +application +accessLog').sort({ updatedAt: -1 });
  const events = await Audit.find().sort({ at: -1 }).limit(100).populate('actor','email');
  res.json({ accounts, events });
});
router.post('/admin/:id', admin, limited, async (req,res) => {
  const { action, organization, verified } = z.object({
    action: z.enum(['approve','reject','revoke','suspend','restore']),
    organization: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9.-]{1,79}$/).optional(),
    verified: z.boolean().optional()
  }).strict().parse(req.body);
  const target = id.parse(req.params.id);
  check(target !== req.user.id, 'Self changes are prohibited', 403);
  const filter = { _id: target, accessRole: { $ne: 'admin' }, suspended: { $ne: true } };
  const set = {};
  const update = { $set: set, $inc: { sessionVersion: 1 },
    $push: { accessLog: { action, organization, actor: req.user.id, at: new Date() } } };
  if (action === 'approve' || action === 'reject') {
    filter['application.status'] = 'pending';
    if (action === 'approve') {
      check(verified && organization, 'Verify identity and organization first', 400);
      Object.assign(set, { accessRole: 'recruiter', organization, 'application.status': 'approved' });
    } else {
      set['application.status'] = 'rejected';
      delete update.$inc;
    }
  } else {
    filter['application.status'] = { $exists: true };
    if (action === 'restore') filter.suspended = true;
    if (action === 'revoke') filter.accessRole = 'recruiter';
    Object.assign(set, { accessRole: 'candidate', suspended: action === 'suspend', 'application.status': 'revoked' });
    update.$unset = { organization: 1 };
  }
  const result = await User.updateOne(filter, update);
  check(result.modifiedCount, 'Account changed. Reload to review.', 409);
  res.sendStatus(204);
});

router.get('/candidate', candidate, async (req,res) => {
  const account = await User.findById(req.user.id).select('+application');
  const invites = await Review.find(invited(req)).select('job status sharedAt expires project.repo recruiter')
    .populate('job', jobFields).populate('recruiter','email').sort({ createdAt: -1 });
  res.json({ application: account.application, invites, projects: await projects(req.user.id) });
});
router.post('/candidate/:id', candidate, limited, async (req,res) => {
  const { action, key } = z.object({ action: z.enum(['share','decline','withdraw']), key: z.string().optional() }).strict().parse(req.body);
  const filter = { ...invited(req), _id: id.parse(req.params.id), status: action === 'withdraw' ? 'shared' : 'invited' };
  const change = { $set: { status: action === 'withdraw' ? 'withdrawn' : 'declined' },
    $unset: { guide: 1, notes: 1, project: 1, sharedAt: 1 } };
  if (action === 'share') {
    const project = (await projects(req.user.id)).find(p => p.key === key);
    check(project, 'Scan changed. Review the project again.', 409);
    const invite = await Review.findOne(filter);
    check(invite && await User.exists({ _id: invite.recruiter, sessionVersion: invite.version,
      organization: invite.org, accessRole: 'recruiter', suspended: false }));
    change.$set = { status: 'shared', project, sharedAt: new Date() };
    delete change.$unset;
  }
  const result = await Review.updateOne(filter, change);
  check(result.modifiedCount);
  await audit(req, action, filter._id);
  res.sendStatus(204);
});

router.get('/workspace', recruiter, async (req,res) => {
  const jobs = await Job.find({ org: req.user.org }).select(jobFields).sort({ createdAt: -1 });
  const reviews = await Review.find(owned(req)).select('job email status project.repo guide.rows expires').sort({ updatedAt: -1 });
  res.json({ jobs, reviews, org: req.user.org });
});
router.post('/jobs', recruiter, limited, async (req,res) => {
  const form = z.object({ title: text(100), description: text(12000).min(15) }).strict().parse(req.body);
  res.status(201).json(await Job.create({ ...form, org: req.user.org, createdBy: req.user.id, skills: requirements(form.description) }));
});
router.post('/invite', recruiter, limited, async (req,res) => {
  const { email, job } = z.object({ email: z.string().email().max(254), job: id }).strict().parse(req.body);
  check(await Job.exists({ _id: job, org: req.user.org }));
  const user = await User.findOne({ email, suspended: { $ne: true }, accessRole: { $nin: ['admin','recruiter'] } });
  check(user, 'No available candidate with that email.');
  const { expires, ...scope } = owned(req);
  try {
    await Review.create({ ...scope, email, job, candidate: user.id, status: 'invited',
      expires: new Date(Date.now() + 30 * 86400000) });
  } catch (e) {
    if (e.code === 11000) throw new AppError('Already invited for this job', 409);
    throw e;
  }
  await audit(req, 'invite', user.id);
  res.sendStatus(201);
});
router.post('/review/:id', recruiter, limited, async (req,res) => {
  const filter = { ...owned(req), _id: id.parse(req.params.id), status: 'shared' };
  const review = await Review.findOne(filter).populate('job',jobFields);
  check(review);
  if (!review.guide) {
    const guide = await buildGuide(review.job, review.project);
    await Review.updateOne({ ...filter, guide: null }, { $set: { guide } });
  }
  await audit(req, 'open guide', review.id);
  const current = await Review.findOne({ ...filter, ...owned(req) }).populate('job',jobFields);
  check(current && await User.exists({ _id: req.user.id, sessionVersion: req.user.version, accessRole: 'recruiter' }));
  res.json(current);
});
router.put('/review/:id', recruiter, limited, async (req,res) => {
  const notes = z.array(z.object({ rating: z.enum(['Unreviewed','Demonstrated','Partial','Clarify']),
    note: z.string().trim().max(1200) }).strict()).length(7).parse(req.body);
  const result = await Review.updateOne({ ...owned(req), _id: id.parse(req.params.id), status: 'shared',
    guide: { $exists: true } }, { $set: { notes } });
  check(result.matchedCount);
  await audit(req,'save notes',req.params.id);
  res.sendStatus(204);
});
module.exports = router;
