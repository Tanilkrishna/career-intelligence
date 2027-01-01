const databaseUrl = require('../src/db/url');
// Operators must verify ownership of this existing account out of band.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/modules/users/user.model');
let postgres;
async function grant() {
  const [, , id, email] = process.argv;
  if (!mongoose.isObjectIdOrHexString(id) || !email) throw Error('Supply the verified account ID and email');
  if(databaseUrl()) {
    postgres=await require('../src/db/postgres').connect(databaseUrl());
  } else await mongoose.connect(process.env.MONGO_URI);
  const result = await User.updateOne({ _id: id, email, suspended: { $ne: true },
    $or: [{ accessRole: 'candidate' }, { accessRole: { $exists: false } }] },
  { $set: { accessRole: 'admin' }, $inc: { sessionVersion: 1 }, $unset: { application: 1 },
    $push: { accessLog: { action: 'grant admin', at: new Date(), actor: 'operator' } } });
  if (!result.modifiedCount) throw Error('Expected one active candidate with matching ID and email');
  console.log('Admin granted. Sign in again.');
}
grant().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => postgres ? postgres.close() : mongoose.disconnect());
