import { BarChart3 } from 'lucide-react';

const INVENTORY_DISTRIBUTION = [
  { label: 'Mechanical / Bearings', count: 420, pct: 34, color: '#4169F5' },
  { label: 'Hydraulic & Pneumatic', count: 310, pct: 25, color: '#F04487' },
  { label: 'Industrial Sensors', count: 248, pct: 20, color: '#2450D8' },
  { label: 'Motors & Drives', count: 162, pct: 13, color: '#101C54' },
  { label: 'Conveyor Systems', count: 108, pct: 8, color: '#F59E0B' },
];

const MONTHLY_MATCHES = [
  { month: 'Jul', matches: 52 },
  { month: 'Aug', matches: 64 },
  { month: 'Sep', matches: 71 },
  { month: 'Oct', matches: 83 },
  { month: 'Nov', matches: 92 },
  { month: 'Dec', matches: 108 },
];

const TOP_PARTS = [
  { name: 'Deep Groove Ball Bearing (6205-2RS)', requests: 48 },
  { name: 'Inductive Proximity Sensor (M12)', requests: 34 },
  { name: '2/2 Hydraulic Solenoid Valve', requests: 27 },
  { name: 'Three-Phase AC Motor (1 HP)', requests: 19 },
];

const SUPPLIER_ACTIVITY = [
  { zone: 'MIDC Hingna', enquiries: 68, responseRate: '94%' },
  { zone: 'MIHAN', enquiries: 45, responseRate: '91%' },
  { zone: 'Butibori MIDC', enquiries: 39, responseRate: '88%' },
  { zone: 'Kalmeshwar MIDC', enquiries: 22, responseRate: '85%' },
];

export function AnalyticsPage({ inventoryCount, requestsCount }) {
  const maxMatch = Math.max(...MONTHLY_MATCHES.map((m) => m.matches));
  const maxPartReq = Math.max(...TOP_PARTS.map((p) => p.requests));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#2450D8]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">
              Industrial Analytics
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Procurement &amp; inventory intelligence (Demonstration Data).
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#FFF3D6] border border-amber-200 px-3.5 py-1 text-xs font-bold text-[#101C54]">
          Demonstration Analytics
        </span>
      </header>

      {/* KPI Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Total Parts Listed</p>
          <p className="mt-2 text-3xl font-black text-[#101C54]">
            {(1243 + inventoryCount).toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Active Procurement Requests</p>
          <p className="mt-2 text-3xl font-black text-[#4169F5]">{24 + requestsCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Successful Matches</p>
          <p className="mt-2 text-3xl font-black text-[#F04487]">470</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Avg. Match Confidence</p>
          <p className="mt-2 text-3xl font-black text-emerald-700">96%</p>
        </div>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Inventory Distribution */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[#101C54]">Inventory Distribution</h2>
            <p className="text-xs text-slate-500">Share of listed components by category (Demo)</p>
          </div>

          <div className="space-y-3">
            {INVENTORY_DISTRIBUTION.map((cat) => (
              <div key={cat.label} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#101C54]">{cat.label}</span>
                  <span className="text-slate-500">
                    {cat.count} parts ({cat.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Successful Matches Bar Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[#101C54]">Successful Matches Trend</h2>
            <p className="text-xs text-slate-500">Monthly matched spare-part enquiries (Demo)</p>
          </div>

          <div className="flex items-end justify-between gap-3 h-44 pt-4 border-b border-slate-200 pb-2">
            {MONTHLY_MATCHES.map((m) => {
              const heightPct = Math.round((m.matches / maxMatch) * 100);
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-[#101C54]">{m.matches}</span>
                  <div
                    className="w-full max-w-[40px] rounded-t-xl bg-gradient-to-t from-[#2450D8] to-[#F04487]"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-xs font-bold text-slate-500">{m.month}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Row: Most Requested Spare Parts & Supplier Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-[#101C54]">Most Requested Spare Parts</h2>
          <div className="space-y-3">
            {TOP_PARTS.map((part) => (
              <div key={part.name} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#101C54]">{part.name}</span>
                  <span className="text-[#2450D8]">{part.requests} requests</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#4169F5]"
                    style={{ width: `${Math.round((part.requests / maxPartReq) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-[#101C54]">Supplier Activity by Zone</h2>
          <div className="divide-y divide-slate-100 text-xs sm:text-sm">
            {SUPPLIER_ACTIVITY.map((row) => (
              <div key={row.zone} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-bold text-[#101C54]">{row.zone}</p>
                  <p className="text-xs text-slate-500">{row.enquiries} enquiries handled</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                  {row.responseRate} response
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
