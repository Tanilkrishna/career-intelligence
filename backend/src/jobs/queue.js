const { randomUUID } = require('node:crypto');
const Job = require('../modules/jobs/analysisJob.model');

const LEASE_MS = 60000;
const activeFilter = { status: 'running', leaseToken: { $exists: true } };

async function initialize() {
  // Explicit creation also protects deployments with autoIndex disabled.
  await Job.createIndexes();
  // Pre-upgrade jobs have no stored input. Leave recent rolling-deploy jobs alone.
  await Job.updateMany({
    status: { $in: ['queued', 'running'] }, target: { $exists: false },
    updatedAt: { $lt: new Date(Date.now() - 15 * 60000) }
  }, { $set: { status: 'failed', currentStep: 'Interrupted',
    error: 'This older scan has no saved target. Please run it again.' } });
}

async function claimNext(id) {
  const now = new Date();
  const base = { target: { $exists: true }, ...(id ? { _id: id } : {}) };
  const update = {
    $set: { leaseToken: randomUUID(), leaseUntil: new Date(+now + LEASE_MS),
      status: 'running', currentStep: 'Starting scan', progress: 0 },
    $inc: { attempts: 1 }
  };
  const options = { returnDocument: 'after', sort: { createdAt: 1, _id: 1 } };
  const available = {
    ...base,
    $or: [
      { ...activeFilter, leaseUntil: { $lte: now } },
      { status: 'queued' }
    ]
  };
  const take = filter => Job.findOneAndUpdate(filter, update, options)
    .select('+leaseToken +target +attempts').lean();

  // One indexed poll when idle. Only enumerate busy accounts if the oldest
  // queued job conflicts with an existing account lease.
  try {
    return await take(available);
  } catch (err) {
    if (err.code !== 11000) throw err;
    const busy = await Job.distinct('userId', activeFilter);
    try {
      return await take({ ...available, userId: { $nin: busy } });
    } catch (race) {
      if (race.code === 11000) return null;
      throw race;
    }
  }
}

class LostLease extends Error {}

async function update(job, fields = {}) {
  const terminal = ['completed', 'failed'].includes(fields.status);
  const change = terminal
    ? { $set: fields, $unset: { target: 1, leaseToken: 1, leaseUntil: 1 } }
    : { $set: { ...fields, leaseUntil: new Date(Date.now() + LEASE_MS) } };
  const result = await Job.updateOne({
    _id: job._id, userId: job.userId, status: 'running',
    leaseToken: job.leaseToken, leaseUntil: { $gt: new Date() }
  }, change);
  if (!result.matchedCount) throw new LostLease('Analysis job ownership changed');
}

module.exports = { initialize, claimNext, update, LostLease, LEASE_MS };
