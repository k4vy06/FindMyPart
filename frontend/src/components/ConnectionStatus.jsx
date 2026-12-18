export function ConnectionStatus({ loading, error, healthData, onRetry }) {
  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm font-medium text-blue-900 flex items-center gap-3"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-pulse" />
        Checking backend and database connection...
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-pink-200 bg-pink-50 p-5 text-sm text-pink-950 space-y-4"
      >
        <div>
          <p className="font-bold text-pink-700">Backend Unavailable</p>
          <p className="mt-1 text-pink-900/90">{error}</p>
        </div>
        <div className="flex flex-wrap gap-2.5 text-xs">
          <span className="inline-flex items-center rounded-full bg-pink-100 px-3 py-1 font-semibold text-pink-800">
            Backend: unavailable
          </span>
          <span className="inline-flex items-center rounded-full bg-pink-100 px-3 py-1 font-semibold text-pink-800">
            Database: unknown
          </span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center rounded-full bg-[#FF2A85] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#e01e72] transition-colors cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const isBackendRunning = healthData?.backend === 'running';
  const isDatabaseConnected = healthData?.database === 'connected';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Backend Status
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isBackendRunning ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
            <p
              className={`font-bold capitalize ${
                isBackendRunning ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {healthData?.backend ?? 'unknown'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Database Status
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isDatabaseConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <p
              className={`font-bold capitalize ${
                isDatabaseConnected ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {healthData?.database ?? 'unknown'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
        <span className="font-medium">
          Application: <strong className="text-slate-700">{healthData?.application ?? 'FindMyPart'}</strong>
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full bg-[#0B3EE8] px-3.5 py-1.5 font-semibold text-white hover:bg-[#082fb3] transition-colors cursor-pointer"
        >
          Refresh Status
        </button>
      </div>
    </div>
  );
}
