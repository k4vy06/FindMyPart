import { useEffect, useMemo, useState } from 'react';
import { Check, ClipboardList, Eye, X, XCircle } from 'lucide-react';
import { fetchPurchaseRequests, updatePurchaseRequestStatus } from '../services/api';

const TABS = ['All Requests', 'Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'];

const STATUS_STYLE = {
  Pending: 'bg-amber-100 text-amber-800',
  Accepted: 'bg-emerald-100 text-emerald-800',
  Completed: 'bg-blue-100 text-blue-800',
  Rejected: 'bg-rose-100 text-rose-800',
  Cancelled: 'bg-slate-200 text-slate-700',
};

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function RequestsPage({ onRequestsChanged }) {
  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('All Requests');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [updatingCode, setUpdatingCode] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchPurchaseRequests('All')
      .then((res) => {
        if (cancelled) return;
        setRequests(res.requests || []);
        setError('');
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load purchase requests.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const counts = useMemo(() => {
    const map = {
      'All Requests': requests.length,
      Pending: 0,
      Accepted: 0,
      Rejected: 0,
      Completed: 0,
      Cancelled: 0,
    };
    requests.forEach((req) => {
      if (req.status in map) map[req.status] += 1;
    });
    return map;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (activeTab === 'All Requests') return requests;
    return requests.filter((req) => req.status === activeTab);
  }, [requests, activeTab]);

  const handleStatusChange = async (req, nextStatus) => {
    setError('');
    setNotice('');
    setUpdatingCode(req.request_code);
    try {
      const res = await updatePurchaseRequestStatus(req.request_code, nextStatus);
      setNotice(res.message || `${req.request_code} updated to ${nextStatus}.`);
      setSelectedRequest(null);
      setLoading(true);
      setReloadTick((t) => t + 1);
      if (onRequestsChanged) onRequestsChanged();
    } catch (err) {
      setError(err.message || `Failed to update ${req.request_code}.`);
    } finally {
      setUpdatingCode('');
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#2450D8]">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">My Requests</h1>
            <p className="text-xs text-slate-500 font-medium">
              Live SQLite purchase enquiries &amp; stock-checked acceptance workflow (Demo Mode).
            </p>
          </div>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap gap-4 border-b border-slate-200 px-5 pt-3">
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`pb-3 text-xs sm:text-sm font-extrabold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#4169F5] text-[#2450D8]'
                    : 'border-transparent text-slate-500 hover:text-[#101C54]'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading purchase requests from SQLite...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No {activeTab.toLowerCase()} requests found.
            </div>
          ) : (
            filteredRequests.map((req) => (
              <div
                key={req.request_code}
                className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1 text-xs">
                  <div>
                    <p className="font-mono font-extrabold text-[#2450D8]">{req.request_code}</p>
                    <p className="mt-0.5 text-sm font-extrabold text-[#101C54]">
                      {req.part_name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {req.part_code} &bull; {req.inventory_code}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-semibold uppercase text-[10px]">Quantity</p>
                    <p className="mt-0.5 font-bold text-slate-800">{req.quantity} units</p>
                    <p className="text-[11px] text-slate-500">
                      Available stock: {req.available_stock ?? '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-semibold uppercase text-[10px]">Buyer</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {req.buyer_business_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-semibold uppercase text-[10px]">
                      Seller &amp; Date
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {req.seller_business_name}
                    </p>
                    <p className="text-[11px] text-slate-500">{formatDate(req.created_at)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      STATUS_STYLE[req.status] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {req.status}
                  </span>

                  {req.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        disabled={updatingCode === req.request_code}
                        onClick={() => handleStatusChange(req, 'Accepted')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={updatingCode === req.request_code}
                        onClick={() => handleStatusChange(req, 'Rejected')}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={updatingCode === req.request_code}
                        onClick={() => handleStatusChange(req, 'Cancelled')}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {req.status === 'Accepted' && (
                    <button
                      type="button"
                      disabled={updatingCode === req.request_code}
                      onClick={() => handleStatusChange(req, 'Completed')}
                      className="rounded-xl bg-[#4169F5] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2450D8] disabled:opacity-50 cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedRequest(req)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#101C54] hover:bg-slate-100 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {selectedRequest && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs font-extrabold text-[#2450D8]">
                  {selectedRequest.request_code}
                </p>
                <h2 className="text-lg font-black text-[#101C54]">{selectedRequest.part_name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="divide-y divide-slate-100 text-xs">
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 font-semibold">Part ID / Inventory ID</dt>
                <dd className="font-mono font-bold text-[#101C54]">
                  {selectedRequest.part_code} / {selectedRequest.inventory_code}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 font-semibold">Requested Quantity</dt>
                <dd className="font-bold text-[#101C54]">{selectedRequest.quantity} units</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 font-semibold">Unit Price</dt>
                <dd className="font-bold text-[#101C54]">
                  ₹{Number(selectedRequest.unit_price || 0).toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 font-semibold">Buyer</dt>
                <dd className="font-bold text-[#101C54]">
                  {selectedRequest.buyer_business_name}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 font-semibold">Seller</dt>
                <dd className="font-bold text-[#101C54]">
                  {selectedRequest.seller_business_name}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 font-semibold">Status</dt>
                <dd className="font-bold text-[#101C54]">{selectedRequest.status}</dd>
              </div>
            </dl>

            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-bold text-[#101C54]">Enquiry Note</p>
              <p className="mt-1">{selectedRequest.note || 'No note provided.'}</p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-xl bg-[#101C54] px-4 py-2 text-xs font-bold text-white hover:bg-[#2450D8] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
