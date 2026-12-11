import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PIN_SOURCE_EMBED,
  PIN_SOURCE_MEMBER_EMBED,
  embeddedDisplayName,
  photoCreditLine,
  pinPhotoCredit,
  publicMemberName,
} from './photo-credit.ts';

const SUBMISSION = '11111111-1111-4111-8111-111111111111';

test('credit columns select a display name and never an email', () => {
  assert.match(PIN_SOURCE_EMBED, /display_name/);
  assert.match(PIN_SOURCE_MEMBER_EMBED, /display_name/);
  assert.equal(PIN_SOURCE_EMBED.includes('email'), false);
  assert.equal(PIN_SOURCE_MEMBER_EMBED.includes('email'), false);
  assert.equal(PIN_SOURCE_EMBED.includes('*'), false);
});

test('a normal display name is credited as written', () => {
  assert.equal(publicMemberName('  Ada  Lovelace '), 'Ada Lovelace');
  assert.equal(photoCreditLine('Ada Lovelace'), 'Photo by Ada Lovelace');
});

test('a missing display name is credited without using another field', () => {
  assert.equal(publicMemberName(null), 'Member');
  assert.equal(publicMemberName('   '), 'Member');
  assert.equal(publicMemberName(undefined), 'Member');
  assert.equal(photoCreditLine(null), 'Photo by Member');
  const profile = { email: 'ada@example.com', display_name: null };
  assert.equal(embeddedDisplayName(profile), null);
  assert.equal(pinPhotoCredit({
    source_submission_id: SUBMISSION,
    source_member: profile,
  }), 'Photo by Member');
});

test('an email-shaped display name is not shown', () => {
  assert.equal(photoCreditLine('ada@example.com'), 'Photo by Member');
  assert.equal(photoCreditLine('Ada <ada@example.com>'), 'Photo by Member');
});

test('a pin without a public gallery source has no photo credit', () => {
  assert.equal(pinPhotoCredit({ source_submission_id: null, source_member: { display_name: 'Ada' } }), null);
  assert.equal(pinPhotoCredit({ source_submission_id: 'not-a-uuid', source_member: { display_name: 'Ada' } }), null);
  assert.equal(pinPhotoCredit(null), null);
});

test('a gallery-sourced pin credits the embedded display name', () => {
  assert.equal(pinPhotoCredit({
    source_submission_id: SUBMISSION,
    source_member: [{ display_name: 'Ada Lovelace' }],
  }), 'Photo by Ada Lovelace');
});
