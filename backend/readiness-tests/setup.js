const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer, close;

async function setup() {
  if(process.env.PG_TEST_ADMIN_URL) {
    process.env.JWT_SECRET = require('node:crypto').randomBytes(48).toString('hex');
    close=await require('../tests/database').setup();
    return;
  }
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET = require('node:crypto').randomBytes(48).toString('hex');
  process.env.CORS_ORIGIN = 'http://localhost:3000';
  await mongoose.connect(uri);
}

async function teardown() {
  if(close)return close();
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongoServer) await mongoServer.stop();
}

async function clearDB() {
  if(close)return close.clear();
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

module.exports = { setup, teardown, clearDB };
