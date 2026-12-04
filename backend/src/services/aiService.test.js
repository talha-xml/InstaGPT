const test = require('node:test');
const assert = require('node:assert/strict');
const { explicitlyRequestsPublishing } = require('./aiService');

test('recognizes direct post requests but not questions about posting', () => {
  assert.equal(explicitlyRequestsPublishing('Please post this to my account'), true);
  assert.equal(explicitlyRequestsPublishing('Upload attached media to Instagram'), true);
  assert.equal(explicitlyRequestsPublishing('How do I post this?'), false);
  assert.equal(explicitlyRequestsPublishing('Should I upload this?'), false);
});
