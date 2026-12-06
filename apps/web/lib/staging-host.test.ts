import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isExactStagingHost, isStagingHostname } from './staging-host.ts';

test('bayoucharity.org is not the staging host', () => {
  assert.equal(isStagingHostname('bayoucharity.org'), false);
  assert.equal(isStagingHostname('www.bayoucharity.org'), false);
});

test('the staging worker host is staging', () => {
  assert.equal(isStagingHostname('bayou-charity-web-staging.bayoucharity.workers.dev'), true);
  assert.equal(isStagingHostname('bayou-charity-web-staging.bayoucharity.workers.dev:443'), true);
});

test('the guide chat is only the exact staging host', () => {
  assert.equal(isExactStagingHost('bayou-charity-web-staging.bayoucharity.workers.dev'), true);
  assert.equal(isExactStagingHost('bayou-charity-web-staging.bayoucharity.workers.dev:443'), true);
  assert.equal(isExactStagingHost('bayou-charity-web.bayoucharity.workers.dev'), false);
  assert.equal(isExactStagingHost('bayoucharity.org'), false);
  assert.equal(isStagingHostname('bayou-charity-web.bayoucharity.workers.dev'), true);
});
