import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shareCacheUrl } from './cache-key.ts';

const id = '54bc80c4-c1cd-48c6-938e-8e656b5efac5';

test('the share cache key lowercases the id and ignores extra params', () => {
  const lower = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=square&r=1`);
  const upper = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id.toUpperCase()}&variant=square&r=2`);
  assert.equal(lower, upper);
  assert.equal(lower.includes(id), true);
  assert.equal(lower.includes('r='), false);
});

test('download and variant are part of the share cache key', () => {
  const square = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=square`);
  const og = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=og`);
  const download = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=square&download=1`);
  assert.notEqual(square, og);
  assert.notEqual(square, download);
});
