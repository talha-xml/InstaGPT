const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateDraft,
  validateUploadedMediaTypes
} = require('./agentPostService');

test('a Reel draft requires exactly one video', () => {
  assert.throws(
    () => validateDraft({ caption: 'A caption', postType: 'REEL', mediaTypes: ['image'] }),
    { message: 'A Reel requires exactly one video.' }
  );
  assert.doesNotThrow(() =>
    validateDraft({ caption: 'A caption', postType: 'REEL', mediaTypes: ['video'] })
  );
});

test('approval requires the reviewed media count and types in order', () => {
  const expected = ['image', 'video'];
  assert.doesNotThrow(() =>
    validateUploadedMediaTypes(expected, [
      { mimetype: 'image/jpeg' },
      { mimetype: 'video/mp4' }
    ])
  );
  assert.throws(
    () =>
      validateUploadedMediaTypes(expected, [
        { mimetype: 'video/mp4' },
        { mimetype: 'image/jpeg' }
      ]),
    { message: 'The approved media does not match the reviewed draft.' }
  );
});
