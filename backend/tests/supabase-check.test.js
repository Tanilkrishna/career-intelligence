const test = require('node:test');
const assert = require('node:assert/strict');
const { diagnosis } = require('../scripts/check-supabase');

test('pooler failures identify TCP separately from password or certificate errors', () => {
  const attempts = Array.from({ length: 3 }, () => ({ syscall: 'connect', code: 'ECONNREFUSED' }));
  assert.match(diagnosis(new AggregateError(attempts)), /TCP.*attempts: 3.*never reached/);
  assert.match(diagnosis({ code: 'ENETUNREACH', syscall: 'connect' }), /TCP/);
  assert.match(diagnosis({ code: '28P01' }), /credentials/);
  assert.match(diagnosis({ code: 'CERT_HAS_EXPIRED' }), /TLS certificate/);
  assert.match(diagnosis({ code: 'ENOTFOUND' }), /DNS/);
  assert.doesNotMatch(diagnosis(new Error('Check postgres://user:secret@example.com')), /secret/);
});
