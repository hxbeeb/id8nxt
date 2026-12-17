const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanUsage, canonicalService, getDashboard } = require('../usage');

test('canonicalizes a differently-cased payments service and removes exact duplicates', () => {
  const cleaned = cleanUsage([
    { date: '2026-10-01', service: 'Payments-API', region: 'x', requests: 10, errors: 1, p95_ms: 20, cost_usd: 2 },
    { date: '2026-10-01', service: 'Payments-API', region: 'x', requests: 10, errors: 1, p95_ms: 20, cost_usd: 2 }
  ]);
  assert.equal(canonicalService('Payments API'), 'payments-api');
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].service, 'payments-api');
});

test('filters dashboard rows by service and does not let missing p95 corrupt an average', () => {
  const rows = cleanUsage([
    { date: '2026-10-01', service: 'alpha', region: 'x', requests: 100, errors: 2, p95_ms: 100, cost_usd: 2 },
    { date: '2026-10-02', service: 'alpha', region: 'x', requests: 100, errors: 4, p95_ms: null, cost_usd: 3 },
    { date: '2026-10-02', service: 'beta', region: 'x', requests: 50, errors: 1, p95_ms: 50, cost_usd: 1 }
  ]);
  const dashboard = getDashboard(rows, { service: 'alpha' });
  assert.equal(dashboard.summary.requests, 200);
  assert.equal(dashboard.summary.avgP95, 100);
  assert.deepEqual(dashboard.services.map((item) => item.service), ['alpha']);
});

test('reports the selected date range alongside filtered dashboard totals', () => {
  const rows = cleanUsage([
    { date: '2026-10-01', service: 'alpha', region: 'x', requests: 100, errors: 2, p95_ms: 100, cost_usd: 2 },
    { date: '2026-10-02', service: 'alpha', region: 'x', requests: 100, errors: 4, p95_ms: 110, cost_usd: 3 },
    { date: '2026-10-03', service: 'alpha', region: 'x', requests: 100, errors: 3, p95_ms: 105, cost_usd: 2 }
  ]);
  const dashboard = getDashboard(rows, { start: '2026-10-02', end: '2026-10-03' });
  assert.deepEqual({ start: dashboard.filters.start, end: dashboard.filters.end }, { start: '2026-10-02', end: '2026-10-03' });
  assert.equal(dashboard.summary.requests, 200);
});
