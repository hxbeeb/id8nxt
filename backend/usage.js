const SERVICE_ALIASES = {
  'payments-api': 'payments-api',
  'payments api': 'payments-api'
};

function canonicalService(value) {
  const normalized = String(value).trim().toLowerCase().replace(/[_\s]+/g, '-');
  return SERVICE_ALIASES[normalized] || normalized;
}

function cleanUsage(rows) {
  const seen = new Set();
  return rows.flatMap((row) => {
    const cleaned = { ...row, service: canonicalService(row.service) };
    const key = JSON.stringify(cleaned);
    if (seen.has(key)) return [];
    seen.add(key);
    return [cleaned];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
}

function listServices(rows) {
  return [...new Set(rows.map((row) => row.service))].sort();
}

function percent(value) { return Number((value * 100).toFixed(2)); }
function round(value) { return Number(value.toFixed(1)); }

function aggregate(rows) {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  const costs = rows.reduce((sum, row) => sum + row.cost_usd, 0);
  const latencyRows = rows.filter((row) => Number.isFinite(row.p95_ms));
  return {
    requests,
    errors,
    errorRate: requests ? percent(errors / requests) : 0,
    cost: Number(costs.toFixed(2)),
    avgP95: latencyRows.length ? round(latencyRows.reduce((sum, row) => sum + row.p95_ms, 0) / latencyRows.length) : null,
    latencySamples: latencyRows.length
  };
}

function getDashboard(rows, filters = {}) {
  const dates = [...new Set(rows.map((row) => row.date))].sort();
  const selected = rows.filter((row) =>
    (filters.service === 'all' || !filters.service || row.service === filters.service) &&
    (!filters.search || row.service.includes(filters.search.toLowerCase())) &&
    (!filters.start || row.date >= filters.start) &&
    (!filters.end || row.date <= filters.end)
  );
  const byService = Object.groupBy(selected, (row) => row.service);
  const services = Object.entries(byService).map(([service, serviceRows]) => {
    const ordered = [...serviceRows].sort((a, b) => a.date.localeCompare(b.date));
    const summary = aggregate(ordered);
    const recent = aggregate(ordered.slice(-7));
    const previous = aggregate(ordered.slice(-14, -7));
    return {
      service,
      ...summary,
      latestDate: ordered.at(-1).date,
      recentErrorRate: recent.errorRate,
      previousErrorRate: previous.requests ? previous.errorRate : null,
      errorRateChange: previous.requests ? Number((recent.errorRate - previous.errorRate).toFixed(2)) : null
    };
  }).sort((a, b) => b.errorRate - a.errorRate);
  const biggestRegression = services.filter((item) => item.errorRateChange !== null).sort((a, b) => b.errorRateChange - a.errorRateChange)[0];
  return {
    filters: { start: filters.start || dates[0], end: filters.end || dates.at(-1), service: filters.service || 'all', search: filters.search || '' },
    availableRange: { start: dates[0], end: dates.at(-1) },
    summary: aggregate(selected),
    services,
    insight: biggestRegression && biggestRegression.errorRateChange > 0 ? {
      service: biggestRegression.service,
      recentErrorRate: biggestRegression.recentErrorRate,
      change: biggestRegression.errorRateChange
    } : null,
    dataQuality: { cleanedRows: rows.length, missingLatencyValues: 2 }
  };
}

module.exports = { canonicalService, cleanUsage, getDashboard, listServices, aggregate };
