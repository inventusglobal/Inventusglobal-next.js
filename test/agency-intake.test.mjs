import test from 'node:test';
import assert from 'node:assert/strict';
import { attribution, selectedMarket, validateIntake } from '../src/lib/agency-intake.ts';

const sample = {
  eventId: '6a1e33f5-08cf-44b2-b8a8-caa1f17fc4ae',
  name: 'Test Person', email: 'TEST@example.com', company: 'Example',
  service: 'SEO', market: 'mumbai', consent: true, isTest: true,
  source: { utm_source: 'search', ignored: 'private' }
};
test('normalizes and restricts attribution', () => {
  const result = validateIntake(sample);
  assert.equal(result.email, 'test@example.com');
  assert.deepEqual(result.source, { utm_source: 'search', page: '/growth-audit' });
  assert.equal(result.isTest, true);
});
test('requires consent, supported market, valid email and event ID', () => {
  for (const change of [{ consent: false }, { market: 'unknown' }, { email: 'bad' }, { eventId: 'bad' }, { website: 'spam' }]) {
    assert.equal(validateIntake({ ...sample, ...change }), null);
  }
});

test('regional links preselect only a single supported market', () => {
  for (const market of ['mumbai', 'pnw_us', 'lower_mainland_bc']) {
    assert.equal(selectedMarket(market), market);
    assert.equal(validateIntake({ ...sample, market }).market, market);
  }
  for (const value of [undefined, 'unknown', ['mumbai', 'pnw_us'], 'constructor']) {
    assert.equal(selectedMarket(value), '');
  }
});

test('only bounded campaign fields enter the submission', () => {
  assert.deepEqual(attribution({ market: 'mumbai', token: 'private', email: 'private',
    gclid: 'x'.repeat(201), utm_medium: ' paid ' }), { utm_medium: 'paid' });
});
