import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const rate = (value) => `${value.toFixed(2)}%`;

function buildQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== 'all') params.set(key, value);
  });
  return params;
}

function Metric({ label, value, detail }) {
  return (
    <article className="min-h-32 border border-line bg-white p-5 sm:min-h-36">
      <p className="mb-5 text-xs text-muted">{label}</p>
      <strong className="block text-2xl font-bold leading-tight tracking-tight sm:text-[27px]">{value}</strong>
      <small className="mt-1.5 block text-[11px] text-muted">{detail}</small>
    </article>
  );
}

function Direction({ change }) {
  if (change === null) return <span className="text-muted">Not enough history</span>;
  if (change > 0) return <span className="font-semibold text-coral">↑ {change.toFixed(2)}pp worse</span>;
  if (change < 0) return <span className="font-semibold text-teal">↓ {Math.abs(change).toFixed(2)}pp better</span>;
  return <span className="text-muted">No change</span>;
}

function App() {
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState({ service: 'all', search: '', start: '', end: '' });
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/services')
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load services');
        return response.json();
      })
      .then((data) => setServices(data.services))
      .catch(() => setError('The dashboard could not be loaded. Please try again.'));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/dashboard?${buildQuery(filters)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load dashboard');
        return response.json();
      })
      .then((data) => {
        setDashboard(data);
        setError('');
        if (!filters.start && !filters.end) {
          setFilters((current) => ({
            ...current,
            start: data.availableRange.start,
            end: data.availableRange.end
          }));
        }
      })
      .catch((fetchError) => {
        if (fetchError.name !== 'AbortError') setError('The dashboard could not be loaded. Please try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters]);

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function resetFilters() {
    setFilters({
      service: 'all',
      search: '',
      start: dashboard?.availableRange.start || '',
      end: dashboard?.availableRange.end || ''
    });
  }

  const summary = dashboard?.summary;
  const rows = dashboard?.services || [];
  const dateRange = dashboard?.filters;

  return (
    <main className="mx-auto max-w-[1240px] px-4 pb-16 pt-9 sm:px-7 sm:pt-12 lg:px-9 lg:pt-14">
      <header className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
        <div>
          <p className="mb-3 font-mono text-[11px] font-medium tracking-[0.11em] text-teal">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#6cc7aa]" />OPERATIONS PULSE
          </p>
          <h1 className="mb-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Where should you look first?</h1>
          <p className="m-0 text-sm text-muted">
            {dateRange ? `${dateRange.start} to ${dateRange.end} · ${rows.length} service${rows.length === 1 ? '' : 's'} in view` : 'Loading service activity…'}
          </p>
        </div>
        <aside className="border-l-[3px] border-[#89b3a0] bg-[#eef2ef] px-4 py-3 text-xs sm:min-w-56" title="Data quality notes">
          <strong className="block">Data notes</strong>
          <span className="mt-1 block text-muted">1 duplicate removed · 2 latency gaps</span>
        </aside>
      </header>

      <section aria-label="Dashboard filters" className="my-8 grid gap-3 border border-line bg-white p-4 sm:grid-cols-2 lg:my-10 lg:grid-cols-[1.5fr_1.5fr_1fr_1fr_auto]">
        <label className="text-[10px] font-medium uppercase tracking-wide text-muted">
          Service
          <select name="service" value={filters.service} onChange={updateFilter} className="mt-1.5 min-h-10 w-full border border-line bg-white px-2.5 text-[13px] text-ink">
            <option value="all">All services</option>
            {services.map((service) => <option key={service} value={service}>{service}</option>)}
          </select>
        </label>
        <label className="text-[10px] font-medium uppercase tracking-wide text-muted">
          Search
          <input name="search" type="search" value={filters.search} onChange={updateFilter} placeholder="Find a service" className="mt-1.5 min-h-10 w-full border border-line bg-white px-2.5 text-[13px] text-ink placeholder:text-muted" />
        </label>
        <label className="text-[10px] font-medium uppercase tracking-wide text-muted">
          From
          <input name="start" type="date" min={dashboard?.availableRange.start} max={dashboard?.availableRange.end} value={filters.start} onChange={updateFilter} className="mt-1.5 min-h-10 w-full border border-line bg-white px-2.5 text-[13px] text-ink" />
        </label>
        <label className="text-[10px] font-medium uppercase tracking-wide text-muted">
          To
          <input name="end" type="date" min={dashboard?.availableRange.start} max={dashboard?.availableRange.end} value={filters.end} onChange={updateFilter} className="mt-1.5 min-h-10 w-full border border-line bg-white px-2.5 text-[13px] text-ink" />
        </label>
        <button type="button" onClick={resetFilters} className="min-h-10 self-end bg-ink px-4 text-sm font-semibold text-white hover:bg-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal">Reset</button>
      </section>

      {error && <p role="alert" className="mb-5 border border-coral/30 bg-[#fff1e9] px-4 py-3 text-sm text-coral">{error}</p>}

      {summary && (
        <>
          <section aria-label="Summary metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <Metric label="Requests" value={compactNumber.format(summary.requests)} detail="in selected period" />
            <Metric label="Error rate" value={rate(summary.errorRate)} detail={`${compactNumber.format(summary.errors)} failed requests`} />
            <Metric label="Infrastructure cost" value={currency.format(summary.cost)} detail="in selected period" />
            <Metric label="Mean daily p95" value={summary.avgP95 === null ? '—' : `${summary.avgP95} ms`} detail={`${summary.latencySamples} daily p95 measurements`} />
          </section>

          {dashboard.insight && (
            <section className="my-6 flex items-center gap-4 border border-[#f2d2bd] bg-[#fff1e9] px-4 py-4 text-[#68301f] sm:px-5" aria-label="Needs attention">
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e99b76] text-xl text-white">↗</span>
              <div>
                <p className="mb-1 font-mono text-[10px] uppercase tracking-wide">Needs attention</p>
                <strong className="block text-sm">{dashboard.insight.service} is getting less reliable</strong>
                <p className="mb-0 mt-1 text-xs">Its latest 7-day error rate is {rate(dashboard.insight.recentErrorRate)}, up {dashboard.insight.change.toFixed(2)} percentage points from the preceding week.</p>
              </div>
            </section>
          )}

          <section className="mt-9" aria-label="Service health">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <p className="mb-2 font-mono text-[11px] font-medium tracking-[0.11em] text-teal">SERVICE HEALTH</p>
                <h2 className="m-0 text-xl font-bold tracking-tight">Ranked by error rate</h2>
              </div>
              <p className="mb-0 text-xs text-muted">{rows.length} services{loading ? ' · Updating' : ''}</p>
            </div>
            <div className="overflow-x-auto border border-line bg-white">
              <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
                <thead className="bg-[#f0f3f2] font-mono text-[10px] uppercase tracking-wide text-muted">
                  <tr>{['Service', 'Requests', 'Error rate', 'Mean daily p95', 'Cost', '7-day direction'].map((heading) => <th key={heading} scope="col" className="px-4 py-3 font-medium sm:px-5">{heading}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.length ? rows.map((item) => (
                    <tr key={item.service} className="border-t border-line">
                      <td className="px-4 py-4 sm:px-5"><strong className="block text-sm">{item.service}</strong><span className="mt-1 block text-[10px] text-muted">Updated {item.latestDate}</span></td>
                      <td className="px-4 py-4 sm:px-5">{compactNumber.format(item.requests)}</td>
                      <td className="px-4 py-4 sm:px-5"><b className={item.errorRate >= 1 ? 'text-coral' : 'font-semibold'}>{rate(item.errorRate)}</b><span className="mt-1 block text-[10px] text-muted">{compactNumber.format(item.errors)} errors</span></td>
                      <td className="px-4 py-4 sm:px-5">{item.avgP95 === null ? '—' : `${item.avgP95} ms`}</td>
                      <td className="px-4 py-4 sm:px-5">{currency.format(item.cost)}</td>
                      <td className="px-4 py-4 sm:px-5"><Direction change={item.errorRateChange} /></td>
                    </tr>
                  )) : (
                    <tr><td colSpan="6" className="px-4 py-9 text-center text-muted">No service activity matches these filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
