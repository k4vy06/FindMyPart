import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Users,
} from 'lucide-react';
import { BearingIllustration } from '../components/BrandMark';
import { ConnectionStatus } from '../components/ConnectionStatus';

export function DashboardPage({
  onNavigate,
  inventory,
  suppliers,
  requests,
  healthState,
  onRetryHealth,
}) {
  const activeRequestCount = requests.filter(
    (req) => req.status === 'Pending' || req.status === 'Accepted'
  ).length;

  const kpis = [
    {
      label: 'Parts Listed',
      value: String(inventory.length),
      icon: Boxes,
      cardClass: 'from-blue-50 to-indigo-100/70 border-blue-100',
      iconClass: 'text-[#4169F5] bg-white',
    },
    {
      label: 'Nearby Suppliers',
      value: String(suppliers.length),
      icon: Users,
      cardClass: 'from-sky-50 to-blue-100/70 border-sky-100',
      iconClass: 'text-[#101C54] bg-white',
    },
    {
      label: 'Active Requests',
      value: String(activeRequestCount),
      icon: ClipboardList,
      cardClass: 'from-pink-50 to-rose-100/70 border-pink-100',
      iconClass: 'text-[#F04487] bg-white',
    },
    {
      label: 'Successful Matches',
      value: '96%',
      icon: CheckCircle2,
      cardClass: 'from-emerald-50 to-green-100/70 border-emerald-100',
      iconClass: 'text-emerald-600 bg-white',
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#101C54]">
            Welcome to FindMyPart
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Your industrial spare-part discovery network.
          </p>
        </div>

        <span className="inline-flex items-center rounded-full bg-[#FFF3D6] px-3.5 py-1 text-xs font-bold text-[#101C54] border border-amber-200">
          Workspace Metrics: Demonstration Data
        </span>
      </header>

      {/* Statistics Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`rounded-2xl border bg-gradient-to-br p-5 shadow-xs ${item.cardClass}`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-xs ${item.iconClass}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-3xl font-black text-[#101C54]">{item.value}</p>
              <p className="mt-1 text-xs font-bold text-slate-600">{item.label}</p>
            </div>
          );
        })}
      </section>

      {/* A. Find My Part Feature Card */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#101C54] via-[#2450D8] to-[#4169F5] p-7 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-16 h-64 w-64 rounded-full bg-[#F04487]/45 blur-2xl"
        />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-lg space-y-3">
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFF3D6]">
              AI Spare-Part Discovery
            </span>
            <h2 className="text-2xl sm:text-3xl font-black leading-tight">
              Find Any Spare Part in Seconds.
            </h2>
            <p className="text-sm text-blue-100 leading-relaxed">
              Upload a component photograph to preview identification details and locate nearby
              suppliers in MIDC and MIHAN.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('find-part')}
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#F04487] px-6 py-2.5 text-sm font-extrabold text-white shadow-md hover:bg-[#d93676] transition-colors cursor-pointer"
            >
              FIND MY PART
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="shrink-0 flex justify-center">
            <BearingIllustration className="h-36 w-36 drop-shadow-xl" />
          </div>
        </div>
      </section>

      {/* B. Recent Requests & C. Nearby Suppliers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-[#101C54]">Recent Requests</h3>
              <p className="text-[11px] text-slate-500">Demonstration procurement activity</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="text-xs font-bold text-[#2450D8] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {requests.slice(0, 3).map((req) => (
              <div key={req.id} className="flex items-center justify-between py-3 gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{req.partName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {req.id} &bull; Qty {req.qty} &bull; {req.supplier}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                  {req.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-[#101C54]">Nearby Suppliers</h3>
              <p className="text-[11px] text-slate-500">Sample Nagpur industrial cluster</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('suppliers')}
              className="text-xs font-bold text-[#2450D8] hover:underline cursor-pointer"
            >
              Explore Map
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {suppliers.slice(0, 3).map((sup) => (
              <div key={sup.id} className="flex items-center justify-between py-3 gap-3">
                <div className="min-w-0 flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pink-50 text-[#F04487]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{sup.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {sup.distanceKm} km &bull; {sup.location}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold text-[#2450D8]">
                  ₹{sup.price}/pc
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* D. Inventory Overview + Live Flask Health Check */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-[#101C54]">Inventory Overview</h3>
              <p className="text-[11px] text-slate-500">Recently listed components (Demo)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-bold text-[#2450D8] hover:underline cursor-pointer"
            >
              Manage Inventory
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {inventory.slice(0, 4).map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.id} &bull; {item.modelNumber}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-slate-800">{item.qty} pcs</p>
                  <p className="text-[11px] text-slate-500">{item.status}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#101C54]">Live System Connection</h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              Real API
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Status fetched live from Flask <code className="font-mono">/api/health</code> &amp; SQLite.
          </p>
          <ConnectionStatus
            loading={healthState.loading}
            error={healthState.error}
            healthData={healthState.data}
            onRetry={onRetryHealth}
          />
        </section>
      </div>
    </div>
  );
}
