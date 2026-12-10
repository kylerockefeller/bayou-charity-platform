import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHARE_IMAGE_VERSION, shareCacheUrl, shareImageQuery } from './cache-key.ts';

const id = '54bc80c4-c1cd-48c6-938e-8e656b5efac5';

test('the share cache key lowercases the id and ignores extra params', () => {
  const lower = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=square&r=1`);
  const upper = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id.toUpperCase()}&variant=square&r=2`);
  assert.equal(lower, upper);
  assert.equal(lower.includes(id), true);
  assert.equal(lower.includes('r='), false);
  assert.equal(lower.includes(`v=${SHARE_IMAGE_VERSION}`), true);
});

test('published share image URLs carry the cache version', () => {
  const query = shareImageQuery('pin', id, 'og');
  assert.equal(query.includes('kind=pin'), true);
  assert.equal(query.includes(`v=${SHARE_IMAGE_VERSION}`), true);
  assert.equal(query.includes('variant=og'), true);
});

test('download and variant are part of the share cache key', () => {
  const square = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=square`);
  const og = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=og`);
  const download = shareCacheUrl(`https://bayou.example/api/share-image?kind=pin&id=${id}&variant=square&download=1`);
  assert.notEqual(square, og);
  assert.notEqual(square, download);
});
