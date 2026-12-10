import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adminPostRejection } from './admin-post.ts';

const url = 'https://bayou-charity-web-staging.bayoucharity.workers.dev/api/pin-crop';

test('a non-JSON crop save is 415', () => {
  const response = adminPostRejection(new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'text/plain', origin: 'https://bayou-charity-web-staging.bayoucharity.workers.dev' },
    body: '{}',
  }));
  assert.equal(response?.status, 415);
});

test('a crop save from another origin is 403', () => {
  const response = adminPostRejection(new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
    body: '{}',
  }));
  assert.equal(response?.status, 403);
});

test('a same-origin JSON crop save is not rejected here', () => {
  const response = adminPostRejection(new Request(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://bayou-charity-web-staging.bayoucharity.workers.dev',
    },
    body: '{}',
  }));
  assert.equal(response, null);
});
